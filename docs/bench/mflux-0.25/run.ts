/**
 * The app's mflux commands, timed, to compare one mflux release with the next: the arguments are
 * the app's own (`mfluxArgs`, `editArgs`, `upscaleArgs`), run by whichever mflux is on the PATH.
 *
 *   deno run -A docs/bench/mflux-0.25/run.ts setup            the inputs, once, for both releases
 *   deno run -A docs/bench/mflux-0.25/run.ts <label> [case…]  each case: a warm-up, then two runs
 *   deno run -A docs/bench/mflux-0.25/run.ts <label> cancel   how long Cancel takes mid-render
 *   deno run -A docs/bench/mflux-0.25/run.ts <label> moss     MOSS-Image: steps and guidance, two seeds
 *   deno run -A docs/bench/mflux-0.25/run.ts <label> smoke    the other cached models, once, not timed
 *   deno run -A docs/bench/mflux-0.25/run.ts <label> fibo     FIBO 2.0 Dev, a full render and edit, once
 *   deno run -A docs/bench/mflux-0.25/run.ts <label> faces    the app's face pass, once, with Turbo Edit
 *
 * Pictures, logs and `results.jsonl` go to `out/<label>/`. `out/inputs/mask.png` (the face, white)
 * and `out/inputs/view.png` (the sheet's third view) are cut by hand after `setup`.
 */
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { editArgs, mfluxArgs, mfluxImageGenerator, upscaleArgs } from '../../../server/images/mflux/mflux.ts'
import { findMfluxModel } from '../../../server/images/mflux/models.ts'
import { twoPasses } from '../../../server/faces/facePass.ts'
import { headFinder } from '../../../server/heads/heads.ts'
import { mfluxAskPicture } from '../../../server/heads/mflux.ts'
import type { SessionStore } from '../../../server/session.ts'
import type { Session, SheetPicture } from '../../../shared/session.ts'
import { DEFAULT_SETTINGS } from '../../../server/settings.ts'
import type { EditModel } from '../../../shared/images.ts'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const INPUTS = join(HERE, 'out/inputs')
const prompts = JSON.parse(
  await Deno.readTextFile(join(HERE, '../art-tags/prompts/gemma4-31b.json')),
) as { style: string; index: number; prompt: string }[]
/** Kael at the tavern's window: one person, the public bench Scenario's. */
const PROMPT = prompts.find((p) => p.style === 'prose' && p.index === 6)!.prompt
const SHEET =
  'A character reference sheet: the same man three times side by side on a plain grey background, head and shoulders, from the front, at a three-quarter turn, and in profile. Kael, a 42-year-old man with a lean, rigid build, weathered tanned skin marked by old scars, short unkempt brown hair, and a scarred, angular face with tired, piercing eyes. An oil painting with visible brushstrokes.'
const SEED = 42
const SIZE = { width: 832, height: 1216 }

const request = (id: string, dir: string, size = SIZE, prompt = PROMPT) => {
  const model = findMfluxModel(id)!
  const settings = { ...DEFAULT_SETTINGS, imageModel: id, steps: model.defaultSteps }
  return { model, req: { prompt, seed: SEED, settings, dir, name: id, size } }
}

interface Case {
  name: string
  command: string
  args: (output: string) => string[]
}
const render = (id: string): Case => ({
  name: id,
  command: findMfluxModel(id)!.command,
  args: (output) => {
    const { model, req } = request(id, INPUTS)
    return mfluxArgs(model, req, output)
  },
})
const edit = (name: string, model: EditModel, instruction: string, face?: number): Case => ({
  name,
  command: 'mflux-generate-qwen-2.1-edit',
  args: (output) =>
    editArgs(
      {
        model,
        image: 'picture.png',
        instruction,
        ...(face !== undefined && { mask: 'mask.png', references: ['view.png'], strength: face }),
        seed: SEED,
        quantize: DEFAULT_SETTINGS.editQuantize,
        dir: INPUTS,
        name,
      },
      SIZE,
      output,
    ),
})
const WHOLE = 'Make his coat dark green. Keep everything else the same.'
const FACE =
  "Repaint the man's face in image 1 as the same man's in image 2, keeping his expression, the angle of his head and the light."
const upscale = (name: string, model: string): Case => ({
  name,
  command: 'mflux-upscale-seedvr2',
  args: (output) =>
    upscaleArgs({ model, image: 'picture.png', seed: SEED, dir: INPUTS, name: '' }, output),
})
const CASES: Case[] = [
  render('qwen-image-2.1'),
  render('qwen-image-2.1-turbo'),
  render('qwen-image-2.1-viggle'),
  edit('edit-whole', 'qwen-image-2.1-edit', WHOLE),
  edit('edit-face', 'qwen-image-2.1-edit', FACE, 0.96),
  edit('turbo-edit-whole', 'qwen-image-2.1-turbo-edit', WHOLE),
  edit('turbo-edit-face', 'qwen-image-2.1-turbo-edit', FACE, 0.875),
  upscale('upscale-7b', 'seedvr2-7b'),
  upscale('upscale-3b', 'seedvr2-3b'),
]

const sh = async (command: string, args: string[]) =>
  new TextDecoder().decode((await new Deno.Command(command, { args }).output()).stdout).trim()

/** Runs one command, saves its log beside its picture, and adds a line to `results.jsonl`. */
async function timed(dir: string, name: string, run: number, command: string, args: string[]) {
  const file = join(dir, `${name}-${run}`)
  const started = performance.now()
  const out = await new Deno.Command('/usr/bin/time', {
    args: ['-l', command, ...args],
    stdout: 'piped',
    stderr: 'piped',
  }).output()
  const seconds = (performance.now() - started) / 1000
  const log = new TextDecoder().decode(out.stdout) + new TextDecoder().decode(out.stderr)
  await Deno.writeTextFile(`${file}.log`, log)
  const row = {
    name,
    run,
    ok: out.success,
    seconds: Math.round(seconds * 10) / 10,
    mlxPeak: /Peak MLX memory:?\s*([\d.]+ ?GB)/i.exec(log)?.[1],
    footprintGB: Math.round(Number(/(\d+)\s+peak memory footprint/.exec(log)?.[1]) / 1e7) / 100,
    swap: /used = (\S+)/.exec(await sh('sysctl', ['vm.swapusage']))?.[1],
    at: new Date().toISOString(),
  }
  console.log(JSON.stringify(row))
  await Deno.writeTextFile(join(dir, 'results.jsonl'), JSON.stringify(row) + '\n', { append: true })
  return row
}

const [label, ...only] = Deno.args
if (label === 'setup') {
  await Deno.mkdir(INPUTS, { recursive: true })
  const generator = mfluxImageGenerator()
  const signal = new AbortController().signal
  const picture = request('qwen-image-2.1', INPUTS).req
  await generator.generate({ ...picture, name: 'picture' }, signal)
  const sheet = request('qwen-image-2.1-turbo', INPUTS, { width: 1536, height: 640 }, SHEET).req
  await generator.generate({ ...sheet, name: 'sheet' }, signal)
} else if (only[0] === 'cancel') {
  const dir = join(HERE, 'out', label)
  await Deno.mkdir(dir, { recursive: true })
  for (const id of ['qwen-image-2.1', 'fibo-2.0', 'fibo-2.0']) {
    const stop = new AbortController()
    let at = 0
    let last = 0
    let step = 0
    try {
      await mfluxImageGenerator().generate(
        { ...request(id, dir).req, name: 'cancelled' },
        stop.signal,
        (n) => {
          const now = performance.now()
          // Part-way into the fourth step: mflux 0.25 looks for a stop between steps, so one sent
          // just as a step ends is answered at once, and says nothing about the rest.
          if (n === 3 && !step) {
            step = now - last
            setTimeout(() => {
              at = performance.now()
              stop.abort()
            }, step * 0.4)
          }
          last = now
        },
      )
    } catch { /* cancelled */ }
    const seconds = (performance.now() - at) / 1000
    const left = await sh('pgrep', ['-f', 'mflux-generate.*cancelled.png'])
    const row = { name: `cancel-${id}`, seconds, step: step / 1000, left: left !== '' }
    console.log(JSON.stringify(row))
    await Deno.writeTextFile(join(dir, 'cancel.jsonl'), JSON.stringify(row) + '\n', { append: true })
  }
} else if (only[0] === 'smoke') {
  const dir = join(HERE, 'out', label, 'smoke')
  await Deno.mkdir(dir, { recursive: true })
  await Deno.copyFile(join(INPUTS, 'picture.png'), join(dir, 'picture.png'))
  const generator = mfluxImageGenerator()
  const signal = new AbortController().signal
  const tryIt = async (name: string, work: () => Promise<string>) => {
    try {
      console.log(`${name}: ok, ${await work()}`)
    } catch (e) {
      console.log(`${name}: FAILED, ${e instanceof Error ? e.message : e}`)
    }
  }
  const ids = [
    'flux3-klein',
    'krea-2-lora',
    'fibo-2.0-turbo',
    'iris-3b-turbo',
    'iris-3b',
    'anima-turbo',
    'anima-aesthetic',
    'ming-image',
  ]
  for (const id of ids) await tryIt(id, () => generator.generate(request(id, dir).req, signal))
  for (const model of ['flux3-klein-edit', 'fibo-2.0-edit-turbo'] as const) {
    await tryIt(model, () =>
      generator.edit({
        model,
        image: 'picture.png',
        instruction: 'A man in a dark green leather coat.',
        seed: SEED,
        quantize: DEFAULT_SETTINGS.editQuantize,
        dir,
        name: model,
      }, signal))
  }
} else if (only[0] === 'faces') {
  // `faces/` holds `picture.png`, `sheet.png`, and the sheet's views, `view1.png` to `view3.png`,
  // each with its mirror image, `view1-mirrored.png`…
  const dir = join(HERE, 'out', label, 'faces')
  const editModel = 'qwen-image-2.1-turbo-edit'
  const views = [1, 2, 3].map((n) => `view${n}.png`)
  const made = {
    file: 'sheet.png',
    views,
    mirrored: views.map((v) => v.replace('.png', '-mirrored.png')),
    imageModel: '',
    createdAt: '',
  } as unknown as SheetPicture
  const way = twoPasses({
    store: { dir: () => dir } as unknown as SessionStore,
    imageGenerator: mfluxImageGenerator(),
    heads: headFinder(mfluxAskPicture({ editModel: () => Promise.resolve(editModel) })),
    settings: () => Promise.resolve({ ...DEFAULT_SETTINGS, faceEditModel: editModel }),
    backendOf: () => Promise.resolve({ id: 'here', kind: 'here', address: '' }),
  })
  const started = performance.now()
  const done = await way.repaint(
    {
      session: { id: 'bench' } as Session,
      index: 0,
      file: 'picture.png',
      seed: SEED,
      sheets: [{
        subject: 'Kael',
        identity:
          'a 42-year-old man with a lean, rigid build, weathered tanned skin marked by old scars, short unkempt brown hair, and a scarred, angular face with tired, piercing eyes',
        made,
      }],
      expression: 'Kael has his eyes closed and a tight, clenched jaw.',
    },
    () => {},
    new AbortController().signal,
  )
  const seconds = Math.round((performance.now() - started) / 100) / 10
  console.log(JSON.stringify({ name: 'faces', seconds, done }))
  Deno.exit(0)
} else if (only[0] === 'fibo') {
  const dir = join(HERE, 'out', label)
  await Deno.mkdir(dir, { recursive: true })
  const dev = render('fibo-2.0')
  await timed(dir, dev.name, 1, dev.command, dev.args(join(dir, `${dev.name}-1.png`)))
  const coat = edit('fibo-edit-whole', 'fibo-2.0-dev-edit', 'A man in a dark green leather coat.')
  const output = join(dir, `${coat.name}-1.png`)
  await timed(dir, coat.name, 1, 'mflux-generate-fibo2-edit', coat.args(output))
} else if (only[0] === 'moss') {
  const dir = join(HERE, 'out', label)
  await Deno.mkdir(dir, { recursive: true })
  const { model, req } = request('moss-image', dir)
  for (const seed of [42, 7]) {
    for (const [steps, cfg] of [[50, 3], [25, 2.5]]) {
      const name = `moss-${steps}-${cfg}-seed${seed}`
      const args = mfluxArgs(
        { ...model, cfg },
        { ...req, seed, settings: { ...req.settings, steps } },
        join(dir, `${name}-1.png`),
      )
      const row = await timed(dir, name, 1, model.command, args)
      // A black picture packs to a few KB: 0.24.0's fault, so nothing more to learn.
      const size = row.ok ? (await Deno.stat(join(dir, `${name}-1.png`))).size : 0
      if (size < 200_000) throw new Error(`${name}: failed or black (${size} bytes)`)
    }
  }
} else {
  const dir = join(HERE, 'out', label)
  await Deno.mkdir(dir, { recursive: true })
  for (const c of CASES.filter((c) => !only.length || only.includes(c.name))) {
    for (const run of [0, 1, 2]) {
      await timed(dir, c.name, run, c.command, c.args(join(dir, `${c.name}-${run}.png`)))
    }
  }
}
