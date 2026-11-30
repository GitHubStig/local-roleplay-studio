import { leftTrace } from './traces.ts'
import type { ComfyFile } from '../../shared/comfyui.ts'

/** ComfyUI's own default address. */
export const COMFYUI_URL = 'http://127.0.0.1:8188'

/**
 * Talking to a ComfyUI server, for pictures and voices alike: through its HTTP and WebSocket API
 * only (never its folders, so it can be Comfy Desktop, the portable build or another machine, on
 * macOS or Windows). A workflow is queued (`POST /prompt`) and followed over `/ws` to its end.
 * ComfyUI keeps as little as it can: the prompt is deleted from its history afterwards, and its
 * models are unloaded (`POST /free`), as a process frees its memory when it ends: kept loaded
 * (about 16 GB for Qwen-Image 2.1, 10 GB for Higgs TTS 3), they'd crowd out the Text Model, and on
 * a 12 GB card push it off the GPU.
 */

/** A workflow in ComfyUI's API format: node id → its class and inputs. */
export type Workflow = Record<string, { class_type: string; inputs: Record<string, unknown> }>

/** What a finished workflow gave back. */
export interface WorkflowResult {
  /** The last PNG sent over the WebSocket (`SaveImageWebsocket`). */
  png?: Uint8Array
  /** What each output node reported (`executed`), by node id: e.g. `{ audio: [ComfyFile] }`. */
  outputs: Record<string, Record<string, unknown>>
}

/** ComfyUI's address: Settings' or a Session's, or its default ('' for that). */
export const comfyBase = (address: string) => (address || COMFYUI_URL).replace(/\/+$/, '')

/** Reads a workflow (a JSON file); keys starting `_` are notes, not nodes. */
export async function loadWorkflow(file: URL): Promise<Workflow> {
  const raw = JSON.parse(await Deno.readTextFile(file))
  return Object.fromEntries(Object.entries(raw).filter(([key]) => !key.startsWith('_'))) as Workflow
}

/**
 * Fills a workflow's `$name` inputs: an input that is exactly `$name` becomes `values[name]`, keeping
 * its type (a number stays a number). One with no value is an error, so a typo never reaches
 * ComfyUI.
 */
export function fillWorkflow(workflow: Workflow, values: Record<string, unknown>): Workflow {
  const fill = (value: unknown): unknown => {
    if (typeof value !== 'string' || !value.startsWith('$')) return value
    const name = value.slice(1)
    if (!(name in values)) throw new Error(`The workflow wants $${name}, which nothing fills in`)
    return values[name]
  }
  return Object.fromEntries(
    Object.entries(workflow).map(([id, node]) => [
      id,
      {
        ...node,
        inputs: Object.fromEntries(Object.entries(node.inputs).map(([k, v]) => [k, fill(v)])),
      },
    ]),
  )
}

/**
 * Queues a filled workflow and follows it over the WebSocket to its end. Cancel interrupts just
 * this prompt; afterwards its prompt leaves ComfyUI's history, and ComfyUI unloads its models. If
 * ComfyUI stops answering meanwhile, or no longer has the prompt (`watchAlive`), the job fails
 * rather than waiting for good.
 * With `onPreview`, the sampler sends a preview of the picture at every step (a JPEG at half size,
 * decoded cheaply from the latent: no slower, measured 2026-10-09), which it passes on.
 * `releaseWaitMs` is how long to wait for ComfyUI to let go of the GPU after each `/free`.
 */
export async function runWorkflow(
  base: string,
  workflow: Workflow,
  signal: AbortSignal,
  checkEveryMs: number,
  onProgress?: (step: number, total: number) => void,
  onPreview?: (jpeg: Uint8Array<ArrayBuffer>) => void,
  { releaseWaitMs = 30_000 }: { releaseWaitMs?: number } = {},
): Promise<WorkflowResult> {
  const clientId = crypto.randomUUID()
  const socket = await openSocket(base, clientId, signal)
  const messages = inbox(socket)
  const before = await freeVram(base)
  let promptId: string | undefined
  let answering = true
  let lost = false
  try {
    const queued = await fetch(`${base}/prompt`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        prompt: workflow,
        client_id: clientId,
        // Asked for per prompt, as ComfyUI's own frontend does: off by default on the server.
        ...(onPreview && { extra_data: { preview_method: 'latent2rgb' } }),
      }),
      signal,
    })
    const body = await queued.json().catch(() => ({}))
    if (!queued.ok) throw new Error(`ComfyUI refused the workflow: ${refusal(body)}`)
    promptId = body.prompt_id as string
    leftTrace({ prompt: { base, promptId } })
    const cancel = () => {
      // Running: interrupt just this prompt. Still queued: take it out of the queue.
      post(base, '/interrupt', { prompt_id: promptId })
      post(base, '/queue', { delete: [promptId] })
    }
    signal.addEventListener('abort', cancel, { once: true })
    const stalled = new AbortController()
    const watchdog = watchAlive(base, promptId, checkEveryMs, (why) => {
      if (why === 'dead') answering = false
      else lost = true
      stalled.abort(
        new Error(
          why === 'dead'
            ? 'ComfyUI stopped answering (it may have crashed): restart it, then try again'
            : 'ComfyUI no longer has this job: the connection to it was lost (did this computer sleep?), or it restarted. Try again',
        ),
      )
    })
    try {
      return await finished(
        socket,
        messages,
        promptId,
        AbortSignal.any([signal, stalled.signal]),
        onProgress,
        onPreview,
      )
    } finally {
      clearInterval(watchdog)
      signal.removeEventListener('abort', cancel)
    }
  } finally {
    // Awaited, so the next job (the Text Model, say) starts once ComfyUI has let go of the GPU;
    // but not after a Cancel, which returns at once, or once ComfyUI stopped answering.
    const cleaned = cleanUp(base, socket, messages, promptId, before, !lost, releaseWaitMs)
    if (!signal.aborted && answering) await cleaned
  }
}

/** What ComfyUI says is free on its GPU, in bytes; undefined if it doesn't say. */
async function freeVram(base: string): Promise<number | undefined> {
  const stats = await fetch(`${base}/system_stats`, { signal: AbortSignal.timeout(5000) })
    .then((r) => r.json(), () => undefined)
  const free = stats?.devices?.[0]?.vram_free
  return typeof free === 'number' ? free : undefined
}

/**
 * Waits (up to `ms`) until ComfyUI's GPU is about as free as it was before the job (`before`):
 * `/free` takes a few seconds to act, longer for a model in a process of its own (TTS Audio Suite's
 * Qwen3-TTS). A Text Model loaded meanwhile on a 12 GB card would find too little free and run
 * partly on the CPU (seen once with a render, 2026-10-07: 80 s for an Opening Frame's text).
 * Returns what's still held, in bytes: 0 once it's let go, or if ComfyUI doesn't say.
 */
async function released(base: string, before: number, ms: number): Promise<number> {
  const until = Date.now() + ms
  const slack = 512 * 1024 ** 2
  let free: number | undefined
  while (Date.now() < until) {
    free = await freeVram(base)
    if (free === undefined || free >= before - slack) return 0
    await new Promise((r) => setTimeout(r, 500))
  }
  return free === undefined ? 0 : before - free
}

/**
 * After a prompt: takes it out of ComfyUI's history, closes the WebSocket and unloads ComfyUI's
 * models. ComfyUI writes a prompt to its history only after it's done with it, after it has said
 * so (`execution_success`, `execution_error` or `execution_interrupted`), so this waits for that
 * first (up to 10 s), finished, failed or cancelled alike; not for a prompt ComfyUI no longer had
 * (`heard` false), as nothing will say so over the WebSocket. Deleted any sooner it stayed there,
 * prompt text and all: after a Cancel (seen on Windows) and after a render that succeeded (seen on
 * the Mac, 2026-10-07), whenever the delete beat the write.
 *
 * A GPU still held after the wait is asked to `/free` once more: TTS Audio Suite 5.11.5 sometimes
 * kept Higgs's ~8 GB on the card through `/free` after a voice line (3 lines of 8 on the Windows PC,
 * 2026-11-30), and the Text Model then failed to load beside it. A second `/free` straight away
 * released it the one time it was tried; both outcomes are logged, to see whether it keeps doing
 * so. `/free` only sets flags ComfyUI reads between prompts, so asking twice costs nothing more.
 */
async function cleanUp(
  base: string,
  socket: WebSocket,
  messages: Inbox,
  promptId: string | undefined,
  before: number | undefined,
  heard: boolean,
  waitMs: number,
) {
  if (promptId && heard) await stopped(socket, messages, promptId, 10_000)
  socket.close()
  if (promptId) post(base, '/history', { delete: [promptId] })
  await post(base, '/free', { unload_models: true, free_memory: true })
  if (before === undefined) return
  const held = await released(base, before, waitMs)
  if (!held) return
  const gb = (bytes: number) => (bytes / 1024 ** 3).toFixed(1)
  console.warn(`ComfyUI at ${base} still holds ${gb(held)} GB of its GPU after /free; asking again`)
  await post(base, '/free', { unload_models: true, free_memory: true })
  const still = await released(base, before, waitMs)
  console.warn(
    still
      ? `ComfyUI at ${base} still holds ${gb(still)} GB of its GPU after a second /free`
      : `ComfyUI at ${base} let go of its GPU after a second /free`,
  )
}

/**
 * Resolves when ComfyUI has finished with the prompt, the socket closes, or `ms` pass. Finished
 * means `executing` with no node: ComfyUI sends it after writing the prompt's history
 * (`main.py`'s `prompt_worker`), whereas `execution_interrupted` comes before.
 */
function stopped(
  socket: WebSocket,
  messages: Inbox,
  promptId: string,
  ms: number,
): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    const done = () => (clearTimeout(timer), resolve())
    socket.onclose = done
    messages.read((e) => {
      if (typeof e.data !== 'string') return
      const { type, data } = JSON.parse(e.data) as {
        type: string
        data?: { prompt_id?: string; node?: string | null }
      }
      if (type === 'executing' && data?.prompt_id === promptId && data.node === null) {
        done()
        return true
      }
    })
  })
}

/**
 * Asks ComfyUI every `everyMs` whether it still answers (`GET /system_stats`, which it does while
 * it works) and still has the prompt (`GET /queue`), and calls `onStop`:
 *
 * - `dead` after two checks in a row get no answer: a ComfyUI that crashed can keep its port open
 *   and the WebSocket with it, so nothing else would end the wait (seen on Windows, 2026-10-07: a
 *   "Fatal Python error: Aborted" while loading a model);
 * - `lost` after `LOST_AFTER` checks in a row find `promptId` neither running nor queued: after
 *   this computer sleeps, the WebSocket can stay half-open, hearing nothing more, while the prompt
 *   finishes and its picture (`SaveImageWebsocket`) goes to no one; or ComfyUI restarted.
 *
 * Returns the timer.
 */
function watchAlive(
  base: string,
  promptId: string,
  everyMs: number,
  onStop: (why: 'dead' | 'lost') => void,
): ReturnType<typeof setInterval> {
  let misses = 0
  let gone = 0
  let checking = false
  return setInterval(async () => {
    if (checking) return
    checking = true
    const answered = await fetch(`${base}/system_stats`, { signal: AbortSignal.timeout(everyMs) })
      .then((r) => (r.body?.cancel(), r.ok), () => false)
    const has = answered ? await queues(base, promptId, everyMs) : undefined
    checking = false
    misses = answered ? 0 : misses + 1
    gone = has === false ? gone + 1 : 0
    if (misses >= 2) onStop('dead')
    else if (gone >= LOST_AFTER) onStop('lost')
  }, everyMs)
}

/**
 * How many checks in a row must miss a prompt before it's lost. A prompt that finished leaves
 * ComfyUI's queue before it says so over the WebSocket: 4.5 s before, measured on the Windows
 * PC's ComfyUI 0.46.3 (2026-11-26, a Qwen-Image 2.1 Turbo edit), against the 45–60 s four checks
 * take at the usual 15 s.
 */
const LOST_AFTER = 4

/** Whether ComfyUI's queue has `promptId` running or waiting; undefined if it doesn't answer. */
async function queues(base: string, promptId: string, ms: number): Promise<boolean | undefined> {
  const queue = await fetch(`${base}/queue`, { signal: AbortSignal.timeout(ms) })
    .then((r) => r.ok ? r.json() : r.body?.cancel())
    .catch(() => undefined) as
      | { queue_running?: unknown[][]; queue_pending?: unknown[][] }
      | undefined
  if (!queue) return undefined
  return [...queue.queue_running ?? [], ...queue.queue_pending ?? []]
    .some((item) => item[1] === promptId)
}

/**
 * Sends a file to ComfyUI's temp folder (or `type`, its output folder) under `name` (and
 * `subfolder`), replacing any there, and returns the name ComfyUI gave it. ComfyUI has no API to
 * delete a file, so one that has been used is overwritten with a stub this way; ComfyUI clears its
 * temp folder when it next starts, but not its output folder, where an empty stub stays.
 */
export async function upload(
  base: string,
  name: string,
  bytes: Uint8Array<ArrayBuffer>,
  subfolder = '',
  type: 'temp' | 'output' = 'temp',
): Promise<string> {
  const form = new FormData()
  form.append('image', new Blob([bytes]), name)
  form.append('type', type)
  form.append('subfolder', subfolder)
  form.append('overwrite', 'true')
  const res = await fetch(`${base}/upload/image`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(60_000),
  })
  if (!res.ok) throw new Error(`ComfyUI didn't take the file: HTTP ${res.status}`)
  const named = (await res.json()).name as string
  leftTrace({ upload: { base, file: { filename: named, subfolder, type } } })
  return named
}

/** Fetches a file ComfyUI wrote (`/view`). */
export async function download(base: string, file: ComfyFile): Promise<Uint8Array> {
  const query = new URLSearchParams({ ...file })
  const res = await fetch(`${base}/view?${query}`, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`ComfyUI didn't send ${file.filename}: HTTP ${res.status}`)
  return new Uint8Array(await res.arrayBuffer())
}

/**
 * Fetches one of ComfyUI's small JSON answers. One that takes over 15 s has failed: a machine that
 * can't be reached otherwise takes the system's connect timeout (~50 s on macOS) to say so.
 */
export async function getJson(base: string, path: string, signal: AbortSignal) {
  let res: Response
  try {
    res = await fetch(`${base}${path}`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
    })
  } catch (err) {
    if (signal.aborted) throw err
    const why = (err as Error).name === 'TimeoutError'
      ? 'no answer in 15 s'
      : (err as Error).message
    throw new Error(`Couldn't reach ComfyUI at ${base}: is it running? (${why})`)
  }
  if (!res.ok) throw new Error(`ComfyUI ${path}: HTTP ${res.status}`)
  return res.json()
}

/** Sends a request without waiting for its answer beyond 10 s (a crashed ComfyUI may never give one). */
export const post = (base: string, path: string, body: object) =>
  fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  }).then((r) => r.body?.cancel()).catch(() => {})

/** ComfyUI's reason for refusing a workflow: its error, or the first node's. */
function refusal(body: { error?: { message?: string }; node_errors?: Record<string, unknown> }) {
  const node = Object.values(body.node_errors ?? {})[0] as
    | { class_type?: string; errors?: { message?: string; details?: string }[] }
    | undefined
  const detail = node?.errors?.[0]
  return [
    body.error?.message,
    node && `${node.class_type}: ${detail?.message} ${detail?.details ?? ''}`,
  ]
    .filter(Boolean).join(' · ') || 'unknown error'
}

function openSocket(base: string, clientId: string, signal: AbortSignal): Promise<WebSocket> {
  const url = `${base.replace(/^http/, 'ws')}/ws?clientId=${encodeURIComponent(clientId)}`
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url)
    socket.binaryType = 'arraybuffer'
    const fail = () => reject(new Error(`Couldn't reach ComfyUI at ${base}: is it running?`))
    // Cancelled while connecting. Once open, the socket stays until `cleanUp`, which after a
    // Cancel still needs it to hear the prompt stop.
    const abort = () => {
      socket.close()
      reject(signal.reason)
    }
    socket.onopen = () => {
      socket.onerror = null
      signal.removeEventListener('abort', abort)
      resolve(socket)
    }
    socket.onerror = fail
    signal.addEventListener('abort', abort, { once: true })
  })
}

/** A binary WebSocket message: an image (type 1), as a JPEG (format 1) or a PNG (2), then its bytes. */
const IMAGE_MESSAGE = 1
const JPEG = 1
const PNG = 2

/**
 * Resolves with what the workflow gave back when ComfyUI reports the prompt done; rejects with its
 * error, or the player's Cancel. Passes on the sampler's steps (`progress` events with a `max` above
 * 1), and its previews, JPEGs. The picture is the last PNG image message.
 */
function finished(
  socket: WebSocket,
  messages: Inbox,
  promptId: string,
  signal: AbortSignal,
  onProgress?: (step: number, total: number) => void,
  onPreview?: (jpeg: Uint8Array<ArrayBuffer>) => void,
): Promise<WorkflowResult> {
  const result: WorkflowResult = { outputs: {} }
  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    socket.onclose = () => reject(new Error('Lost the connection to ComfyUI mid-job'))
    messages.read((e) => {
      if (e.data instanceof ArrayBuffer) {
        const header = new DataView(e.data)
        if (header.getUint32(0) !== IMAGE_MESSAGE) return
        const format = header.getUint32(4)
        if (format === PNG) result.png = new Uint8Array(e.data, 8)
        else if (format === JPEG) onPreview?.(new Uint8Array(e.data, 8))
        return
      }
      const { type, data } = JSON.parse(e.data) as { type: string; data?: Record<string, unknown> }
      if (data?.prompt_id !== promptId) return
      if (type === 'progress' && Number(data.max) > 1) {
        onProgress?.(Number(data.value), Number(data.max))
      } else if (type === 'executed' && data.output) {
        result.outputs[String(data.node)] = data.output as Record<string, unknown>
      } else if (type === 'execution_success') {
        resolve(result)
        return true
      } else if (type === 'execution_error') {
        reject(new Error(`ComfyUI: ${data.node_type ?? ''} ${data.exception_message ?? ''}`.trim()))
        return true
      } else if (type === 'execution_interrupted') {
        reject(signal.reason ?? new Error('ComfyUI was interrupted'))
        return true
      }
    })
  })
}

/**
 * A WebSocket's messages, kept from the moment it opens until something reads them: ComfyUI can
 * report on a prompt (even finish it, from its cache) before the answer to queueing it arrives.
 * A reader is handed the kept ones first, then each new one, until it returns true; what comes
 * after is kept for the next reader.
 */
type Inbox = { read: (handle: (e: MessageEvent) => boolean | void) => void }

function inbox(socket: WebSocket): Inbox {
  const kept: MessageEvent[] = []
  let reader: ((e: MessageEvent) => boolean | void) | undefined
  const give = (e: MessageEvent) => {
    if (reader?.(e)) reader = undefined
  }
  socket.onmessage = (e) => reader ? give(e) : kept.push(e)
  return {
    read: (handle) => {
      reader = handle
      while (reader === handle && kept.length) give(kept.shift()!)
    },
  }
}
