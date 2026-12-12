/**
 * The trailer, beat by beat (the plan's stage 7): each act a run of beats, one after another, under
 * the screen's look. Acts 1 and 2 so far.
 */
import { AbsoluteFill, Series, useCurrentFrame } from 'remotion'
import type { Beat } from './beats/beat.ts'
import { brief } from './beats/Brief.tsx'
import { expand } from './beats/Expand.tsx'
import { message, suggest, suggestTwice } from './beats/Message.tsx'
import { music } from './beats/Music.tsx'
import { compare, CueOn, renderAll } from './beats/RenderAll.tsx'
import { FEATURES } from './beats/Features.tsx'
import { scroll } from './beats/Scroll.tsx'
import { begins } from './beats/Start.tsx'
import { storyToStart } from './beats/Story.tsx'
import { voice } from './beats/Voice.tsx'
import { LOOK, ScreenLook, vignetteAt } from './ScreenLook.tsx'
import { RoomTone } from './Sounds.tsx'
import { FPS, frames } from './video.ts'

/**
 * Act 1, quiet: only typing, from the caret to the first picture. The story, who you play and
 * Start Roleplay in one camera over the Scenario page's stills (the owner, 2026-12-09: the pan,
 * over a cut to each).
 */
export const ACT_1: Beat[] = [brief, expand, storyToStart, begins]

/**
 * Act 2, it comes alive: a Message sent and answered, Suggest, the story scrolled on to Frame 6,
 * then Kael's voice, a ring round each speaker as it starts (the owner's pick, 2026-12-11, over the
 * pointer pressing each Listen); a second into his line the camera goes for the Music switch, the
 * line going on under it and faded as the switch is flipped, the first Cue (fiddle and cello)
 * playing out of the act (2026-12-12).
 */
export const ACT_2: Beat[] = [message, suggest, scroll, voice, music]

/** Act 2 with Suggest pressed twice, the first Message another, the second 0b66's (the owner, 2026-12-09): for the extended trailer. */
export const ACT_2_SUGGEST_TWICE: Beat[] = [message, suggestTwice, scroll, voice, music]

/**
 * Act 3, the tools, faster and faster: Render all across two machines and Compare, in light (the
 * owner, 2026-12-12: the tavern's shots read better in light), and a beat per feature. The switch to
 * dark deferred (the owner, the same day: later in the act, or the extended trailer), in the studio's
 * Extended-beats.
 */
export const ACT_3: Beat[] = [renderAll, compare, ...FEATURES]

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

export function Act({ beats, look = LOOK, room = false, cue = false }: {
  beats: Beat[]
  look?: typeof LOOK
  room?: boolean
  /** Act 2's Cue carried on under the whole act, across its beats (act 3, until the trailer's piece). */
  cue?: boolean
}) {
  const { beat, seconds } = beatAt(beats, useCurrentFrame())
  return (
    <ScreenLook look={look} vignette={vignetteAt(beat.vignette, seconds)}>
      <AbsoluteFill>
        {room && <RoomTone />}
        {cue && <CueOn seconds={actSeconds(beats.slice(0, beats.findIndex((b) => b.ownMusic) >>> 0)) / FPS} />}
        <Series>
          {beats.map((b) => (
            <Series.Sequence
              key={b.id}
              durationInFrames={frames(b.seconds)}
              name={b.id}
            >
              <b.Component />
            </Series.Sequence>
          ))}
        </Series>
      </AbsoluteFill>
    </ScreenLook>
  )
}
