/**
 * The sweep round a picture being made, as the app draws it (`web/src/style.css`, `.render-sweep`:
 * a conic gradient in the info colour turning once every 1.6 s, 4 CSS pixels wide), drawn by the
 * edit over a capture whose own sweep is hidden: the app's ran at the capture's speed, and raced
 * where the edit plays a wait at 3× or 8× (the owner, 2026-12-08). This one turns at the app's own
 * pace in the trailer's time, whatever the footage under it does.
 */
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { Area } from './Only.tsx'

/** The light theme's `--info`. */
const INFO = '#2c5a86'
const TURN_SECONDS = 1.6

export function Sweep({ area, radius, width, from, to }: {
  /** The picture's box, in the capture's pixels. */
  area: Area
  radius: number
  /** The ring's width, in the capture's pixels (4 CSS pixels at scale 2: 8). */
  width: number
  /** When it shows, in seconds into the shot; it fades in and out over a fifth of a second. */
  from: number
  to: number
}) {
  const s = useCurrentFrame() / useVideoConfig().fps
  const opacity = interpolate(s, [from, from + 0.2, to - 0.2, to], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  if (opacity === 0) return null
  const angle = ((s / TURN_SECONDS) * 360) % 360
  return (
    <div
      style={{
        position: 'absolute',
        left: area.left,
        top: area.top,
        width: area.right - area.left,
        height: area.bottom - area.top,
        borderRadius: radius,
        padding: width,
        opacity,
        background: `conic-gradient(from ${angle}deg, transparent 0% 45%, color-mix(in oklab, ${INFO} 70%, transparent) 60%, ${INFO} 72%, #a78bfa 84%, #7c3aed 92%, transparent 100%)`,
        mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
        boxSizing: 'border-box',
      }}
    />
  )
}
