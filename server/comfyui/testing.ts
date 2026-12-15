/**
 * A stand-in ComfyUI for tests: lists `files`, takes a workflow, reports `steps` over the WebSocket,
 * then `finish` ('success', or an error message, or 'hang' until interrupted), sending a picture
 * (`SaveImageWebsocket`) and, with `audio`, an output node's clip (`PreviewAudio`, served by `/view`), or
 * with `video`, its video (`SaveVideo`, in the output folder), or with `text`, a node's answer
 * (`PreviewAny`).
 */
export function fakeComfyUI(
  opts: {
    files?: Record<string, string[]>
    steps?: number
    finish?: string
    /** Once a workflow is queued, stop answering, keeping the port and WebSocket open (a crash). */
    dies?: boolean
    /**
     * Once a workflow is queued, drop it from the queue and say nothing more of it over the
     * WebSocket, which stays open, while still answering (the WebSocket half-open after this
     * computer slept, the prompt finished meanwhile; or a ComfyUI restarted).
     */
    forgets?: boolean
    /** A clip the workflow's `out` node made, in temp. */
    audio?: { filename: string; bytes: Uint8Array<ArrayBuffer> }
    /** A video the workflow's `out` node made, in the output folder. */
    video?: { filename: string; bytes: Uint8Array<ArrayBuffer> }
    /** Text a node answered (`PreviewAny`), as `{ text: [text] }`; or several nodes'. */
    text?: { node: string; text: string } | { node: string; text: string }[]
    /** The custom nodes it has (`/object_info/<node>`). */
    nodes?: string[]
    /** What `/system_stats` says is free on the GPU, one per ask; the last one stays. */
    vramFree?: number[]
    /** Report the whole prompt, to its end, before answering that it was queued (a cached prompt). */
    reportsFirst?: boolean
  } = {},
) {
  const queued: Record<string, unknown>[] = []
  /** Each queued prompt's `extra_data` (how it asks for previews), if any. */
  const extras: unknown[] = []
  const posted: { path: string; body: unknown }[] = []
  /** Who waits for a path to be posted (`whenPosted`). */
  const waiting: { path: string; resolve: () => void }[] = []
  const post = (entry: { path: string; body: unknown }) => {
    posted.push(entry)
    for (const w of waiting.filter((w) => w.path === entry.path)) w.resolve()
  }
  const uploads: {
    name: string
    type: string
    subfolder: string
    overwrite: string
    bytes: number
  }[] = []
  const sockets = new Map<string, WebSocket>()
  /** What each `/system_stats` answered as free VRAM. */
  const stats: (number | undefined)[] = []
  /** Requests left hanging by a dead ComfyUI, answered when the server closes. */
  const hung: (() => void)[] = []
  /** The prompt running, as `GET /queue` lists it, until it's finished or interrupted. */
  let running: string | undefined
  const server = Deno.serve({ port: 0, onListen: () => {} }, async (req) => {
    const url = new URL(req.url)
    const path = url.pathname
    if (path === '/ws') {
      const { socket, response } = Deno.upgradeWebSocket(req)
      sockets.set(url.searchParams.get('clientId')!, socket)
      return response
    }
    if (opts.dies && queued.length) {
      await new Promise<void>((r) => hung.push(r))
      return new Response(null, { status: 503 })
    }
    if (path === '/system_stats') {
      const vram_free = opts.vramFree &&
        (opts.vramFree.length > 1 ? opts.vramFree.shift() : opts.vramFree[0])
      stats.push(vram_free)
      return Response.json({
        system: { comfyui_version: '0.39.1' },
        devices: [{ name: 'mps', ...(vram_free === undefined ? {} : { vram_free }) }],
      })
    }
    if (path.startsWith('/models/')) {
      return Response.json(opts.files?.[path.slice('/models/'.length)] ?? [])
    }
    if (path.startsWith('/object_info/')) {
      const node = path.slice('/object_info/'.length)
      return Response.json(opts.nodes?.includes(node) ? { [node]: { input: {} } } : {})
    }
    if (path === '/view') {
      const file = url.searchParams.get('filename')
      const type = url.searchParams.get('type')
      if (opts.audio && file === opts.audio.filename && type === 'temp') {
        return new Response(opts.audio.bytes)
      }
      if (opts.video && file === opts.video.filename && type === 'output') {
        return new Response(opts.video.bytes)
      }
      return new Response('not found', { status: 404 })
    }
    if (path === '/prompt') {
      const body = await req.json()
      queued.push(body.prompt)
      extras.push(body.extra_data)
      const promptId = 'p1'
      if (opts.forgets) return Response.json({ prompt_id: promptId, number: 1, node_errors: {} })
      running = promptId
      const socket = sockets.get(body.client_id)!
      const send = (type: string, data: object) =>
        socket.send(JSON.stringify({ type, data: { prompt_id: promptId, ...data } }))
      const { promise: reported, resolve: allSent } = Promise.withResolvers<void>()
      setTimeout(() => {
        for (let i = 1; i <= (opts.steps ?? 2); i++) {
          send('progress', { value: i, max: opts.steps ?? 2 })
        }
        const finish = opts.finish ?? 'success'
        // A sampler preview (a JPEG) and then the picture (a PNG), as binary image messages.
        const image = (format: number, bytes: number[]) =>
          socket.send(new Uint8Array([0, 0, 0, 1, 0, 0, 0, format, ...bytes]))
        image(1, [255, 216, 255])
        if (finish === 'success') {
          image(2, [137, 80, 78, 71])
          if (opts.audio) {
            send('executed', {
              node: 'out',
              output: { audio: [{ filename: opts.audio.filename, subfolder: '', type: 'temp' }] },
            })
          }
          for (const { node, text } of [opts.text ?? []].flat()) {
            send('executed', { node, output: { text: [text] } })
          }
          if (opts.video) {
            send('executed', {
              node: 'out',
              output: {
                images: [{ filename: opts.video.filename, subfolder: '', type: 'output' }],
                animated: [true],
              },
            })
          }
          send('execution_success', {})
          running = undefined
          // As ComfyUI: written to the history after it says so, then "executing" with no node.
          setTimeout(() => {
            post({ path: '(in history)', body: null })
            send('executing', { node: null })
            allSent()
          }, 30)
        } else if (finish !== 'hang') {
          send('execution_error', { node_type: 'KSampler', exception_message: finish })
          running = undefined
          // As ComfyUI: the failed prompt is written to the history too, then "executing" with no node.
          setTimeout(() => (send('executing', { node: null }), allSent()), 30)
        }
      }, 10)
      if (opts.reportsFirst) await reported
      return Response.json({ prompt_id: promptId, number: 1, node_errors: {} })
    }
    if (path === '/upload/image') {
      const form = await req.formData()
      const image = form.get('image') as File
      uploads.push({
        name: image.name,
        type: String(form.get('type')),
        subfolder: String(form.get('subfolder') ?? ''),
        overwrite: String(form.get('overwrite')),
        bytes: image.size,
      })
      return Response.json({ name: image.name, subfolder: '', type: form.get('type') })
    }
    if (path === '/queue' && req.method === 'GET') {
      return Response.json({
        queue_running: running ? [[1, running, {}, {}, []]] : [],
        queue_pending: [],
      })
    }
    if (['/interrupt', '/queue', '/free', '/history'].includes(path)) {
      const body = await req.json()
      post({ path, body })
      if (path === '/interrupt') {
        // As ComfyUI: the prompt stops a moment later ("execution_interrupted"), then it's written
        // to the history, then "executing" with no node says it's done.
        const send = (type: string, data: object) => {
          for (const socket of sockets.values()) socket.send(JSON.stringify({ type, data }))
        }
        setTimeout(() => {
          running = undefined
          send('execution_interrupted', { prompt_id: 'p1' })
        }, 50)
        setTimeout(() => {
          post({ path: '(in history)', body: null })
          send('executing', { node: null, prompt_id: 'p1' })
        }, 80)
      }
      return new Response(null, { status: 200 })
    }
    return new Response('not found', { status: 404 })
  })
  return {
    // Not `localhost`: on Windows it tries IPv6 first, and a new connection can take 300 ms or more.
    url: `http://127.0.0.1:${server.addr.port}`,
    queued,
    extras,
    posted,
    /** Resolves once `path` has been posted (at once if it has), e.g. `/free` after a prompt. */
    whenPosted: (path: string) =>
      new Promise<void>((resolve) =>
        posted.some((p) => p.path === path) ? resolve() : waiting.push({ path, resolve })
      ),
    uploads,
    stats,
    close: () => {
      for (const release of hung) release()
      for (const socket of sockets.values()) socket.close()
      return server.shutdown()
    },
  }
}

/**
 * A proxy to a ComfyUI that passes HTTP through, but each WebSocket only until it's open: then its
 * bytes go nowhere either way while it stays connected, as a WebSocket left half-open after this
 * computer slept. The ComfyUI behind it carries on, finishing a prompt whose messages no one hears.
 */
export function halfOpenProxy(target: string) {
  const { hostname, port } = new URL(target)
  const listener = Deno.listen({ hostname: '127.0.0.1', port: 0 })
  const conns: Deno.Conn[] = []
  const pipe = async (
    from: Deno.Conn,
    to: Deno.Conn,
    state: { ws: boolean; open: boolean },
    fromComfy: boolean,
  ) => {
    const buf = new Uint8Array(64 * 1024)
    try {
      for (let n = await from.read(buf); n !== null; n = await from.read(buf)) {
        const chunk = buf.subarray(0, n)
        if (!state.ws && new TextDecoder().decode(chunk.subarray(0, 8)).startsWith('GET /ws')) {
          state.ws = true
        }
        if (state.open) continue
        for (let at = 0; at < n;) at += await to.write(chunk.subarray(at))
        // The handshake's answer passed: the socket is open, and from now on hears nothing.
        if (state.ws && fromComfy && /^HTTP\/1\.1 101/.test(new TextDecoder().decode(chunk))) {
          state.open = true
        }
      }
    } catch { /* closed */ }
    if (state.open) return
    try {
      to.close()
    } catch { /* already closed */ }
  }
  const accepting = (async () => {
    for await (const conn of listener) {
      const up = await Deno.connect({ hostname, port: Number(port) })
      conns.push(conn, up)
      const state = { ws: false, open: false }
      pipe(conn, up, state, false)
      pipe(up, conn, state, true)
    }
  })().catch(() => {})
  return {
    url: `http://127.0.0.1:${(listener.addr as Deno.NetAddr).port}`,
    close: async () => {
      listener.close()
      for (const c of conns) {
        try {
          c.close()
        } catch { /* already closed */ }
      }
      await accepting
    },
  }
}
