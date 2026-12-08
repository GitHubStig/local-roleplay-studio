/**
 * The trailer, beat by beat (the plan's stage 7): each act a run of beats, one after another, under
 * the screen's look. Act 1 so far.
 */
import { AbsoluteFill, Series } from 'remotion'
import type { Beat } from './beats/beat.ts'
import { brief } from './beats/Brief.tsx'
import { expand } from './beats/Expand.tsx'
import { start } from './beats/Start.tsx'
import { story } from './beats/Story.tsx'
import { who } from './beats/Who.tsx'
import { ScreenLook } from './ScreenLook.tsx'
import { frames } from './video.ts'

/** Act 1, quiet: only typing, from the caret to the first picture. */
export const ACT_1: Beat[] = [brief, expand, story, who, start]

export const actSeconds = (beats: Beat[]) => beats.reduce((sum, b) => sum + frames(b.seconds), 0)

export function Act({ beats }: { beats: Beat[] }) {
  return (
    <ScreenLook>
      <AbsoluteFill>
        <Series>
          {beats.map((b) => (
            <Series.Sequence key={b.id} durationInFrames={frames(b.seconds)} name={b.id}>
              <b.Component />
            </Series.Sequence>
          ))}
        </Series>
      </AbsoluteFill>
    </ScreenLook>
  )
}
