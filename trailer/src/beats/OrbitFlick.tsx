/**
 * The horizon pairs' orbit flick (docs/showcase-plans.md, the montage): eight orbits, each from a
 * pair facing us, waist-up, round her side to their backs in a wide shot (2026-12-11: MiniMax H3 at
 * Large, 10 s, between a front framed alike for all eight and a widened back, in H3's own prompt
 * format, on the PC; in `assets/orbits/close/`, 1248×704, 24 fps). All eight run in step and the
 * screen cuts to the next every half second (CUTS), light to dark and round again, so it reads as one
 * camera going round while the world changes.
 *
 * Each clip is framed on the woman, so she's the same size, height and place across the cuts:
 * `orbitFramingClose.json` (by `python/trailer-orbits/make.py`) has, per source frame, her middle,
 * her head height (the top of her head down to her shoulders, the same from any side) and her
 * shoulder height, smoothed here over half a second so the framing follows her gently. On every
 * frame each clip is scaled and moved so she meets the eight's median at that point in the turn:
 * her size, her shoulders' height, and her place across, which is left of the middle in front and
 * right of it behind, as the clips have her, so a clip barely moves to put her there.
 *
 * The clips pull back at their own pace, so at one moment she can be 1.4× bigger in one than the
 * median; matched, that clip is shown smaller than the screen. So every clip is zoomed in by a
 * curve over the turn, the least that leaves no frame bare, eased (ZOOM below); and each clip is
 * paced by her size, how far it has pulled back, rather than by how far its camera has turned, so
 * they agree on her size (the owner's pick of the variants, 2026-12-11; the findings in the plan).
 *
 * Then the flick carries on through each pair's Idle Loop for IDLE seconds, the cuts in step: each
 * loop starts on the back picture its orbit ends on, framed as that orbit's last frame, and held
 * there, as the camera doesn't move (2026-12-11: MiniMax H3 at Large, 5 s, in its own prompt format,
 * on the PC; the owner's picks in `assets/orbits/close/idle/`).
 */
import { AbsoluteFill, Freeze, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import type { Beat } from './beat.ts'
import { HEIGHT, WIDTH } from '../video.ts'
import framing from './orbitFramingClose.json' with { type: 'json' }

/**
 * Seconds each pair is on screen before the cut to the next (the owner, 2026-12-11): half a second
 * through the orbits, then slowing as they reach the Idle Loops, 0.6, 0.7, then 0.8 s from there
 * on. A cut can run across the switch from orbit to loop, as each orbit ends on its loop's first
 * frame.
 */
const CUTS = [...Array(17).fill(0.5), 0.6, 0.7]
const LAST_CUT = 0.8
/** Where each cut starts, to past the end. */
const STARTS = (() => {
  const starts = [0]
  for (let i = 0; starts[i] < 20; i++) starts.push(starts[i] + (CUTS[i] ?? LAST_CUT))
  return starts
})()
/** Which cut is on screen at t, so which pair: the eight in turn. */
const pairOn = (t: number) => (STARTS.findLastIndex((start) => start <= t + 1e-9)) % 8
const CLIP_FPS = 24
/** The clips' whole length, as the flick plays them. */
const WHOLE = 10
/** The least room above her head, as a share of the screen's height. */
const HEAD_MARGIN = 0.05
/** Over how many source frames (a Gaussian's sigma) her place and size are smoothed. */
const SOFTEN = 12
const CLIP = { width: 1248, height: 704 }
/** How long the Idle Loops run after the orbits: to the last whole cut within their 5 s. */
const IDLE = 4.6

type Framing = { x: number[]; size: number[]; shoulder: number[] }

/** Her framing smoothed, so the framing follows her gently, not each frame's jitter. */
function softened(f: Framing): Framing {
  const r = Math.ceil(3 * SOFTEN)
  const kernel = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / SOFTEN) ** 2))
  const smooth = (v: number[]) =>
    v.map((_, i) => {
      let sum = 0, weight = 0
      kernel.forEach((k, j) => {
        sum += k * v[Math.min(v.length - 1, Math.max(0, i + j - r))]
        weight += k
      })
      return sum / weight
    })
  return { x: smooth(f.x), size: smooth(f.size), shoulder: smooth(f.shoulder) }
}

/** Light to dark, by mean brightness (luma 132 down to 18). */
const FILES = ['market', 'train', 'hired', 'wolf', 'hollow', 'tavern', 'camp', 'rain']
/** The owner's pick of each pair's Idle Loop (2026-12-11). */
const LOOPS: Record<string, string> = {
  market: 'market-v3',
  train: 'train',
  hired: 'hired-v3',
  wolf: 'wolf',
  hollow: 'hollow-v3',
  tavern: 'tavern-v3',
  camp: 'camp-v5',
  rain: 'rain-v3',
}
const FRAMING = Object.fromEntries(FILES.map((file) => [file, softened((framing as Record<string, Framing>)[file])]))

/** 0, 5 % … 100 % of the way through the turn. */
const PROGRESS = Array.from({ length: 21 }, (_, i) => i / 20)

/**
 * The source seconds at which each clip has done each step of its pull-back: how far her size has
 * come from its first frame to its last, on a log scale (a halving counts the same wherever it
 * falls), never going back, so where a camera comes in close before pulling back, that stretch
 * counts for nothing and plays through quickly. In all eight she barely shrinks before 5.4–6.3 s,
 * the camera circling first, so the first step is a long one.
 */
const MARKS = Object.fromEntries(FILES.map((file) => {
  const size = FRAMING[file].size
  const first = Math.log(size[0]), last = Math.log(size[size.length - 1])
  let least = Infinity
  const done = size.map((v) => {
    least = Math.min(least, Math.log(v))
    return Math.min(1, Math.max(0, (first - least) / (first - last)))
  })
  const marks = PROGRESS.map((target) => {
    const i = done.findIndex((p) => p >= target - 1e-9)
    if (i <= 0) return 0
    const a = done[i - 1], b = done[i]
    return (i - 1 + (b > a ? (target - a) / (b - a) : 0)) / CLIP_FPS
  })
  marks[marks.length - 1] = (size.length - 1) / CLIP_FPS
  return [file, marks]
}))
/** The eight's average: when, at the turn's own pace, it's that far along. */
const AVERAGE = PROGRESS.map((_, i) => FILES.reduce((sum, file) => sum + MARKS[file][i], 0) / FILES.length)

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[3] + sorted[4]) / 2
}

/** One clip at a point in the turn: which source frame, and where she is at cover scale. */
function pairAt(file: string, progress: number) {
  const seconds = interpolate(progress, PROGRESS, MARKS[file])
  const f = FRAMING[file]
  const i = Math.min(f.size.length - 1, Math.round(seconds * CLIP_FPS))
  const cover = Math.max(WIDTH / CLIP.width, HEIGHT / CLIP.height)
  const shown = { width: CLIP.width * cover, height: CLIP.height * cover }
  return {
    seconds,
    cover,
    x: f.x[i] * shown.width - (shown.width - WIDTH) / 2,
    size: f.size[i] * shown.height,
    shoulder: f.shoulder[i] * shown.height - (shown.height - HEIGHT) / 2,
    raw: { shoulder: f.shoulder[i], x: f.x[i] },
  }
}

/**
 * Where clip n goes on screen at time t: she at the eight's median place and shoulder height, her
 * size made up by match of the difference from theirs (1 all of it), all zoomed in by zoom.
 */
function place(t: number, n: number, zoom: number, match: number) {
  const progress = interpolate(t, AVERAGE, PROGRESS, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const pairs = FILES.map((file) => pairAt(file, progress))
  const own = pairs[n]
  // The median, not the mean: mid-turn some cameras pass close, and the mean followed them in.
  const size = median(pairs.map((p) => p.size))
  // Low enough that her head stays in, as the two medians come from different clips.
  const shoulder = Math.max(median(pairs.map((p) => p.shoulder)), zoom * size + HEAD_MARGIN * HEIGHT)
  const scale = own.cover * zoom * (size / own.size) ** match
  const width = CLIP.width * scale, height = CLIP.height * scale
  return {
    seconds: own.seconds,
    left: median(pairs.map((p) => p.x)) - own.raw.x * width,
    top: shoulder - own.raw.shoulder * height,
    width,
    height,
  }
}

/**
 * The zoom over the turn, one per frame at 60 fps: at each moment the least that keeps the clip on
 * screen from leaving it bare, the most needed within half a second either side, smoothed, so it
 * only zooms in where a clip needs it and eases there. Every clip shares it, so the cuts match.
 */
function zoomCurve(match: number): number[] {
  const need = Array.from({ length: WHOLE * 60 }, (_, frame) => {
    const t = frame / 60
    const n = pairOn(t)
    for (let zoom = 1; zoom < 3; zoom += 0.02) {
      const p = place(t, n, zoom, match)
      if (p.left <= 1 && p.top <= 1 && p.left + p.width >= WIDTH - 1 && p.top + p.height >= HEIGHT - 1) return zoom
    }
    return 3
  })
  const most = need.map((_, i) => Math.max(...need.slice(Math.max(0, i - 30), i + 31)))
  const smooth = most.map((_, i) => {
    let sum = 0, weight = 0
    for (let j = -45; j <= 45; j++) {
      const k = Math.exp(-0.5 * (j / 15) ** 2)
      sum += k * most[Math.min(most.length - 1, Math.max(0, i + j))]
      weight += k
    }
    return sum / weight
  })
  return smooth.map((z, i) => Math.max(z, need[i]))
}

function Flick({ match, zoom }: { match: number; zoom: number[] }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const t = frame / fps
  const n = pairOn(t)
  const looping = t >= WHOLE
  // Past the orbits, framed as the orbit's last frame and held.
  const at = Math.min(t, WHOLE)
  const { seconds, left, top, width, height } = place(at, n, zoom[Math.min(zoom.length - 1, Math.round(at * 60))], match)
  const src = looping ? `orbits/close/idle/${LOOPS[FILES[n]]}.mp4` : `orbits/close/${FILES[n]}.mp4`
  return (
    <AbsoluteFill style={{ background: 'black', overflow: 'hidden' }}>
      {/* Trimmed to the source frame and frozen at its start: a Freeze past the composition's
          own length doesn't seek. */}
      <Freeze frame={0}>
        <OffthreadVideo
          src={staticFile(src)}
          trimBefore={Math.round((looping ? t - WHOLE : seconds) * fps)}
          muted
          style={{ position: 'absolute', left, top, width, height }}
        />
      </Freeze>
    </AbsoluteFill>
  )
}

const ZOOM = zoomCurve(1)
/** Her size matched across the cuts: zoom 1.14–1.46×, typically 1.26×. */
export const orbitFlick: Beat = {
  id: 'Montage-orbit-flick',
  seconds: WHOLE + IDLE,
  Component: () => <Flick match={1} zoom={ZOOM} />,
}
const LOOSE_ZOOM = zoomCurve(0.75)
/** Her size matched three-quarters of the way (±8 % between cuts), for less zoom: 1.14–1.36×. */
export const orbitFlickLoose: Beat = {
  id: 'Montage-orbit-flick-loose',
  seconds: WHOLE + IDLE,
  Component: () => <Flick match={0.75} zoom={LOOSE_ZOOM} />,
}
