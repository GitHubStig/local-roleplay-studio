/**
 * The mouse pointer, drawn in the edit (a headless browser draws none): it glides in on an eased
 * curve to where a click landed, presses on that frame, and drifts off, so nothing shows as hovered.
 * Drawn in the capture's pixels, inside the camera, so it moves and softens with the screen. A plain
 * arrow drawn for the trailer, shaped as a Mac's is, as viewers read it at once.
 */
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'

type Point = [number, number]

export function Pointer({ at, clickAt, from, to, size = 56 }: {
  /** Where the click lands, in the capture's pixels. */
  at: Point
  /** When it lands, in seconds into the shot. */
  clickAt: number
  /** Where the pointer comes from, and where it drifts to after. */
  from: Point
  to: Point
  /** Its height in the capture's pixels: about a Mac's at scale 2 by default. */
  size?: number
}) {
  const s = useCurrentFrame() / useVideoConfig().fps
  const glide = { easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
  const arrive = clickAt - 0.12
  const going = s < clickAt + 0.3
  const t = going
    ? interpolate(s, [clickAt - 0.9, arrive], [0, 1], glide)
    : interpolate(s, [clickAt + 0.3, clickAt + 1.1], [0, 1], glide)
  const [a, b] = going ? [from, at] : [at, to]
  // A slight arc rather than a straight line, as a hand moves.
  const bow = Math.sin(t * Math.PI) * 0.08 * Math.hypot(b[0] - a[0], b[1] - a[1])
  const x = a[0] + (b[0] - a[0]) * t
  const y = a[1] + (b[1] - a[1]) * t - bow
  const press = interpolate(s, [clickAt - 0.04, clickAt, clickAt + 0.1], [1, 0.84, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const opacity = interpolate(s, [clickAt - 0.9, clickAt - 0.75, clickAt + 0.9, clickAt + 1.1], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  if (opacity === 0) return null
  return <Arrow x={x} y={y} size={size} press={press} opacity={opacity} />
}

/** The arrow itself, its tip at (x, y), pressed down to `press` of its size. */
function Arrow({ x, y, size, press, opacity }: { x: number; y: number; size: number; press: number; opacity: number }) {
  return (
    <svg
      viewBox='0 0 14 21'
      style={{
        position: 'absolute',
        left: x,
        top: y,
        height: size,
        opacity,
        transform: `scale(${press})`,
        transformOrigin: '0 0',
        filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.35))',
        overflow: 'visible',
      }}
    >
      <path d='M1 1 L1 17.5 L5 13.8 L7.8 20 L10.6 18.8 L7.9 12.7 L13 12.7 Z' fill='#111' stroke='#fff' strokeWidth='1.3' strokeLinejoin='round' />
    </svg>
  )
}

/**
 * The pointer through several clicks in one shot (act 3's settings: the button, the picker, Render
 * all, the picker, Render all), one arrow going from each to the next, rather than one gliding in
 * and out for each, which would show two at once where the clicks come close.
 */
export function PointerPath({ clicks, from, to, size = 56 }: {
  /**
   * Each click: where it lands, in the capture's pixels, and when, in seconds into the shot. One with
   * `press: false` is a point the pointer passes without pressing (a brush stroke's turn), reached
   * at an even speed from the one before, as a hand painting moves.
   */
  clicks: { at: Point; clickAt: number; press?: boolean; zoom?: boolean }[]
  from: Point
  to: Point
  size?: number
}) {
  const s = useCurrentFrame() / useVideoConfig().fps
  if (!clicks.length) return null
  const glide = { easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
  const first = clicks[0].clickAt
  const last = clicks[clicks.length - 1].clickAt
  // The leg it's on: in from `from`, between two clicks, or off to `to`.
  let [a, b, t]: [Point, Point, number] = [from, clicks[0].at, interpolate(s, [first - 0.9, first - 0.12], [0, 1], glide)]
  for (let i = 0; i < clicks.length; i++) {
    const c = clicks[i]
    if (s < c.clickAt + (c.press === false ? 0 : 0.15)) break
    const next = clicks[i + 1]
    ;[a, b, t] = next
      ? next.press === false || c.press === false
        ? [c.at, next.at, interpolate(s, [c.clickAt, Math.max(c.clickAt + 0.01, next.clickAt)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })]
        : [c.at, next.at, interpolate(s, [c.clickAt + 0.15, Math.max(c.clickAt + 0.3, next.clickAt - 0.12)], [0, 1], glide)]
      : [c.at, to, interpolate(s, [c.clickAt + 0.3, c.clickAt + 1.1], [0, 1], glide)]
  }
  const bow = Math.sin(t * Math.PI) * 0.08 * Math.hypot(b[0] - a[0], b[1] - a[1])
  const x = a[0] + (b[0] - a[0]) * t
  const y = a[1] + (b[1] - a[1]) * t - bow
  const press = Math.min(
    ...clicks.filter((c) => c.press !== false).map((c) =>
      interpolate(s, [c.clickAt - 0.04, c.clickAt, c.clickAt + 0.1], [1, 0.84, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    ),
    1,
  )
  const opacity = interpolate(s, [first - 0.9, first - 0.75, last + 0.9, last + 1.1], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  if (opacity === 0) return null
  // A magnifier while the page zooms round the point (from the first `zoom` point to the last).
  const zooms = clicks.filter((c) => c.zoom)
  if (zooms.length > 1 && s >= zooms[0].clickAt - 0.05 && s <= zooms[zooms.length - 1].clickAt + 0.1) {
    return <Magnifier x={x} y={y} size={size} opacity={opacity} />
  }
  return <Arrow x={x} y={y} size={size} press={press} opacity={opacity} />
}

/**
 * A zoom-in pointer, as a Mac's: a magnifier with a plus in its lens, the lens's centre at (x, y),
 * the point the page zooms round (the owner, 2026-12-12: what the pointer is doing in a pinch).
 */
function Magnifier({ x, y, size, opacity }: { x: number; y: number; size: number; opacity: number }) {
  const h = size * 1.05
  return (
    <svg
      viewBox='0 0 20 20'
      style={{
        position: 'absolute',
        left: x - h * 0.4,
        top: y - h * 0.4,
        height: h,
        opacity,
        filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.35))',
        overflow: 'visible',
      }}
    >
      <path d='M12.6 12.6 L18 18' stroke='#fff' strokeWidth='4.6' strokeLinecap='round' />
      <path d='M12.6 12.6 L18 18' stroke='#111' strokeWidth='2.4' strokeLinecap='round' />
      <circle cx='8' cy='8' r='6.4' fill='#fff' stroke='#111' strokeWidth='1.6' />
      <path d='M8 5 L8 11 M5 8 L11 8' stroke='#111' strokeWidth='1.6' strokeLinecap='round' />
    </svg>
  )
}
