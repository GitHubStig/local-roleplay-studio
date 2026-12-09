/** A capture from `assets/captures/`, played in pieces at their own speeds (`timeline.ts`). */
import { AbsoluteFill, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { type Piece, pieceSeconds, shownAt } from './timeline.ts'
import { HEIGHT, WIDTH } from './video.ts'

/** A take's size, if not the video's: 3840×2160 for one the camera pushes in on (`record`'s `width`). */
export interface Size {
  width: number
  height: number
}

/**
 * The fastest a piece plays from its capture: the studio's preview plays a video element at most 16×
 * (act 3's renders at 200× stopped it, 2026-12-09). A faster piece plays from a file of its own, sped
 * up by `capture/speedup.ts`, at 1×.
 */
const MOST = 16
/** That file's name: `render-all-clean@16.4-621.4x200`. */
export const spedUpName = (name: string, p: Piece) => `${name}@${p.from}-${p.to}x${p.rate}`

export function Capture({ name, pieces, size = { width: WIDTH, height: HEIGHT } }: { name: string; pieces: Piece[]; size?: Size }) {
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
              {...((p.rate ?? 1) > MOST
                ? { src: staticFile(`captures/${spedUpName(name, p)}.mp4`) }
                : { src: staticFile(`captures/${name}.mp4`), trimBefore: Math.round(p.from * fps), playbackRate: p.rate ?? 1 })}
              muted
              style={{ position: 'absolute', left: 0, top: 0, ...size }}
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
export function Dissolve({ name, pieces, at, seconds = 0.45, area, size = { width: WIDTH, height: HEIGHT } }: {
  name: string
  pieces: Piece[]
  at: number[]
  seconds?: number
  area?: { left: number; right: number; top: number; bottom: number }
  size?: Size
}) {
  const { fps } = useVideoConfig()
  return (
    <>
      {at.map((t) => {
        const shown = shownAt(pieces, t)
        if (shown === undefined) return null
        return (
          <Sequence key={t} from={Math.round(shown * fps)} durationInFrames={Math.round(seconds * fps)} layout='none'>
            <Held name={name} t={t - 0.08} seconds={seconds} area={area} size={size} />
          </Sequence>
        )
      })}
    </>
  )
}

function Held({ name, t, seconds, area, size }: {
  name: string
  t: number
  seconds: number
  area?: { left: number; right: number; top: number; bottom: number }
  size: Size
}) {
  const { fps } = useVideoConfig()
  const opacity = interpolate(useCurrentFrame() / fps, [0, seconds], [1, 0], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill
      style={{
        ...size,
        opacity,
        clipPath: area ? `inset(${area.top}px ${size.width - area.right}px ${size.height - area.bottom}px ${area.left}px round 24px)` : undefined,
      }}
    >
      <Freeze frame={0}>
        <OffthreadVideo
          src={staticFile(`captures/${name}.mp4`)}
          trimBefore={Math.round(t * fps)}
          muted
          style={{ position: 'absolute', left: 0, top: 0, ...size }}
        />
      </Freeze>
    </AbsoluteFill>
  )
}
