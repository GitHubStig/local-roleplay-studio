/**
 * The Roleplay as the app runs it: its routes, its background work and what may be queued on it,
 * built from what the app lends every part (`AppContext`), so the app's own files call the Roleplay
 * rather than know how it works.
 */
import type { Route } from '../http.ts'
import { type AppContext, scenarioFor } from '../appContext.ts'
import { imageChoiceOf, type JobEmit, textChoiceOf } from '../jobs.ts'
import { machineOf } from '../machine.ts'
import type { Session } from '../../shared/session.ts'
import type { RoleplaySession } from '../../shared/roleplay.ts'
import type { Job } from '../../shared/jobs.ts'
import type { JobKind } from '../../shared/jobKinds.ts'
import { checkRoleplayJob, type RoleplayJobContext, runRoleplayJob } from './jobs.ts'
import { roleplayRoutes } from './routes.ts'
import { spokenText } from './voice.ts'
import { cuesWaiting } from './music/tracks.ts'

export interface RoleplayPart {
  /** Its routes, under `/api/sessions/:id/roleplay/`. */
  routes: Route[]
  /** Does one of its jobs, then queues what follows from it. */
  runJob(session: RoleplaySession, job: Job, emit: JobEmit, signal: AbortSignal): Promise<void>
  /** Why `kind` can't be queued on its Frame `index`, or null if it can. */
  checkJob(
    session: RoleplaySession,
    kind: JobKind,
    index: number,
    pending: readonly JobKind[],
  ): Response | null
}

export function roleplayPart(ctx: AppContext): RoleplayPart {
  const { deps, jobs } = ctx
  const settings = () => deps.settings.load()

  // Left to its inferred type, wider than `RoleplayDeps`: its picture jobs take `video` from it too.
  const roleplayDeps = (session: Session) => {
    const { textModel: _, ...frameDeps } = ctx.frameDeps(session)
    return {
      ...frameDeps,
      roleplayModel: deps.roleplayModel(ctx.textChoice(session)),
      voice: deps.voice,
      scene: deps.scene,
      figure: deps.figure,
      lito: deps.lito,
      video: deps.video,
    }
  }

  const jobContext: RoleplayJobContext = {
    store: deps.sessions,
    deps: roleplayDeps,
    scenarioFor,
    upscaler: ctx.upscaler,
    videoModel: ctx.videoModel,
    videoSize: ctx.videoSize,
    music: deps.music,
  }

  /** Queues the music of its Cues that have none yet, if a Backend can make it. */
  async function queueMusic(id: string, also?: number) {
    const session = await deps.sessions.load(id)
    if (session?.kind !== 'roleplay' || !deps.music || !(await settings()).music) return
    const backend = await ctx.jobBackendOf(session, 'music')
    if (!backend) return
    for (const index of new Set([...cuesWaiting(session), ...(also === undefined ? [] : [also])])) {
      jobs.enqueue(id, 'music', index, machineOf(backend))
    }
  }

  const routes = roleplayRoutes({
    locked: ctx.locked,
    stream: ctx.stream,
    scenarioFor,
    deps: roleplayDeps,
    // Thinking off, as for pictures: a suggestion is a draft, and it should come quickly.
    suggestModel: (session) => deps.roleplayModel(ctx.textChoice(session, undefined, false)),
    settings,
    queueSheets: ctx.queueSheets,
    queuesAfterReply: async (session, after) => {
      const machine = async (kind: JobKind) => machineOf(await ctx.jobBackendOf(session, kind))
      const speak = after.speak && !(await ctx.featureOff('voices')) && await machine('speak')
      const render = after.picture && after.render && !(await ctx.featureOff('images')) &&
        await machine('render')
      const picture = after.picture && await machine('picture')
      // The music is directed first, while the Text Model is loaded for the picture too.
      const direct = after.direct && (await settings()).music && await machine('direct')
      const text = textChoiceOf(session)
      const queue = (kind: JobKind, index: number, machine: string) =>
        jobs.enqueue(session.id, kind, index, machine, undefined, undefined, undefined, text)
      return (frame) => {
        if (direct) queue('direct', frame.index, direct)
        if (speak && spokenText(frame, 'dialogue')) queue('speak', frame.index, speak)
        if (picture) queue('picture', frame.index, picture)
        if (render) {
          jobs.enqueue(session.id, 'render', frame.index, render, imageChoiceOf(session))
        }
      }
    },
    queuesLook: async (session) => {
      const machine = machineOf(await ctx.jobBackendOf(session, 'look'))
      const text = textChoiceOf(session)
      return () => {
        jobs.cancelWhere(session.id, (job) => job.kind === 'look')
        jobs.enqueue(session.id, 'look', 0, machine, undefined, undefined, undefined, text)
      }
    },
    jobs,
    store: deps.sessions,
  })

  return {
    routes,
    async runJob(session, job, emit, signal) {
      await runRoleplayJob(jobContext, session, job, emit, signal)
      // The Cues just written get their music, behind what's already queued.
      if (job.kind === 'direct' || job.kind === 'score-roleplay') await queueMusic(session.id)
      // A steered Cue has a track, which plays on until its new one is made.
      if (job.kind === 'steer') await queueMusic(session.id, job.frameIndex)
      // Its sheets are made from the Look just written.
      if (job.kind === 'look') await ctx.queueSheets(session.id)
    },
    checkJob: checkRoleplayJob,
  }
}
