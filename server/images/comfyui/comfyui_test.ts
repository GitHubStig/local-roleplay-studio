import { assertEquals, assertRejects, assertThrows } from '@std/assert'
import { join } from '@std/path'
import { DEFAULT_SETTINGS } from '../../settings.ts'
import type { Settings } from '../../../shared/settings.ts'
import { paintedMask, pngHeader, testPng, withTempDir } from '../../testing.ts'
import type { EditRequest } from '../imageGenerator.ts'
import { fillWorkflow } from '../../comfyui/client.ts'
import { fakeComfyUI as fakeServer } from '../../comfyui/testing.ts'
import { budgetSize, comfyuiImageGenerator } from './comfyui.ts'
import { COMFYUI_EDITORS, COMFYUI_MODELS, COMFYUI_UPSCALERS, findComfyModel } from './models.ts'
import { loadModelWorkflow } from './workflow.ts'
import { pickFiles } from '../../comfyui/files.ts'
import { setLimitsEnabled } from '../../limits.ts'

const MAC_FILES: Record<string, string[]> = {
  diffusion_models: [
    'krea2_turbo_fp8_scaled.safetensors',
    'qwen_image_2.1_int8_convrot.safetensors',
  ],
  text_encoders: ['qwen3vl_4b_fp8_scaled.safetensors', 'qwen3vl_8b_int8_convrot.safetensors'],
  vae: ['qwen_image_vae.safetensors', 'qwen_image_2.1_vae_bf16.safetensors'],
}

/**
 * The Windows PC's other installed models: Qwen-Image 2.1 and its Turbo, FLUX.2 Klein 4B,
 * FLUX.3 Klein, Ming-Image, MOSS-Image, Z-Image Turbo, Krea 2 with its LoRA, and Ideogram 4.6.
 */
const PC_FILES: Record<string, string[]> = {
  diffusion_models: [
    'flux-2-klein-4b.safetensors',
    'flux3_image_klein_sd_int8_convrot.safetensors',
    'ideogram_4.6_int8_convrot.safetensors',
    'krea2_turbo_int8_convrot.safetensors',
    'ming_image_0.1_design_int8_convrot.safetensors',
    'ming_image_0.2_design_int8_convrot.safetensors',
    'moss_image_sft_int8_convrot.safetensors',
    'qwen_image_2.1_int8_convrot.safetensors',
    'qwen_image_2.1_turbo_int8_convrot.safetensors',
    'z_image_turbo_int8_convrot.safetensors',
  ],
  loras: [
    'Krea2_TextFusion_Refusal_Reduction.safetensors',
    'moss_sft_4step_rank_64_lora_comfyui.safetensors',
  ],
  text_encoders: [
    'ming_image_0.1_ling_mini_2.0_w4a8.safetensors',
    'ming_image_0.2_ling_mini_2.0_w4a8.safetensors',
    'qwen3.5_9b_w4a8_gptq.safetensors',
    'qwen3vl_4b_int8_convrot.safetensors',
    'qwen3vl_8b_int8_convrot.safetensors',
    'qwen_3_4b.safetensors',
  ],
  vae: [
    'ae.safetensors',
    'flux2-vae.safetensors',
    'flux2-vae_small.safetensors',
    'ming_image_vae_bf16.safetensors',
    'qwen_image_2.1_vae_bf16.safetensors',
    'qwen_image_vae.safetensors',
  ],
}

/** The PC's files, with FIBO 2.0's and Anima's, so every model has its own. */
const ALL_FILES: Record<string, string[]> = {
  ...PC_FILES,
  diffusion_models: [
    ...PC_FILES.diffusion_models,
    'anima-aesthetic-v1.1.safetensors',
    'anima-turbo-v1.1.safetensors',
    'fibo2_dev_int8_convrot.safetensors',
    'fibo2_edit_turbo_int8_convrot.safetensors',
  ],
  text_encoders: [...PC_FILES.text_encoders, 'qwen_3_06b_base.safetensors'],
  vae: [...PC_FILES.vae, 'flux2-vae_fibo2.safetensors'],
}

/** A stand-in ComfyUI with the Mac's model files, unless told others. */
const fakeComfyUI = (opts: Parameters<typeof fakeServer>[0] = {}) =>
  fakeServer({ files: MAC_FILES, ...opts })

const settings = (extra: Partial<Settings> = {}): Settings => ({
  ...DEFAULT_SETTINGS,
  imageModel: 'qwen-image-2.1',
  steps: 25,
  size: 'square',
  ...extra,
})

Deno.test('A ComfyUI render fills the workflow with the installed files, follows its steps and saves the picture', () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ steps: 3 })
    try {
      const steps: [number, number][] = []
      const file = await comfyuiImageGenerator({ address: comfy.url }).generate(
        {
          prompt: 'Kael at the bar.',
          seed: 7,
          settings: settings(),
          dir,
          name: 'frame-0-abc',
        },
        new AbortController().signal,
        (step, total) => steps.push([step, total]),
      )
      assertEquals(file, 'frame-0-abc.png')
      assertEquals(await Deno.readFile(join(dir, file)), new Uint8Array([137, 80, 78, 71]))
      assertEquals(steps, [[1, 3], [2, 3], [3, 3]])
      const [workflow] = comfy.queued as Record<string, { inputs: Record<string, unknown> }>[]
      assertEquals(workflow.unet.inputs.unet_name, 'qwen_image_2.1_int8_convrot.safetensors')
      assertEquals(workflow.clip.inputs.clip_name, 'qwen3vl_8b_int8_convrot.safetensors')
      assertEquals(workflow.vae.inputs.vae_name, 'qwen_image_2.1_vae_bf16.safetensors')
      assertEquals(workflow.text.inputs.prompt, 'Kael at the bar.')
      assertEquals(
        [workflow.sampler.inputs.seed, workflow.sampler.inputs.steps, workflow.sampler.inputs.cfg],
        [7, 25, 1],
      )
      assertEquals([workflow.latent.inputs.width, workflow.latent.inputs.height], [1024, 1024])
      // ComfyUI keeps nothing: the prompt leaves its history once ComfyUI has written it there
      // (deleted any sooner, it stays), and its models are unloaded, as an mflux process frees its
      // memory when it ends.
      await comfy.whenPosted('/free')
      assertEquals(comfy.posted, [
        { path: '(in history)', body: null },
        { path: '/history', body: { delete: ['p1'] } },
        { path: '/free', body: { unload_models: true, free_memory: true } },
      ])
    } finally {
      await comfy.close()
    }
  }))

type Nodes = Record<string, { class_type: string; inputs: Record<string, unknown> }>

/** An edit of a 100×50 stand-in image against a fake ComfyUI model inventory. */
async function comfyEdit(
  dir: string,
  model: EditRequest['model'],
  mask?: Uint8Array<ArrayBuffer>,
  more: Partial<EditRequest> = {},
) {
  const comfy = fakeComfyUI({ files: ALL_FILES })
  try {
    // Padded past the 100 bytes that tell a real upload from its blanked stub.
    const frame = new Uint8Array(500)
    frame.set(pngHeader(100, 50))
    await Deno.writeFile(join(dir, 'frame.png'), frame)
    if (mask) await Deno.writeFile(join(dir, 'mask.png'), mask)
    const file = await comfyuiImageGenerator({ address: comfy.url }).edit(
      {
        model,
        image: 'frame.png',
        ...(mask && { mask: 'mask.png' }),
        instruction: 'An open hand.',
        seed: 7,
        dir,
        name: 'edit-0-test',
        ...more,
      },
      new AbortController().signal,
    )
    assertEquals(await Deno.readFile(join(dir, file)), new Uint8Array([137, 80, 78, 71]))
    await comfy.whenPosted('/free')
    return { file, workflow: comfy.queued[0] as Nodes, uploads: comfy.uploads }
  } finally {
    await comfy.close()
  }
}

Deno.test('A ComfyUI edit repaints only the painted area, on the Image Model’s own files, and blanks its uploads', () =>
  withTempDir(async (dir) => {
    const { file, workflow: w, uploads } = await comfyEdit(
      dir,
      'qwen-image-2.1-edit',
      await paintedMask(100, 50, [10, 10, 30, 30]),
    )
    assertEquals(file, 'edit-0-test.png')
    assertEquals(
      [w.unet.inputs.unet_name, w.clip.inputs.clip_name, w.vae.inputs.vae_name],
      [
        'qwen_image_2.1_int8_convrot.safetensors',
        'qwen3vl_8b_int8_convrot.safetensors',
        'qwen_image_2.1_vae_bf16.safetensors',
      ],
    )
    // The picture is the reference; the instruction goes as typed; steps are the model's.
    assertEquals(w.image.inputs.image, `${uploads[0].name} [temp]`)
    assertEquals(w.conditioning.inputs.prompt, 'An open hand.')
    assertEquals([w.sampler.inputs.seed, w.sampler.inputs.steps], [7, 25])
    // The painted area is the latent's noise mask, and the picture is pasted back around it.
    assertEquals(w.mask.inputs.image, `${uploads[1].name} [temp]`)
    assertEquals(w.sampler.inputs.latent_image, ['masked', 0])
    // On the reference's own latent at a 1024² budget: at the picture's own size, Qwen's edits
    // came out grainy (docs/research/image-models.md). The result is scaled back to the picture's
    // size, then pasted.
    assertEquals(w.conditioning.inputs.resolution, 1024)
    assertEquals([w.fit.inputs.width, w.fit.inputs.height], [1440, 736])
    assertEquals(w.conditioning.inputs['images.image_1'], ['fit', 0])
    assertEquals(w.encode.inputs.pixels, ['fit', 0])
    assertEquals(w.masked.inputs, { samples: ['encode', 0], mask: ['mask', 0] })
    assertEquals([w.back.inputs.width, w.back.inputs.height], [100, 50])
    assertEquals(w.composite.inputs.source, ['back', 0])
    assertEquals(w.save.inputs.images, ['composite', 0])
    // Both uploads are written over with a blank once it's done (together, so in either order).
    assertEquals(uploads.map((u) => u.bytes < 100), [false, false, true, true])
    assertEquals(
      uploads.slice(2).map((u) => u.name).sort(),
      uploads.slice(0, 2).map((u) => u.name).sort(),
    )
  }))

Deno.test("A face pass's edit takes its reference as image 2, and starts part-way when told", () =>
  withTempDir(async (dir) => {
    const view = new Uint8Array(500)
    view.set(pngHeader(40, 50))
    await Deno.writeFile(join(dir, 'sheet-view2.png'), view)
    const { workflow: w, uploads } = await comfyEdit(
      dir,
      'qwen-image-2.1-edit',
      await paintedMask(100, 50, [10, 10, 30, 30]),
      { references: ['sheet-view2.png'], strength: 0.92 },
    )
    // The picture, then the reference, then the painted area.
    assertEquals(w.reference2.inputs.image, `${uploads[1].name} [temp]`)
    assertEquals(w.conditioning.inputs['images.image_2'], ['reference2', 0])
    assertEquals(w.mask.inputs.image, `${uploads[2].name} [temp]`)
    assertEquals(w.sampler.inputs.denoise, 0.92)
  }))

Deno.test('FIBO 2.0 Dev renders prose prompts with its native encoder and sampling defaults', () =>
  withTempDir(async (dir) => {
    const model = findComfyModel('fibo-2.0')!
    assertEquals([model.defaultSteps, model.cfg], [50, 5])
    assertEquals(findComfyModel('fibo-2.0-edit-turbo'), undefined)
    const comfy = fakeComfyUI({ files: ALL_FILES })
    try {
      await comfyuiImageGenerator({ address: comfy.url }).generate(
        {
          prompt: 'A painted wooden tankard on a tavern table.',
          seed: 7,
          settings: settings({ imageModel: 'fibo-2.0', steps: 50 }),
          dir,
          name: 'fibo',
        },
        new AbortController().signal,
      )
      const [workflow] = comfy.queued as Nodes[]
      assertEquals(workflow.unet.inputs.unet_name, 'fibo2_dev_int8_convrot.safetensors')
      assertEquals(workflow.clip.inputs, {
        clip_name: 'qwen3vl_4b_int8_convrot.safetensors',
        type: 'fibo2',
        device: 'default',
      })
      assertEquals(workflow.vae.inputs.vae_name, 'flux2-vae_fibo2.safetensors')
      assertEquals(workflow.conditioning.inputs, {
        clip: ['clip', 0],
        prompt: 'A painted wooden tankard on a tavern table.',
        negative_prompt: '',
        width: 1024,
        height: 1024,
        batch_size: 1,
      })
      assertEquals(
        [
          workflow.sampler.inputs.seed,
          workflow.sampler.inputs.steps,
          workflow.sampler.inputs.cfg,
          workflow.sampler.inputs.latent_image,
        ],
        [7, 50, 5, ['conditioning', 2]],
      )
    } finally {
      await comfy.close()
    }
  }))

Deno.test('FIBO 2.0 edit models use the reference, painted noise mask and preserve unpainted pixels', () =>
  withTempDir(async (dir) => {
    for (
      const [model, unet, steps, cfg] of [
        ['fibo-2.0-dev-edit', 'fibo2_dev_int8_convrot.safetensors', 50, 5],
        ['fibo-2.0-edit-turbo', 'fibo2_edit_turbo_int8_convrot.safetensors', 4, 1],
      ] as const
    ) {
      const { workflow: w, uploads } = await comfyEdit(
        dir,
        model,
        await paintedMask(100, 50, [10, 10, 30, 30]),
      )
      assertEquals(w.unet.inputs.unet_name, unet)
      assertEquals(w.clip.inputs.type, 'fibo2')
      assertEquals(w.conditioning.inputs['images.image_1'], ['image', 0])
      assertEquals(w.conditioning.inputs.prompt, 'An open hand.')
      assertEquals(
        [w.conditioning.inputs.width, w.conditioning.inputs.height],
        [100, 50],
      )
      assertEquals(w.sampler.inputs.latent_image, ['masked', 0])
      assertEquals([w.sampler.inputs.steps, w.sampler.inputs.cfg], [steps, cfg])
      assertEquals(w.encode.inputs, { pixels: ['image', 0], vae: ['vae', 0] })
      assertEquals(w.masked.inputs.samples, ['encode', 0])
      assertEquals(w.save.inputs.images, ['composite', 0])
      assertEquals(uploads.map((u) => u.bytes < 100), [false, false, true, true])
    }
  }))

Deno.test('FIBO 2.0 Dev edit repaints the whole reference when no area is painted', () =>
  withTempDir(async (dir) => {
    const { workflow: w, uploads } = await comfyEdit(dir, 'fibo-2.0-dev-edit')
    assertEquals(w.mask, undefined)
    assertEquals(w.masked, undefined)
    assertEquals(w.composite, undefined)
    assertEquals(w.sampler.inputs.latent_image, ['conditioning', 2])
    assertEquals(w.save.inputs.images, ['rgb', 0])
    assertEquals(w.rgb.class_type, 'SplitImageWithAlpha')
    assertEquals(uploads.map((u) => u.bytes < 100), [false, true])
  }))

Deno.test('A ComfyUI FLUX.3 edit is told where to paint, as a box for each painted area', () =>
  withTempDir(async (dir) => {
    const { workflow: w } = await comfyEdit(
      dir,
      'flux3-klein-edit',
      await paintedMask(100, 50, [0, 0, 16, 16], [64, 32, 96, 48]),
    )
    assertEquals(w.unet.inputs.unet_name, 'flux3_image_klein_sd_int8_convrot.safetensors')
    assertEquals(w.conditioning.inputs['images.image0'], ['image', 0])
    assertEquals(w.negative.class_type, 'ConditioningZeroOut')
    assertEquals(w.sampler.inputs.steps, 16)
    assertEquals(
      w.text.inputs.text,
      'In <ref_image_0>, repaint <obj_1> and <obj_2>: An open hand. Keep everything else ' +
        'unchanged. [{"id":"obj_1","from":null,"src_bbox":null,"tgt_bbox":[0,0,320,160],' +
        '"desc":"An open hand."},{"id":"obj_2","from":null,"src_bbox":null,' +
        '"tgt_bbox":[640,640,960,960],"desc":"An open hand."}]',
    )
  }))

Deno.test('A ComfyUI edit with nothing painted repaints the whole picture', () =>
  withTempDir(async (dir) => {
    const { workflow: w, uploads } = await comfyEdit(dir, 'flux3-klein-edit')
    for (const node of ['mask', 'encode', 'masked', 'composite']) assertEquals(w[node], undefined)
    assertEquals(w.sampler.inputs.latent_image, ['conditioning', 2])
    assertEquals(w.save.inputs.images, ['rgb', 0])
    assertEquals(w.text.inputs.text, 'In <ref_image_0>, An open hand.')
    assertEquals(uploads.map((u) => u.bytes < 100), [false, true])
  }))

Deno.test('An Ideogram 4.6 edit with an area painted keeps all of it, and the picture outside it', () =>
  withTempDir(async (dir) => {
    const { workflow: w } = await comfyEdit(
      dir,
      'ideogram-4.6-edit',
      await paintedMask(100, 50, [0, 0, 16, 16]),
    )
    // From an empty latent, as with nothing painted: from the picture it barely changed the area.
    assertEquals(w.sampler.inputs.latent_image, ['conditioning', 2])
    assertEquals(w.snapback.inputs.mask, ['mask', 0])
    assertEquals(w.composite.inputs.source, ['snapback', 0])
    assertEquals(w.save.inputs.images, ['composite', 0])
    assertEquals(w.text.inputs.text, 'An open hand.')
  }))

Deno.test("An Ideogram 4.6 edit takes a sheet's view as its next image, from noise at full strength", () =>
  withTempDir(async (dir) => {
    await Deno.writeFile(join(dir, 'view.png'), await testPng(8, 8))
    const { workflow: w } = await comfyEdit(
      dir,
      'ideogram-4.6-edit',
      await paintedMask(100, 50, [0, 0, 16, 16]),
      { references: ['view.png'], strength: 1 },
    )
    assertEquals(w.conditioning.inputs['images.image0'], ['image', 0])
    assertEquals(w.conditioning.inputs['images.image1'], ['reference2', 0])
    assertEquals(w.reference2.class_type, 'LoadImage')
    assertEquals(w.sampler.inputs.latent_image, ['conditioning', 2])
    assertEquals(w.snapback.inputs.mask, ['mask', 0])
  }))

Deno.test("An Ideogram 4.6 edit with nothing painted keeps its Snapback, without the mask's input", () =>
  withTempDir(async (dir) => {
    const { workflow: w } = await comfyEdit(dir, 'ideogram-4.6-edit')
    for (const node of ['mask', 'encode', 'masked', 'composite']) assertEquals(w[node], undefined)
    assertEquals(w.sampler.inputs.latent_image, ['conditioning', 2])
    assertEquals(w.save.inputs.images, ['snapback', 0])
    assertEquals(w.snapback.inputs.mask, undefined)
    assertEquals(w.snapback.inputs.reference, ['image', 0])
  }))

Deno.test('budgetSize scales a picture to a 1024² budget in multiples of 32, as Qwen sizes it', () => {
  assertEquals(budgetSize({ width: 1216, height: 832 }), { fitWidth: 1248, fitHeight: 832 })
  assertEquals(budgetSize({ width: 832, height: 1216 }), { fitWidth: 832, fitHeight: 1248 })
  assertEquals(budgetSize({ width: 1024, height: 1024 }), { fitWidth: 1024, fitHeight: 1024 })
})

Deno.test('A Qwen-Image 2.1 edit with nothing painted saves the result scaled to the picture', () =>
  withTempDir(async (dir) => {
    for (const model of ['qwen-image-2.1-edit', 'qwen-image-2.1-turbo-edit'] as const) {
      const { workflow: w } = await comfyEdit(dir, model)
      assertEquals(w.sampler.inputs.latent_image, ['conditioning', 2])
      assertEquals(w.save.inputs.images, ['back', 0])
      assertEquals([w.back.inputs.width, w.back.inputs.height], [100, 50])
    }
  }))

Deno.test("The Turbo's face edit leaves out its first steps, to start from the picture", () =>
  withTempDir(async (dir) => {
    const start = async (strength?: number) => {
      const { workflow: w } = await comfyEdit(dir, 'qwen-image-2.1-turbo-edit', undefined, {
        ...(strength !== undefined && { strength }),
      })
      return String(w.sigmas.inputs.sigmas).split(', ')
    }
    const all = await start()
    assertEquals([all.length, all[0]], [9, '1.0'])
    assertEquals(await start(1), all)
    assertEquals(await start(0.875), all.slice(1))
    assertEquals(await start(0.375), all.slice(5))
    // As mflux does, at least one.
    assertEquals(await start(0.96), all.slice(1))
  }))

Deno.test("A ComfyUI render without the model's files says which are missing", () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ files: { ...MAC_FILES, text_encoders: [] } })
    try {
      await assertRejects(
        () =>
          comfyuiImageGenerator({ address: comfy.url }).generate(
            { prompt: 'x', seed: 1, settings: settings(), dir, name: 'f' },
            new AbortController().signal,
          ),
        Error,
        "ComfyUI doesn't have Qwen-Image 2.1's files: text_encoders/",
      )
      assertEquals(comfy.queued.length, 0)
    } finally {
      await comfy.close()
    }
  }))

Deno.test("ComfyUI's errors and an unreachable server fail readably", () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ finish: 'out of memory' })
    try {
      await assertRejects(
        () =>
          comfyuiImageGenerator({ address: comfy.url }).generate(
            { prompt: 'x', seed: 1, settings: settings(), dir, name: 'f' },
            new AbortController().signal,
          ),
        Error,
        'ComfyUI: KSampler out of memory',
      )
    } finally {
      await comfy.close()
    }
    await assertRejects(
      () =>
        comfyuiImageGenerator({ address: 'http://localhost:9' }).generate(
          { prompt: 'x', seed: 1, settings: settings(), dir, name: 'f' },
          new AbortController().signal,
        ),
      Error,
      "Couldn't reach ComfyUI at http://localhost:9",
    )
  }))

Deno.test("Cancel interrupts only this render, and takes it out of ComfyUI's queue", () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ finish: 'hang' })
    try {
      const controller = new AbortController()
      await assertRejects(
        () =>
          comfyuiImageGenerator({ address: comfy.url }).generate(
            { prompt: 'x', seed: 1, settings: settings(), dir, name: 'f' },
            controller.signal,
            // Cancelled once it's rendering.
            () => controller.abort(new Error('Cancelled by player')),
          ),
        Error,
        'Cancelled by player',
      )
      // A Cancel returns at once, before the clean-up: wait for it.
      await comfy.whenPosted('/free')
      assertEquals(comfy.posted.slice(0, 2), [
        { path: '/interrupt', body: { prompt_id: 'p1' } },
        { path: '/queue', body: { delete: ['p1'] } },
      ])
      // The prompt leaves the history only once ComfyUI has stopped it, or it would stay there.
      assertEquals(comfy.posted.slice(2).map((p) => p.path), ['(in history)', '/history', '/free'])
    } finally {
      await comfy.close()
    }
  }))

/** SeedVR2's files as Comfy-Org packs them for an NVIDIA card, beside the "sharp" 7B. */
const SEEDVR2_FILES: Record<string, string[]> = {
  diffusion_models: [
    'seedvr2_7b_sharp_fp8_e4m3fn.safetensors',
    'seedvr2_7b_fp8_e4m3fn.safetensors',
    'seedvr2_3b_fp8_e4m3fn.safetensors',
  ],
  vae: ['seedvr2_ema_vae_fp16.safetensors'],
}

Deno.test('A ComfyUI upscale sends the picture to temp, runs SeedVR2, and blanks the upload after', () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ files: SEEDVR2_FILES })
    try {
      await Deno.writeFile(join(dir, 'frame-0-abc.png'), new Uint8Array(500))
      const generator = comfyuiImageGenerator({ address: comfy.url })
      const file = await generator.upscale(
        { model: 'seedvr2-7b', image: 'frame-0-abc.png', seed: 3, dir, name: 'frame-0-abc-2048' },
        new AbortController().signal,
      )
      assertEquals(file, 'frame-0-abc-2048.png')
      assertEquals(await Deno.readFile(join(dir, file)), new Uint8Array([137, 80, 78, 71]))
      const [workflow] = comfy.queued as Record<string, { inputs: Record<string, unknown> }>[]
      const [picture, blank] = comfy.uploads
      assertEquals([picture.type, picture.overwrite, picture.bytes], ['temp', 'true', 500])
      assertEquals(workflow.load.inputs.image, `${picture.name} [temp]`)
      // The plain 7B, not the "sharp" one listed first.
      assertEquals(workflow.unet.inputs.unet_name, 'seedvr2_7b_fp8_e4m3fn.safetensors')
      assertEquals(workflow.vae.inputs.vae_name, 'seedvr2_ema_vae_fp16.safetensors')
      assertEquals(workflow.resize.inputs['resize_type.shorter_size'], 2048)
      assertEquals(workflow.sampler.inputs.seed, 3)
      // Afterwards a 1×1 picture replaces the upload, under the same name.
      assertEquals([blank.name, blank.type, blank.overwrite, blank.bytes < 100], [
        picture.name,
        'temp',
        'true',
        true,
      ])
      // Out of the history once ComfyUI has written it there, then its models unloaded.
      await comfy.whenPosted('/free')
      assertEquals(comfy.posted.map((p) => p.path), ['(in history)', '/history', '/free'])
    } finally {
      await comfy.close()
    }
  }))

Deno.test("A ComfyUI upscale without SeedVR2's files says which are missing, sending nothing", () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ files: { ...SEEDVR2_FILES, vae: [] } })
    try {
      await Deno.writeFile(join(dir, 'f.png'), new Uint8Array(10))
      await assertRejects(
        () =>
          comfyuiImageGenerator({ address: comfy.url }).upscale(
            { model: 'seedvr2-3b', image: 'f.png', seed: 1, dir, name: 'f-2048' },
            new AbortController().signal,
          ),
        Error,
        "ComfyUI doesn't have SeedVR2 3B's files: vae/",
      )
      assertEquals([comfy.uploads.length, comfy.queued.length], [0, 0])
    } finally {
      await comfy.close()
    }
  }))

Deno.test('A ComfyUI that stops answering mid-render fails the render instead of hanging it', () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ finish: 'hang', dies: true })
    try {
      const started = performance.now()
      await assertRejects(
        () =>
          comfyuiImageGenerator({ address: comfy.url, checkEveryMs: 100 }).generate(
            { prompt: 'x', seed: 1, settings: settings(), dir, name: 'f' },
            new AbortController().signal,
          ),
        Error,
        'ComfyUI stopped answering',
      )
      // Two missed checks, about 0.2 s, not the whole wait.
      assertEquals(performance.now() - started < 2000, true)
    } finally {
      await comfy.close()
    }
  }))

Deno.test('A render ComfyUI no longer has, though it still answers, fails instead of hanging', () =>
  withTempDir(async (dir) => {
    // As after this computer sleeps mid-render: the WebSocket stays open but hears nothing more,
    // and the prompt has left ComfyUI's queue (finished meanwhile, its picture sent to no one).
    const comfy = fakeComfyUI({ forgets: true })
    try {
      const started = performance.now()
      await assertRejects(
        () =>
          comfyuiImageGenerator({ address: comfy.url, checkEveryMs: 100 }).generate(
            { prompt: 'x', seed: 1, settings: settings(), dir, name: 'f' },
            new AbortController().signal,
          ),
        Error,
        'ComfyUI no longer has this job',
      )
      // Four checks that don't find it, about 0.4 s, not the whole wait; nor the clean-up's wait
      // for the prompt to say it stopped (10 s), as nothing will.
      assertEquals(performance.now() - started < 2000, true)
      // Still taken out of its history, in case it's there.
      assertEquals(comfy.posted.find((p) => p.path === '/history')?.body, { delete: ['p1'] })
    } finally {
      await comfy.close()
    }
  }))

Deno.test('Every ComfyUI workflow loads, and fills with nothing left over', async () => {
  const fills = [
    ...COMFYUI_MODELS.map((model) => ({
      id: model.id,
      values: {
        ...pickFiles(model, (folder) => ALL_FILES[folder] ?? []),
        prompt: 'p',
        seed: 1,
        steps: 2,
        ...(model.cfg === undefined ? {} : { cfg: model.cfg }),
        width: 512,
        height: 512,
      },
    })),
    ...COMFYUI_EDITORS.map((editor) => {
      const model = findComfyModel(editor.model)!
      const cfg = editor.cfg ?? model.cfg
      return {
        id: editor.workflow,
        values: {
          ...pickFiles(editor.files ?? model, (folder) => ALL_FILES[folder] ?? []),
          image: 'x.png [temp]',
          mask: 'mask.png [temp]',
          prompt: 'p',
          seed: 1,
          steps: editor.steps ?? model.defaultSteps,
          width: 512,
          height: 512,
          ...budgetSize({ width: 512, height: 512 }),
          ...(cfg === undefined ? {} : { cfg }),
        },
      }
    }),
    ...COMFYUI_UPSCALERS.map((upscaler) => ({
      id: 'seedvr2',
      values: {
        ...pickFiles(upscaler, (folder) => SEEDVR2_FILES[folder] ?? []),
        image: 'x.png [temp]',
        edge: 2048,
        seed: 1,
      },
    })),
  ]
  for (const { id, values } of fills) {
    const filled = fillWorkflow(await loadModelWorkflow(id), values)
    assertEquals(JSON.stringify(filled).includes('"$'), false)
  }
})

Deno.test("A model has a CFG exactly when its workflow takes one, so it's never dropped", async () => {
  for (const model of COMFYUI_MODELS) {
    const takesCfg = JSON.stringify(await loadModelWorkflow(model.id)).includes('"$cfg"')
    assertEquals(model.cfg !== undefined, takesCfg, model.id)
  }
})

Deno.test('Files are picked by the first pattern installed, so each machine can have its own build', () => {
  const [qwen] = COMFYUI_MODELS
  const windows = {
    diffusion_models: ['qwen_image_2.1_fp8_e4m3fn.safetensors'],
    text_encoders: ['qwen3vl_8b_fp8_scaled.safetensors'],
    vae: ['qwen_image_2.1_vae_bf16.safetensors'],
  }
  assertEquals(
    pickFiles(qwen, (f) => windows[f as keyof typeof windows] ?? []).unet,
    'qwen_image_2.1_fp8_e4m3fn.safetensors',
  )
  const both = {
    ...windows,
    diffusion_models: [...MAC_FILES.diffusion_models, ...windows.diffusion_models],
  }
  assertEquals(
    pickFiles(qwen, (f) => both[f as keyof typeof both] ?? []).unet,
    'qwen_image_2.1_int8_convrot.safetensors',
  )
})

Deno.test("Krea 2 runs the Mac's fp8 files, and the PC's int8 DiT on FLUX.3's encoder", () => {
  const krea = findComfyModel('krea-2')!
  const { unet, clip, vae } = pickFiles(krea, (f) => MAC_FILES[f] ?? [])
  assertEquals([unet, clip, vae], [
    'krea2_turbo_fp8_scaled.safetensors',
    'qwen3vl_4b_fp8_scaled.safetensors',
    'qwen_image_vae.safetensors',
  ])
  const pc = pickFiles(krea, (f) => PC_FILES[f] ?? [])
  assertEquals([pc.unet, pc.clip, pc.vae], [
    'krea2_turbo_int8_convrot.safetensors',
    'qwen3vl_4b_int8_convrot.safetensors',
    'qwen_image_vae.safetensors',
  ])
})

Deno.test('FIBO 2.0 Turbo renders text with the Edit Turbo checkpoint as a generator', () =>
  withTempDir(async (dir) => {
    const model = findComfyModel('fibo-2.0-turbo')!
    assertEquals([model.defaultSteps, model.cfg, model.stepChoices], [4, 1, [4]])
    const comfy = fakeComfyUI({ files: ALL_FILES })
    try {
      await comfyuiImageGenerator({ address: comfy.url }).generate(
        {
          prompt: 'A painted wooden tankard on a tavern table.',
          seed: 7,
          settings: settings({ imageModel: 'fibo-2.0-turbo', steps: 4 }),
          dir,
          name: 'fibo-turbo',
        },
        new AbortController().signal,
      )
      const [workflow] = comfy.queued as Nodes[]
      assertEquals(workflow.unet.inputs.unet_name, 'fibo2_edit_turbo_int8_convrot.safetensors')
      assertEquals(workflow.conditioning.class_type, 'TextEncodeFibo2')
      assertEquals([workflow.sampler.inputs.steps, workflow.sampler.inputs.cfg], [4, 1])
    } finally {
      await comfy.close()
    }
  }))

Deno.test('FIBO files fall back to the supported bf16 variants when int8 files are absent', () => {
  const installed: Record<string, string[]> = {
    diffusion_models: ['fibo2_dev_bf16.safetensors', 'fibo2_edit_turbo_bf16.safetensors'],
    text_encoders: ['qwen3vl_4b_bf16.safetensors'],
    vae: ['flux2-vae_fibo2.safetensors'],
  }
  const dev = findComfyModel('fibo-2.0')!
  const turbo = COMFYUI_EDITORS.find((editor) => editor.id === 'fibo-2.0-edit-turbo')!
  assertEquals(
    pickFiles(dev, (folder) => installed[folder] ?? []),
    {
      unet: 'fibo2_dev_bf16.safetensors',
      clip: 'qwen3vl_4b_bf16.safetensors',
      vae: 'flux2-vae_fibo2.safetensors',
    },
  )
  assertEquals(
    pickFiles(turbo.files!, (folder) => installed[folder] ?? []),
    {
      unet: 'fibo2_edit_turbo_bf16.safetensors',
      clip: 'qwen3vl_4b_bf16.safetensors',
      vae: 'flux2-vae_fibo2.safetensors',
    },
  )
})

Deno.test("Qwen-Image 2.1 never picks its Turbo's DiT, a Klein its undistilled base, nor Ming-Image its Layer", () => {
  const withDiTs = (dits: string[]) => (f: string) =>
    f === 'diffusion_models' ? dits : PC_FILES[f] ?? []
  const model = (id: string) => COMFYUI_MODELS.find((m) => m.id === id)!
  assertThrows(() =>
    pickFiles(
      model('qwen-image-2.1'),
      withDiTs(['qwen_image_2.1_turbo_int8_convrot.safetensors']),
    )
  )
  assertThrows(() =>
    pickFiles(model('flux2-klein-4b'), withDiTs(['flux-2-klein-base-4b.safetensors']))
  )
  // BFL names Klein Base both ways in one repo: with `_base_`, and with nothing.
  assertThrows(() =>
    pickFiles(
      model('flux3-klein'),
      withDiTs([
        'flux3_image_klein_int8_convrot.safetensors',
        'flux3_image_klein_base_int8_convrot.safetensors',
      ]),
    )
  )
  assertThrows(() =>
    pickFiles(
      model('ming-image'),
      withDiTs(['ming_image_0.1_design_layer_int8_convrot.safetensors']),
    )
  )
})

Deno.test("Ming-Image 0.1 and 0.2 each run only their own files, never the other's", () => {
  const model = (id: string) => COMFYUI_MODELS.find((m) => m.id === id)!
  const files = (versions: string[]) => (folder: string) =>
    ({
      diffusion_models: versions.map((v) => `ming_image_${v}_design_int8_convrot.safetensors`),
      text_encoders: versions.map((v) => `ming_image_${v}_ling_mini_2.0_w4a8.safetensors`),
      vae: ['ming_image_vae_bf16.safetensors'],
    })[folder] ?? []
  for (const [id, version] of [['ming-image', '0.1'], ['ming-image-0.2', '0.2']]) {
    assertEquals(pickFiles(model(id), files(['0.1', '0.2'])), {
      unet: `ming_image_${version}_design_int8_convrot.safetensors`,
      clip: `ming_image_${version}_ling_mini_2.0_w4a8.safetensors`,
      vae: 'ming_image_vae_bf16.safetensors',
    })
  }
  assertThrows(() => pickFiles(model('ming-image'), files(['0.2'])))
  assertThrows(() => pickFiles(model('ming-image-0.2'), files(['0.1'])))
})

Deno.test("MOSS-Image Turbo needs its LoRA's ComfyUI file, not the plain one", () => {
  const turbo = COMFYUI_MODELS.find((m) => m.id === 'moss-image-turbo')!
  const files = (lora: string) => (folder: string) =>
    ({
      diffusion_models: [
        'moss_image_base_int8_convrot.safetensors',
        'moss_image_sft_int8_convrot.safetensors',
      ],
      text_encoders: ['qwen3.5_9b_w4a8_gptq.safetensors'],
      vae: ['flux2-vae_small.safetensors'],
      loras: [lora],
    })[folder] ?? []
  const lora = 'moss_sft_4step_rank_64_lora_comfyui.safetensors'
  assertEquals(pickFiles(turbo, files(lora)), {
    unet: 'moss_image_sft_int8_convrot.safetensors',
    clip: 'qwen3.5_9b_w4a8_gptq.safetensors',
    vae: 'flux2-vae_small.safetensors',
    lora,
  })
  assertThrows(() => pickFiles(turbo, files('moss_sft_4step_rank_64_lora.safetensors')))
})

Deno.test("Anima Aesthetic gets its safety tags while the Limits are off, and never v1.0b's file", () =>
  withTempDir(async (dir) => {
    const installed = {
      diffusion_models: [
        'anima-aesthetic-v1.0.safetensors',
        'anima-aesthetic-v1.0b.safetensors',
        'anima-turbo-v1.1.safetensors',
      ],
      text_encoders: ['qwen_3_06b_base.safetensors'],
      vae: ['qwen_image_vae.safetensors'],
    }
    const comfy = fakeComfyUI({ files: installed })
    const render = (imageModel: string) =>
      comfyuiImageGenerator({ address: comfy.url }).generate(
        { prompt: 'A tavern.', seed: 7, settings: settings({ imageModel }), dir, name: imageModel },
        new AbortController().signal,
      )
    try {
      await render('anima-aesthetic')
      setLimitsEnabled(false)
      try {
        await render('anima-aesthetic')
        await render('anima-turbo')
      } finally {
        setLimitsEnabled(true)
      }
      const [on, off, turbo] = comfy.queued as Nodes[]
      assertEquals(on.unet.inputs.unet_name, 'anima-aesthetic-v1.0.safetensors')
      assertEquals(on.text.inputs.text, 'A tavern.')
      assertEquals(off.text.inputs.text, 'nsfw, explicit, A tavern.')
      assertEquals(turbo.unet.inputs.unet_name, 'anima-turbo-v1.1.safetensors')
      assertEquals(turbo.text.inputs.text, 'A tavern.')
    } finally {
      await comfy.close()
    }
  }))
