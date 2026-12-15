/**
 * The Music Director (docs/design.md): after a Reply, it reads the whole story, the Cue
 * playing and why it began, and decides whether the ground between the people has shifted since:
 * the music continues, changes (a new Cue, gently or sharply), or falls silent. On a change, the
 * cue writer picks the new Cue's values within the Score. Its prompts are
 * `prompts/roleplay/music/director*.md` and `cue*.md`.
 */
import { frameName, secondsSince, withRetry } from '../../frames.ts'
import { crossedLimit } from '../../limits.ts'
import { loadPrompt } from '../../promptFiles.ts'
import type { Scenario } from '../../../shared/scenario.ts'
import type { SessionStore } from '../../session.ts'
import type { ChatMessage } from '../../text/chat.ts'
import type { RoleplayEvent } from '../../../shared/events.ts'
import type { RoleplayModel } from '../model.ts'
import { writeScore } from './score.ts'
import {
  type Cue,
  CUE_VOCALS,
  type CueValues,
  type Decision,
  DECISIONS,
  DENSITIES,
  ENERGIES,
  ENTRIES,
  type Entry,
  type FrameMusic,
  type RoleplayFrame,
  type RoleplaySession,
  TEMPOS,
} from '../../../shared/roleplay.ts'
import { GoneError, updateSession } from '../update.ts'

/** The Director's reply, in the order it's written. */
export const directorSchema = {
  type: 'object',
  properties: {
    reading: { type: 'string' },
    decision: { type: 'string', enum: [...DECISIONS] },
    entry: { type: 'string', enum: [...ENTRIES] },
    line: { type: 'string' },
  },
  required: ['reading', 'decision', 'entry', 'line'],
}

/** The cue writer's reply, in the order it's written. */
export const cueSchema = {
  type: 'object',
  properties: {
    mood: { type: 'string' },
    energy: { type: 'string', enum: [...ENERGIES] },
    density: { type: 'string', enum: [...DENSITIES] },
    tempo: { type: 'string', enum: [...TEMPOS] },
    instruments: { type: 'array', items: { type: 'string' } },
    vocals: { type: 'string', enum: [...CUE_VOCALS] },
    brief: { type: 'string' },
  },
  required: ['mood', 'energy', 'density', 'tempo', 'instruments', 'vocals', 'brief'],
}

/** How long a Cue's track may be, before it loops. */
export const CUE_SECONDS = 60

/** What the Director decided, tidied. */
export interface Direction {
  reading: string
  decision: Decision
  entry: Entry
  line: string
}

export const text = (x: unknown) => (typeof x === 'string' ? x.trim() : '')
/** A line quoted word for word, its own quotation marks dropped. */
export const unquoted = (line: unknown) => text(line).replace(/^["“'‘]+|["”'’]+$/g, '').trim()
const oneOf = <T extends string>(x: unknown, all: readonly T[]): T => {
  if (!all.includes(x as T)) throw new Error(`Expected one of ${all.join(', ')}, got ${x}`)
  return x as T
}

/** The Director's reply, tidied; throws without a reading or with a decision it doesn't know. */
export function cleanDirection(value: unknown): Direction {
  const v = (value ?? {}) as Record<string, unknown>
  const reading = text(v.reading)
  if (!reading) throw new Error('The Director gave no reading')
  return {
    reading,
    decision: oneOf(v.decision, DECISIONS),
    entry: oneOf(v.entry, ENTRIES),
    line: unquoted(v.line),
  }
}

/** The cue writer's reply, tidied; throws without a mood, an instrument or a brief. */
export function cleanCue(value: unknown): CueValues {
  const v = (value ?? {}) as Record<string, unknown>
  const seen = new Set<string>()
  const instruments = (Array.isArray(v.instruments) ? v.instruments : [])
    .map(text)
    .filter((i) => i && !seen.has(i.toLowerCase()) && seen.add(i.toLowerCase()))
  const values: CueValues = {
    // Without stray markup at its end ("fragile</", seen once on 2026-11-06).
    mood: text(v.mood).replace(/[\s<>/\\]+$/, ''),
    energy: oneOf(v.energy, ENERGIES),
    density: oneOf(v.density, DENSITIES),
    tempo: oneOf(v.tempo, TEMPOS),
    instruments,
    vocals: oneOf(v.vocals, CUE_VOCALS),
    brief: text(v.brief),
  }
  if (!values.mood) throw new Error('The Cue has no mood')
  if (!instruments.length) throw new Error('The Cue has no instruments')
  if (!values.brief) throw new Error('The Cue has no brief')
  return values
}

/** The Cue playing just before Frame `index`: the latest to begin on an earlier Frame. */
export const cueBefore = (session: RoleplaySession, index: number): Cue | undefined =>
  session.cues.findLast((c) => c.start < index)

/** The Cue Frame `index` plays under, if it's been directed. */
export const cueOf = (session: RoleplaySession, frame: RoleplayFrame): Cue | undefined =>
  frame.music ? session.cues.find((c) => c.id === frame.music!.cue) : undefined

/**
 * The story from Frame `from` up to and including Frame `upTo`, as the Director reads it: each
 * Message, and what the Character thought, did and said. Thoughts are in: the music can hear what
 * isn't said.
 */
export function musicStory(session: RoleplaySession, upTo: number, from = 0): string {
  const character = session.cast?.character.name ?? 'The Character'
  const persona = session.cast?.persona.name ?? 'The player'
  return session.frames.slice(from, upTo + 1).map((f) => {
    const lines = [frameName(f.index)]
    if (f.message !== null) lines.push(`${persona}: ${f.message}`)
    if (f.reply.internal) lines.push(`${character} (thinks): ${f.reply.internal}`)
    const said = f.reply.dialogue ? ` "${f.reply.dialogue}"` : ''
    lines.push(`${character}: ${f.reply.actions}${said}`)
    return lines.join('\n')
  }).join('\n\n')
}

/** A Cue as the Director and the cue writer read it. */
export function cueText(cue: Cue): string {
  if (!cue.values) return `silence, since ${frameName(cue.start)}`
  const v = cue.values
  return [
    `since ${frameName(cue.start)}: ${v.mood}`,
    `energy ${v.energy}, density ${v.density}, tempo ${v.tempo}`,
    `instruments: ${v.instruments.join(', ')}`,
    `vocals: ${v.vocals}`,
  ].join('; ')
}

/** The Score as the Director and the cue writer read it. */
export const scoreText = (session: RoleplaySession) => {
  const s = session.score!
  return [
    `Genre: ${s.genre}`,
    `Instruments: ${s.palette.join(', ')}`,
    `Atmosphere: ${s.atmosphere}`,
  ].join('\n')
}

export const behaviourOf = (session: RoleplaySession) =>
  loadPrompt(`roleplay/music/behaviour-${session.settings.musicBehaviour}`)

/**
 * What the Director reads: the whole story, or only the Frames since the Cue playing began (the
 * bench compares them, docs/design.md).
 */
export type DirectorReads = 'whole' | 'since'

/** The call that directs the music at Frame `index`, under the Cue playing before it. */
export async function directorMessages(
  session: RoleplaySession,
  index: number,
  playing: Cue | undefined,
  reads: DirectorReads = 'whole',
): Promise<ChatMessage[]> {
  return [
    {
      role: 'system',
      content: await loadPrompt('roleplay/music/director', {
        behaviour: await behaviourOf(session),
      }),
    },
    {
      role: 'user',
      content: await loadPrompt('roleplay/music/director-request', {
        score: scoreText(session),
        story: musicStory(session, index, reads === 'since' ? playing?.start ?? 0 : 0),
        playing: playing
          ? await loadPrompt('roleplay/music/director-playing', {
            cue: cueText(playing),
            reading: playing.reading,
          })
          : await loadPrompt('roleplay/music/director-first'),
        frame: frameName(index),
      }),
    },
  ]
}

/** The call that writes the Cue a change at Frame `index` begins, from the Director's reading. */
export async function cueMessages(
  session: RoleplaySession,
  index: number,
  previous: Cue | undefined,
  direction: Direction,
  /** What the player asked of this Cue, if they did. */
  steer?: string,
): Promise<ChatMessage[]> {
  const taste = session.settings.musicTaste.trim()
  return [
    {
      role: 'system',
      content: await loadPrompt('roleplay/music/cue', {
        behaviour: await behaviourOf(session),
        seconds: String(CUE_SECONDS),
      }),
    },
    {
      role: 'user',
      content: await loadPrompt('roleplay/music/cue-request', {
        score: scoreText(session),
        taste: taste ? await loadPrompt('roleplay/music/cue-taste', { taste }) : '',
        steer: steer
          ? await loadPrompt('roleplay/music/cue-steer', { steer })
          : previous?.steer
          ? await loadPrompt('roleplay/music/cue-steer-earlier', { steer: previous.steer })
          : '',
        // Its values, not its caption: shown the caption, a third of the next ones read as changes
        // to it ("the organ falls away"), which the music model can't follow (2026-11-09).
        previous: previous ? cueText(previous) : 'none: this is the first music in the story',
        frame: frameName(index),
        reading: direction.reading,
        entry: direction.entry === 'sharp' ? 'a sharp turn, the music cut' : 'a gentle shift',
        line: direction.line || '(none quoted)',
      }),
    },
  ]
}

export interface DirectorDeps {
  store: SessionStore
  /** The Session's Text Model. */
  model: RoleplayModel
  /** What the Director reads; the whole story unless the bench says otherwise. */
  reads?: DirectorReads
}

/** A short id for a new Cue. */
export const newCueId = () => `cue-${crypto.randomUUID().slice(0, 8)}`

/**
 * Directs the music at Frame `index`: writes the Score first if the Roleplay has none, asks the
 * Director, and on a change the cue writer, then saves the Frame's reading and decision and any Cue
 * it begins. Directing a Frame again replaces what it decided, and the Cue it began. With no music
 * yet, the first Frame directed begins some (a `continue` is read as a gentle change); a silence
 * during a silence continues it.
 */
export async function directFrame(
  deps: DirectorDeps,
  session: RoleplaySession,
  scenario: Scenario,
  index: number,
  emit: (event: RoleplayEvent) => void,
  signal: AbortSignal,
): Promise<RoleplaySession> {
  if (!session.cast || !session.frames[index]) {
    throw new GoneError(`There is no ${frameName(index)}`)
  }
  let current = session
  if (!current.score) current = await writeScore(deps, current, scenario, emit, signal)
  emit({ type: 'phase', phase: 'text' })
  const start = performance.now()
  const playing = cueBefore(current, index)
  const directed = await withRetry(
    async (onThinking) =>
      cleanDirection(
        (await deps.model.direct(
          await directorMessages(current, index, playing, deps.reads),
          signal,
          onThinking,
        )).direction,
      ),
    signal,
    emit,
  )
  let decision = directed.decision
  if (!playing && decision === 'continue') decision = 'transition'
  if (playing && !playing.values && decision === 'silence') decision = 'continue'
  const direction = { ...directed, decision, line: withoutSpeaker(directed.line, current) }

  let cue: Cue | undefined
  if (decision === 'transition') {
    const values = await writeCueAt(deps, current, index, playing, direction, emit, signal)
    cue = { id: newCueId(), start: index, values, ...cueStart(direction) }
  } else if (decision === 'silence') {
    cue = { id: newCueId(), start: index, ...cueStart(direction) }
  }
  signal.throwIfAborted()

  const music: FrameMusic = {
    cue: cue?.id ?? playing!.id,
    ...direction,
    line: decision === 'continue' ? '' : direction.line,
    written: { model: deps.model.name, seconds: secondsSince(start) },
  }
  let frame!: RoleplayFrame
  const updated = await updateSession(deps.store, session.id, (latest) => {
    const now = latest.frames[index]
    if (!now) throw new GoneError(`${frameName(index)} no longer exists`)
    frame = { ...now, music }
    const kept = latest.cues.filter((c) => c.start !== index)
    const cues = cue ? [...kept, cue].sort((a, b) => a.start - b.start) : kept
    // A Frame directed again under a Cue it no longer begins: those after it that played under
    // the old one now play under the one before.
    const gone = new Set(latest.cues.filter((c) => c.start === index).map((c) => c.id))
    return {
      ...latest,
      cues,
      frames: latest.frames.map((f) =>
        f.index === index
          ? frame
          : f.music && gone.has(f.music.cue)
          ? { ...f, music: { ...f.music, cue: music.cue } }
          : f
      ),
    }
  })
  emit({ type: 'directed', frame, session: updated })
  return updated
}

/**
 * The cue writer's values for the Cue a change at Frame `index` begins, after `previous`; throws if
 * they cross a Limit.
 */
export async function writeCueAt(
  deps: Pick<DirectorDeps, 'model'>,
  session: RoleplaySession,
  index: number,
  previous: Cue | undefined,
  direction: Direction,
  emit: (event: RoleplayEvent) => void,
  signal: AbortSignal,
  steer?: string,
): Promise<CueValues> {
  const values = await withRetry(
    async (onThinking) =>
      cleanCue(
        (await deps.model.writeCue(
          await cueMessages(session, index, previous, direction, steer),
          cueSchema,
          signal,
          onThinking,
        )).values,
      ),
    signal,
    emit,
  )
  const limit = crossedLimit(
    [values.mood, ...values.instruments, values.brief].join('\n'),
  )
  if (limit) throw new Error(`The Cue crossed a limit: ${limit.message}`)
  return values
}

/** The longest steer kept. */
const MAX_STEER = 300

/** Why a steer can't be kept: it's empty, too long, or crosses a Limit. */
export function steerRefusal(steer: string): string | null {
  if (!steer) return 'Say how the music should change'
  if (steer.length > MAX_STEER) return `A steer can be at most ${MAX_STEER} characters`
  const limit = crossedLimit(steer)
  return limit ? limit.message : null
}

/**
 * Writes the Cue beginning on Frame `index` again, as the player asked (`Cue.steer`), keeping its
 * place, its reading and its track, which plays on until its `music` job has made the new one. The
 * Frames under it stay under it.
 */
export async function steerCue(
  deps: Pick<DirectorDeps, 'store' | 'model'>,
  session: RoleplaySession,
  index: number,
  emit: (event: RoleplayEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const cue = session.cues.find((c) => c.start === index)
  if (!cue?.values || !cue.steer) throw new GoneError(`Nothing to steer on ${frameName(index)}`)
  const direction = { ...cueStart(cue), decision: 'transition' as const }
  const values = await writeCueAt(
    deps,
    session,
    index,
    cueBefore(session, index),
    direction,
    emit,
    signal,
    cue.steer,
  )
  signal.throwIfAborted()
  await updateSession(deps.store, session.id, (latest) => ({
    ...latest,
    cues: latest.cues.map((c) => c.id === cue.id ? { ...c, values } : c),
  }))
}

/**
 * A quoted line without the name the story puts before it ("Elara: I'm looking…"), as the Director
 * sometimes copies it with the line (seen 2026-11-06 on the tavern).
 */
export function withoutSpeaker(line: string, session: RoleplaySession): string {
  const names = [session.cast?.character.name, session.cast?.persona.name].filter(Boolean)
  const said = names.map((n) => `${n}: `).find((p) => line.startsWith(p))
  if (!said) return line
  const rest = line.slice(said.length).trim()
  // Its closing quotation mark may be gone already (`unquoted`).
  return rest.match(/^["“]([^"“”]*)["”]?$/)?.[1].trim() ?? rest
}

/** What a Cue keeps of the direction that began it. */
export const cueStart = (d: Pick<Direction, 'entry' | 'reading' | 'line'>) => ({
  entry: d.entry,
  reading: d.reading,
  line: d.line,
})

/** A Roleplay without the Cues that began on Frame `index`, as after it's undone. */
export const withoutCuesFrom = (session: RoleplaySession, index: number): RoleplaySession =>
  session.cues.some((c) => c.start >= index)
    ? { ...session, cues: session.cues.filter((c) => c.start < index) }
    : session
