/**
 * The virtual camera: where it looks over a layer (a capture, 2560×1440, or a still of any size),
 * how close, how tilted, and what's in focus, moved between keys on eased curves. Close-ups are
 * recorded as close-ups where they can be, as pushing in on a full frame softens it: past a zoom of
 * about 1.2 on a capture, it shows.
 */
import type { ReactNode } from 'react'
import { AbsoluteFill, Easing, type EasingFunction, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { HEIGHT, PAGE, WIDTH } from './video.ts'

export interface View {
  /** The point of the layer at the frame's centre, in the layer's pixels. */
  x: number
  y: number
  /** Frame pixels a layer pixel: 1 shows a capture whole and sharp. */
  zoom: number
  /** Tilt, in degrees: the screen turned away (rotY) or leaned back (rotX). */
  rotX?: number
  rotY?: number
  /** A depth of field: blurred by `blur` frame pixels outside an ellipse `focus` wide around (fx, fy). */
  blur?: number
  focus?: number
  /** The focus ellipse's height to its width: 0.45 if left out; less for a band round a line of text. */
  aspect?: number
  fx?: number
  fy?: number
}

/**
 * A view at `t` seconds into the shot, eased into from the key before. With `edges`, the move eases
 * the view's edges rather than its centre and zoom, so an edge the two views share stays put: a push
 * in from the whole window to a corner keeps the page's top in shot (eased by centre and zoom, the
 * top slipped out midway, act 3, 2026-12-09). Only the position and zoom; the rest as without it.
 */
export type Key = View & { t: number; ease?: EasingFunction; edges?: boolean }

const SMOOTH = Easing.inOut(Easing.cubic)

/** The view at `t`, between the keys around it (held before the first and after the last). */
export function viewAt(keys: Key[], t: number): View {
  const i = keys.findIndex((k) => k.t > t)
  if (i === 0) return keys[0]
  if (i === -1) return keys[keys.length - 1]
  const [a, b] = [keys[i - 1], keys[i]]
  const p = interpolate(t, [a.t, b.t], [0, 1], { easing: b.ease ?? SMOOTH })
  const mix = (u: number | undefined, v: number | undefined, d: number) => (u ?? d) + ((v ?? d) - (u ?? d)) * p
  const place = b.edges ? byEdges(a, b, p) : { x: mix(a.x, b.x, 0), y: mix(a.y, b.y, 0), zoom: mix(a.zoom, b.zoom, 1) }
  return {
    ...place,
    rotX: mix(a.rotX, b.rotX, 0),
    rotY: mix(a.rotY, b.rotY, 0),
    blur: mix(a.blur, b.blur, 0),
    focus: mix(a.focus, b.focus, 4000),
    aspect: mix(a.aspect, b.aspect, 0.45),
    fx: mix(a.fx ?? a.x, b.fx ?? b.x, 0),
    fy: mix(a.fy ?? a.y, b.fy ?? b.y, 0),
  }
}

/** Between two views by their left, right and top edges, `p` of the way: the zoom from the width. */
function byEdges(a: View, b: View, p: number): Pick<View, 'x' | 'y' | 'zoom'> {
  const edges = (v: View) => ({ left: v.x - WIDTH / 2 / v.zoom, right: v.x + WIDTH / 2 / v.zoom, top: v.y - HEIGHT / 2 / v.zoom })
  const [u, v] = [edges(a), edges(b)]
  const left = u.left + (v.left - u.left) * p
  const right = u.right + (v.right - u.right) * p
  const top = u.top + (v.top - u.top) * p
  const zoom = WIDTH / (right - left)
  return { x: (left + right) / 2, y: top + HEIGHT / 2 / zoom, zoom }
}

/**
 * Films `children` (a layer `width`×`height`) through the camera, at the view the keys give now, or
 * at `view` when it's worked out by the shot (a caret followed).
 */
export function Camera({ keys, view, width = WIDTH, height = HEIGHT, background = PAGE, children }: {
  keys?: Key[]
  view?: (t: number) => View
  width?: number
  height?: number
  background?: string
  children: ReactNode
}) {
  const t = useCurrentFrame() / useVideoConfig().fps
  const v = view ? view(t) : viewAt(keys!, t)
  const { x, y, zoom, rotX = 0, rotY = 0, blur = 0, focus = 4000, aspect = 0.45, fx = x, fy = y } = v
  const layer = (style: React.CSSProperties = {}) => (
    <div style={{ position: 'absolute', left: 0, top: 0, width, height, background, ...style }}>{children}</div>
  )
  return (
    <AbsoluteFill style={{ background, perspective: 2600, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)` }}>
        <div
          style={{
            position: 'absolute',
            width,
            height,
            transformOrigin: '0 0',
            transform: `translate(${WIDTH / 2 - x * zoom}px, ${HEIGHT / 2 - y * zoom}px) scale(${zoom})`,
          }}
        >
          {blur > 0.05
            ? (
              <>
                {layer({ filter: `blur(${blur / zoom}px)` })}
                {layer({
                  background: 'transparent',
                  maskImage: `radial-gradient(ellipse ${focus / zoom}px ${(focus * aspect) / zoom}px at ${fx}px ${fy}px, black 35%, transparent 100%)`,
                })}
              </>
            )
            : layer()}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}
