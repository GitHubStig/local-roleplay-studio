import { fromFileUrl, join } from '@std/path'
import { track } from '../../children.ts'
import type { EditModelOn } from '../editModels.ts'
import {
  type EditRequest,
  type ImageGenerator,
  type ImageRequest,
  type OnProgress,
  requestSize,
  UPSCALED_EDGE,
  type UpscaleRequest,
} from '../imageGenerator.ts'
import { pngSize } from '../../png.ts'
import { editPrompt } from '../editPrompt.ts'
import { modelPrompt } from '../modelPrompt.ts'
import { pasteBack } from '../pasteBack.ts'
import { float16On } from './chip.ts'
import { findMfluxModel, type Lora, MFLUX_MODELS, type MfluxModel } from './models.ts'

/** `--lora` for a LoRA, its `./` or `../` path resolved from the repo's root. */
export function loraArgs(lora: Lora): string[] {
  const path = /^\.\.?\//.test(lora.path)
    ? fromFileUrl(new URL(lora.path, new URL('../../../', import.meta.url)))
    : lora.path
  return ['--lora', path, ...(lora.scale === undefined ? [] : [String(lora.scale)])]
}

/**
 * The mflux command line for one image, at its steps (or its preset for them), with the model's
 * step cache and float16 as Settings ask (`chip` is this Mac's, for float16's Automatic). Always `--low-ram`: it holds a part of the model only while it's used, so the peak
 * is a quarter of what it is without it, in the same time (docs/research/mflux-upgrade-log.md). A Quantize setting
 * converts the weights as they load.
 */
export function mfluxArgs(
  model: MfluxModel,
  req: ImageRequest,
  output: string,
  chip?: number | null,
): string[] {
  const { settings } = req
  const size = requestSize(req)
  const quantize = settings.quantize && !model.preQuantized
  const presets = model.stepPresets
  const preset = presets &&
    (presets.find((p) => p.steps === settings.steps) ??
      presets.find((p) => p.steps === model.defaultSteps)!)
  const stepCache = model.stepCache ? settings.stepCache : null
  return [
    '--model',
    model.model,
    ...(model.baseModel ? ['--base-model', model.baseModel] : []),
    '--prompt',
    req.prompt,
    '--seed',
    String(req.seed),
    ...(preset ? preset.args : ['--steps', String(settings.steps)]),
    ...(stepCache ? ['--step-cache-ratio', String(stepCache)] : []),
    '--width',
    String(size.width),
    '--height',
    String(size.height),
    ...(quantize ? ['--quantize', String(settings.quantize)] : []),
    ...(model.float16 && float16On(settings.float16, chip)
      ? ['--compute-precision', 'float16']
      : []),
    ...(model.cfg === undefined ? [] : ['--guidance', String(model.cfg)]),
    ...(model.lora ? loraArgs(model.lora) : []),
    ...(model.args ?? []),
    '--low-ram',
    '--output',
    output,
  ]
}

/** The SeedVR2 upscaler command; the model (7B or 3B) comes from Settings. */
const UPSCALER = { label: 'SeedVR2 upscaler', command: 'mflux-upscale-seedvr2' }

/**
 * The mflux command line for upscaling one image. `--low-ram` here costs time (SeedVR2 7B, 1024 px
 * to 2048: 57 s against 45–47 s) for a peak near half (20 GB against 36 GB; docs/research/image-models.md).
 */
export function upscaleArgs(req: UpscaleRequest, output: string): string[] {
  return [
    '--model',
    req.model,
    '--image-path',
    join(req.dir, req.image),
    '--resolution',
    String(UPSCALED_EDGE),
    '--seed',
    String(req.seed),
    '--low-ram',
    '--output',
    output,
  ]
}

/**
 * The command for each edit model mflux runs (ADR 0021), the model it loads (mflux-community's
 * copies, the same as generation's) and how it's given the painted area. Each edits at mflux's own
 * steps for it: 8 for Qwen's Turbo, 50 at guidance 5 for FIBO 2.0 Dev, 4 for its Edit Turbo, 16 for
 * FLUX.3 Klein, as on ComfyUI. FIBO and FLUX.3 change the picture outside the mask too, so their
 * edits are pasted back through it; FLUX.3 takes no mask, only boxes in its prompt.
 * Ideogram 4.6 takes none either, and edits the whole picture, at 12 steps.
 */
const EDITORS: Record<EditModelOn<'mflux'>, Editor> = {
  'qwen-image-2.1-edit': {
    label: 'Qwen-Image 2.1 Edit',
    command: 'mflux-generate-qwen-2.1-edit',
    model: [
      '--model',
      'mflux-community/qwen-image-2-1-mflux-bf16',
      '--base-model',
      'qwen-image-2.1',
    ],
    // Skips transformer blocks on steps much like the one before: the face pass's edit in about
    // half the time (~210 s to ~110 s a face on an M5 Pro), the face the same but for fine lines
    // on one seed of three (docs/bench/reference-sheets/2026-11-26/cache/). Not for the Turbo's 8
    // steps, under the 10 where it skips anything.
    args: ['--use-step-cache'],
    mask: '--mask-image',
  },
  'qwen-image-2.1-turbo-edit': {
    label: 'Qwen-Image 2.1 Turbo Edit',
    command: 'mflux-generate-qwen-2.1-edit',
    model: [
      '--model',
      'mflux-community/qwen-image-2-1-turbo-mflux-bf16',
      '--base-model',
      'qwen-image-2.1-turbo',
    ],
    mask: '--mask-image',
  },
  'fibo-2.0-dev-edit': {
    label: 'FIBO 2.0 Dev Edit',
    command: 'mflux-generate-fibo2-edit',
    model: ['--model', 'mflux-community/fibo-2-0-dev-mflux-bf16', '--base-model', 'fibo2'],
    mask: '--mask-path',
    pasteBack: true,
  },
  'fibo-2.0-edit-turbo': {
    label: 'FIBO 2.0 Edit Turbo',
    command: 'mflux-generate-fibo2-edit',
    model: [
      '--model',
      'mflux-community/fibo-2-0-edit-turbo-mflux-bf16',
      '--base-model',
      'fibo2-edit-turbo',
    ],
    mask: '--mask-path',
    pasteBack: true,
  },
  'flux3-klein-edit': {
    label: 'FLUX.3 Klein Edit',
    command: 'mflux-generate-flux3-edit',
    model: [
      '--model',
      'mflux-community/flux-3-image-klein-mflux-bf16',
      '--base-model',
      'flux3-image-klein',
    ],
    prompt: 'flux3-edit',
    pasteBack: true,
  },
  'ideogram-4.6-edit': {
    label: 'Ideogram 4.6 Edit',
    command: 'mflux-generate-ideogram4.6-edit',
    model: [
      '--model',
      'OsaurusAI/Ideogram-4.6-dev-mflux-8bit',
      '--base-model',
      'ideogram-4.6-dev',
    ],
    preQuantized: true,
    // Its snapback puts back what the edit didn't change, and a change in a dark area with it, so a
    // painted edit goes without, keeping all of the area, and the app pastes the rest back.
    maskArgs: ['--no-snapback'],
    pasteBack: true,
  },
}
interface Editor {
  label: string
  command: string
  model: string[]
  /** Options of its own, after the model's. */
  args?: string[]
  /** Options of its own when an area is painted. */
  maskArgs?: string[]
  /** Weights already quantized, so `--quantize` must not be passed. */
  preQuantized?: boolean
  /** The option its mask goes in; none if it takes none. */
  mask?: '--mask-image' | '--mask-path'
  /** Its prompt, told where to paint (`editPrompt`); none for the instruction as typed. */
  prompt?: string
  /** Changes the picture outside the mask, so it's pasted back through it (`pasteBack`). */
  pasteBack?: boolean
}

/**
 * The mflux command line for one edit, at the picture's own size (rounded down to a multiple of 32,
 * which every size preset already is), quantized as Settings ask (8-bit by default: a 15.1 GB peak
 * against 39 GB for the full weights, the edit looking the same; docs/research/image-models.md,
 * "Qwen-Image 2.1 Edit"). Always `--low-ram`.
 */
export function editArgs(
  req: EditRequest,
  size: { width: number; height: number },
  output: string,
  prompt = req.instruction,
): string[] {
  const fit = (n: number) => String(Math.max(32, n - (n % 32)))
  const editor = EDITORS[req.model as EditModelOn<'mflux'>]
  return [
    ...(editor?.model ?? []),
    ...(editor?.args ?? []),
    '--image-paths',
    join(req.dir, req.image),
    ...(req.references ?? []).map((r) => join(req.dir, r)),
    ...(req.mask && editor?.mask ? [editor.mask, join(req.dir, req.mask)] : []),
    ...(req.mask ? editor?.maskArgs ?? [] : []),
    '--prompt',
    prompt,
    '--seed',
    String(req.seed),
    '--width',
    fit(size.width),
    '--height',
    fit(size.height),
    ...(req.strength !== undefined && req.strength < 1 ? ['--strength', String(req.strength)] : []),
    ...(req.quantize && !editor?.preQuantized ? ['--quantize', String(req.quantize)] : []),
    '--low-ram',
    '--output',
    output,
  ]
}

/** Pulls the latest `step/total` from mflux's progress bar output, if any. */
export function parseProgress(text: string): { step: number; total: number } | undefined {
  const matches = [...text.matchAll(/(\d+)\/(\d+) \[/g)]
  const last = matches.at(-1)
  return last ? { step: Number(last[1]), total: Number(last[2]) } : undefined
}

/** The most useful line of mflux's stderr for an error message. */
function lastMeaningfulLine(stderr: string): string {
  const lines = stderr.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean)
  return lines.findLast((l) => /error|exception|not found|offline/i.test(l)) ?? lines.at(-1) ??
    'no output'
}

/**
 * Why mflux failed, for the player. A gated model the account hasn't accepted, or with
 * no Hugging Face sign-in here, fails with a bare 401 or 403, so that's spelled out.
 */
export function failureReason(stderr: string): string {
  const line = lastMeaningfulLine(stderr)
  return /\b40[13]\b|GatedRepo/.test(stderr)
    ? `${line}. If the model is gated, accept its terms on its Hugging Face page, then sign in here with \`hf auth login\``
    : line
}

/**
 * Runs one mflux command to completion, reporting its progress; throws if it fails. A model that
 * isn't downloaded yet is downloaded from Hugging Face first: mflux shows that as a "Fetching N
 * files" bar, which is reported as `onDownload`, not as steps.
 */
async function runCommand(
  command: string,
  args: string[],
  label: string,
  signal: AbortSignal,
  onProgress?: OnProgress,
  onDownload?: () => void,
): Promise<void> {
  const child = new Deno.Command(command, {
    args,
    stdout: 'null',
    stderr: 'piped',
  }).spawn()
  // Since 0.25, mflux finishes its step before it stops for a SIGTERM (up to 8 s on FIBO 2.0 Dev),
  // holding its memory meanwhile. A cancelled picture is thrown away, so it's killed outright.
  track(child, 'SIGKILL')
  const kill = () => {
    try {
      child.kill('SIGKILL')
    } catch {
      // Already exited.
    }
  }
  signal.addEventListener('abort', kill, { once: true })
  if (signal.aborted) kill()

  let stderr = ''
  let status: Deno.CommandStatus
  try {
    for await (const chunk of child.stderr.pipeThrough(new TextDecoderStream())) {
      stderr = (stderr + chunk).slice(-8000)
      for (const line of chunk.split(/[\r\n]+/)) {
        if (/Fetching \d+ files/.test(line)) onDownload?.()
        else {
          const progress = parseProgress(line)
          if (progress) onProgress?.(progress.step, progress.total)
        }
      }
    }
    status = await child.status
  } finally {
    signal.removeEventListener('abort', kill)
  }
  signal.throwIfAborted()
  if (!status.success) throw new Error(`${label} failed: ${failureReason(stderr)}`)
}

async function mustExist(dir: string, file: string, label: string): Promise<void> {
  try {
    await Deno.stat(join(dir, file))
  } catch {
    throw new Error(`${label} finished without writing an image`)
  }
}

export interface MfluxOptions {
  models?: readonly MfluxModel[]
}

/** Renders images by running the `mflux-generate-*` CLI once per image. */
export function mfluxImageGenerator(opts: MfluxOptions = {}): ImageGenerator {
  const models = opts.models ?? MFLUX_MODELS
  return {
    async upscale(req, signal, onProgress, onDownload) {
      signal.throwIfAborted()
      const file = `${req.name}.png`
      const args = upscaleArgs(req, join(req.dir, file))
      await runCommand(UPSCALER.command, args, UPSCALER.label, signal, onProgress, onDownload)
      await mustExist(req.dir, file, UPSCALER.label)
      return file
    },
    async edit(req, signal, onProgress, onDownload) {
      signal.throwIfAborted()
      const editor = EDITORS[req.model as EditModelOn<'mflux'>]
      if (!editor) throw new Error(`mflux doesn't run the edit model "${req.model}"`)
      const picture = await Deno.readFile(join(req.dir, req.image))
      const size = pngSize(picture)
      const mask = req.mask ? await Deno.readFile(join(req.dir, req.mask)) : undefined
      const prompt = await editPrompt(editor.prompt, req.instruction, mask)
      const file = `${req.name}.png`
      const args = editArgs(req, size, join(req.dir, file), prompt)
      await runCommand(editor.command, args, editor.label, signal, onProgress, onDownload)
      await mustExist(req.dir, file, editor.label)
      // Pasted back, unless mflux had to make it smaller (a size not a multiple of 32).
      if (editor.pasteBack && mask) {
        const edit = await Deno.readFile(join(req.dir, file))
        const edited = pngSize(edit)
        if (edited.width === size.width && edited.height === size.height) {
          await Deno.writeFile(join(req.dir, file), await pasteBack(picture, edit, mask))
        }
      }
      return file
    },
    async generate(req, signal, onProgress, onDownload) {
      signal.throwIfAborted()
      const model = models.find((m) => m.id === req.settings.imageModel) ??
        findMfluxModel(req.settings.imageModel)
      if (!model) throw new Error(`Unknown Image Model "${req.settings.imageModel}"`)

      const prompt = await modelPrompt(model.limitsOffPrompt, req.prompt)
      const file = `${req.name}.png`
      await runCommand(
        model.command,
        mfluxArgs(model, { ...req, prompt }, join(req.dir, file)),
        model.label,
        signal,
        onProgress,
        onDownload,
      )
      await mustExist(req.dir, file, model.label)
      return file
    },
  }
}
