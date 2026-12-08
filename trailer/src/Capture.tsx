/** A capture from `assets/captures/`, played in pieces at their own speeds (`timeline.ts`). */
import { OffthreadVideo, Sequence, staticFile, useVideoConfig } from 'remotion'
import { type Piece, pieceSeconds } from './timeline.ts'
import { HEIGHT, WIDTH } from './video.ts'

export function Capture({ name, pieces }: { name: string; pieces: Piece[] }) {
  const { fps } = useVideoConfig()
  let start = 0
  return (
    <>
      {pieces.map((p, i) => {
        const from = Math.round(start * fps)
        start += pieceSeconds(p)
        return (
          <Sequence key={i} from={from} durationInFrames={Math.round(start * fps) - from} layout='none'>
            <OffthreadVideo
              src={staticFile(`captures/${name}.mp4`)}
              trimBefore={Math.round(p.from * fps)}
              playbackRate={p.rate ?? 1}
              muted
              style={{ position: 'absolute', left: 0, top: 0, width: WIDTH, height: HEIGHT }}
            />
          </Sequence>
        )
      })}
    </>
  )
}
