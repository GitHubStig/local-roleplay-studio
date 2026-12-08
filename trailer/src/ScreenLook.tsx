/**
 * The trailer's look (the owner, 2026-12-07): a video in a video, a screen seen on a screen, as
 * Doogie Howser's diary typed on his computer opened each episode. Laid on here, over captures kept
 * clean, so the edit sets how soft: a slight softening, a glow off the bright page, the screen's own
 * light falling off at its edges.
 */
import type { ReactNode } from 'react'
import { AbsoluteFill } from 'remotion'

export const LOOK = {
  /** Frame pixels of blur over everything. */
  soft: 0.8,
  /** How strongly the bright parts bloom (0: none). */
  glow: 0.12,
  /** How dark the corners fall (0: not at all). */
  vignette: 0.32,
}

export function ScreenLook({ children, look = LOOK }: { children: ReactNode; look?: typeof LOOK }) {
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: `blur(${look.soft}px)` }}>{children}</AbsoluteFill>
      {look.glow > 0 && (
        <AbsoluteFill
          style={{ backdropFilter: 'blur(28px) brightness(1.2)', opacity: look.glow, mixBlendMode: 'screen' }}
        />
      )}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 75% 70% at 50% 48%, transparent 55%, rgba(24,14,4,${look.vignette}) 100%)`,
        }}
      />
    </AbsoluteFill>
  )
}
