/**
 * A feature of act 3 shown in full, its lead-up and all (the owner, 2026-12-09): a take from
 * `capture/beats/features.ts` (3840 across), played at its own pace, the whole window in shot, the
 * pointer going from click to click (leaving between clicks far apart). The camera holds the whole
 * window unless a beat gives it keys: following each click at 1.3× cut a third of Settings off, and
 * Compare edits' pictures (the owner, 2026-12-09: keep them whole, zoom in the edit where wanted;
 * `followClicks` is there for a beat that wants it). Each beat can play its take in pieces, to
 * speed a segment up when act 3 is trimmed.
 */
import type { ComponentType } from 'react'
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { type Marks, useMarks } from '../marks.ts'
import { PointerPath } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import { HEIGHT, WIDTH } from '../video.ts'
import type { Beat } from './beat.ts'

/** The takes' size: 3840 × 2160, a 1280 × 720 window at scale 3. */
export const TAKE = { width: 3840, height: 2160 }
/** The whole window. */
export const WHOLE: View = { x: TAKE.width / 2, y: TAKE.height / 2, zoom: WIDTH / TAKE.width }
/** How close the camera follows a click: 1.3× the whole window. */
const FOLLOW_ZOOM = WHOLE.zoom * 1.3
/** Clicks further apart than this (shown seconds) have the pointer leave and come back between them. */
const APART = 2.5

/** A view at `zoom` centred as near `(x, y)` as keeps it inside the take. */
export function near(x: number, y: number, zoom: number): View {
  const [halfW, halfH] = [WIDTH / 2 / zoom, HEIGHT / 2 / zoom]
  return {
    x: Math.min(Math.max(x, halfW), TAKE.width - halfW),
    y: Math.min(Math.max(y, halfH), TAKE.height - halfH),
    zoom,
  }
}

/**
 * The take's clicks with where they landed, in the shot's seconds, and the points the pointer passes
 * without pressing (`move`: a brush stroke's turns); those cut out left out.
 */
function clicksOf(marks: Marks | undefined, pieces: Piece[]) {
  return (marks?.marks ?? []).flatMap((m) => {
    const t = (m.kind === 'click' || m.kind === 'move') && m.at ? shownAt(pieces, m.t) : undefined
    return t === undefined ? [] : [{ at: m.at!, clickAt: t, press: m.kind === 'click', zoom: m.kind === 'move' && !!m.what?.startsWith('zoom') }]
  })
}

/**
 * The camera following the clicks: the whole window to start, then towards each click as the pointer
 * nears it, eased by the view's edges, holding till the next.
 */
export function followClicks(clicks: { at: [number, number]; clickAt: number }[], seconds: number): Key[] {
  const keys: Key[] = [{ t: 0, ...WHOLE }]
  for (const [i, c] of clicks.entries()) {
    const from = Math.max(c.clickAt - 0.9, keys[keys.length - 1].t + 0.1, i === 0 ? 0.6 : 0)
    keys.push({ t: from, ...viewOf(keys[keys.length - 1]) })
    keys.push({ t: Math.max(from + 0.2, c.clickAt - 0.15), ...near(c.at[0], c.at[1], FOLLOW_ZOOM), edges: true })
  }
  keys.push({ t: seconds, ...viewOf(keys[keys.length - 1]) })
  return keys
}
const viewOf = ({ x, y, zoom }: View): View => ({ x, y, zoom })

/**
 * The music the take's page played, as the app plays it (`moment` marks "plays <file> <entry>",
 * from `feature-music`): each Cue from its start, faded in over 1 s when the music is switched on
 * (`TURN_ON_FADE`) and crossfaded into the next over its change's fade, 3 s gentle or 1 s sharp
 * (`FADES`, `web/src/roleplay/musicEngine.ts`), at act 2's level. The files are copied from the
 * Session's folder into `assets/music/`.
 */
const FADES: Record<string, number> = { gentle: 3, sharp: 1 }
const TURN_ON_FADE = 1
const LEVEL = 0.75

function PlayedMusic({ marks, pieces, seconds }: { marks: Marks | undefined; pieces: Piece[]; seconds: number }) {
  const { fps } = useVideoConfig()
  const plays = (marks?.marks ?? []).flatMap((m) => {
    const [word, file, entry] = (m.kind === 'moment' ? m.what ?? '' : '').split(' ')
    const t = word === 'plays' ? shownAt(pieces, m.t) : undefined
    return t === undefined ? [] : [{ t, file, entry }]
  })
  return (
    <>
      {plays.map((p, i) => {
        // Playing on into the next one's fade, as the app crossfades; the same Cue pressed again
        // plays on, as the app keeps a Cue that's already playing.
        if (i > 0 && plays[i - 1].file === p.file) return null
        const same = plays.slice(i + 1).findIndex((q) => q.file !== p.file)
        const until = same < 0 ? seconds : plays[i + 1 + same].t + FADES[plays[i + 1 + same].entry]
        const length = until - p.t
        // A Cue played for less than its fades (the next pressed sooner, a piece sped up) fades in
        // and out at once: both shortened in proportion, to meet in its middle.
        const [fullIn, fullOut] = [i === 0 ? TURN_ON_FADE : FADES[p.entry], same < 0 ? 1 : FADES[plays[i + 1 + same].entry]]
        const fit = Math.min(1, (length * 0.999) / (fullIn + fullOut))
        const [fadeIn, fadeOut] = [fullIn * fit, fullOut * fit]
        return (
          <Sequence key={i} from={Math.round(p.t * fps)} durationInFrames={Math.round(length * fps)} layout='none'>
            <Audio
              src={staticFile(`music/${p.file}`)}
              volume={(f) =>
                interpolate(f / fps, [0, fadeIn, length - fadeOut, length], [0, LEVEL, LEVEL, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })}
            />
          </Sequence>
        )
      })}
    </>
  )
}

/** Clicks in runs, split where two are far apart. */
function runsOf<T extends { clickAt: number; press?: boolean }>(clicks: T[]): T[][] {
  const runs: T[][] = []
  for (const c of clicks) {
    const run = runs[runs.length - 1]
    // A point the pointer only moves through (a drag's turn, a zoom's end) stays on its path, however
    // long after: split there, the pointer left mid-zoom (2026-12-12, Act3-CameraNight's 2.58 s).
    if (run && (c.press === false || c.clickAt - run[run.length - 1].clickAt < APART)) run.push(c)
    else runs.push([c])
  }
  return runs
}

export function featureBeat({ id, take, pieces, keys, music, InShot }: {
  id: string
  /** The take's name, without "-clean". */
  take: string
  /** Its pieces: the whole take at its pace if left out. */
  pieces?: Piece[]
  /** The camera's keys, if not following the clicks. */
  keys?: (clicks: { at: [number, number]; clickAt: number }[], seconds: number) => Key[]
  /** The music its page played laid under it (`PlayedMusic`). */
  music?: boolean
  /** Drawn over the take in its own pixels, under the pointer: a clip laid over where the page plays
   * it, as a take's few screenshots a second play a video in jumps. */
  InShot?: ComponentType<{ pieces: Piece[] }>
}, seconds: number): Beat {
  const name = `${take}-clean`
  const played = pieces ?? [{ from: 0, to: seconds }]
  const length = piecesSeconds(played)
  function Feature() {
    const marks = useMarks(name)
    const clicks = clicksOf(marks, played)
    return (
      <AbsoluteFill>
        <Camera keys={keys ? keys(clicks, length) : [{ t: 0, ...WHOLE }]} width={TAKE.width} height={TAKE.height}>
          <Capture name={name} pieces={played} size={TAKE} />
          {InShot && <InShot pieces={played} />}
          {runsOf(clicks).map((run, i) => {
            const [first, last] = [run[0].at, run[run.length - 1].at]
            return (
              <PointerPath
                key={i}
                clicks={run}
                from={[first[0] + 200, first[1] + 420]}
                to={[last[0] + 260, last[1] + 380]}
                size={84}
              />
            )
          })}
        </Camera>
        <Sounds marks={marks} pieces={played} />
        {music && <PlayedMusic marks={marks} pieces={played} seconds={length} />}
      </AbsoluteFill>
    )
  }
  return { id, seconds: length, Component: Feature, ownMusic: music }
}
