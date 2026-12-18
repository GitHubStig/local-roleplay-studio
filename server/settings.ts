import { fromFileUrl, isAbsolute } from '@std/path'
import { anyImageModel, findImageModel, imageModelsOf } from './images/imageModels.ts'
import {
  EDIT_MODELS,
  type EditModel,
  IMAGE_BACKENDS,
  type Upscaler,
  UPSCALERS,
} from '../shared/images.ts'
import {
  COMFYUI_VIDEO_MODELS,
  DEFAULT_VIDEO_MODEL,
  findComfyVideoModel,
} from './video/comfyui/models.ts'
import { CLIP_SIZES } from './video/videoGenerator.ts'
import type { ClipSize } from '../shared/clips.ts'
import {
  type Float16,
  FLOAT16_CHOICES,
  type Quantize,
  QUANTIZE_OPTIONS,
  type SeedMode,
  type SessionSettings,
  type Settings,
  type SizePreset,
  STEP_CACHE_OPTIONS,
  type StepCache,
} from '../shared/settings.ts'
import { type Feature, FEATURES } from '../shared/features.ts'
import { HERE } from './backends.ts'
import { settingsFile } from './migrations/settings/index.ts'
import {
  type Backend,
  BACKEND_KINDS,
  BACKEND_WORK,
  type BackendKind,
  type Work,
  WORKS,
} from '../shared/backends.ts'

export const SIZE_PRESETS: readonly SizePreset[] = [
  { id: 'portrait', label: 'Portrait 832×1216', width: 832, height: 1216 },
  { id: 'square', label: 'Square 1024×1024', width: 1024, height: 1024 },
  { id: 'landscape', label: 'Landscape 1216×832', width: 1216, height: 832 },
  { id: 'portrait-small', label: 'Small portrait 512×768 (faster)', width: 512, height: 768 },
  { id: 'square-small', label: 'Small square 512×512 (fastest)', width: 512, height: 512 },
  { id: 'landscape-small', label: 'Small landscape 768×512 (faster)', width: 768, height: 512 },
]

/** What a new Session keeps of Settings (`SESSION_SETTINGS`), and whether it has sheets. */
export const sessionSettingsOf = (settings: Settings, sheets: boolean): SessionSettings => ({
  textModel: settings.textModel,
  thinking: settings.thinking,
  imageModel: settings.imageModel,
  steps: settings.steps,
  musicTaste: settings.musicTaste,
  sheets,
  autoFaces: false,
})

/** How a render runs, as Settings are at each render; logged with each (`calls.ts`). */
export const RENDER_SETTINGS = [
  'size',
  'stepCache',
  'quantize',
  'float16',
] as const satisfies readonly (keyof Settings)[]

/** The Settings a Session renders with: Settings `now`, with the Session's Image Model and steps. */
export const renderSettings = (session: SessionSettings, now: Settings): Settings => ({
  ...now,
  imageModel: session.imageModel,
  steps: session.steps,
})

const DEFAULT_IMAGE_MODEL = findImageModel('mflux', 'qwen-image-2.1')!

/** Ollama at its usual address on this machine, as a fresh install starts with. */
const OLLAMA: Backend = { id: 'ollama', kind: 'ollama', address: '' }

export const DEFAULT_SETTINGS: Settings = {
  backends: [HERE, OLLAMA],
  machineNames: {},
  runOn: { text: 'ollama', images: 'here', upscale: 'here', edits: 'here', voices: 'here' },
  textModel: '',
  thinking: false,
  // The model both backends run (mflux and ComfyUI), and the one measured most (docs/models.md).
  imageModel: DEFAULT_IMAGE_MODEL.id,
  steps: DEFAULT_IMAGE_MODEL.defaultSteps,
  size: SIZE_PRESETS[0].id,
  quantize: null,
  stepCache: 0.4,
  float16: 'auto',
  previews: true,
  seedMode: 'random',
  seed: 42,
  upscaler: UPSCALERS[0].id,
  editModel: EDIT_MODELS[0].id,
  editQuantize: 8,
  // The best face edit of 2026-11-22's; sheets by each Session's own Image Model.
  faceEditModel: 'qwen-image-2.1-edit',
  sheetImageModel: '',
  videoModel: DEFAULT_VIDEO_MODEL,
  features: Object.fromEntries(FEATURES.map((f) => [f, true])) as Record<Feature, boolean>,
  limits: true,
  callLog: false,
  music: false,
  musicTaste: '',
  sessionsFolder: '',
  sessionsFolders: [],
}

/**
 * The defaults on this machine: with mflux (a Mac), the Turbo for the face pass, half the full
 * model's time there (docs/bench/reference-sheets/2026-12-18-turbo/); where mflux or the voice
 * service can't run (a PC), a ComfyUI here for pictures, Upscale, edits and voices, so a clone
 * there starts on what it has. An installed app lists none: it needs only a Text Model, and the
 * player adds a ComfyUI they have.
 */
export function machineDefaults(
  here: { mflux: boolean; voiceService: boolean; installed: boolean },
): Settings {
  const defaults: Settings = here.mflux
    ? { ...DEFAULT_SETTINGS, faceEditModel: 'qwen-image-2.1-turbo-edit' }
    : DEFAULT_SETTINGS
  if (here.installed || (here.mflux && here.voiceService)) return defaults
  const comfyui: Backend = { id: 'comfyui', kind: 'comfyui', address: '' }
  const images = here.mflux ? 'here' : comfyui.id
  return {
    ...defaults,
    backends: [...defaults.backends, comfyui],
    runOn: {
      text: OLLAMA.id,
      images,
      upscale: images,
      edits: images,
      voices: here.voiceService ? 'here' : comfyui.id,
    },
  }
}

export const MAX_SEED = 2 ** 32 - 1

export type ValidationResult =
  | { ok: true; settings: Settings }
  | { ok: false; issues: string[] }

/** What's wrong with a list of Backends, if anything. */
function backendIssues(backends: unknown): string[] {
  if (!Array.isArray(backends)) return ['backends must be a list']
  const issues: string[] = []
  const ids = new Set<string>()
  for (const b of backends as Partial<Backend>[]) {
    if (typeof b?.id !== 'string' || !b.id || ids.has(b.id)) {
      issues.push('Each Backend needs an id of its own')
      continue
    }
    ids.add(b.id)
    if (!BACKEND_KINDS.includes(b.kind as BackendKind)) {
      issues.push(`Backend ${b.id}'s kind must be one of: ${BACKEND_KINDS.join(', ')}`)
    } else if ((b.kind === 'here') !== (b.id === HERE.id)) {
      issues.push(`Only this machine's own Backend is "${HERE.id}"`)
    }
    if (typeof b.address !== 'string') issues.push(`Backend ${b.id}'s address must be a string`)
    else if (b.address && !URL.canParse(b.address)) {
      issues.push(`Backend ${b.id}'s address must be like http://127.0.0.1:8188`)
    } else if (b.kind === 'openai' && !b.address) {
      issues.push('An OpenAI-compatible server needs its address')
    }
  }
  return issues
}

/**
 * Checks a Settings object: every field, as the page sends them all and a file is read over the
 * defaults (`fileSettingsStore`). This machine's Backend, `here`, is listed if it's left out.
 */
export function validateSettings(input: unknown): ValidationResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, issues: ['settings must be an object'] }
  }
  const s = input as Record<string, unknown>
  const issues: string[] = []

  issues.push(...backendIssues(s.backends))
  const backends = Array.isArray(s.backends) ? s.backends as Backend[] : []
  const listed = backends.some((b) => b?.id === HERE.id) ? backends : [HERE, ...backends]
  const runOn = s.runOn as Record<string, unknown> | undefined
  if (typeof runOn !== 'object' || runOn === null) issues.push('runOn must name a Backend per work')
  else {
    for (const work of WORKS) {
      const backend = listed.find((b) => b?.id === runOn[work])
      if (!backend || !BACKEND_WORK[backend.kind]?.includes(work)) {
        issues.push(`runOn.${work} must be a Backend that can do it`)
      }
    }
  }
  const names = s.machineNames as Record<string, unknown> | undefined
  if (
    typeof names !== 'object' || names === null || Array.isArray(names) ||
    Object.values(names).some((n) => typeof n !== 'string')
  ) {
    issues.push('machineNames must map Machines to names')
  }
  if (typeof s.textModel !== 'string') issues.push('textModel must be a string')
  if (typeof s.thinking !== 'boolean') issues.push('thinking must be true or false')
  if (typeof s.imageModel !== 'string' || !anyImageModel(s.imageModel)) {
    const ids = new Set(IMAGE_BACKENDS.flatMap((b) => imageModelsOf(b).map((m) => m.id)))
    issues.push(`imageModel must be one of: ${[...ids].join(', ')}`)
  }
  if (!Number.isInteger(s.steps) || (s.steps as number) < 1 || (s.steps as number) > 100) {
    issues.push('steps must be an integer from 1 to 100')
  }
  if (typeof s.size !== 'string' || !SIZE_PRESETS.some((p) => p.id === s.size)) {
    issues.push(`size must be one of: ${SIZE_PRESETS.map((p) => p.id).join(', ')}`)
  }
  if (!QUANTIZE_OPTIONS.includes(s.quantize as Quantize)) {
    issues.push('quantize must be null, 4 or 8')
  }
  if (!QUANTIZE_OPTIONS.includes(s.editQuantize as Quantize)) {
    issues.push('editQuantize must be null, 4 or 8')
  }
  if (!STEP_CACHE_OPTIONS.includes(s.stepCache as StepCache)) {
    issues.push(`stepCache must be one of: ${STEP_CACHE_OPTIONS.join(', ')}`)
  }
  if (!FLOAT16_CHOICES.includes(s.float16 as Float16)) {
    issues.push(`float16 must be one of: ${FLOAT16_CHOICES.join(', ')}`)
  }
  if (typeof s.previews !== 'boolean') issues.push('previews must be true or false')
  if (s.seedMode !== 'random' && s.seedMode !== 'fixed') {
    issues.push('seedMode must be "random" or "fixed"')
  }
  if (!Number.isInteger(s.seed) || (s.seed as number) < 0 || (s.seed as number) > MAX_SEED) {
    issues.push(`seed must be an integer from 0 to ${MAX_SEED}`)
  }

  if (typeof s.limits !== 'boolean') issues.push('limits must be true or false')
  if (typeof s.callLog !== 'boolean') issues.push('callLog must be true or false')
  if (typeof s.music !== 'boolean') issues.push('music must be true or false')
  if (typeof s.musicTaste !== 'string') issues.push('musicTaste must be text')
  if (typeof s.sessionsFolder !== 'string') issues.push('sessionsFolder must be a string')
  else if (s.sessionsFolder.trim() && !isAbsolute(s.sessionsFolder.trim())) {
    issues.push('sessionsFolder must be a full path, like /Users/you/Sessions, or empty')
  }
  if (
    !Array.isArray(s.sessionsFolders) ||
    !s.sessionsFolders.every((f) => typeof f === 'string' && isAbsolute(f))
  ) {
    issues.push('sessionsFolders must be a list of full paths')
  }
  const features = s.features as Record<string, unknown> | undefined
  if (
    typeof features !== 'object' || features === null ||
    !FEATURES.every((f) => typeof features[f] === 'boolean') ||
    Object.keys(features).some((k) => !FEATURES.includes(k as Feature))
  ) {
    issues.push(`features must map ${FEATURES.join(', ')} to true or false`)
  }
  if (!UPSCALERS.some((u) => u.id === s.upscaler)) {
    issues.push(`upscaler must be one of: ${UPSCALERS.map((u) => u.id).join(', ')}`)
  }
  if (!EDIT_MODELS.some((m) => m.id === s.editModel)) {
    issues.push(`editModel must be one of: ${EDIT_MODELS.map((m) => m.id).join(', ')}`)
  }
  const faceEditors = EDIT_MODELS.filter((m) => typeof m.faces === 'object')
  if (!faceEditors.some((m) => m.id === s.faceEditModel)) {
    issues.push(`faceEditModel must be one of: ${faceEditors.map((m) => m.id).join(', ')}`)
  }
  if (
    typeof s.sheetImageModel !== 'string' ||
    (s.sheetImageModel !== '' && !anyImageModel(s.sheetImageModel))
  ) {
    issues.push("sheetImageModel must be '' (each Session's own) or an Image Model")
  }

  if (
    s.videoOn !== undefined &&
    !listed.some((b) => b?.id === s.videoOn && b?.kind === 'comfyui')
  ) {
    issues.push('videoOn must be a ComfyUI on the Machines tab')
  }
  if (
    s.musicOn !== undefined &&
    !listed.some((b) => b?.id === s.musicOn && (b?.kind === 'comfyui' || b?.kind === 'here'))
  ) {
    issues.push('musicOn must be this machine or a ComfyUI on the Machines tab')
  }
  if (!findComfyVideoModel(s.videoModel as string)) {
    issues.push(`videoModel must be one of: ${COMFYUI_VIDEO_MODELS.map((m) => m.id).join(', ')}`)
  }

  const sizes = s.videoSizes as Record<string, unknown> | undefined
  if (
    sizes !== undefined &&
    (typeof sizes !== 'object' || sizes === null ||
      Object.entries(sizes).some(([k, v]) =>
        !findComfyVideoModel(k) || !CLIP_SIZES.includes(v as ClipSize)
      ))
  ) {
    issues.push(`videoSizes must map video models to ${CLIP_SIZES.join(' or ')}`)
  }

  if (issues.length > 0) return { ok: false, issues }
  return {
    ok: true,
    settings: {
      backends: listed.map(({ id, kind, address }) => ({ id, kind, address: address.trim() })),
      // A name cleared is no name, so the Machine is called as it's unnamed.
      machineNames: Object.fromEntries(
        Object.entries(names as Record<string, string>)
          .map(([key, name]) => [key, name.trim()])
          .filter(([, name]) => name),
      ),
      runOn: Object.fromEntries(WORKS.map((w) => [w, runOn![w]])) as Record<Work, string>,
      textModel: s.textModel as string,
      thinking: s.thinking as boolean,
      imageModel: s.imageModel as string,
      steps: s.steps as number,
      size: s.size as string,
      quantize: s.quantize as Quantize,
      stepCache: s.stepCache as StepCache,
      float16: s.float16 as Float16,
      previews: s.previews as boolean,
      seedMode: s.seedMode as SeedMode,
      seed: s.seed as number,
      upscaler: s.upscaler as Upscaler,
      editModel: s.editModel as EditModel,
      editQuantize: s.editQuantize as Quantize,
      faceEditModel: s.faceEditModel as EditModel,
      sheetImageModel: s.sheetImageModel as string,
      videoModel: s.videoModel as string,
      ...(sizes !== undefined && { videoSizes: sizes as Record<string, ClipSize> }),
      ...(s.videoOn !== undefined && { videoOn: s.videoOn as string }),
      ...(s.musicOn !== undefined && { musicOn: s.musicOn as string }),
      features: features as Record<Feature, boolean>,
      limits: s.limits as boolean,
      callLog: s.callLog as boolean,
      music: s.music as boolean,
      musicTaste: (s.musicTaste as string).trim(),
      sessionsFolder: (s.sessionsFolder as string).trim(),
      sessionsFolders: s.sessionsFolders as string[],
    },
  }
}

export interface SettingsStore {
  load(): Promise<Settings>
  save(settings: Settings): Promise<void>
  /**
   * A Backend's API key, by its id; '' for none. Kept out of `Settings`, which is copied into each
   * Session and sent to the browser.
   */
  loadApiKey(backend: string): Promise<string>
  saveApiKey(backend: string, key: string): Promise<void>
}

/** `settings.json`: Settings, and the API keys by Backend id, kept out of them (`SettingsStore`). */
export type SettingsFile = Settings & { apiKeys?: Record<string, string> }

/**
 * Stores Settings as JSON at `path`, migrated to the latest version as it's read (ADR 0041); this
 * machine's `defaults` (`machineDefaults`) while there's no file. A file that can't be read fails,
 * saying why, rather than giving the defaults, which the next save would write over it. The API
 * keys are in the same file (gitignored).
 */
export function fileSettingsStore(
  path: string | URL,
  defaults: Settings = DEFAULT_SETTINGS,
): SettingsStore {
  const file = path instanceof URL ? fromFileUrl(path) : path
  /** The file, migrated in memory; null while there's none. */
  async function read(): Promise<SettingsFile | null> {
    let text: string
    try {
      text = await Deno.readTextFile(file)
    } catch (err) {
      if (err instanceof Deno.errors.NotFound) return null
      throw err
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch (err) {
      throw new Error(`${file} isn't valid JSON: ${(err as Error).message}`)
    }
    return settingsFile.migrate(parsed, file)
  }
  async function write(doc: SettingsFile) {
    const tmp = `${file}.tmp`
    await Deno.writeTextFile(tmp, JSON.stringify(settingsFile.stamp(doc), null, 2) + '\n', {
      mode: 0o600,
    })
    await Deno.rename(tmp, file)
  }
  const withKeys = (settings: Settings, apiKeys: Record<string, string>): SettingsFile =>
    Object.keys(apiKeys).length ? { ...settings, apiKeys } : settings
  let changing: Promise<unknown> = Promise.resolve()
  /**
   * Changes the file one change at a time: Settings and the API key share it, so two at once could
   * each drop the other's, or clash on the temporary file.
   */
  function inTurn(change: () => Promise<void>): Promise<void> {
    const result = changing.then(change, change)
    changing = result.catch(() => {})
    return result
  }
  return {
    async load() {
      const stored = await read()
      if (!stored) return { ...defaults }
      const { apiKeys: _, ...settings } = stored
      // An Image Model since removed from the app falls back to the default, with its steps, rather
      // than failing the file.
      let kept: Settings = settings
      if (!anyImageModel(settings.imageModel)) {
        console.warn(
          `${file}: the Image Model "${settings.imageModel}" is no longer in the app; ` +
            `using ${defaults.imageModel}`,
        )
        kept = { ...settings, imageModel: defaults.imageModel, steps: defaults.steps }
      }
      const result = validateSettings(kept)
      if (!result.ok) throw new Error(`${file} is invalid: ${result.issues.join('; ')}`)
      return result.settings
    },
    save: (settings) =>
      inTurn(async () => {
        // Only the keys of Backends still listed; a file with none has none.
        const keys = Object.entries((await read())?.apiKeys ?? {})
          .filter(([id]) => settings.backends.some((b) => b.id === id))
        await write(withKeys(settings, Object.fromEntries(keys)))
      }),
    async loadApiKey(backend) {
      return (await read())?.apiKeys?.[backend] ?? ''
    },
    saveApiKey: (backend, key) =>
      inTurn(async () => {
        const { apiKeys = {}, ...settings } = (await read()) ?? { ...defaults }
        const { [backend]: _old, ...others } = apiKeys
        await write(withKeys(settings, key ? { ...others, [backend]: key } : others))
      }),
  }
}
