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
