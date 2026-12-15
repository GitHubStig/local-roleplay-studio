/**
 * `session.json` at version 8 (2026-12-15): music made by ACE Music V1 Flash from a plain brief,
 * in place of ACE-Step 1.5 from a caption shaped for it (ADR 0047). A Cue keeps
 * the story's values and its brief, which an older Cue's caption becomes; its shape, key and
 * lyrics go. A track says which model made it, and its key. The Score drops its tempo range and its
 * avoid list. A Frame's stinger, which never sounded, goes too, and what a player asked of a Cue (its steer), and every Session's music Behaviour. A full copy of version 7's types, so a later change to `shared/` leaves it as it
 * was; what each field means is in `shared/`. The changes from version 7 are marked "v8".
 */
import type { V7 } from './v7.ts'

type Outcome = 'done' | 'declined' | 'unclear'

interface Written {
  model: string
  seconds: number
  thinking?: string
}

interface Subject {
  name: string
  identity: string
}

interface Look {
  subjects: Subject[]
  style: string
}

interface Sheet {
  subject: string
  ticked: boolean
  identity: string
  seed: number
  made?: SheetPicture
}

interface SheetPicture {
  file: string
  views: [string, string, string]
  mirrored: [string, string, string]
  imageModel: string
  createdAt: string
  flaw?: string
  thing: boolean
}

type ImageBackendKind = 'mflux' | 'comfyui'

type ClipKind = 'lead-in' | 'play-out' | 'idle-loop' | 'into-next'

interface Clip {
  kind: ClipKind
  model: string
  file: string
  prompt: string
  speech: boolean
  seconds: number
  seed: number
  next?: string
  timings: { queued?: number; clip: number }
}

interface Figure {
  file: string
  splats: number
  from: string
  timings: { queued?: number; figure: number }
}

interface Scene {
  file: string
  from: string
  splats: number
  pivot: number
  fov: number
  aspect: number
  timings: { queued?: number; scene: number }
}

interface PictureVersion {
  file: string
  upscaled?: string
  scene?: Scene
  figure?: Figure
  lito?: Figure
  clips?: Clip[]
}

interface PictureEdit extends PictureVersion {
  instructions: string[]
  editModel: string
  imageBackend?: ImageBackendKind
  seed: number
  mask?: string
  copied?: boolean
  timings?: { queued?: number; edit: number }
  faces?: FacePass
}

interface FacePass {
  subjects: string[]
  seed: number
  without: boolean
  other?: PictureVersion
  timings: { find: number; faces: number }
}

interface Picture extends PictureVersion {
  imageModel: string
  imageBackend?: ImageBackendKind
  stale?: boolean
  timings?: { queued?: number; image: number }
  edits?: PictureEdit[]
  picked?: number
  faces?: FacePass
}

interface FrameBase {
  index: number
  pictures: Picture[]
  createdAt: string
}

interface ChainImage {
  prompt: string
}

interface FrameImage {
  body: string
  expression: string
  clothing: string
  prompt: string
  blocked?: string
  written: Written
}

interface ChainFrame extends FrameBase {
  image: ChainImage
  written: Written
  action: string | null
  narration: string
  outcome: Outcome
}

interface StoryboardFrame extends FrameBase {
  beat: string
  shown: string[]
  image?: FrameImage
}

interface Person {
  id: string
  name: string
  looks: string
  wears: string
  personality: string
  speaks: string
  background: string
  goal: string
  truths: string[]
}

interface Scenario {
  id: string
  title: string
  description: string
  opening: string
  place: string
  time: string
  style: string
  music: string
  truths: string[]
  people: Person[]
  player?: string
  character?: string
  created?: string
  modified?: string
}

interface SessionSettings {
  textModel: string
  thinking: boolean
  imageModel: string
  steps: number
  // v8: musicBehaviour removed
  musicTaste: string
  imageBackend?: ImageBackendKind
  sheets: boolean
  autoFaces: boolean
}

interface SessionBase {
  id: string
  title: string
  brief: string | null
  scenarioId: string | null
  scenario?: Scenario
  settings: SessionSettings
  seed: number
  createdAt: string
  thumbnail?: string
}

interface ChainSession extends SessionBase {
  kind: 'chain'
  frames: ChainFrame[]
}

interface StoryboardSession extends SessionBase {
  kind: 'storyboard'
  frameCount: number
  look: Look | null
  sheets: Sheet[]
  frames: StoryboardFrame[]
}

interface Character {
  name: string
  age: number
  appearance: string
  personality: string
  voice: string
  background: string
  goal: string
}

interface Persona {
  name: string
  role: string
  appearance: string
}

interface Setting {
  place: string
  time: string
  weather: string
}

interface Cast {
  character: Character
  persona: Persona
  setting: Setting
  truths: string[]
  others: string[]
}

interface Reply {
  internal: string
  actions: string
  dialogue: string
}

interface CueTrack {
  file: string
  /** v8: added */
  model: string
  seconds: number
  bpm: number
  /** v8: added */
  key: string
  /** v8: added */
  planned?: string
  seed: number
  timings: { queued?: number; music: number }
}

interface Score {
  genre: string
  palette: string[]
  atmosphere: string
  // v8: tempo and avoid removed
}

type Decision = 'continue' | 'transition' | 'silence'

type Entry = 'gentle' | 'sharp'

interface FrameMusic {
  cue: string
  reading: string
  decision: Decision
  entry: Entry
  line: string
  written: Written
  hindsight?: true
  // v8: stinger removed
}

interface CueValues {
  mood: string
  energy: 'calm' | 'restrained' | 'building' | 'intense'
  density: 'sparse' | 'layered' | 'full'
  tempo: 'slow' | 'moderate' | 'fast'
  instruments: string[]
  vocals: 'none' | 'choir'
  // v8: shape, key, caption and lyrics removed
  /** v8: added */
  brief: string
}

interface Cue {
  id: string
  start: number
  values?: CueValues
  entry: Entry
  reading: string
  line: string
  // v8: steer removed
  track?: CueTrack
}

interface Delivery {
  pace: 'normal' | 'slow' | 'fast'
  sound: 'none' | 'sigh' | 'laughter' | 'cough'
}

interface Speech {
  file: string
  ref: string
  timings: { queued?: number; audio: number }
  delivery?: Delivery
  undirected?: string
}

interface RoleplayFrame {
  index: number
  message: string | null
  reply: Reply
  outcome?: string
  written: Written
  image?: RoleplayImage
  pictures: Picture[]
  speech?: Speech
  thoughtSpeech?: Speech
  music?: FrameMusic
  createdAt: string
}

interface RoleplayImage extends FrameImage {
  shown: string[]
}

interface RoleplayVoice {
  description: string
  ref?: string
  model?: string
  takes?: number
}

interface RoleplaySession extends SessionBase {
  kind: 'roleplay'
  cast: Cast | null
  look: Look | null
  lookWritten?: Written
  lookBehindCast: boolean
  sheets: Sheet[]
  voice?: RoleplayVoice
  score?: Score
  scoreWritten?: Written
  cues: Cue[]
  hindsight?: {
    chunks: number
    courses: string[]
    written: Written
  }
  frames: RoleplayFrame[]
}

type Session = ChainSession | StoryboardSession | RoleplaySession

export type V8 = Session

type OldCue = Extract<V7, { kind: 'roleplay' }>['cues'][number]

/**
 * An older Cue: its caption is its brief, and its track was made by ACE-Step 1.5 in its key. A
 * silence has no values and no track.
 */
function cueFrom(cue: OldCue): Cue {
  const { values, track, steer: _steer, ...rest } = cue
  if (!values) return rest
  const { shape: _shape, key, caption, lyrics: _lyrics, ...kept } = values
  return {
    ...rest,
    values: { ...kept, brief: caption },
    ...(track ? { track: { ...track, model: 'ACE-Step 1.5', key } } : {}),
  }
}

type OldFrame = Extract<V7, { kind: 'roleplay' }>['frames'][number]

/** An older Frame, its music without the stinger Score the Roleplay could mark on it. */
function frameFrom(frame: OldFrame): RoleplayFrame {
  if (!frame.music) return frame
  const { stinger: _stinger, ...music } = frame.music
  return { ...frame, music }
}

/** Every Session's settings, and a Roleplay's Cues, Score and Frames, as above. */
export function v8(doc: V7): V8 {
  const { musicBehaviour: _behaviour, ...settings } = doc.settings
  if (doc.kind !== 'roleplay') return { ...doc, settings }
  const { score, cues, frames, ...rest } = doc
  return {
    ...rest,
    settings,
    ...(score
      ? { score: { genre: score.genre, palette: score.palette, atmosphere: score.atmosphere } }
      : {}),
    cues: cues.map(cueFrom),
    frames: frames.map(frameFrom),
  }
}
