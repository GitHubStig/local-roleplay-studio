/**
 * The trailer, beat by beat (the plan's stage 7): each act a run of beats, one after another, under
 * the screen's look. Act 1 so far.
 */
import { AbsoluteFill, Series, useCurrentFrame } from 'remotion'
import type { Beat } from './beats/beat.ts'
import { brief } from './beats/Brief.tsx'
import { expand } from './beats/Expand.tsx'
import { begins, start } from './beats/Start.tsx'
import { story } from './beats/Story.tsx'
import { who } from './beats/Who.tsx'
import { whoStart } from './beats/WhoStart.tsx'
import { LOOK, ScreenLook, vignetteAt } from './ScreenLook.tsx'
import { RoomTone } from './Sounds.tsx'
import { FPS, frames } from './video.ts'

/** Act 1, quiet: only typing, from the caret to the first picture. */
export const ACT_1: Beat[] = [brief, expand, story, who, start]

/** Act 1 with who you play and Start Roleplay in one take, the page gliding between them: to compare. */
export const ACT_1_PAN: Beat[] = [brief, expand, story, whoStart, begins]

export const actSeconds = (beats: Beat[]) => beats.reduce((sum, b) => sum + frames(b.seconds), 0)

/** The beat on screen at `frame` of an act, and how far into it. */
function beatAt(beats: Beat[], frame: number): { beat: Beat; seconds: number } {
  let start = 0
  for (const beat of beats) {
    const length = frames(beat.seconds)
    if (frame < start + length) return { beat, seconds: (frame - start) / FPS }
    start += length
  }
  const last = beats[beats.length - 1]
  return { beat: last, seconds: last.seconds }
}

export function Act({ beats, look = LOOK, room = false }: { beats: Beat[]; look?: typeof LOOK; room?: boolean }) {
  const { beat, seconds } = beatAt(beats, useCurrentFrame())
  return (
    <ScreenLook look={look} vignette={vignetteAt(beat.vignette, seconds)}>
      <AbsoluteFill>
        {room && <RoomTone />}
        <Series>
          {beats.map((b) => (
            <Series.Sequence
              key={b.id}
              durationInFrames={frames(b.seconds)}
              name={b.id}
              style={{
                scale: 1.119
              }}
            >
              <b.Component />
            </Series.Sequence>
          ))}
        </Series>
      </AbsoluteFill>
    </ScreenLook>
  )
}
