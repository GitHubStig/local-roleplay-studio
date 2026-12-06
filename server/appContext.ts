/**
 * What the app lends each part's routes (`app.ts` builds it): the stores and services, the queue,
 * the Session locks and streams, and what Settings and this machine allow now.
 */
import type { AppDeps, LockKind, StreamEvent } from './app.ts'
import type { Backend } from '../shared/backends.ts'
import type { Availabilities, Feature } from '../shared/features.ts'
import type { FrameDeps } from './frames.ts'
import type { ChainSession, Phase, Session, StoryboardSession } from '../shared/session.ts'
import { Refusal } from './refusal.ts'
import type { ImageBackendKind, Upscaler } from '../shared/images.ts'
import type { ClipSize } from '../shared/clips.ts'
import type { SessionJobs } from './jobs.ts'
import type { EditOrder } from '../shared/jobs.ts'
import type { JobKind } from '../shared/jobKinds.ts'
import type { HeavyJob } from './machine.ts'
import type { Previews } from './previews.ts'
import type { RenderQueue } from './renderQueue.ts'
import { briefScenario } from './scenario.ts'
import type { Scenario } from '../shared/scenario.ts'
import type { TextChoice } from './text/backend.ts'

export interface AppContext {
  deps: AppDeps
  /**
   * Takes the Session's lock, or returns a 409 saying what holds it; for work that ends after its
   * route answers (an export's download), which releases it with `unlock`. Otherwise `locked`.
   */
  lock(id: string, kind: LockKind): Response | null
  unlock(id: string): void
  /** Every Session's background work. */
  jobs: SessionJobs
  /** The streamed work in progress per Session: the step it has reached, and its Frame. */
  active: Map<string, { controller: AbortController; phase: Phase; frameIndex: number | null }>
  /** The picture forming: each render's latest preview. */
  previews: Previews
  renderQueue: RenderQueue
  /** Which extras this machine can run. */
  detected: Availabilities
  newSessionId: () => string
  randomSeed: () => number
  /** Takes the Session's lock, loads it and runs `handle` (see app.ts). */
  locked(
    id: string,
    kind: LockKind,
    handle: (session: Session) => Response | Promise<Response>,
  ): Promise<Response>
  /** Runs work as a server-sent event stream (see app.ts). */
  stream(
    session: Session,
    frameIndex: number | null,
    discardOnFailure: boolean,
    run: (send: (event: StreamEvent) => void, signal: AbortSignal) => Promise<void>,
  ): Response
  /** The Session, or a 404 (`Refusal`). */
  loadSession(id: string): Promise<Session>
  frameDeps(session: Session): FrameDeps
  /** Why a Feature can't be used now (a 409), or null if it can. */
  featureOff(feature: Feature): Promise<Response | null>
  /** What can run now, with Settings' backends. */
  availability(): Promise<Availabilities>
  /** The kinds of Image backend whose models a Session can switch to. */
  imageBackends(): Promise<ImageBackendKind[]>
  /** The Backend a heavy job goes to as Settings are now. */
  heavyBackend(job: HeavyJob): Promise<Backend | undefined>
  /** Which Backend a job of `kind` would go to for `session` now. */
  jobBackendOf(session: Session, kind: JobKind, edit?: EditOrder): Promise<Backend | undefined>
  /**
   * Brings a Session's reference sheets in line with its Look, and queues what's to make
   * (`reconcileSheets`); call whenever its Look or its sheets change.
   */
  queueSheets(id: string): Promise<void>
  /** A Session's Text Model (or another), with its Thinking unless given, and seeded from its seed. */
  textChoice(session: Session, model?: string, thinking?: boolean): TextChoice
  /** The upscaler chosen in Settings now. */
  upscaler(): Promise<Upscaler>
  /** The video model chosen in Settings now, read as each clip starts. */
  videoModel(): Promise<string>
  /** Its clip size chosen in Settings now; none for the model's own. */
  videoSize(model: string): Promise<ClipSize | undefined>
}

export const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === 'string')

/** A new Session's title, until the player renames it: its Scenario's, or the start of its Brief. */
export const startingTitle = (
  { scenario, brief, scenarioId }: Pick<Session, 'scenario' | 'brief' | 'scenarioId'>,
) => scenario?.title ?? (brief ? briefScenario(brief).title : scenarioId ?? '')

export const needsChain = (s: Session): s is ChainSession => s.kind === 'chain'
export const needsStoryboard = (s: Session): s is StoryboardSession => s.kind === 'storyboard'
/** The Frame a route names, or a 404 (`Refusal`). */
export const frameIndexOf = (s: Session, raw: string | undefined): number => {
  const index = Number(raw)
  if (!Number.isInteger(index) || !s.frames[index]) throw new Refusal('No such Frame', 404)
  return index
}

/**
 * What an Undo asks for: the first Frame to undo (`:index`), and the latest Frame as the player saw
 * it (`?latest=`), so a repeat can't undo more than they meant.
 */
export function undoAsked(req: Request, raw: string | undefined): { from: number; latest: number } {
  const from = Number(raw)
  const seen = new URL(req.url).searchParams.get('latest')
  const latest = Number(seen)
  if (!Number.isInteger(from)) throw new Refusal('Frame index must be a number', 400)
  if (seen === null || !Number.isInteger(latest)) {
    throw new Refusal('The latest Frame seen must be a number', 400)
  }
  return { from, latest }
}

/**
 * The Scenario a Session starts from: its own copy (as the Scenario page left it), or its typed
 * Brief when it started without the page. Refused if it has neither.
 */
export function scenarioFor(session: Session): Scenario {
  if (session.scenario) return session.scenario
  if (session.brief) return briefScenario(session.brief)
  throw new Refusal(`This Session has no copy of its Scenario "${session.scenarioId}"`)
}
