/** A capture from `assets/captures/`, played in pieces at their own speeds (`timeline.ts`). */
import { AbsoluteFill, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { type Piece, pieceSeconds, shownAt } from './timeline.ts'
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

/**
 * Eases a switch the app makes all at once (the page moving to a new Frame, a picture landing in an
 * empty frame): the capture's frame just before each moment `at` (capture seconds) held over it and
 * faded out over `seconds`, so a dark picture giving way to a light frame doesn't flash (the owner,
 * 2026-12-09). Laid over the `Capture` of the same pieces; within `area` only, if given, as text
 * that moves at the same moment would show twice.
 */
export function Dissolve({ name, pieces, at, seconds = 0.45, area }: {
  name: string
  pieces: Piece[]
  at: number[]
  seconds?: number
  area?: { left: number; right: number; top: number; bottom: number }
}) {
  const { fps } = useVideoConfig()
  return (
    <>
      {at.map((t) => {
        const shown = shownAt(pieces, t)
        if (shown === undefined) return null
        return (
          <Sequence key={t} from={Math.round(shown * fps)} durationInFrames={Math.round(seconds * fps)} layout='none'>
            <Held name={name} t={t - 0.08} seconds={seconds} area={area} />
          </Sequence>
        )
      })}
    </>
  )
}

function Held({ name, t, seconds, area }: {
  name: string
  t: number
  seconds: number
  area?: { left: number; right: number; top: number; bottom: number }
}) {
  const { fps } = useVideoConfig()
  const opacity = interpolate(useCurrentFrame() / fps, [0, seconds], [1, 0], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill
      style={{
        width: WIDTH,
        height: HEIGHT,
        opacity,
        clipPath: area ? `inset(${area.top}px ${WIDTH - area.right}px ${HEIGHT - area.bottom}px ${area.left}px round 24px)` : undefined,
      }}
    >
      <Freeze frame={0}>
        <OffthreadVideo
          src={staticFile(`captures/${name}.mp4`)}
          trimBefore={Math.round(t * fps)}
          muted
          style={{ position: 'absolute', left: 0, top: 0, width: WIDTH, height: HEIGHT }}
        />
      </Freeze>
    </AbsoluteFill>
  )
}
