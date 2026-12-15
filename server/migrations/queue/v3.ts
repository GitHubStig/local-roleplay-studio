/**
 * `queue.json` at version 3 (2026-12-15): no `steer` jobs, as a Cue is no longer written again as the
 * player asks. A full copy of version 2's types, so a later change to `shared/` leaves it as it was;
 * what each field means is in `shared/jobs.ts`. The change from version 2 is marked "v3".
 */
import type { V2 } from './v2.ts'

type JobKind =
  | 'look'
  | 'sheet'
  | 'picture'
  | 'render'
  | 'upscale'
  | 'voice'
  | 'speak'
  | 'speak-thought'
  | 'scene'
  | 'figure'
  | 'lito'
  | 'style'
  | 'edit'
  | 'clip'
  | 'direct'
  | 'score-roleplay'
  | 'music'
  // v3: 'steer' removed
  | 'export'

type Phase = 'text' | 'queued' | 'image' | 'audio' | 'download' | 'faces'

type ImageBackendKind = 'mflux' | 'comfyui'

type EditModel =
  | 'qwen-image-2.1-edit'
  | 'qwen-image-2.1-turbo-edit'
  | 'flux3-klein-edit'
  | 'fibo-2.0-dev-edit'
  | 'fibo-2.0-edit-turbo'

interface EditOrder {
  instruction: string
  camera: boolean
  model?: EditModel
  backend?: ImageBackendKind
  mask?: string
  retry?: boolean
}

interface ClipOrder {
  kind: 'lead-in' | 'play-out' | 'idle-loop' | 'into-next'
  prompt: string
  seconds: number
  speech: boolean
  model?: string
}

interface ImageChoice {
  imageModel: string
  steps: number
  imageBackend?: ImageBackendKind
}

interface TextChoiceKept {
  textModel: string
  thinking: boolean
}

interface ComfyFile {
  filename: string
  subfolder: string
  type: string
}

interface ComfyTraces {
  prompts: { base: string; promptId: string }[]
  uploads: { base: string; file: ComfyFile }[]
}

interface FacesStep {
  subjects: string[]
  skipped?: string
  untouched?: boolean
  missed?: string[]
}

interface Job {
  id: string
  kind: JobKind
  frameIndex: number
  status: 'queued' | 'running' | 'failed' | 'done'
  phase?: Phase
  progress?: { step: number; total: number }
  error?: string
  createdAt: string
  startedAt?: string
  endedAt?: string
  machine: string
  image?: ImageChoice
  text?: TextChoiceKept
  imageBackend?: ImageBackendKind
  edit?: EditOrder
  clip?: ClipOrder
  sheet?: { subject: string }
  faces?: FacesStep
  export?: { folder: string }
  comfy?: ComfyTraces
  resume?: ComfyTraces
}

interface QueueFile {
  sessions: { sessionId: string; jobs: Job[] }[]
}

export type V3 = QueueFile

/** The queue without its `steer` jobs, waiting or done: nothing runs them now. */
export function v3(doc: V2): V3 {
  return {
    ...doc,
    sessions: doc.sessions.map((s) => ({
      ...s,
      jobs: s.jobs.flatMap((job): Job[] =>
        job.kind === 'steer' ? [] : [{ ...job, kind: job.kind }]
      ),
    })),
  }
}
