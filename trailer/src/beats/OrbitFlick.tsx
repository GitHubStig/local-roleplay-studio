/**
 * The horizon pairs' orbit flick (docs/research/trailer-making.md, the montage): eight orbits, each from a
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

/** Light to dark, by mean brightness (luma 132 down to 18). */
const FILES = ['market', 'train', 'hired', 'wolf', 'hollow', 'tavern', 'camp', 'rain']
/** The clips' whole length, as the flick plays them. */
const WHOLE = 10
/**
 * Seconds each pair is on screen before the cut to the next (the owner, 2026-12-11): from 0.4 s at
 * the start, each cut a little longer, so the flick slows evenly all the way towards 1 s: 20 cuts,
 * 13.7 s, ending on the Hollow God's loop at 0.97 s (the tavern's after it cut, the owner). Tried before: 0.5 s through the orbits, then 0.6, 0.7 and 0.8 s
 * into the Idle Loops (and on to 1 s, too long). A cut can run across the switch from orbit to
 * loop, as each orbit ends on its loop's first frame. Now 19 cuts in the same 13.7 s, from 0.47 s
 * to the same 0.97 s, the Last Train's first left out (2026-12-16, PAIRS). Then the last, the Hollow
 * God's loop, left out (the owner, 2026-12-17), the others as they were: 18 cuts, 12.7 s, from the
 * Wolf's straight to Hired Hand's at the end, which the music's last note falls on.
 */
const CUTS = Array.from({ length: 18 }, (_, i) => 0.472 + (0.498 * i) / 18)
/** Where each cut starts, and where the last ends. */
const STARTS = CUTS.reduce((starts, cut) => [...starts, starts[starts.length - 1] + cut], [0])
/**
 * Which pair each cut shows: the eight in turn, but for Hired Hand's Idle Loop, as the end opens on
 * it (the owner, 2026-12-11), and the Last Train the first time round: the short trailer's last clip
 * before the flick is hers, and she's drawn a little differently in the two, so 0.4 s apart they
 * jarred (the owner, 2026-12-16). Later in the first round didn't work: the camera comes in close
 * there and cuts his head off at the eyes.
 */
const PAIRS = CUTS.reduce((pairs: number[], _, i) => {
  let n = i === 0 ? 0 : (pairs[i - 1] + 1) % 8
  if (STARTS[i + 1] > WHOLE && FILES[n] === 'hired') n = (n + 1) % 8
  if (i < 8 && FILES[n] === 'train') n = (n + 1) % 8
  return [...pairs, n]
}, [])
/** Which cut is on screen at t, so which pair. */
const pairOn = (t: number) => PAIRS[Math.min(PAIRS.length - 1, Math.max(0, STARTS.findLastIndex((start) => start <= t + 1e-9)))]
const CLIP_FPS = 24
/** The least room above her head, as a share of the screen's height. */
const HEAD_MARGIN = 0.05
/** Over how many source frames (a Gaussian's sigma) her place and size are smoothed. */
const SOFTEN = 12
const CLIP = { width: 1248, height: 704 }
/** How long the Idle Loops run after the orbits: to the end of the last cut (within their 5 s). */
const IDLE = STARTS[STARTS.length - 1] - WHOLE

/** Over how many seconds at the turn's end the zoom pushes in to what the held loops need. */
const PUSH = 3
/** The pairs whose Idle Loops the flick shows. */
const HELD = [...new Set(Array.from({ length: Math.round(IDLE * 60) }, (_, i) => pairOn(WHOLE + i / 60)))]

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
  const covering = (t: number, n: number) => {
    for (let zoom = 1; zoom < 3; zoom += 0.02) {
      const p = place(t, n, zoom, match)
      if (p.left <= 1 && p.top <= 1 && p.left + p.width >= WIDTH - 1 && p.top + p.height >= HEIGHT - 1) return zoom
    }
    return 3
  }
  const need = Array.from({ length: WHOLE * 60 }, (_, frame) => covering(frame / 60, pairOn(frame / 60)))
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
  const curve = smooth.map((z, i) => Math.max(z, need[i]))
  // The Idle Loops are held at the turn's end, so the last frame's zoom must cover each of them too
  // (and Hired Hand's, which the end opens on), not only the pair on screen then: up to 1.27×, for
  // Night Market. Reached by a steady push-in over the turn's last seconds, as squeezed into the
  // last half second it read as Rain's clip growing (the owner, 2026-12-11).
  const held = Math.max(...[...new Set([...HELD, FILES.indexOf('hired')])].map((n) => covering(WHOLE, n)))
  const from = Math.round((WHOLE - PUSH) * 60), last = curve.length - 1
  return curve.map((z, i) => i < from ? z : Math.max(z, curve[from] + ((held - curve[from]) * (i - from)) / (last - from)))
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

/** Her size matched three-quarters of the way (±8 % between cuts), for less zoom: 1.14–1.36×. The
 * owner's pick over matching it fully (1.14–1.46×), 2026-12-11. */
const MATCH = 0.75
const ZOOM = zoomCurve(MATCH)
/**
 * Where a pair's Idle Loop sits on screen as the flick shows it (framed as its orbit's last frame),
 * for the end to open on the same framing, her head where the flick's cuts had it.
 */
export const loopPlace = (file: string) => place(WHOLE, FILES.indexOf(file), ZOOM[ZOOM.length - 1], MATCH)

export const orbitFlick: Beat = {
  id: 'Montage-orbit-flick',
  seconds: WHOLE + IDLE,
  Component: () => <Flick match={MATCH} zoom={ZOOM} />,
}
