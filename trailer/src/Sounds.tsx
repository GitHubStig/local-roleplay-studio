/**
 * A sound on each key, backspace and click of a capture, at the frame that shows it whatever its
 * speed: from `assets/sounds/` (`key-1.wav`, `key-2.wav`… taken in turn, `backspace.wav`,
 * `click.wav`), recorded from real things (the plan's stage 8). Silent until they're there.
 */
import { Audio, getStaticFiles, Sequence, staticFile, useVideoConfig } from 'remotion'
import type { Marks } from './marks.ts'
import { type Piece, shownAt } from './timeline.ts'

export function Sounds({ marks, pieces }: { marks: Marks | undefined; pieces: Piece[] }) {
  const { fps } = useVideoConfig()
  const files = getStaticFiles().map((f) => f.name)
  const keys = files.filter((f) => /^sounds\/key-\d+\.wav$/.test(f)).sort()
  const fileFor = (kind: string, i: number) =>
    kind === 'key' ? keys[i % Math.max(keys.length, 1)] : files.find((f) => f === `sounds/${kind}.wav`)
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
