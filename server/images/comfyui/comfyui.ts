import { join } from '@std/path'
import {
  type ImageGenerator,
  type OnPreview,
  requestSize,
  UPSCALED_EDGE,
} from '../imageGenerator.ts'
import { comfyBase, fillWorkflow, runWorkflow, type Workflow } from '../../comfyui/client.ts'
import { editPrompt } from '../editPrompt.ts'
import { modelPrompt } from '../modelPrompt.ts'
import { pngSize } from '../../png.ts'
import { findComfyEditor, findComfyModel, findComfyUpscaler } from './models.ts'
import { loadModelWorkflow } from './workflow.ts'
import { modelFiles, withUploads } from '../../comfyui/files.ts'

/**
 * A picture's size scaled to a 1024² pixel budget, each side a multiple of 32, as Qwen-Image 2.1
 * sizes a reference (mflux's `QwenImage21LatentCreator.dimensions`; ComfyUI's
 * `TextEncodeQwenImage21` at `resolution` 1024): its edits are worked at this size, as at the
 * picture's own they came out grainy on ComfyUI (docs/research/image-models.md).
 */
export function budgetSize({ width, height }: { width: number; height: number }) {
  const ratio = width / height
  const w = Math.sqrt(1024 * 1024 * ratio)
  const side = (n: number) => Math.max(32, Math.round(n / 32) * 32)
  return { fitWidth: side(w), fitHeight: side(w / ratio) }
}

/**
 * Pictures from a ComfyUI server (`comfyui/client.ts`): the model's workflow ends in
 * `SaveImageWebsocket` (which ships with ComfyUI), so the picture itself comes back over the
 * WebSocket and is saved into the Session's folder; ComfyUI writes no file.
 */
export function comfyuiImageGenerator(opts: {
  /** ComfyUI's address, its Backend's ('' for its usual one here). */
  address?: string
  /** How often a running job checks that ComfyUI still answers (`watchAlive`); shorter in tests. */
  checkEveryMs?: number
} = {}): ImageGenerator {
  const checkEveryMs = opts.checkEveryMs ?? 15_000
  const base = comfyBase(opts.address ?? '')
  const picture = async (
    base: string,
    workflow: Workflow,
    signal: AbortSignal,
    onProgress?: (step: number, total: number) => void,
    onPreview?: OnPreview,
  ) => {
    const { png } = await runWorkflow(base, workflow, signal, checkEveryMs, onProgress, onPreview)
    if (!png) throw new Error('ComfyUI finished without sending the picture')
    return png
  }
  return {
    async generate(req, signal, onProgress, _onDownload, onPreview) {
      const model = findComfyModel(req.settings.imageModel)
      if (!model) throw new Error(`ComfyUI has no Image Model "${req.settings.imageModel}" here`)
      const size = requestSize(req)

      const workflow = fillWorkflow(await loadModelWorkflow(model.id), {
        ...await modelFiles(base, model, signal),
        prompt: await modelPrompt(model.limitsOffPrompt, req.prompt),
        seed: req.seed,
        steps: req.settings.steps,
        ...(model.cfg === undefined ? {} : { cfg: model.cfg }),
        width: size.width,
        height: size.height,
      })
      const file = `${req.name}.png`
      await Deno.writeFile(
        join(req.dir, file),
        await picture(base, workflow, signal, onProgress, onPreview),
      )
      return file
    },

    /**
     * An edit (ADR 0021), with an Image Model's own files: the picture is the reference, and the
     * painted area, if any, the latent's noise mask, so only it is repainted, the picture pasted
     * back around it. With nothing painted, the whole picture is repainted.
     */
    async edit(req, signal, onProgress) {
      const editor = findComfyEditor(req.model)
      const model = editor && findComfyModel(editor.model)
      if (!editor || !model) throw new Error(`ComfyUI has no edit model "${req.model}" here`)
      const files = await modelFiles(base, editor.files ?? model, signal)
      const image = await Deno.readFile(join(req.dir, req.image))
      const size = pngSize(image)
      const mask = req.mask ? await Deno.readFile(join(req.dir, req.mask)) : undefined
      const references = await Promise.all(
        (req.references ?? []).map((r) => Deno.readFile(join(req.dir, r))),
      )
      const prompt = await editPrompt(editor.prompt, req.instruction, mask)
      const uploads = [image, ...references, ...(mask ? [mask] : [])]
      return withUploads(base, uploads, async ([image, ...rest]) => {
        const refs = rest.slice(0, references.length)
        const mask = rest[references.length]
        const workflow = fillWorkflow(await loadModelWorkflow(editor.workflow), {
          ...files,
          image: `${image} [temp]`,
          mask: mask ? `${mask} [temp]` : '',
          prompt,
          seed: req.seed,
          steps: editor.steps ?? model.defaultSteps,
          ...((editor.cfg ?? model.cfg) === undefined ? {} : { cfg: editor.cfg ?? model.cfg }),
          width: size.width,
          height: size.height,
          ...budgetSize(size),
        })
        if (!mask) {
          // What would have been pasted back is the picture: the decoded result, or for Qwen's
          // that scaled back to the picture's size.
          workflow.save.inputs.images = workflow.composite.inputs.source
          const dropped = ['mask', 'encode', 'masked', 'composite']
          for (const node of dropped) delete workflow[node]
          // And any optional input that took one of them (Ideogram's Snapback, its mask).
          for (const node of Object.values(workflow)) {
            for (const [name, value] of Object.entries(node.inputs)) {
              if (Array.isArray(value) && dropped.includes(value[0])) delete node.inputs[name]
            }
          }
          workflow.sampler.inputs.latent_image = ['conditioning', 2]
        }
        if (req.strength !== undefined) startFromPicture(workflow, req.strength)
        // Each reference as the next image after the picture: TextEncodeQwenImage21's
        // `images.image_2`…, as the sheet bench passed them (docs/bench/reference-sheets/2026-11-25/),
        // or Ideogram 4.6's ReferenceMultiLatent's `images.image1`…, which count from 0.
        refs.forEach((name, i) => {
          const taken = workflow.conditioning?.inputs ?? {}
          const input = 'images.image_1' in taken
            ? `images.image_${i + 2}`
            : req.model === 'ideogram-4.6-edit'
            ? `images.image${i + 1}`
            : undefined
          if (!input) throw new Error(`${req.model} on ComfyUI takes no reference pictures`)
          workflow[`reference${i + 2}`] = {
            class_type: 'LoadImage',
            inputs: { image: `${name} [temp]` },
          }
          workflow.conditioning.inputs[input] = [`reference${i + 2}`, 0]
        })
        const file = `${req.name}.png`
        await Deno.writeFile(join(req.dir, file), await picture(base, workflow, signal, onProgress))
        return file
      })
    },

    /** SeedVR2, built into ComfyUI. */
    async upscale(req, signal, onProgress) {
      const upscaler = findComfyUpscaler(req.model)
      if (!upscaler) throw new Error(`ComfyUI has no upscaler "${req.model}" here`)
      const files = await modelFiles(base, upscaler, signal)
      const image = await Deno.readFile(join(req.dir, req.image))
      return withUploads(base, [image], async ([image]) => {
        const workflow = fillWorkflow(await loadModelWorkflow('seedvr2'), {
          ...files,
          image: `${image} [temp]`,
          edge: UPSCALED_EDGE,
          seed: req.seed,
        })
        const file = `${req.name}.png`
        await Deno.writeFile(join(req.dir, file), await picture(base, workflow, signal, onProgress))
        return file
      })
    },
  }
}

/**
 * Starts an edit part-way from its picture: a KSampler by its denoise; a workflow on a fixed list of
 * steps (the Turbo's) without the first of them, as many as mflux leaves out for the same strength
 * (at least one).
 */
function startFromPicture(workflow: Workflow, strength: number) {
  if (workflow.sampler.class_type === 'KSampler') {
    workflow.sampler.inputs.denoise = strength
    return
  }
  const sigmas = workflow.sigmas?.inputs.sigmas
  if (strength >= 1 || typeof sigmas !== 'string') return
  const list = sigmas.split(',').map((s) => s.trim())
  const skipped = Math.max(1, Math.floor((list.length - 1) * (1 - strength)))
  workflow.sigmas.inputs.sigmas = list.slice(skipped).join(', ')
}
