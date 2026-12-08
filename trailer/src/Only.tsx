/**
 * Shows only a rectangle of a capture, the rest the page's colour, with soft edges: the edit's way to
 * keep a shot clean rather than literal (the plan's "What's settled"), where a capture shows more
 * than the beat's point and framing alone can't leave it out.
 */
import type { ReactNode } from 'react'
import { AbsoluteFill } from 'remotion'
import { PAGE } from './video.ts'

export interface Area {
  left: number
  right: number
  top: number
  bottom: number
}

export function Only({ area, fade = 14, background = PAGE, children }: {
  area: Area
  fade?: number
  /** What shows around it: the page's colour, or the colour of what the area sits in. */
  background?: string
  children: ReactNode
}) {
  const { left, right, top, bottom } = area
  const mask = [
    `linear-gradient(to right, transparent ${left - fade}px, black ${left}px, black ${right}px, transparent ${right + fade}px)`,
    `linear-gradient(to bottom, transparent ${top - fade}px, black ${top}px, black ${bottom}px, transparent ${bottom + fade}px)`,
  ].join(', ')
  return (
    <AbsoluteFill style={{ background }}>
      <AbsoluteFill style={{ maskImage: mask, maskComposite: 'intersect' }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  )
}
