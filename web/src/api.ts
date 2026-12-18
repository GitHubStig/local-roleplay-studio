import type { RoleplaySession } from './roleplay/api'
export {
  type Backend,
  BACKEND_NAMES,
  BACKEND_WORK,
  type BackendKind,
  type Work,
} from '../../shared/backends.ts'
import type { Backend } from '../../shared/backends.ts'
export {
  backendMachine,
  type MachineKey,
  machineName,
  onMachine,
  unnamedMachine,
} from '../../shared/machines.ts'
export {
  type Clip,
  type ClipAsk,
  type ClipKind,
  type ClipOrder,
  type ClipSize,
} from '../../shared/clips.ts'
import type { ClipAsk, ClipKind, ClipOrder, ClipSize } from '../../shared/clips.ts'
export { type ComfyStatus, type ComfyUses } from '../../shared/comfyui.ts'
import type { ComfyStatus, ComfyUses } from '../../shared/comfyui.ts'
export { type ComparisonExport } from '../../shared/comparison.ts'
import type { ComparisonExport } from '../../shared/comparison.ts'
export { type ClipPromptEvent, type EndEvent, type ProgressEvent } from '../../shared/events.ts'
import type {
  ClipPromptEvent,
  EndEvent,
  FrameEvent as StoredFrameEvent,
  SheetEvent,
  StoryboardEvent as StoredStoryboardEvent,
} from '../../shared/events.ts'
export { type Availability, type Feature, FEATURES } from '../../shared/features.ts'
import type { Feature } from '../../shared/features.ts'
export {
  type EditModel,
  IMAGE_BACKEND_NAMES,
  type ImageModelOption,
  type ImagePrompt,
  SHEET_FLAWS,
  type Upscaler,
} from '../../shared/images.ts'
import type { ImageBackendKind, ImagePrompt } from '../../shared/images.ts'
export { type JobKind } from '../../shared/jobKinds.ts'
import type { JobKind } from '../../shared/jobKinds.ts'
export { type EditOrder } from '../../shared/jobs.ts'
import type { EditOrder, Job as StoredJob } from '../../shared/jobs.ts'
export {
  pickedEdit,
  type Picture,
  type PictureEdit,
  type PicturesDeleted,
} from '../../shared/pictures.ts'
import {
  pickedEdit,
  type Picture,
  type PictureEdit,
  type PicturesDeleted,
} from '../../shared/pictures.ts'
export {
  type Person,
  type Scenario,
  type ScenarioLoadError,
  type ScenarioSummary,
  type Suggestion,
} from '../../shared/scenario.ts'
import type { Scenario } from '../../shared/scenario.ts'
export {
  type ChainFrame,
  type Look,
  MAX_SHOWN,
  type Outcome,
  SESSION_TITLE_LENGTH,
  type SessionKind,
  type Sheet,
  sheetsSettled,
  type StoryboardFrame,
  type Subject,
  type Written,
} from '../../shared/session.ts'
import type {
  ChainSession as StoredChainSession,
  FrameImage,
  Look,
  Phase,
  SessionBase as StoredSessionBase,
  SessionKind,
  StoryboardFrame,
  StoryboardSession as StoredStoryboardSession,
} from '../../shared/session.ts'
import type { FolderCheck as StoredFolderCheck } from '../../shared/sessionsFolder.ts'
export {
  type Quantize,
  type SeedMode,
  type SessionSettings,
  type SizePreset,
} from '../../shared/settings.ts'
import type { SavedSettings, SentSettings } from '../../shared/settings.ts'
import type { ErrorBody } from '../../shared/errors.ts'
export type { SettingsOptions, TextModelList } from '../../shared/settings.ts'
export type { Expansion, ScenarioList, Suggested } from '../../shared/scenario.ts'
export type { Health, Loaded, SessionSummary } from '../../shared/session.ts'
export type { Queue } from '../../shared/jobs.ts'
export type {
  KnownFolder,
  PickedFolder,
  ServerOs,
  SessionsFolderInfo,
} from '../../shared/sessionsFolder.ts'
export {
  PART_LABELS,
  SESSION_PARTS,
  type SessionContents,
  type SessionCounts,
  type SessionPart,
  type SessionSizes,
} from '../../shared/sessionContents.ts'
import type { SessionContents, SessionSizes } from '../../shared/sessionContents.ts'
export { bytes } from '../../shared/bytes.ts'
export {
  type Amount,
  KEEP_ALL,
  type KeepOptions,
  type KeepPreview,
  type LeftOut,
  type Removed,
  SOUND_KINDS,
  SOUND_LABELS,
  type SoundKind,
  THREE_D_KINDS,
  THREE_D_LABELS,
  type ThreeDKind,
} from '../../shared/keep.ts'
import type { KeepOptions, KeepPreview, LeftOut, Removed } from '../../shared/keep.ts'
export { type ClonedSession, exportName, type ImportedSession } from '../../shared/sessionZip.ts'
import type { ClonedSession, ImportedSession } from '../../shared/sessionZip.ts'
import type { Health, Loaded, SessionSummary } from '../../shared/session.ts'
import type { Queue } from '../../shared/jobs.ts'
import type { Expansion, ScenarioList, Suggested } from '../../shared/scenario.ts'
import type { SettingsOptions, TextModelList } from '../../shared/settings.ts'
import type { PickedFolder, SessionsFolderInfo } from '../../shared/sessionsFolder.ts'
export { type Figure, type Scene } from '../../shared/threeD.ts'
import type { StyleScores } from './styleScores'
/** Where pictures are made: mflux (Apple Silicon Macs) or a ComfyUI server (any machine). */
export type ImageBackend = ImageBackendKind

export class ApiError extends Error {
  readonly status: number
  readonly issues: string[]

  constructor(message: string, status: number, issues: string[] = []) {
    super(message)
    this.status = status
    this.issues = issues
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init)
  if (!res.ok) {
    const body: Partial<ErrorBody> = await res.json().catch(() => ({}))
    throw new ApiError(body.error ?? `Request failed: ${res.status}`, res.status, body.issues)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export const getHealth = () => request<Health>('/api/health')

export const getSettings = () => request<Settings>('/api/settings')

export const getSessionsFolder = () => request<SessionsFolderInfo>('/api/sessions-folder')

/** Opens the folder dialog on the machine the server runs on; null if the player cancels. */
export const pickSessionsFolder = () =>
  request<PickedFolder>('/api/sessions-folder/pick', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })

const withPath = (method: string, path: string): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ path }),
})

/** Whether a folder can hold Sessions, and how many it does. Moves nothing. */
export const checkSessionsFolder = (path: string) =>
  request<FolderCheck>('/api/sessions-folder/check', withPath('POST', path))

/** Keeps Sessions in the folder from now on; '' for the default. */
export const moveSessionsFolder = (path: string) =>
  request<SessionsFolderInfo>('/api/sessions-folder', withPath('PUT', path))

/** Stops offering a folder used before; its Sessions stay where they are. */
export const forgetSessionsFolder = (path: string) =>
  request<SessionsFolderInfo>('/api/sessions-folder/forget', withPath('POST', path))

export const getSettingsOptions = () => request<SettingsOptions>('/api/settings/options')

/**
 * Checks a ComfyUI at an address not saved yet ('' for its usual one here), for the Image Model,
 * the upscaler and voices that would run there.
 */
export const checkComfyUI = (address: string, uses: ComfyUses) =>
  request<ComfyStatus>('/api/settings/comfyui', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, ...uses }),
  })

/** The models on a text Backend that isn't saved yet; without `apiKey`, with its saved one. */
export const listTextModels = (backend: Backend & { apiKey?: string }) =>
  request<TextModelList>('/api/settings/text-models', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(backend),
  })

export const saveSettings = (settings: Settings) =>
  request<Settings>('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  })

export const getScenarios = () => request<ScenarioList>('/api/scenarios')

export const getScenario = (id: string) => request<Scenario>(`/api/scenarios/${id}`)

/** Saves a Scenario over its file in the player's `scenarios/`. */
export const saveScenario = (id: string, scenario: Scenario) =>
  request<Scenario>(`/api/scenarios/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenario }),
  })

/** A new Scenario of the player's, under a new id: the page's, or an imported file's text. */
export const createScenario = (from: { scenario: Scenario } | { markdown: string; name: string }) =>
  post<Scenario>('/api/scenarios', from)

export const deleteScenario = (id: string) =>
  request<void>(`/api/scenarios/${id}`, { method: 'DELETE' })

/**
 * A suggestion for one part of the Scenario as it stands, building on `notes` (what's typed there);
 * another each time it's asked.
 */
export const suggestPart = (scenario: Scenario, field: string, notes = '') =>
  post<Suggested>('/api/scenarios/suggest', { scenario, field, notes })

/**
 * Expand, as the Scenario page opens: names the People and who's who, and suggests for blanks. Sent
 * the Scenario as it stands when there's one, so what's been edited stands.
 */
export const expandScenario = (
  from: { scenario: Scenario } | { scenarioId: string } | { brief: string },
  signal?: AbortSignal,
) =>
  request<Expansion>('/api/scenarios/expand', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(from),
    signal,
  })

/** What each kind of clip is called (ADR 0025), in the order they're offered and listed. */
export const CLIP_KIND_NAMES: Record<ClipKind, string> = {
  'lead-in': 'Lead In',
  'idle-loop': 'Idle Loop',
  'play-out': 'Play out',
  'into-next': 'Into Next',
}

/** What each clip size is called, in the order they're offered. */
export const CLIP_SIZE_NAMES: Record<ClipSize, string> = { small: 'Small', large: 'Large' }

/** What a Frame's picture can be made into in 3D, by the field it's kept in. */
export type Made3d = 'scene' | 'figure' | 'lito'

/** The Feature each kind of 3D needs. */
export const MADE3D_FEATURE: Record<Made3d, Feature> = {
  scene: 'scenes',
  figure: 'figures',
  lito: 'lito',
}

/**
 * A picture as it's shown and used: with its picked version's files (an edit's, ADR 0021) in place
 * of its render's, so what's upscaled, made into 3D, viewed or counted as its clips is that
 * version.
 */
export function asPicked(picture: Picture): Picture {
  const edit = pickedEdit(picture)
  if (!edit) return picture
  const { file, upscaled, scene, figure, lito, clips } = edit
  return { ...picture, file, upscaled, scene, figure, lito, clips }
}

/** A Frame of any kind, as far as its pictures go. */
export interface PicturedFrame {
  index: number
  /** Its Image Prompt, once written (a Chain Frame's always is). */
  image?: { prompt: ImagePrompt }
  /** One per Image Model it was rendered with, oldest first; none until rendered. */
  pictures: Picture[]
}

/**
 * The picture a Frame has to show, as stored: its picture by `model` (the Session's), or else its
 * latest, which is then changed since render (as `shownPicture` on the server).
 */
export const framePicture = (frame: PicturedFrame, model: string): Picture | undefined =>
  frame.pictures.find((p) => p.imageModel === model) ?? frame.pictures.at(-1)

/** The picture a Frame shows (`framePicture`), as its picked version (`asPicked`). */
export function shownPicture(frame: PicturedFrame, model: string): Picture | undefined {
  const picture = framePicture(frame, model)
  return picture && asPicked(picture)
}

/** `image` is a version of this picture: its render, or one of its edits. */
export const hasVersion = (picture: Picture, image: string): boolean =>
  picture.file === image || !!picture.edits?.some((e) => e.file === image)

/**
 * The image that shows a Session on Home: `thumbnail`, for as long as it exists, or else the
 * newest Frame's picture (as `homeImage` on the server).
 */
export function homeImage(
  frames: readonly PicturedFrame[],
  model: string,
  thumbnail?: string,
): string | null {
  if (thumbnail && frames.some((f) => f.pictures.some((p) => hasVersion(p, thumbnail)))) {
    return thumbnail
  }
  return frames.map((f) => shownPicture(f, model)?.file).filter(Boolean).at(-1) ?? null
}

/** A picture's edits by edit model `model`, oldest first: a line of its own from the Original. */
export const editLine = (picture: Picture, model: string): PictureEdit[] =>
  (picture.edits ?? []).filter((e) => e.editModel === model)

/** A picture's Image Prompt changed since it was rendered, or it's by another Image Model. */
export const changedSinceRender = (picture: Picture, model: string): boolean =>
  !!picture.stale || picture.imageModel !== model

/** The most Frames a Storyboard has (`FRAME_COUNT.max` on the server). */
export const MAX_FRAMES = 32

/** What each kind of Session is called on screen. */
export const KIND_LABELS: Record<SessionKind, string> = {
  chain: 'Chain',
  storyboard: 'Storyboard',
  roleplay: 'Roleplay',
}

/** `download`: a model is downloading, the first time it's used, before it renders or speaks. */
export type Activity = Phase

/** What the screens say while a model downloads. */
export const DOWNLOADING = 'Downloading the model (first use only)…'

/** A Storyboard Frame's sentences are written: it has an image, and can be edited and rendered. */
export const isWritten = (
  frame: StoryboardFrame,
): frame is StoryboardFrame & { image: FrameImage } => frame.image !== undefined

/** An upscale's stream: ends with the Session, the Frame now upscaled. */

export const post = <T>(path: string, body?: unknown) =>
  request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

/**
 * What a new Session starts from: a saved Scenario or a typed Brief, and the Scenario as the
 * Scenario page left it; whether it has reference sheets, when not as Settings have it.
 */
export type SessionStart =
  & { kind: SessionKind; frameCount?: number; scenario?: Scenario; sheets?: boolean }
  & ({ scenarioId: string; brief?: never } | { brief: string; scenarioId?: never })

export const createSession = (start: SessionStart) => post<Session>('/api/sessions', start)

export const getSession = (id: string) => request<Session>(`/api/sessions/${id}`)

/** Whether a Chain renders each Frame as it's made. */
/**
 * Switches a Session's Image Model, by name, to one a Backend listed can render, and the kind of
 * backend it would rather render on (ADR 0022); it comes back with its steps reset to that model's
 * default.
 */
export const setImageModel = <S>(id: string, imageModel: string, imageBackend?: ImageBackend) =>
  put<S>(`/api/sessions/${id}/image-model`, { imageModel, imageBackend })

/**
 * Switches a Session's Text Model, by name (ADR 0037); its Thinking stays as it started. What's
 * being written finishes on the old one, as do jobs queued before.
 */
export const setTextModel = <S>(id: string, textModel: string) =>
  put<S>(`/api/sessions/${id}/text-model`, { textModel })

/** Chooses the image that shows a Session on Home, or with null goes back to the newest picture. */
export const setThumbnail = (id: string, image: string | null) =>
  image === null
    ? request<Session>(`/api/sessions/${id}/thumbnail`, { method: 'DELETE' })
    : put<Session>(`/api/sessions/${id}/thumbnail`, { image })

/**
 * Deletes every picture by one Image Model in a Session, with its upscales and 3D (Compare's
 * hidden columns); not the Session's own model. It comes back with how many pictures went.
 */
export const deleteModelPictures = (id: string, imageModel: string) =>
  request<PicturesDeleted>(
    `/api/sessions/${id}/pictures?imageModel=${encodeURIComponent(imageModel)}`,
    { method: 'DELETE' },
  )

export const listSessions = () => request<SessionSummary[]>('/api/sessions')

/** Renames a Session (`SESSION_TITLE_LENGTH` at most, once trimmed); it comes back as saved. */
export const renameSession = <S>(id: string, title: string) =>
  request<S>(`/api/sessions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  })

export const deleteSession = (id: string) =>
  request<void>(`/api/sessions/${id}`, { method: 'DELETE' })

/** Each Session's size on disk, by id, worked out as asked. */
export const getSessionSizes = () => request<SessionSizes>('/api/session-sizes')

/** What a Session holds: its size by part, and its counts. */
export const getSessionContents = (id: string) =>
  request<SessionContents>(`/api/sessions/${id}/contents`)

/**
 * Where a Session export downloads from: its zip, written as it's read; with `leftOut`, only
 * what's ticked.
 */
export const exportUrl = (id: string, leftOut?: LeftOut) =>
  `/api/sessions/${id}/export` +
  (leftOut ? `?leave=${encodeURIComponent(JSON.stringify(leftOut))}` : '')

/** What there is to keep or leave out of a Session, each with its size on its own. */
export const getKeepOptions = (id: string) => request<KeepOptions>(`/api/sessions/${id}/keep`)

/** What a choice of ticks keeps and leaves out; nothing changes. */
export const previewKeep = (id: string, leftOut: LeftOut, signal?: AbortSignal) =>
  request<KeepPreview>(`/api/sessions/${id}/keep`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ leftOut }),
    signal,
  })

/** Remove the rest: leaves out of the Session itself what isn't ticked, for good. */
export const removeLeftOut = (id: string, leftOut: LeftOut) =>
  request<Removed>(`/api/sessions/${id}/remove`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ leftOut }),
  })

/** Clones a Session as a new one: all of it, or what `leftOut` doesn't leave out. */
export const cloneSession = (id: string, leftOut?: LeftOut) =>
  request<ClonedSession>(`/api/sessions/${id}/clone`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(leftOut ? { leftOut } : {}),
  })

/**
 * Uploads a Session export to be imported as a new Session, saying how much is sent as it goes
 * (`onSent`); a fetch can't tell an upload's progress, so it's an XMLHttpRequest. Aborting `signal`
 * stops it, rejecting with an AbortError, and the server keeps nothing of it.
 */
export function importSession(
  zip: Blob,
  onSent: (sent: number, total: number) => void,
  signal: AbortSignal,
): Promise<ImportedSession> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/sessions/import')
    xhr.setRequestHeader('Content-Type', 'application/zip')
    xhr.upload.onprogress = (e) => onSent(e.loaded, e.total || zip.size)
    xhr.onload = () => {
      let body: Partial<ErrorBody> & Partial<ImportedSession> = {}
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        // No JSON: said below by its status.
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as ImportedSession)
      else reject(new ApiError(body.error ?? `The import failed: ${xhr.status}`, xhr.status))
    }
    xhr.onerror = () =>
      reject(new ApiError("The upload failed: can the app's server be reached?", 0))
    xhr.onabort = () => reject(new DOMException('The import was cancelled', 'AbortError'))
    if (signal.aborted) return reject(new DOMException('The import was cancelled', 'AbortError'))
    signal.addEventListener('abort', () => xhr.abort(), { once: true })
    xhr.send(zip)
  })
}

/** Shows a Session's folder in the server machine's file manager (only from that machine). */
export const openSessionFolder = (id: string) =>
  request<void>(`/api/sessions/${id}/open-folder`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })

/**
 * Undoes a Chain's Frames from `from` on, as the player saw it with Frame `latest` the latest, so a
 * repeat can't undo more; returns the updated Session.
 */
export const undoFrames = (id: string, from: number, latest: number) =>
  request<ChainSession>(`/api/sessions/${id}/frames/${from}?latest=${latest}`, { method: 'DELETE' })

/**
 * Deletes a Chain's Frame `index`, any but the Opening Frame, as the player saw the Chain: its
 * Frame count and the Frame's `createdAt`, so a repeat can't delete the next. Returns the updated
 * Session, the Frames after it numbered down.
 */
export const deleteChainFrame = (
  id: string,
  index: number,
  seen: { frames: number; createdAt: string },
) => post<ChainSession>(`/api/sessions/${id}/frames/${index}/delete`, seen)

export const put = <T>(path: string, body: unknown) =>
  request<T>(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

/** Replaces a Storyboard Frame's own sentences, typed by hand, and who it shows. */
export const saveFrameBody = (id: string, index: number, body: string, shown: string[]) =>
  put<StoryboardSession>(`/api/sessions/${id}/frames/${index}`, { body, shown })

/** Replaces one Beat of a Storyboard's plan, and who it shows; only before its Frames are written. */
export const saveBeat = (id: string, index: number, beat: string, shown: string[]) =>
  put<StoryboardSession>(`/api/sessions/${id}/frames/${index}`, { beat, shown })

/**
 * Adds a Beat to a Storyboard's plan at `at` (0 to its number of Frames), the Frames from there on
 * moving up one; only before its Frames are written. Without `shown`, it shows who the Frame
 * before it does.
 */
export const insertBeat = (id: string, at: number, beat: string, shown?: string[]) =>
  post<StoryboardSession>(`/api/sessions/${id}/beats`, { at, beat, shown })

/**
 * Removes Beat `index` from a Storyboard's plan, the Frames after it moving down one; only before
 * its Frames are written. `seen` is the plan as shown, so a repeat can't remove the next Beat.
 */
export const removeBeat = (
  id: string,
  index: number,
  seen: { frames: number; createdAt: string },
) => post<StoryboardSession>(`/api/sessions/${id}/frames/${index}/delete`, seen)

/**
 * Puts a Storyboard's Beats in a new `order` (the index each had, in its new place); only before
 * its Frames are written. `seen` is their lines as shown, in the old order: a plan changed since
 * is refused.
 */
export const reorderBeats = (id: string, order: number[], seen: string[]) =>
  put<StoryboardSession>(`/api/sessions/${id}/beats/order`, { order, seen })

/**
 * Takes a Storyboard back to its plan (every Frame's sentences and pictures go), or a Roleplay back
 * to its Cast (every exchange goes, the opening too).
 */
export const restartSession = <S extends StoryboardSession | RoleplaySession>(id: string) =>
  post<S>(`/api/sessions/${id}/restart`)

/**
 * Makes a new Chain to carry on from Frame `index` by Actions, with its pictures: from a
 * Storyboard, its Frames up to that one; from a Roleplay, that pictured Frame as its Opening Frame.
 * The Session it's made from stays as it is.
 */
export const chainFromFrame = (id: string, index: number) =>
  post<ChainSession>(`/api/sessions/${id}/frames/${index}/chain`)

/** Replaces a Chain Frame's Image Prompt, typed by hand; its pictures are then out of date. */
export const saveChainPrompt = (id: string, index: number, prompt: string) =>
  put<ChainSession>(`/api/sessions/${id}/frames/${index}`, { prompt })

/** A Storyboard's or a Roleplay's sheet of `subject`, by the Subject's name. */
const sheetPath = (id: string, subject: string, rest = '') =>
  `/api/sessions/${id}/sheets/${encodeURIComponent(subject)}${rest}`

/** Makes a reference sheet again with the next seed; only before the story begins. */
export const redoSheet = (id: string, subject: string) =>
  post<StoryboardSession | RoleplaySession>(sheetPath(id, subject, '/redo'))

/** Ticks a Subject's sheet (its face repainted from it) or unticks it; only before the story begins. */
export const tickSheet = (id: string, subject: string, ticked: boolean) =>
  put<StoryboardSession | RoleplaySession>(sheetPath(id, subject), { ticked })

/**
 * Whether a Session with reference sheets gives each render and edit its face pass as it's made, or
 * only a picture it's asked for (Faces from sheets, ADR 0046). Any time.
 */
export const setAutoFaces = (id: string, on: boolean) =>
  put<StoryboardSession | RoleplaySession>(`/api/sessions/${id}/auto-faces`, { on })

/** A Session's reference sheets turned on or off, until its story begins. */
export const setSheets = (id: string, on: boolean) =>
  put<StoryboardSession | RoleplaySession>(`/api/sessions/${id}/sheets`, { on })

/**
 * Change…: the Subject's identity rewritten by the Text Model with `note` ("green eyes"), answered
 * (`identity`) but not saved: saved in the Look, its sheet is made again from it.
 */
export const changeSheet = (
  id: string,
  subject: string,
  note: string,
  onEvent: (event: SheetEvent | EndEvent) => void,
) => streamEvents<SheetEvent>(sheetPath(id, subject, '/change'), { note }, ['identity'], onEvent)

/** Replaces a Storyboard's Look; only before its Frames are written. */
export const saveLook = (id: string, look: Look) =>
  put<StoryboardSession>(`/api/sessions/${id}/look`, look)

export async function cancelFrame(id: string): Promise<void> {
  await fetch(`/api/sessions/${id}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
}

export const imageUrl = (sessionId: string, file: string) =>
  `/api/sessions/${sessionId}/images/${file}`

/**
 * Queues a Session's comparison to be written as a page (an `export` job, which says where on the
 * server its folder is); sends back the Session's jobs.
 */
export const exportComparison = (id: string, comparison: ComparisonExport) =>
  post<Job[]>(`/api/sessions/${id}/export`, comparison)

/**
 * The Compare dialog's style scores against Frame `base`, for these Image Models (ids), from the
 * pictures the last `style` job embedded; a 404 until there's been one.
 */
export const getStyleScores = (id: string, base: number, models: readonly string[]) =>
  request<StyleScores>(
    `/api/sessions/${id}/style-scores?base=${base}&models=${encodeURIComponent(models.join(','))}`,
  )

/** The latest preview of a render in progress (ComfyUI's), asked for again at each step. */
export const previewUrl = (sessionId: string, step: number) =>
  `/api/sessions/${sessionId}/preview?step=${step}`

/** Splits a server-sent event stream into parsed events, across arbitrary chunk boundaries. */
export function createSseParser<E>(onEvent: (event: E) => void) {
  let buffer = ''
  return (chunk: string) => {
    buffer += chunk
    let end: number
    while ((end = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      const data = block.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6))
      if (data.length) onEvent(JSON.parse(data.join('\n')))
    }
  }
}

/**
 * POSTs to a streaming route and reports its events. `finalTypes` are the events that end the
 * work; a stream that closes without one is reported as a failure (a lost connection).
 */
/** Streams a POST's server-sent events to `onEvent` until one of `finalTypes`, or an end. */
export async function streamEvents<E extends { type: string }>(
  path: string,
  body: unknown,
  finalTypes: string[],
  onEvent: (event: E | EndEvent) => void,
): Promise<void> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({}))
    throw new ApiError(err.error ?? `Request failed: ${res.status}`, res.status)
  }
  let finished = false
  const parse = createSseParser<E>((event) => {
    if ([...finalTypes, 'failed', 'cancelled'].includes(event.type)) finished = true
    onEvent(event)
  })
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  for (let r = await reader.read(); !r.done; r = await reader.read()) parse(r.value)
  if (!finished) {
    onEvent({ type: 'failed', message: 'Lost connection to the server', sessionDiscarded: false })
  }
}

/**
 * Runs a Chain Frame (the Opening Frame when `action` is null), reporting its progress; `render`
 * off (this browser's switch) has it saved without its render queued.
 */
export const streamFrame = (
  sessionId: string,
  action: string | null,
  onEvent: (event: FrameEvent) => void,
  render = true,
) =>
  streamEvents<FrameEvent>(
    `/api/sessions/${sessionId}/frames`,
    { ...(action !== null && { action }), render },
    ['committed', 'declined', 'unclear', 'unchanged'],
    onEvent,
  )

/** Plans a Storyboard, reporting its Look and Beats as they arrive. */
export const planStoryboard = (sessionId: string, onEvent: (event: StoryboardEvent) => void) =>
  streamEvents<StoryboardEvent>(`/api/sessions/${sessionId}/plan`, {}, ['planned'], onEvent)

/** Writes a Storyboard's Frames from its reviewed plan, reporting each as it's saved. */
export const writeStoryboard = (sessionId: string, onEvent: (event: StoryboardEvent) => void) =>
  streamEvents<StoryboardEvent>(`/api/sessions/${sessionId}/write`, {}, ['written'], onEvent)

/** Edits one Storyboard Frame through the Text Model, following an Action. */
export const editStoryboardFrame = (
  sessionId: string,
  index: number,
  action: string,
  onEvent: (event: StoryboardEvent) => void,
) =>
  streamEvents<StoryboardEvent>(
    `/api/sessions/${sessionId}/frames/${index}/edit`,
    { action },
    ['edited'],
    onEvent,
  )

// --- Background work, queued per Session: every kind's.

export const getQueue = () => request<Queue>('/api/queue')

/** A Session's jobs (a Roleplay's or a Chain's), in the order queued; several may run, one per machine. */
export const listJobs = (id: string) => request<Job[]>(`/api/sessions/${id}/jobs`)

/** Queues a job on a Frame; returns the whole queue. Asking twice for the same job queues it once. */
export const queueJob = (id: string, kind: JobKind, frameIndex: number) =>
  post<Job[]>(`/api/sessions/${id}/jobs`, { kind, frameIndex })

/** Queues a clip of a Frame's picture (`ClipOrder`); returns the queue. */
export const queueClip = (id: string, frameIndex: number, clip: ClipOrder) =>
  post<Job[]>(`/api/sessions/${id}/jobs`, { kind: 'clip', frameIndex, clip })

/**
 * Has the Text Model write a clip's prompt for Frame `index`, for the player to edit; nothing is
 * saved. With `revise`, it rewrites the prompt a clip was made from, by what was wrong with it.
 */
export const writeClipPrompt = (
  id: string,
  index: number,
  ask: ClipAsk,
  onEvent: (event: ClipPromptEvent | EndEvent) => void,
  revise?: { prompt: string; problem: string },
) =>
  streamEvents<ClipPromptEvent>(
    `/api/sessions/${id}/frames/${index}/clip-prompt`,
    { ...ask, ...(revise && { revise }) },
    ['clip-prompt'],
    onEvent,
  )

/** Queues an edit of a Frame's picture (`EditOrder`); returns the queue. */
export const queueEdit = (id: string, frameIndex: number, edit: EditOrder) =>
  post<Job[]>(`/api/sessions/${id}/jobs`, { kind: 'edit', frameIndex, edit })

/** Picks which version of a Frame's picture is the picture (0 for its render); returns the Session. */
export const pickVersion = <S>(id: string, index: number, picked: number) =>
  put<S>(`/api/sessions/${id}/pictures/${index}/picked`, { picked })

/**
 * Uses the render before its face pass for a Frame's picture (`without`), or its faces from the
 * sheets again; returns the Session.
 */
export const useFaces = <S>(id: string, index: number, without: boolean) =>
  put<S>(`/api/sessions/${id}/pictures/${index}/faces`, { without })

/** Deletes edit `version` of a Frame's picture, the newest by its edit model; returns the Session. */
export const deleteNewestEdit = <S>(id: string, index: number, version: number) =>
  request<S>(`/api/sessions/${id}/pictures/${index}/edits/${version}`, { method: 'DELETE' })

/** Deletes the upscale of a Frame's shown picture, keeping the picture; returns the Session. */
export const deleteUpscale = <S>(id: string, index: number) =>
  request<S>(`/api/sessions/${id}/pictures/${index}/upscale`, { method: 'DELETE' })

/** Puts a failed job back in the queue; returns the queue. */
export const retryJob = (id: string, jobId: string) =>
  post<Job[]>(`/api/sessions/${id}/jobs/${jobId}/retry`)

/** Cancels a queued or running job, or dismisses a failed or done one; returns the queue. */
export const cancelJob = (id: string, jobId: string) =>
  request<Job[]>(`/api/sessions/${id}/jobs/${jobId}`, { method: 'DELETE' })

/** Cancels everything running and queued in a Session; what's finished stays. Returns the queue. */
export const cancelAllJobs = (id: string) =>
  request<Job[]>(`/api/sessions/${id}/jobs`, { method: 'DELETE' })

/** Dismisses a Session's finished jobs, done and failed, leaving the rest; returns the queue. */
export const dismissFinishedJobs = (id: string) =>
  request<Job[]>(`/api/sessions/${id}/jobs/finished`, { method: 'DELETE' })

/**
 * Settings as the browser has them: what's stored, and the API keys' two one-way fields: those with
 * a key saved, as sent (`SentSettings`), and keys to replace, as saved (`SavedSettings`).
 */
export type Settings = SavedSettings & Partial<Pick<SentSettings, 'apiKeysSet'>>

/**
 * What loading a Session adds to what's stored (`Loaded`): only `getSession` sends it, so a Session
 * the screens hold may be without it.
 */
export type LoadedPart = Partial<Loaded>
export type SessionBase = StoredSessionBase & LoadedPart
export type ChainSession = StoredChainSession & LoadedPart
export type StoryboardSession = StoredStoryboardSession & LoadedPart
export type Session = ChainSession | StoryboardSession | RoleplaySession

/** A job as the browser is sent it. */
export type Job = StoredJob

export type FrameEvent = StoredFrameEvent | EndEvent
export type StoryboardEvent = StoredStoryboardEvent | EndEvent

/** A folder to move to, checked: a folder that can't be used is answered as an error instead. */
export type FolderCheck = Extract<StoredFolderCheck, { ok: true }>
