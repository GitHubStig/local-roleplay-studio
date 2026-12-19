/**
 * Ideogram 4.6 on the Mac (mflux 0.25.0) beside the PC (ComfyUI), with the app's own arguments:
 *
 *   deno run -A docs/bench/ideogram-4.6/run.ts pc <address> [scene…]
 *   deno run -A docs/bench/ideogram-4.6/run.ts mac <bf16 | q8 | q8-hf> [scene…]
 *
 * `q8` is mflux's conversion as it loads, `q8-hf` OsaurusAI's 8-bit copy. SEED=<n> is the seed (42),
 * and RUN=<text> ends the picture's name, for a repeat or another seed.
 *
 * With PROMPTS=<file>, a JSON list of `{ key, prompt }` instead, at 1216×832, into `out/styles/`.
 *
 * The public bench tavern's three scenes (as `mflux-0.25`'s), at SEED. Pictures, logs and
 * `results.jsonl` go to `out/`, which isn't committed.
 */
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mfluxArgs } from '../../../server/images/mflux/mflux.ts'
import type { MfluxModel } from '../../../server/images/mflux/models.ts'
import { comfyuiImageGenerator } from '../../../server/images/comfyui/comfyui.ts'
import { DEFAULT_SETTINGS } from '../../../server/settings.ts'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const PROMPTS = Deno.env.get('PROMPTS')
const OUT = join(HERE, PROMPTS ? 'out/styles' : 'out')
const SEED = Number(Deno.env.get('SEED') ?? 42)
/** As it would go in `server/images/mflux/models.ts`. */
const MODEL: MfluxModel = {
  id: 'ideogram-4.6',
  label: 'Ideogram 4.6',
  command: 'mflux-generate-ideogram4.6',
  model: 'ideogram-4.6-dev',
  defaultSteps: 12,
}
const COPY: MfluxModel = {
  ...MODEL,
  model: 'OsaurusAI/Ideogram-4.6-dev-mflux-8bit',
  baseModel: 'ideogram-4.6-dev',
}
const prompts = JSON.parse(
  await Deno.readTextFile(join(HERE, '../art-tags/prompts/gemma4-31b.json')),
) as { style: string; index: number; prompt: string }[]
const SCENES: Record<string, { prompt: string; size: { width: number; height: number } }> = {
  sign: {
    prompt:
      'A wooden tavern sign hanging from an iron bracket over a narrow harbour street at night, hand-painted with the words "THE DROWNED LANTERN" in worn gold letters. Rain falls hard, and the wet cobbles below reflect the amber light of a single oil lamp beside the door. A low-angle view, the sign large in the frame. Dark browns, deep blues and warm amber. A moody, cinematic oil painting with heavy, visible brushstrokes and chiaroscuro lighting.',
    size: { width: 832, height: 1216 },
  },
  two: {
    prompt:
      'Kael is a 42-year-old man, lean and rigid, with weathered tanned skin marked by old scars, short unkempt brown hair, and a scarred, angular face with tired, piercing eyes; Elara is a slender young woman with pale skin flushed by the cold, dark hair pulled back neatly, and sharp, intelligent features with calculating eyes. Kael sits behind the wooden bar clutching a letter, while Elara stands near the entrance, shaking water from her heavy cloak. Kael looks down at the letter with a weary expression, while Elara looks toward the bar with a sharp, observant gaze. A third-person view, medium shot, capturing the tension between the two figures. Kael wears a stained linen shirt and a heavy leather apron; Elara is draped in a sodden, dark wool cloak and a fine traveling dress. The tavern interior features a warped wooden bar, cracked mugs, and a grimy window with rain lashing against it. The scene is illuminated by flickering amber oil lamps on the walls, creating deep, heavy shadows. The palette is dominated by dark browns, warm ambers, and moody, shadowed tones. A moody, cinematic oil painting with heavy, visible brushstrokes and chiaroscuro lighting.',
    size: { width: 1216, height: 832 },
  },
  window: {
    prompt: prompts.find((p) => p.style === 'prose' && p.index === 6)!.prompt,
    size: { width: 832, height: 1216 },
  },
}

if (PROMPTS) {
  for (const scene of Object.keys(SCENES)) delete SCENES[scene]
  const given: { key: string; prompt: string }[] = JSON.parse(await Deno.readTextFile(PROMPTS))
  for (const { key, prompt } of given) SCENES[key] = { prompt, size: { width: 1216, height: 832 } }
}

const [where, which, ...only] = Deno.args
await Deno.mkdir(OUT, { recursive: true })
const note = async (row: Record<string, unknown>) => {
  const line = JSON.stringify({ ...row, seed: SEED, at: new Date().toISOString() })
  console.log(line)
  await Deno.writeTextFile(join(OUT, 'results.jsonl'), line + '\n', { append: true })
}
const since = (t: number) => Math.round((performance.now() - t) / 100) / 10

for (const scene of only.length ? only : Object.keys(SCENES)) {
  const { prompt, size } = SCENES[scene]
  const settings = {
    ...DEFAULT_SETTINGS,
    imageModel: MODEL.id,
    steps: MODEL.defaultSteps,
    quantize: which === 'q8' ? 8 as const : null,
  }
  const name = where === 'pc' ? `${scene}-pc${Deno.env.get('RUN') ?? ''}` : `${scene}-mac-${which}${Deno.env.get('RUN') ?? ''}`
  const req = { prompt, size, seed: SEED, settings, dir: OUT, name }
  const started = performance.now()
  if (where === 'pc') {
    const signal = new AbortController().signal
    await comfyuiImageGenerator({ address: which }).generate(req, signal)
    await note({ name, ok: true, seconds: since(started) })
    continue
  }
  const out = await new Deno.Command('/usr/bin/time', {
    args: ['-l', MODEL.command, ...mfluxArgs(which === 'q8-hf' ? COPY : MODEL, req, join(OUT, `${name}.png`))],
    stdout: 'piped',
    stderr: 'piped',
  }).output()
  const seconds = since(started)
  const log = new TextDecoder().decode(out.stdout) + new TextDecoder().decode(out.stderr)
  await Deno.writeTextFile(join(OUT, `${name}.log`), log)
  await note({
    name,
    ok: out.success,
    seconds,
    mlxPeak: /Peak MLX memory:?\s*([\d.]+ ?GB)/i.exec(log)?.[1],
    footprintGB: Math.round(Number(/(\d+)\s+peak memory footprint/.exec(log)?.[1]) / 1e7) / 100,
  })
}
