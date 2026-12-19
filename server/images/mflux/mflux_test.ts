import { assertEquals, assertRejects } from '@std/assert'
import { fromFileUrl, join } from '@std/path'
import type { ImageRequest } from '../imageGenerator.ts'
import type { Float16 } from '../../../shared/settings.ts'
import { findMfluxModel, type MfluxModel } from './models.ts'
import {
  editArgs,
  failureReason,
  loraArgs,
  mfluxArgs,
  mfluxImageGenerator,
  parseProgress,
  upscaleArgs,
} from './mflux.ts'
import { DEFAULT_SETTINGS } from '../../settings.ts'
import { withTempDir } from '../../testing.ts'
import { setLimitsEnabled } from '../../limits.ts'

const request = (dir: string, extra: Partial<ImageRequest['settings']> = {}): ImageRequest => ({
  prompt: 'a studio',
  seed: 7,
  settings: { ...DEFAULT_SETTINGS, imageModel: 'fake', steps: 3, ...extra },
  dir,
  name: 'frame-0',
})

Deno.test("editArgs edits at the picture's size, quantized as Settings say, in low RAM, with its painted area and model", () => {
  const req = {
    model: 'qwen-image-2.1-edit' as const,
    image: 'frame-1.png',
    mask: 'mask-1.png',
    instruction: 'A hand reaching forward',
    seed: 7,
    quantize: 8 as const,
    dir: '/s',
    name: 'edit-1',
  }
  assertEquals(editArgs(req, { width: 1216, height: 832 }, '/s/edit-1.png'), [
    '--model',
    'mflux-community/qwen-image-2-1-mflux-bf16',
    '--base-model',
    'qwen-image-2.1',
    '--use-step-cache',
    '--image-paths',
    join('/s', 'frame-1.png'),
    '--mask-image',
    join('/s', 'mask-1.png'),
    '--prompt',
    'A hand reaching forward',
    '--seed',
    '7',
    '--width',
    '1216',
    '--height',
    '832',
    '--quantize',
    '8',
    '--low-ram',
    '--output',
    '/s/edit-1.png',
  ])
  // The whole picture, at a size rounded down to a multiple of 32.
  const whole = editArgs({ ...req, mask: undefined }, { width: 1000, height: 700 }, 'out.png')
  assertEquals(whole.includes('--mask-image'), false)
  assertEquals(whole.slice(whole.indexOf('--width'), whole.indexOf('--quantize')), [
    '--width',
    '992',
    '--height',
    '672',
  ])
  // Full precision, as Settings may ask: no `--quantize`.
  assertEquals(
    editArgs({ ...req, quantize: null }, { width: 1216, height: 832 }, 'o.png').includes(
      '--quantize',
    ),
    false,
  )
  // A face pass's: its reference after the picture, and part-way from it when told.
  const face = editArgs(
    { ...req, references: ['sheet-view2.png'], strength: 0.92 },
    { width: 1216, height: 832 },
    'o.png',
  )
  assertEquals(face.slice(face.indexOf('--image-paths'), face.indexOf('--mask-image')), [
    '--image-paths',
    join('/s', 'frame-1.png'),
    join('/s', 'sheet-view2.png'),
  ])
  assertEquals(face.slice(face.indexOf('--strength'), face.indexOf('--strength') + 2), [
    '--strength',
    '0.92',
  ])
  // Turbo from its own mflux-community copy, without the step cache, as its 8 steps skip nothing.
  const turbo = editArgs(
    { ...req, model: 'qwen-image-2.1-turbo-edit' },
    { width: 1216, height: 832 },
    'o.png',
  )
  assertEquals(turbo.includes('--use-step-cache'), false)
  assertEquals(
    turbo.slice(0, 5),
    [
      '--model',
      'mflux-community/qwen-image-2-1-turbo-mflux-bf16',
      '--base-model',
      'qwen-image-2.1-turbo',
      '--image-paths',
    ],
  )
  // FIBO 2.0's edits take the mask as `--mask-path`, from the same copies as its renders.
  const fibo = editArgs({ ...req, model: 'fibo-2.0-edit-turbo' }, { width: 1216, height: 832 }, 'o')
  assertEquals(fibo.slice(0, 8), [
    '--model',
    'mflux-community/fibo-2-0-edit-turbo-mflux-bf16',
    '--base-model',
    'fibo2-edit-turbo',
    '--image-paths',
    join('/s', 'frame-1.png'),
    '--mask-path',
    join('/s', 'mask-1.png'),
  ])
  // FLUX.3 takes no mask, only its prompt, which says where to paint.
  const flux3 = editArgs(
    { ...req, model: 'flux3-klein-edit' },
    { width: 1216, height: 832 },
    'o',
    'In <ref_image_0>, repaint <obj_1>: …',
  )
  assertEquals(flux3.includes(join('/s', 'mask-1.png')), false)
  assertEquals(flux3[flux3.indexOf('--prompt') + 1], 'In <ref_image_0>, repaint <obj_1>: …')
})

Deno.test('editArgs runs Ideogram 4.6 without its snapback when an area is painted, and never quantizes it', () => {
  const req = {
    model: 'ideogram-4.6-edit' as const,
    image: 'frame-1.png',
    mask: 'mask-1.png',
    references: ['view.png'],
    strength: 1,
    instruction: 'a green coat',
    seed: 5,
    quantize: 8 as const,
    dir: '/s',
    name: 'edit-1',
  }
  const size = { width: 1216, height: 832 }
  const painted = editArgs(req, size, 'o.png')
  assertEquals(painted.slice(0, 8), [
    '--model',
    'OsaurusAI/Ideogram-4.6-dev-mflux-8bit',
    '--base-model',
    'ideogram-4.6-dev',
    '--image-paths',
    join('/s', 'frame-1.png'),
    join('/s', 'view.png'),
    '--no-snapback',
  ])
  assertEquals(painted.includes(join('/s', 'mask-1.png')), false)
  assertEquals([painted.includes('--quantize'), painted.includes('--strength')], [false, false])
  assertEquals(
    editArgs({ ...req, mask: undefined }, size, 'o.png').includes('--no-snapback'),
    false,
  )
})

Deno.test('mfluxArgs builds the command line from settings', () => {
  const klein = findMfluxModel('flux2-klein-4b')!
  assertEquals(
    mfluxArgs(klein, request('/d', { size: 'square', quantize: 8, float16: 'on' }), '/d/x.png'),
    [
      '--model',
      'mflux-community/flux2-klein-4b-mflux-bf16',
      '--base-model',
      'flux2-klein-4b',
      '--prompt',
      'a studio',
      '--seed',
      '7',
      '--steps',
      '3',
      '--width',
      '1024',
      '--height',
      '1024',
      '--quantize',
      '8',
      '--compute-precision',
      'float16',
      '--low-ram',
      '--output',
      '/d/x.png',
    ],
  )
})

Deno.test('mfluxArgs computes in float16 when Settings ask, or Automatic on M1 to M3, and the model takes it', () => {
  const float16 = (id: string, setting: Float16, chip: number | null = null) =>
    mfluxArgs(findMfluxModel(id)!, request('/d', { float16: setting }), 'o.png', chip)
      .includes('--compute-precision')
  assertEquals(float16('qwen-image-2.1', 'on', 5), true)
  assertEquals(float16('qwen-image-2.1', 'off', 1), false)
  assertEquals(float16('qwen-image-2.1', 'auto', 1), true)
  assertEquals(float16('qwen-image-2.1', 'auto', 3), true)
  assertEquals(float16('qwen-image-2.1', 'auto', 4), false)
  assertEquals(float16('qwen-image-2.1', 'auto', 5), false)
  assertEquals(float16('qwen-image-2.1', 'auto', null), false)
  assertEquals(float16('krea-2', 'on'), false)
})

Deno.test('mfluxArgs adds the step cache only for models that take it', () => {
  const qwen = mfluxArgs(
    findMfluxModel('qwen-image-2.1')!,
    request('/d', { stepCache: 0.4 }),
    'o.png',
  )
  assertEquals(
    qwen.slice(qwen.indexOf('--step-cache-ratio'), qwen.indexOf('--step-cache-ratio') + 2),
    [
      '--step-cache-ratio',
      '0.4',
    ],
  )
  const off = mfluxArgs(
    findMfluxModel('qwen-image-2.1')!,
    request('/d', { stepCache: null }),
    'o.png',
  )
  assertEquals(off.includes('--step-cache-ratio'), false)
  const klein = mfluxArgs(
    findMfluxModel('flux2-klein-4b')!,
    request('/d', { stepCache: 0.4 }),
    'o.png',
  )
  assertEquals(klein.includes('--step-cache-ratio'), false)
})

Deno.test("mfluxArgs renders Viggle's turbo at its 6 steps, with its scheduler and LoRA", () => {
  const turbo = findMfluxModel('qwen-image-2.1-viggle')!
  const args = mfluxArgs(turbo, request('/d', { steps: 25, stepCache: 0.4 }), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/qwen-image-2-1-mflux-bf16',
    '--base-model',
    'qwen-image-2.1',
  ])
  assertEquals(args.filter((a) => a === '--steps').length, 1)
  assertEquals(args[args.indexOf('--steps') + 1], '6')
  assertEquals(args[args.indexOf('--scheduler') + 1], 'viggle_turbo')
  assertEquals(args[args.indexOf('--lora') + 1], turbo.lora!.path)
  assertEquals(args.includes('--step-cache-ratio'), false)
})

Deno.test("mfluxArgs picks a preset model's preset by the steps, else its default", () => {
  const fibo = findMfluxModel('fibo-2.0')!
  const preset = (steps: number) => {
    const args = mfluxArgs(fibo, request('/d', { steps }), 'o.png')
    return [args[args.indexOf('--steps') + 1], args.includes('--cfg-end')]
  }
  assertEquals(preset(50), ['50', false])
  assertEquals(preset(30), ['30', true])
  assertEquals(preset(12), ['50', false])
})

Deno.test('mfluxArgs runs Ideogram 4.6 from its 8-bit copy, never quantized again', () => {
  const model = findMfluxModel('ideogram-4.6')!
  const args = mfluxArgs(model, request('/d', { steps: 12, quantize: 8 }), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'OsaurusAI/Ideogram-4.6-dev-mflux-8bit',
    '--base-model',
    'ideogram-4.6-dev',
  ])
  assertEquals(args[args.indexOf('--steps') + 1], '12')
  assertEquals([args.includes('--quantize'), args.includes('--guidance')], [false, false])
})

Deno.test("mfluxArgs passes a model's own arguments", () => {
  const args = mfluxArgs(findMfluxModel('ming-image')!, request('/d', { quantize: 8 }), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/ming-image-0-1-mflux-q8',
    '--base-model',
    'ming-image-design',
  ])
  assertEquals(args.includes('--flatten-alpha'), true)
  assertEquals(args.includes('--quantize'), false)
})

Deno.test('mfluxArgs runs MOSS-Image from the community copy, at real guidance', () => {
  const args = mfluxArgs(findMfluxModel('moss-image')!, request('/d'), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/moss-image-sft-mflux-bf16',
    '--base-model',
    'moss-image-sft',
  ])
  assertEquals(args.slice(args.indexOf('--guidance'), args.indexOf('--guidance') + 2), [
    '--guidance',
    '3',
  ])
  assertEquals(args.includes('--compute-precision'), false)
  const q8 = mfluxArgs(findMfluxModel('moss-image')!, request('/d', { quantize: 8 }), 'o.png')
  assertEquals(q8.slice(q8.indexOf('--quantize'), q8.indexOf('--quantize') + 2), [
    '--quantize',
    '8',
  ])
})

Deno.test('mfluxArgs runs MOSS-Image Turbo at 4 steps and guidance 1, with its LoRA, whatever Settings say', () => {
  const args = mfluxArgs(findMfluxModel('moss-image-turbo')!, request('/d', { steps: 25 }), 'o.png')
  const after = (flag: string) => args[args.indexOf(flag) + 1]
  assertEquals(after('--model'), 'mflux-community/moss-image-sft-mflux-bf16')
  assertEquals(after('--steps'), '4')
  assertEquals(after('--guidance'), '1')
  assertEquals(
    after('--lora'),
    'lvladikov/MOSS-SFT-Distill-4step-LoRA:moss_sft_4step_rank_64_lora.safetensors',
  )
})

Deno.test('mfluxArgs runs FIBO 2.0 Dev from a prose prompt, at its steps and guidance', () => {
  const fibo = findMfluxModel('fibo-2.0')!
  const after = (args: string[], flag: string, n = 1) =>
    args.slice(args.indexOf(flag) + 1, args.indexOf(flag) + 1 + n)
  const full = mfluxArgs(fibo, request('/d', { steps: 50 }), 'o.png')
  assertEquals(full.slice(0, 4), [
    '--model',
    'mflux-community/fibo-2-0-dev-mflux-bf16',
    '--base-model',
    'fibo2',
  ])
  assertEquals(after(full, '--steps'), ['50'])
  assertEquals(full.includes('--cfg-end'), false)
  assertEquals(after(full, '--guidance'), ['5'])
  assertEquals(full.includes('--expand-prompt'), false)
  // The faster preset ends guidance early; any other count renders at the default.
  const fast = mfluxArgs(fibo, request('/d', { steps: 30 }), 'o.png')
  assertEquals([after(fast, '--steps'), after(fast, '--cfg-end')], [['30'], ['0.6']])
  const other = mfluxArgs(fibo, request('/d', { steps: 12 }), 'o.png')
  assertEquals([after(other, '--steps'), other.includes('--cfg-end')], [['50'], false])
  // Quoted lines pass straight through.
  const quoted = mfluxArgs(fibo, { ...request('/d'), prompt: 'says "Yo!"' }, 'o.png')
  assertEquals(after(quoted, '--prompt'), ['says "Yo!"'])
})

Deno.test('mfluxArgs runs FIBO 2.0 Turbo as the edit-turbo checkpoint, at 4 steps, without guidance', () => {
  const turbo = findMfluxModel('fibo-2.0-turbo')!
  const args = mfluxArgs(turbo, request('/d', { steps: 25 }), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/fibo-2-0-edit-turbo-mflux-bf16',
    '--base-model',
    'fibo2-edit-turbo',
  ])
  assertEquals(args.slice(args.indexOf('--steps'), args.indexOf('--steps') + 2), ['--steps', '4'])
  assertEquals(args.includes('--guidance'), false)
  assertEquals(args.includes('--expand-prompt'), false)
})

Deno.test('failureReason says what to do when a gated download is refused', () => {
  const gated = failureReason(
    'Fetching 12 files\nHTTPError: 401 Client Error: Unauthorized for url',
  )
  assertEquals(gated.startsWith('HTTPError: 401 Client Error'), true)
  assertEquals(gated.includes('hf auth login'), true)
  assertEquals(failureReason('ValueError: bad size'), 'ValueError: bad size')
})

Deno.test('mfluxArgs uses the small size presets', () => {
  const args = mfluxArgs(
    findMfluxModel('flux2-klein-4b')!,
    request('/d', { size: 'square-small' }),
    'o.png',
  )
  assertEquals(args.slice(args.indexOf('--width'), args.indexOf('--width') + 4), [
    '--width',
    '512',
    '--height',
    '512',
  ])
})

Deno.test('mfluxArgs passes the base model and skips quantize for pre-quantized weights', () => {
  const args = mfluxArgs(findMfluxModel('z-image-turbo')!, request('/d', { quantize: 4 }), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/z-image-turbo-mflux-q4',
    '--base-model',
    'z-image-turbo',
  ])
  assertEquals(args.includes('--quantize'), false)
})

Deno.test('mfluxArgs runs Z-Image base with guidance, unlike Turbo', () => {
  const args = mfluxArgs(findMfluxModel('z-image')!, request('/d'), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/z-image-base-mflux-q8',
    '--base-model',
    'z-image',
  ])
  assertEquals(args.slice(args.indexOf('--guidance'), args.indexOf('--guidance') + 2), [
    '--guidance',
    '4',
  ])
})

Deno.test('parseProgress reads the latest step from a tqdm bar', () => {
  assertEquals(
    parseProgress('\r 33%|███| 1/3 [00:04<00:08, 4.0s/it]\r 67%|███| 2/3 [00:08<00:04, 4.0s/it]'),
    { step: 2, total: 3 },
  )
  assertEquals(parseProgress('Loading model...'), undefined)
})

/** Writes an executable stand-in for an mflux command and returns a model using it. */
async function fakeMflux(dir: string, script: string): Promise<MfluxModel> {
  const command = join(dir, 'fake-mflux')
  await Deno.writeTextFile(command, `#!/bin/sh\n${script}\n`)
  await Deno.chmod(command, 0o755)
  return { id: 'fake', label: 'Fake', command, model: 'fake', defaultSteps: 3 }
}

/** The stand-in is a shell script, so these run where mflux does (macOS) and on Linux. */
const unix = { ignore: Deno.build.os === 'windows' }

/** Shell snippet that finds the value after --output. */
const OUTPUT = 'out=""; while [ $# -gt 0 ]; do [ "$1" = "--output" ] && out="$2"; shift; done'

Deno.test(
  'mfluxImageGenerator runs the command and reports progress, after any download',
  unix,
  () =>
    withTempDir(async (dir) => {
      // A model's first use downloads it: mflux shows a "Fetching N files" bar first.
      const model = await fakeMflux(
        dir,
        `${OUTPUT}
printf '\\rFetching 16 files:   6%%| 1/16 [00:00<00:04]' >&2
printf '\\rFetching 16 files: 100%%| 16/16 [00:09<00:00]' >&2
printf '\\r 33%%| 1/3 [00:01]' >&2
printf '\\r 67%%| 2/3 [00:02]' >&2
printf '\\r100%%| 3/3 [00:03]' >&2
echo png > "$out"`,
      )
      const progress: string[] = []
      const file = await mfluxImageGenerator({ models: [model] }).generate(
        request(dir),
        new AbortController().signal,
        (step, total) => progress.push(`${step}/${total}`),
        () => progress.push('download'),
      )
      assertEquals(file, 'frame-0.png')
      assertEquals(await Deno.readTextFile(join(dir, file)), 'png\n')
      assertEquals(progress, ['download', 'download', '1/3', '2/3', '3/3'])
    }),
)

Deno.test(
  'mfluxImageGenerator gives Anima Aesthetic its safety tags while the Limits are off',
  unix,
  () =>
    withTempDir(async (dir) => {
      // The stand-in writes the prompt it's given as the picture.
      const fake = await fakeMflux(
        dir,
        'out=""; p=""; while [ $# -gt 0 ]; do [ "$1" = "--output" ] && out="$2"; ' +
          '[ "$1" = "--prompt" ] && p="$2"; shift; done; printf %s "$p" > "$out"',
      )
      const anima = { ...fake, limitsOffPrompt: 'anima-limits-off' }
      const generator = mfluxImageGenerator({ models: [anima] })
      const prompt = async () => {
        const file = await generator.generate(request(dir), new AbortController().signal)
        return Deno.readTextFile(join(dir, file))
      }
      assertEquals(await prompt(), 'a studio')
      setLimitsEnabled(false)
      try {
        assertEquals(await prompt(), 'nsfw, explicit, a studio')
      } finally {
        setLimitsEnabled(true)
      }
    }),
)

Deno.test(
  'mfluxImageGenerator surfaces the error line when mflux fails',
  unix,
  () =>
    withTempDir(async (dir) => {
      const model = await fakeMflux(
        dir,
        `echo 'Loading...' >&2; echo 'OSError: We have no connection and you are offline' >&2; exit 1`,
      )
      await assertRejects(
        () =>
          mfluxImageGenerator({ models: [model] }).generate(
            request(dir),
            new AbortController().signal,
          ),
        Error,
        'Fake failed: OSError: We have no connection and you are offline',
      )
    }),
)

Deno.test(
  'mfluxImageGenerator fails when no image was written',
  unix,
  () =>
    withTempDir(async (dir) => {
      const model = await fakeMflux(dir, 'exit 0')
      await assertRejects(
        () =>
          mfluxImageGenerator({ models: [model] }).generate(
            request(dir),
            new AbortController().signal,
          ),
        Error,
        'without writing an image',
      )
    }),
)

Deno.test('mfluxImageGenerator kills mflux on abort', unix, () =>
  withTempDir(async (dir) => {
    const model = await fakeMflux(dir, `printf '\\r 1/9 [00:01]' >&2; exec sleep 30`)
    const controller = new AbortController()
    const started = performance.now()
    const run = mfluxImageGenerator({ models: [model] }).generate(
      request(dir),
      controller.signal,
      () => controller.abort(new Error('Cancelled by player')),
    )
    await assertRejects(() => run, Error, 'Cancelled by player')
    assertEquals(performance.now() - started < 5000, true)
  }))

Deno.test(
  'mfluxImageGenerator kills an mflux that puts off SIGTERM, as 0.25 does mid-step',
  unix,
  () =>
    withTempDir(async (dir) => {
      // An ignored signal stays ignored through `exec`, so a SIGTERM would leave it sleeping.
      const model = await fakeMflux(
        dir,
        `trap '' TERM; printf '\\r 1/9 [00:01]' >&2; exec sleep 30`,
      )
      const controller = new AbortController()
      const started = performance.now()
      const run = mfluxImageGenerator({ models: [model] }).generate(
        request(dir),
        controller.signal,
        () => controller.abort(new Error('Cancelled by player')),
      )
      await assertRejects(() => run, Error, 'Cancelled by player')
      assertEquals(performance.now() - started < 5000, true)
    }),
)

Deno.test('mfluxImageGenerator rejects an unknown Image Model', async () => {
  await assertRejects(
    () =>
      mfluxImageGenerator({ models: [] }).generate(
        request('/tmp', { imageModel: 'nope' }),
        new AbortController().signal,
      ),
    Error,
    'Unknown Image Model',
  )
})

Deno.test('upscaleArgs upscales the shortest edge to 2048 with the chosen SeedVR2 model', () => {
  assertEquals(
    upscaleArgs(
      { model: 'seedvr2-7b', image: 'frame-0-1a2b3c4d.png', seed: 7, dir: '/d', name: 'x' },
      '/d/x.png',
    ),
    [
      '--model',
      'seedvr2-7b',
      '--image-path',
      join('/d', 'frame-0-1a2b3c4d.png'),
      '--resolution',
      '2048',
      '--seed',
      '7',
      '--low-ram',
      '--output',
      '/d/x.png',
    ],
  )
})

Deno.test('mfluxArgs runs FLUX.2 Klein 4B and 9B from the saved copies', () => {
  for (const size of ['4b', '9b']) {
    const args = mfluxArgs(
      findMfluxModel(`flux2-klein-${size}`)!,
      request('/d', { steps: 4 }),
      'o.png',
    )
    assertEquals(args.slice(0, 4), [
      '--model',
      `mflux-community/flux2-klein-${size}-mflux-bf16`,
      '--base-model',
      `flux2-klein-${size}`,
    ])
  }
})

Deno.test('mfluxArgs runs ERNIE-Image Turbo, Boogu Image Turbo and Anima Turbo from the saved copies', () => {
  for (const id of ['ernie-image-turbo', 'boogu-image-turbo', 'anima-turbo']) {
    const args = mfluxArgs(findMfluxModel(id)!, request('/d'), 'o.png')
    assertEquals(args.slice(0, 4), [
      '--model',
      `mflux-community/${id}-mflux-bf16`,
      '--base-model',
      id,
    ])
  }
})

Deno.test('mfluxArgs runs Iris-3B Turbo at its own 4 steps, and its base at any, from the saved copies', () => {
  const args = mfluxArgs(findMfluxModel('iris-3b-turbo')!, request('/d'), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/iris-3b-turbo-mflux-bf16',
    '--base-model',
    'iris-3b',
  ])
  assertEquals(args.includes('--steps'), false)
  // The base from its own copy, at the steps Settings give.
  const base = mfluxArgs(findMfluxModel('iris-3b')!, request('/d'), 'o.png')
  assertEquals(base.slice(0, 4), [
    '--model',
    'mflux-community/iris-3b-mflux-bf16',
    '--base-model',
    'iris-3b-base',
  ])
  assertEquals(base.slice(base.indexOf('--steps'), base.indexOf('--steps') + 2), ['--steps', '3'])
})

Deno.test('mfluxArgs runs Anima Aesthetic from its saved 8-bit copy, never quantizing it again', () => {
  const args = mfluxArgs(
    findMfluxModel('anima-aesthetic')!,
    request('/d', { quantize: 8 }),
    'o.png',
  )
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/anima-aesthetic-mflux-q8',
    '--base-model',
    'anima-aesthetic',
  ])
  assertEquals(args.includes('--quantize'), false)
})

Deno.test('mfluxArgs runs Krea 2, and Krea 2 + LoRA, from the saved copy', () => {
  for (const id of ['krea-2', 'krea-2-lora']) {
    const args = mfluxArgs(findMfluxModel(id)!, request('/d', { steps: 8 }), 'o.png')
    assertEquals(args.slice(0, 4), [
      '--model',
      'mflux-community/krea-2-turbo-mflux-bf16',
      '--base-model',
      'krea-2',
    ])
  }
})

Deno.test('mfluxArgs runs Qwen-Image 2.1 from the saved copy', () => {
  const args = mfluxArgs(findMfluxModel('qwen-image-2.1')!, request('/d'), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/qwen-image-2-1-mflux-bf16',
    '--base-model',
    'qwen-image-2.1',
  ])
})

Deno.test('mfluxArgs runs FLUX.3 Klein and Qwen-Image 2.1 Turbo by their mflux names', () => {
  const flux3 = mfluxArgs(findMfluxModel('flux3-klein')!, request('/d', { steps: 16 }), 'o.png')
  assertEquals(flux3.slice(0, 4), [
    '--model',
    'mflux-community/flux-3-image-klein-mflux-bf16',
    '--base-model',
    'flux3-image-klein',
  ])
  const turbo = findMfluxModel('qwen-image-2.1-turbo')!
  assertEquals(turbo.command, 'mflux-generate-qwen-2.1')
  const args = mfluxArgs(turbo, request('/d', { steps: 8, stepCache: 0.4 }), 'o.png')
  assertEquals(args.slice(0, 4), [
    '--model',
    'mflux-community/qwen-image-2-1-turbo-mflux-bf16',
    '--base-model',
    'qwen-image-2.1-turbo',
  ])
  assertEquals(args.includes('--step-cache-ratio'), false)
})

Deno.test('loraArgs resolves a ./ path from the repo root, and passes the rest as they are', () => {
  const root = fromFileUrl(new URL('../../../', import.meta.url))
  assertEquals(loraArgs({ path: './models/test.safetensors', scale: 0.7 }), [
    '--lora',
    join(root, 'models/test.safetensors'),
    '0.7',
  ])
  assertEquals(loraArgs({ path: '/abs/x.safetensors' }), ['--lora', '/abs/x.safetensors'])
  assertEquals(loraArgs({ path: 'org/repo:x.safetensors' }), ['--lora', 'org/repo:x.safetensors'])
})
