/**
 * Image Prompts and Image Models. Shared by the server and the web app: types and plain values
 * only.
 */

/**
 * The whole state of a Session at one Frame: one paragraph in the order of `PROMPT_ORDER`, details
 * within a sentence separated by commas or semicolons. Nine sentences in a Chain; in a Storyboard
 * or Roleplay, one identity per person shown, the Frame's seven sentences, then the style.
 */
export type ImagePrompt = string

/** An Image Model as Settings and the screens see it, whichever backend runs it. */
export interface ImageModelOption {
  id: string
  label: string
  defaultSteps: number
  /** Takes the step cache (mflux). */
  stepCache: boolean
  /** The only steps it renders at, when it has presets (mflux) or a fixed schedule; any otherwise. */
  stepChoices?: number[]
  /** Can be quantized to 8 or 4 bits as it loads (mflux). */
  quantize: boolean
  /** Takes float16 compute (mflux). */
  float16: boolean
}

/**
 * Where pictures are made: mflux (Apple Silicon Macs) or a ComfyUI server (any machine; Windows
 * with an NVIDIA card). Each has its own Image Models (`mflux/models.ts`, `comfyui/models.ts`).
 */
export const IMAGE_BACKENDS = ['mflux', 'comfyui'] as const

export type ImageBackendKind = (typeof IMAGE_BACKENDS)[number]

export const IMAGE_BACKEND_NAMES: Record<ImageBackendKind, string> = {
  mflux: 'mflux',
  comfyui: 'ComfyUI',
}

/**
 * The SeedVR2 upscalers, whichever backend runs them: mflux takes the id as the model's name, and
 * ComfyUI has its own files for each (`comfyui/models.ts`).
 */
export const UPSCALERS = [
  { id: 'seedvr2-7b', label: 'SeedVR2 7B (sharper)' },
  { id: 'seedvr2-3b', label: 'SeedVR2 3B (a little faster)' },
] as const

export type Upscaler = (typeof UPSCALERS)[number]['id']

/**
 * The Image Models that drew reference sheets unfit for the face pass in the bench, and how, for
 * the pickers to say (2026-11-26, the PC: six sheets each, three Subjects at two seeds, by seven
 * models; docs/bench/reference-sheets/2026-11-26/check/). A sheet that fails the check is made
 * again once at the next seed, so these still make sheets, less surely. Those not listed drew six
 * fit sheets of six: Qwen-Image 2.1 and its Turbo, Krea 2 + LoRA, FLUX.3 Klein, Z-Image Turbo.
 * Unlisted models weren't tried.
 */
export const SHEET_FLAWS: Readonly<Record<string, string>> = {
  'fibo-2.0-turbo': 'wrote a name on 2 sheets of 6',
  'anima-turbo': 'drew the views out of order, two alike or four times on 3 sheets of 6',
}

/** How much of each head an edit model repaints in the face pass (`EDIT_MODELS`' `faces`). */
export interface FaceStrengths {
  /** A head as rendered, or as an edit made from a version without a face pass left it. */
  strength: number
  /** A head already its sheet's: an edit's, made from a version whose face pass is in use. */
  again: number
  /** What to know before picking it, said under it in Settings. */
  note?: string
}

/**
 * The edit models (ADR 0021): each repaints a picture as told, in an area painted over it, whatever
 * model rendered the picture. Each is known by its name, wherever it runs (ADR 0022): the kinds of
 * backend that run it are listed, and an edit goes where Settings send edits. Settings offers
 * those a kind of backend here runs (`editModelsHere`).
 */
export const EDIT_MODELS = [
  {
    id: 'qwen-image-2.1-edit',
    label: 'Qwen-Image 2.1 Edit',
    backends: ['mflux', 'comfyui'],
    // Started part-way from the render: from noise it turned a head in profile to face the viewer
    // and grew some heads; at 0.92 a face that barely moves stayed as rendered (2026-11-26, the PC,
    // docs/bench/reference-sheets/2026-11-26/). An edit of faces already its sheets' at 0.9: at 0.96
    // the pass painted out an earlier edit's cap and faded its cut, at 0.9 it kept them, the faces
    // still the sheets', a camera move's too (docs/bench/reference-sheets/2026-11-26/marks/).
    faces: { strength: 0.96, again: 0.9 },
    prompting:
      'Takes an instruction: say what to paint there, terse or described. To change what’s there, say so: “Replace the tin cup with a paper coffee cup”.',
  },
  {
    id: 'qwen-image-2.1-turbo-edit',
    label: 'Qwen-Image 2.1 Turbo Edit',
    backends: ['mflux', 'comfyui'],
    // Of its 8 steps, the first left out, so it starts from the render: as good as the full model's
    // faces, in half the time on a Mac (2026-12-18, docs/bench/reference-sheets/2026-12-18-turbo/).
    // A face already its sheet's starts five steps in: kept an earlier edit's cap and cut on 4 of 4,
    // where two steps in (and the full model) lost the cap on 2.
    faces: { strength: 0.875, again: 0.375 },
    prompting:
      'Takes an instruction: say what to paint there, terse or described. To change what’s there, say so: “Replace the tin cup with a paper coffee cup”.',
  },
  {
    id: 'flux3-klein-edit',
    label: 'FLUX.3 Klein Edit',
    backends: ['mflux', 'comfyui'],
    faces: 'repainted faces worse in the bench',
    prompting:
      'Wants what should be there described, as a caption of the result, not a command. It draws it the size of the area painted. With several areas painted, say which goes where.',
  },
  {
    id: 'fibo-2.0-dev-edit',
    label: 'FIBO 2.0 Dev Edit',
    backends: ['mflux', 'comfyui'],
    faces: 'not tried for faces yet',
    prompting: 'Describe only what goes in the painted area: “keep the rest” can add things.',
  },
  {
    id: 'fibo-2.0-edit-turbo',
    label: 'FIBO 2.0 Edit Turbo',
    backends: ['mflux', 'comfyui'],
    faces: 'repainted faces worse in the bench',
    prompting: 'Describe only what goes in the painted area: “keep the rest” can add things.',
  },
  {
    id: 'ideogram-4.6-edit',
    label: 'Ideogram 4.6 Edit',
    backends: ['comfyui'],
    // Always from noise, as its template edits: started part-way it kept no more of the expression
    // (2026-12-18, docs/research/image-models.md). mflux has it on its main branch since 2026-12-17
    // (mflux-community/mflux#1037): add 'mflux' above once a release does.
    faces: {
      strength: 1,
      again: 1,
      note:
        'The closest likeness, in the scene’s own light, but it can change an expression (a look of fear became a glare) and paint out what an earlier edit added. On a ComfyUI only, until mflux has Ideogram 4.6.',
    },
    // Its Snapback puts back what the edit didn't change: a change in a dark area (a dark dress
    // to dark green) can be put back too, unless painted (2026-12-10, the PC).
    prompting:
      'Takes an instruction: say what to change, and what to keep. It keeps the rest of the picture exactly, but a change in a dark area can be undone: paint it to keep it. Expressions it barely changes.',
  },
] as const satisfies readonly {
  id: string
  label: string
  backends: readonly ImageBackendKind[]
  /**
   * How it repaints faces from a reference sheet (the face pass), or why it doesn't: Qwen-Image
   * 2.1's and its Turbo's, which keep the expression best, and Ideogram 4.6's.
   * `strength`: how much of each head it repaints, from 0 to 1 (`EditRequest.strength`), measured
   * for this model; a model added here needs its own. `again`: how much of a head whose face is
   * already its sheet's (an edit made from a version whose face pass is in use).
   */
  faces: FaceStrengths | string
  /** How it likes to be told, shown under the instruction (research/image-models.md). */
  prompting: string
}[]
export type EditModel = (typeof EDIT_MODELS)[number]['id']
