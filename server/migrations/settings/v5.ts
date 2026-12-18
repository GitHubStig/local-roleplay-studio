/**
 * `settings.json` at version 5 (2026-12-18): the names the player gives each Machine, by its key
 * (`here`, or its host). A full copy of version 4's types, so a later change to `shared/` leaves it
 * as it was; what each field means is in `shared/settings.ts`. The change from version 4 is marked
 * "v5".
 */
import type { V4 } from './v4.ts'

type BackendKind = 'here' | 'comfyui' | 'ollama' | 'openai'

interface Backend {
  id: string
  kind: BackendKind
  address: string
}

type Work = 'text' | 'images' | 'upscale' | 'edits' | 'voices'

type Feature =
  | 'images'
  | 'upscale'
  | 'edits'
  | 'voices'
  | 'scenes'
  | 'figures'
  | 'lito'
  | 'style'
  | 'video'
  | 'sheets'

type Quantize = null | 4 | 8

type Upscaler = 'seedvr2-7b' | 'seedvr2-3b'

type EditModel =
  | 'qwen-image-2.1-edit'
  | 'qwen-image-2.1-turbo-edit'
  | 'flux3-klein-edit'
  | 'fibo-2.0-dev-edit'
  | 'fibo-2.0-edit-turbo'

type ClipSize = 'small' | 'large'

interface SettingsFile {
  backends: Backend[]
  /** v5: added */
  machineNames: Record<string, string>
  runOn: Record<Work, string>
  textModel: string
  thinking: boolean
  imageModel: string
  steps: number
  size: string
  quantize: Quantize
  stepCache: null | 0.25 | 0.4 | 0.5
  float16: 'auto' | 'on' | 'off'
  previews: boolean
  seedMode: 'random' | 'fixed'
  seed: number
  upscaler: Upscaler
  editModel: EditModel
  editQuantize: Quantize
  faceEditModel: EditModel
  sheetImageModel: string
  videoModel: string
  videoSizes?: Record<string, ClipSize>
  videoOn?: string
  musicOn?: string
  features: Record<Feature, boolean>
  limits: boolean
  callLog: boolean
  music: boolean
  musicTaste: string
  sessionsFolder: string
  sessionsFolders: string[]
  /** The API keys, by Backend id, kept out of Settings (`SettingsStore`). */
  apiKeys?: Record<string, string>
}

export type V5 = SettingsFile

/** Version 4 to 5: no Machine is named yet, so each is called as it was. */
export function v5(doc: V4): V5 {
  return { ...doc, machineNames: {} }
}
