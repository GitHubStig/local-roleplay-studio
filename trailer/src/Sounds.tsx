/**
 * A sound on each key, backspace and click of a capture, at the frame that shows it whatever its
 * speed: from `assets/sounds/` (`key-01.wav`, `key-02.wav`… taken in turn, `backspace.wav` (a key
 * if there's none), `click.wav`), recordings of real things (the plan's stage 8: CC0 recordings
 * from Freesound, found through Openverse, cut into single keystrokes). Silent until they're there.
 */
import { Audio, getStaticFiles, Sequence, staticFile, useVideoConfig } from 'remotion'
import type { Marks } from './marks.ts'
import { type Piece, shownAt } from './timeline.ts'

export function Sounds({ marks, pieces }: { marks: Marks | undefined; pieces: Piece[] }) {
  const { fps } = useVideoConfig()
  const files = getStaticFiles().map((f) => f.name)
  const keys = files.filter((f) => /^sounds\/key-\d+\.wav$/.test(f)).sort()
  const named = (kind: string) => files.find((f) => f === `sounds/${kind}.wav`)
  const fileFor = (kind: string, i: number) =>
    kind === 'key' || (kind === 'backspace' && !named(kind)) ? keys[i % Math.max(keys.length, 1)] : named(kind)
  if (!marks) return null
  return (
    <>
      {marks.marks.map((m, i) => {
        const at = shownAt(pieces, m.t)
        const file = fileFor(m.kind, i)
        if (at === undefined || !file) return null
        return (
          <Sequence key={i} from={Math.round(at * fps)} durationInFrames={Math.round(fps / 2)} layout='none'>
            <Audio src={staticFile(file)} />
          </Sequence>
        )
      })}
    </>
  )
}

/**
 * A room's quiet under an act, looped (the plan's stage 8: someone at home, before the music), from
 * `assets/sounds/room.wav`, at `volume`. Silent until it's there.
 */
export function RoomTone({ volume = 0.35 }: { volume?: number }) {
  if (!getStaticFiles().some((f) => f.name === 'sounds/room.wav')) return null
  return <Audio src={staticFile('sounds/room.wav')} loop volume={volume} />
}
