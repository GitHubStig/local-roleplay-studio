/**
 * `settings.json` at version 4 (2026-12-15): no music Behaviour (Steady, Follows the story,
 * Cinematic), which hardly changed the music (docs/bench/music-director/README.md). A full copy of
 * version 3's types, so a later change to `shared/` leaves it as it was; what each field means is in
 * `shared/settings.ts`. The change from version 3 is marked "v4".
 */
import type { V3 } from './v3.ts'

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
  // v4: musicBehaviour removed
  musicTaste: string
  sessionsFolder: string
  sessionsFolders: string[]
  /** The API keys, by Backend id, kept out of Settings (`SettingsStore`). */
  apiKeys?: Record<string, string>
}

export type V4 = SettingsFile

/** Version 3 to 4: the Behaviour goes; every Roleplay's music follows the story, as its default did. */
export function v4({ musicBehaviour: _behaviour, ...doc }: V3): V4 {
  return doc
}
