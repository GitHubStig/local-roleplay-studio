/**
 * Someone at home under acts 1 and 2, without words (the owner, 2026-12-17): an office chair rolled up
 * and sat in before the typing; the mouse slid as the camera moves over the Scenario page; a drink while
 * the first Reply comes, the mug put down before the first Message is typed; and another drink as the
 * picture comes, so Suggest is clicked rather than a Message typed, and Kael's voice listened to. The
 * room goes slowly to nothing before Kael's line is spoken (the owner, 2026-12-17). The recordings are CC0
 * (`assets/sounds/SOURCES.md`).
 */
import { Audio, interpolate, Sequence, staticFile, useVideoConfig } from 'remotion'
import type { Beat } from './beats/beat.ts'
import { LINE_AT } from './beats/Voice.tsx'
import { frames } from './video.ts'

/** Each sound: the beat it's in, how many seconds into it, and its file. */
const HEARD: [beat: string, at: number, sound: string][] = [
  // The caret blinks for 2.5 s before the first key.
  ['Act1-Brief', 0, 'chair-roll'],
  ['Act1-Brief', 1.35, 'chair-sit'],
  // A slide as long as each of the camera's moves (`Story.tsx`), loudest where the camera is fastest:
  // down to the Place, across to Kael, back to the whole page, in to Elara, up to Start Roleplay.
  ['Act1-StoryToStart', 2.65, 'mouse-1'],
  ['Act1-StoryToStart', 3.85, 'mouse-2'],
  ['Act1-StoryToStart', 6.05, 'mouse-3'],
  ['Act1-StoryToStart', 7.85, 'mouse-4'],
  ['Act1-StoryToStart', 11.05, 'mouse-5'],
  ['Act1-Begins', 1.3, 'sip-1'],
  ['Act1-Begins', 4.1, 'mug'],
  ['Act2-Message', 10.9, 'sip-2'],
]
/** The room's fade, from this long before the voice beat (0:50 in the trailer) to Kael's line. */
const FADE_BEFORE = 6.25

/** Under `beats`, for those of acts 1 and 2 that are among them. */
export function AtHome({ beats }: { beats: Beat[] }) {
  const { fps } = useVideoConfig()
  const startOf = (id: string) => {
    const i = beats.findIndex((b) => b.id === id || b.id === `${id}-no-cue`)
    return i < 0 ? undefined : beats.slice(0, i).reduce((sum, b) => sum + frames(b.seconds), 0)
  }
  const voice = startOf('Act2-Voice')
  const [from, until] = voice === undefined ? [Infinity, Infinity] : [voice - FADE_BEFORE * fps, voice + Math.round(LINE_AT * fps)]
  const room = (f: number) => (f < from ? 1 : interpolate(f, [from, until], [1, 0], { extrapolateRight: 'clamp' }))
  return (
    <>
      <Sequence durationInFrames={until} layout='none'>
        <Audio src={staticFile('sounds/room.wav')} volume={room} />
      </Sequence>
      {HEARD.map(([beat, at, sound]) => {
        const start = startOf(beat)
        if (start === undefined) return null
        return (
          <Sequence key={sound} from={start + Math.round(at * fps)} durationInFrames={fps * 3} layout='none'>
            <Audio src={staticFile(`sounds/${sound}.wav`)} />
          </Sequence>
        )
      })}
    </>
  )
}
