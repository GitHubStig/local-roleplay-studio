/**
 * A sound on each key, backspace and click of a capture, at the frame that shows it whatever its
 * speed: from `assets/sounds/` (`key-01.wav`, `key-02.wav`… taken in turn; `space.wav`,
 * `enter.wav` and `backspace.wav`, each a key if there's none; `click.wav`), recordings of real
 * things (the plan's stage 8; where each came from is in `assets/sounds/SOURCES.md`). Silent until
 * they're there.
 */
import { Audio, getStaticFiles, Sequence, staticFile, useVideoConfig } from 'remotion'
import type { Marks } from './marks.ts'
import { type Piece, shownAt } from './timeline.ts'

export function Sounds({ marks, pieces }: { marks: Marks | undefined; pieces: Piece[] }) {
  const { fps } = useVideoConfig()
  const files = getStaticFiles().map((f) => f.name)
  const keys = files.filter((f) => /^sounds\/key-\d+\.wav$/.test(f)).sort()
  const named = (kind: string) => files.find((f) => f === `sounds/${kind}.wav`)
  // A space or Enter has its own sound where the set has one, as on a real keyboard.
  const keyName = (what: string | undefined) => (what === ' ' ? 'space' : what === 'Enter' ? 'enter' : undefined)
  const fileFor = (kind: string, what: string | undefined, i: number) => {
    const own = kind === 'key' ? keyName(what) : kind
    return (own && named(own)) ?? (kind === 'key' || kind === 'backspace' ? keys[i % Math.max(keys.length, 1)] : undefined)
  }
  if (!marks) return null
  return (
    <>
      {marks.marks.map((m, i) => {
        const at = shownAt(pieces, m.t)
        const file = fileFor(m.kind, m.what, i)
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
