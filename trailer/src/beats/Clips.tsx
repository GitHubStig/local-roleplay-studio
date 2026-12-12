/**
 * The four kinds of clip as a 2×2 grid (stage 7): the storm's Frame 11 of the main story, each kind
 * made by MiniMax H3 at Large on the PC (2026-12-08, `capture/beats/clips.ts`; the clips copied
 * beside the captures, 1152×768, 24 fps, 5 s, with the storm's own sound). All four play together,
 * on the app's page colour in dark, each sound at a quarter so the four mix to about one, each named
 * (the kind, as the Clip panel says it).
 */
import { AbsoluteFill, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { type Piece, shownAt } from '../timeline.ts'
import { featureBeat } from './Feature.tsx'
import { HEIGHT, PAGE_DARK, WIDTH } from '../video.ts'
import type { Beat } from './beat.ts'

/** In reading order: before the picture, the picture alive, after it, and on into the next. */
const KINDS = [
  { file: 'clip-lead-in', name: 'Lead In' },
  { file: 'clip-idle-loop', name: 'Idle Loop' },
  { file: 'clip-play-out', name: 'Play out' },
  { file: 'clip-into-next', name: 'Into Next' },
]
const SECONDS = 5
const GAP = 40
/** The app's text colour in dark (`--fg`), as act 3 is (the owner, 2026-12-11). */
const FG = '#e9e2d3'

/**
 * The clips as large as the grid holds them, each kind named over its lower edge (the owner,
 * 2026-12-11: named, in dark, the frames as big as the plain grid's, which named under them were
 * smaller), on a soft shade so the name reads on a light clip.
 */
function grid() {
  const height = (HEIGHT - GAP * 3) / 2
  const width = (height * 3) / 2
  const left = (WIDTH - width * 2 - GAP) / 2
  return KINDS.map((k, i) => ({
    ...k,
    left: left + (i % 2) * (width + GAP),
    top: GAP + Math.floor(i / 2) * (height + GAP),
    width,
    height,
  }))
}

function Grid() {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  // In over a few frames, each a beat after the last, so the eye goes round them in order.
  return (
    <AbsoluteFill style={{ background: PAGE_DARK }}>
      {grid().map((c, i) => {
        const shown = interpolate(frame / fps, [i * 0.12, i * 0.12 + 0.3], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
        return (
          <div
            key={c.file}
            style={{ position: 'absolute', left: c.left, top: c.top, width: c.width, height: c.height, opacity: shown, borderRadius: 14, overflow: 'hidden' }}
          >
            <OffthreadVideo
              src={staticFile(`captures/${c.file}.mp4`)}
              volume={0.25}
              style={{ width: c.width, height: c.height, display: 'block' }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 120,
                paddingBottom: 18,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                background: 'linear-gradient(to top, rgba(21,19,18,0.75), rgba(21,19,18,0))',
                color: FG,
                font: '500 36px -apple-system, system-ui, sans-serif',
                textShadow: '0 1px 6px rgba(0,0,0,0.6)',
              }}
            >
              {c.name}
            </div>
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

/**
 * The grid, a moment short of the clips' end, as MiniMax H3's go nearly still in their last second.
 * The plain grid, without names, went (the owner, 2026-12-11).
 */
export const clipsGrid: Beat = { id: 'Act3-ClipsGrid', seconds: SECONDS - 0.4, Component: Grid }

/**
 * A clip made on camera (`feature-clip-make`, dark, 2026-12-12, the Mac and the PC; the owner's
 * changes of 2026-12-10): the tavern's Frame 11 picked, the Clip panel, straight to Play out, MiniMax
 * H3 picked from the model's menu once, Write prompt (the Text Model, 5.3 s, at 4×), the prompt shown
 * as written, Make clip (MiniMax H3 at Large on the PC, 185 s, at 40× from a file of its own), then
 * the picture opened and the clip played in the viewer, larger than on the page. The take plays it
 * at a few screenshots a second, in jumps, so the clip's own file (`clip-make-play-out-dark.mp4`,
 * from the kept clone `20261212-011948-1f6b`, with its sound) is laid over the box the viewer plays
 * it in, from the moment it shows, and held on its last frame after, as the viewer holds it; the
 * browser's video controls under it.
 */
const MAKE_TAKE = 214.56
/** Where the page shows the clip, in the take's pixels: `object-contain` on black, rounded. */
const PLAYS_IN = { left: 672, top: 279, width: 2496, height: 1709 }
/** When the clip shows in the take (seconds): Play pressed at 207.38, the clip moving from ~207.55. */
const SHOWS_AT = 207.55
const CLIP = 'captures/clip-make-play-out-dark.mp4'

function MadeClip({ pieces }: { pieces: Piece[] }) {
  const { fps } = useVideoConfig()
  const at = shownAt(pieces, SHOWS_AT)
  if (at === undefined) return null
  const from = Math.round(at * fps)
  const box = { position: 'absolute' as const, ...PLAYS_IN, background: '#000', borderRadius: 24, overflow: 'hidden' }
  const video = { width: '100%', height: '100%', objectFit: 'contain' as const }
  return (
    <>
      <Sequence from={from} durationInFrames={fps * SECONDS} layout='none'>
        <div style={box}>
          <OffthreadVideo src={staticFile(CLIP)} style={video} />
        </div>
      </Sequence>
      <Sequence from={from + fps * SECONDS} layout='none'>
        <div style={box}>
          <Freeze frame={fps * SECONDS - 1}>
            <OffthreadVideo src={staticFile(CLIP)} muted style={video} />
          </Freeze>
        </div>
      </Sequence>
    </>
  )
}

export const clipMake = featureBeat({
  id: 'Act3-ClipMake',
  take: 'feature-clip-make-dark',
  pieces: [
    { from: 0, to: 9.9 },
    { from: 9.9, to: 15.3, rate: 4 },
    { from: 15.3, to: 19.1 },
    { from: 19.1, to: 203.9, rate: 40 },
    { from: 203.9, to: MAKE_TAKE - 0.2 },
  ],
  InShot: MadeClip,
}, 0)
