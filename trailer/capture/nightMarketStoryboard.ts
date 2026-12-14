/**
 * Makes the Night Market Storyboard for act 3's Storyboard-into-Camera beat (docs/research/trailer-making.md,
 * the owner, 2026-12-12): eight Frames of the market's last night from the Night Market Scenario,
 * the last the rooftop pair at dawn, the same picture as the one-Frame Storyboard 9ff5 (which the
 * montage's orbit starts from), so the Storyboard leads into the Camera edit and on to the montage.
 *
 * Through the running app's API, as a player would: started from the Scenario with seed 1 (9ff5's),
 * planned; at the review, the Look set to 9ff5's, the last Beat the rooftop and the one before it
 * the night's end (`BEATS`); the Frames
 * written; then Frame 8's sentences set to 9ff5's by hand, so its Image Prompt is 9ff5's word for
 * word (identities + sentences + style) and, on Krea 2 on the PC's ComfyUI with the same seed, its
 * picture too. Nothing is rendered: the take renders it on camera (`feature-storyboard-night`).
 *
 *   node capture/nightMarketStoryboard.ts plan            starts and plans it, prints the Beats
 *   node capture/nightMarketStoryboard.ts write <id>      the Look and Frame 8 set, the Frames written
 */
const API = `http://127.0.0.1:${process.env.SERVER_PORT ?? 8787}/api`
/** The rooftop pair, the one-Frame Storyboard the montage's orbit starts from. */
const PAIR = '20261206-100046-9ff5'
const FRAMES = 8
/**
 * Beats set at the review besides the last (2026-12-12): the plan's Frame 7 (Mr Ota's railway story)
 * made the night's end, so the story leads into the dawn on the rooftop.
 */
const BEATS: Record<number, { beat: string; shown: string[] }> = {
  6: { beat: "As dawn breaks, Kenji pulls down the stall's shutter for the last time while Yuki watches.", shown: ['Kenji', 'Yuki'] },
}

interface Frame {
  index: number
  beat: string
  shown: string[]
  image?: { body: string; prompt: string }
}
interface Session {
  id: string
  seed: number
  look?: { subjects: { name: string; identity: string }[]; style: string }
  frames: Frame[]
}

async function call(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const r = await fetch(`${API}/${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  })
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`)
  return r
}
const json = async <T>(path: string, method = 'GET', body?: unknown) => (await (await call(path, method, body)).json()) as T

/** Reads a work stream to its end, failing if it failed. */
async function follow(path: string): Promise<void> {
  const text = await (await call(path, 'POST', {})).text()
  for (const block of text.split('\n\n')) {
    const data = block.split('\n').find((l) => l.startsWith('data: '))
    if (!data) continue
    const event = JSON.parse(data.slice(6))
    if (event.type === 'failed') throw new Error(event.message)
    if (event.type === 'cancelled') throw new Error('cancelled')
  }
}

const printBeats = (s: Session) => s.frames.forEach((f) => console.log(`${f.index + 1}. [${f.shown.join(', ')}] ${f.beat}`))

async function plan() {
  const pair = await json<Session>(`sessions/${PAIR}`)
  const { id } = await json<Session>('sessions', 'POST', {
    kind: 'storyboard',
    scenarioId: 'night-market',
    frameCount: FRAMES,
    seed: pair.seed,
    sheets: false,
  })
  console.log(`Session ${id}`)
  await call(`sessions/${id}/image-model`, 'PUT', { imageModel: 'krea-2-lora', imageBackend: 'comfyui' })
  await follow(`sessions/${id}/plan`)
  printBeats(await json<Session>(`sessions/${id}`))
}

async function write(id: string) {
  const pair = await json<Session>(`sessions/${PAIR}`)
  const rooftop = pair.frames[0]
  await call(`sessions/${id}/look`, 'PUT', pair.look)
  await call(`sessions/${id}/frames/${FRAMES - 1}`, 'PUT', { beat: rooftop.beat, shown: rooftop.shown })
  for (const [i, b] of Object.entries(BEATS)) await call(`sessions/${id}/frames/${i}`, 'PUT', b)
  printBeats(await json<Session>(`sessions/${id}`))
  await follow(`sessions/${id}/write`)
  await call(`sessions/${id}/frames/${FRAMES - 1}`, 'PUT', { body: rooftop.image!.body, shown: rooftop.shown })
  const s = await json<Session>(`sessions/${id}`)
  const same = s.frames[FRAMES - 1].image?.prompt === rooftop.image!.prompt
  console.log(`Frame ${FRAMES}'s Image Prompt ${same ? 'is' : "isn't"} 9ff5's word for word; seed ${s.seed} (9ff5's ${pair.seed})`)
  if (!same) console.log(`  ours:   ${s.frames[FRAMES - 1].image?.prompt}\n  9ff5's: ${rooftop.image!.prompt}`)
}

const [step, id] = process.argv.slice(2)
if (step === 'plan') await plan()
else if (step === 'write' && id) await write(id)
else console.error('node capture/nightMarketStoryboard.ts plan | write <id>')
