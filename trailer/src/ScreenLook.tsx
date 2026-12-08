/**
 * The trailer's look (the owner, 2026-12-07): a video in a video, a screen seen on a screen, as
 * Doogie Howser's diary typed on his computer opened each episode. Laid on here, over captures kept
 * clean, so the edit sets how soft: a slight softening, a glow off the bright page, the screen's own
 * light falling off at its edges.
 */
import type { ReactNode } from 'react'
import { AbsoluteFill, Easing, type EasingFunction, interpolate } from 'remotion'

export const LOOK = {
  /** Frame pixels of blur over everything. */
  soft: 0.8,
  /** How strongly the bright parts bloom (0: none). */
  glow: 0.12,
  /** How dark the corners fall (0: not at all). */
  vignette: 0.32,
  /**
   * What the vignette does at its edge: darken it, or blur it (the owner, 2026-12-08, to compare:
   * a darker edge on "Opening" was too dark), by up to `vignetteBlur` frame pixels.
   */
  vignetteAs: 'dark' as 'dark' | 'blur',
  vignetteBlur: 10,
}

/**
 * Where the screen's light falls off: an ellipse at (x, y), w by h wide (in % of the frame), clear
 * inside, darkening to `strength` at its edge. Centred by default; a beat moves it to lead the eye
 * (the owner, 2026-12-08: to "Opening" first, before the text it names).
 */
export interface Vignette {
  x: number
  y: number
  w: number
  h: number
  /** How dark its edge falls (0: not at all), as a multiple of the look's `vignette`. */
  strength: number
}

export const CENTRED: Vignette = { x: 50, y: 48, w: 75, h: 70, strength: 1 }

/** A vignette at `t` seconds into a beat, eased into from the key before. */
export type VignetteKey = Partial<Vignette> & { t: number; ease?: EasingFunction }

/** The vignette at `t`, between the keys around it (centred where a key leaves a value out). */
export function vignetteAt(keys: VignetteKey[] | undefined, t: number): Vignette {
  if (!keys?.length) return CENTRED
  const full = (k: VignetteKey): Vignette => ({ ...CENTRED, ...k })
  const i = keys.findIndex((k) => k.t > t)
  if (i === 0) return full(keys[0])
  if (i === -1) return full(keys[keys.length - 1])
  const [a, b] = [full(keys[i - 1]), full(keys[i])]
  const p = interpolate(t, [keys[i - 1].t, keys[i].t], [0, 1], { easing: keys[i].ease ?? Easing.inOut(Easing.cubic) })
  const mix = (k: keyof Vignette) => a[k] + (b[k] - a[k]) * p
  return { x: mix('x'), y: mix('y'), w: mix('w'), h: mix('h'), strength: mix('strength') }
}

export function ScreenLook({ children, look = LOOK, vignette = CENTRED }: {
  children: ReactNode
  look?: typeof LOOK
  vignette?: Vignette
}) {
  const v = vignette
  const ellipse = `ellipse ${v.w}% ${v.h}% at ${v.x}% ${v.y}%`
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {look.vignetteAs === 'blur'
        ? (
          // A blurred copy under a sharp one, the sharp one fading out past the ellipse's edge (a
          // backdrop blur mirrored the page in at the frame's edges).
          <>
            <AbsoluteFill style={{ filter: `blur(${look.soft + look.vignetteBlur * v.strength}px)` }}>{children}</AbsoluteFill>
            <AbsoluteFill
              style={{ filter: `blur(${look.soft}px)`, maskImage: `radial-gradient(${ellipse}, black 55%, transparent 100%)` }}
            >
              {children}
            </AbsoluteFill>
          </>
        )
        : <AbsoluteFill style={{ filter: `blur(${look.soft}px)` }}>{children}</AbsoluteFill>}
      {look.glow > 0 && (
        <AbsoluteFill
          style={{ backdropFilter: 'blur(28px) brightness(1.2)', opacity: look.glow, mixBlendMode: 'screen' }}
        />
      )}
      {look.vignetteAs === 'dark' && (
        <AbsoluteFill
          style={{ background: `radial-gradient(${ellipse}, transparent 55%, rgba(24,14,4,${look.vignette * v.strength}) 100%)` }}
        />
      )}
    </AbsoluteFill>
  )
}
