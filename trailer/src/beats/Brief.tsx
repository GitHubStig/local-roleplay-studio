/**
 * Act 1 opens in silence: a very close, slightly tilted shot of the caret blinking on Home, all around
 * it out of focus; then the Brief typed, the focus following the caret and widening, the screen
 * turning flat and the camera pulling back until the whole box shows (`brief-clean.mp4`: Home's
 * Scenarios below the box left out).
 */
import { AbsoluteFill, interpolate } from 'remotion'
import { Camera, type View } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { type Mark, useMarks } from '../marks.ts'
import { Sounds } from '../Sounds.tsx'
import { captureAt, type Piece, piecesSeconds } from '../timeline.ts'
import type { Beat } from './beat.ts'

/** The caret blinking over the placeholder, at real time; then the typing, sped up. */
const CARET = 2.5
const TYPING_RATE = 2.5
const PIECES: Piece[] = [
  { from: 0.4, to: 0.4 + CARET },
  { from: 0.4 + CARET, to: 21.5, rate: TYPING_RATE },
]

/**
 * Where the caret is, in the capture's pixels, once `typed` characters are in: the Brief's two lines
 * as the box wraps them, measured on the capture ("…i need the " then "barkeep…dawn"), a character's
 * width taken as the line's average.
 */
function caret(typed: number): [number, number] {
  const firstLine = 49
  return typed < firstLine
    ? [390 + (typed * (2036 - 390)) / (firstLine - 1), 524]
    : [390 + ((typed - firstLine) * (1932 - 390)) / 43, 628]
}

function typedBy(marks: Mark[], t: number): number {
  let n = 0
  for (const m of marks) {
    if (m.t > t) break
    if (m.kind === 'key') n++
    if (m.kind === 'backspace') n = Math.max(0, n - 1)
  }
  return n
}

function Brief() {
  const marks = useMarks('brief-clean')
  const typingStart = CARET
  const typingEnd = piecesSeconds(PIECES)
  const view = (s: number): View => {
    // The caret's place, smoothed over the last half second of the capture, so the camera follows
    // the line rather than jumping with each key (and glides back at the wrap).
    const t = captureAt(PIECES, s)
    let [cx, cy] = [0, 0]
    const n = 12
    for (let k = 0; k < n; k++) {
      const [x, y] = caret(typedBy(marks?.marks ?? [], t - k * 0.05))
      cx += x / n
      cy += y / n
    }
    const p = interpolate(s, [typingStart, typingEnd], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    const ease = (u: number) => u * u * (3 - 2 * u)
    const back = ease(interpolate(p, [0.35, 1], [0, 1], { extrapolateLeft: 'clamp' }))
    const zoom = interpolate(back, [0, 1], [1.8, 1])
    return {
      // Ahead of the caret, so the words to come have room; then over to the frame's centre.
      x: interpolate(back, [0, 1], [Math.min(Math.max(cx + 260, 711), 1850), 1280]),
      y: interpolate(back, [0, 1], [cy + 30, 720]),
      zoom,
      rotY: interpolate(back, [0, 0.9], [-16, 0], { extrapolateRight: 'clamp' }),
      rotX: interpolate(back, [0, 0.9], [7, 0], { extrapolateRight: 'clamp' }),
      blur: interpolate(back, [0, 0.85, 1], [16, 6, 0]),
      focus: interpolate(back, [0, 0.8, 1], [560, 1400, 4000]),
      fx: cx,
      fy: cy,
    }
  }
  return (
    <AbsoluteFill>
      <Camera view={view}>
        <Capture name='brief-clean' pieces={PIECES} />
      </Camera>
      <Sounds marks={marks} pieces={PIECES} />
    </AbsoluteFill>
  )
}

export const brief: Beat = { id: 'Act1-Brief', seconds: piecesSeconds(PIECES), Component: Brief }
