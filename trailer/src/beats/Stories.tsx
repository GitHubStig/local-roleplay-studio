/**
 * The short trailer's run of stories into the montage (the owner, 2026-12-14; a draft of five): each
 * story's Roleplay page, the layout held still and pushed in on the picture, flipped through a few of
 * its Frames in story order, ending on the Frame its montage clip starts from, the cuts quickening
 * across the run; then the same stories again, each one's clip playing in its page's picture box as
 * the camera keeps pushing in, until the picture fills the screen, into the horizon pairs' flick.
 * The takes are `feature-story-…` (`capture/beats/features.ts`), the clips copied from their
 * Sessions into `assets/montage/`.
 */
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { type Key } from '../camera.tsx'
import { type Piece } from '../timeline.ts'
import { HEIGHT, WIDTH } from '../video.ts'
import { type Beat } from './beat.ts'
import { featureBeat, near, WHOLE } from './Feature.tsx'

/** The page's picture, in the takes' pixels (72, 141, 627×429 in a 1280 window, at scale 3). */
const BOX = { left: 216, top: 423, width: 1881, height: 1287 }
const CENTRE = [BOX.left + BOX.width / 2, BOX.top + BOX.height / 2] as const
/** The flip's view: the picture 85% of the frame's height, the page's edges round it. */
const PAGE_ZOOM = (0.85 * HEIGHT) / BOX.height
/** The montage's last view: the picture across the whole frame. */
const FULL_ZOOM = WIDTH / BOX.width

/**
 * Each story: when each Frame was marked in its take, once the Reply column had stopped; and its
 * clip's pieces, from after the still each clip opens on (the owner, 2026-12-14: ~0.3 s on most,
 * ~0.5 s on the Wolf, the camp, Area 51, the Buffet, the Hired Hand, Inside Job, the Hollow God,
 * Rain and the Lighthouse).
 */
const STORIES: { id: string; marks: number[]; clip: string; clipPieces: Piece[]; mirror?: boolean }[] = [
  {
    id: 'wolf', marks: [1.016, 3.013, 5.046],
    clip: 'wolf-door', clipPieces: [{ from: 0.5, to: 5.5, rate: 2 }],
  },
  {
    id: 'night-market', marks: [0.97, 2.871, 4.879],
    clip: 'night-market-spill', clipPieces: [{ from: 0.3, to: 3.5, rate: 1.25 }],
  },
  {
    id: 'area-51', marks: [1.119, 3.033, 5.141, 7.167],
    clip: 'area-51-camcorder', clipPieces: [{ from: 0.5, to: 4.0 }],
  },
  {
    id: 'hired-hand', marks: [1.239, 3.26, 5.543],
    clip: 'hired-hand-run', clipPieces: [{ from: 0.5, to: 2.9, rate: 1.3 }],
  },
  {
    id: 'rain', marks: [1.078, 3.12, 5.136],
    clip: 'rain-headlights', clipPieces: [{ from: 0.5, to: 2.7 }],
  },
  { id: 'camp', marks: [1.553, 4.105, 6.139], clip: 'camp-jess', clipPieces: [{ from: 0.5, to: 2.5, rate: 1.25 }] },
  { id: 'buffet', marks: [0.657], clip: 'buffet-patrick', clipPieces: [{ from: 0.5, to: 3.5 }] },
  { id: 'wizard', marks: [0.993, 2.956], clip: 'wizard-chop', clipPieces: [{ from: 0.3, to: 4.05, rate: 1.25 }] },
  { id: 'lighthouse', marks: [1.075, 3.122, 5.263], clip: 'lighthouse-wave', clipPieces: [{ from: 0.5, to: 3.5 }] },
  { id: 'inside-job', marks: [1.207, 3.474, 5.62], clip: 'inside-job-escape', clipPieces: [{ from: 0.5, to: 3.5 }] },
  { id: 'heaven', marks: [1.188, 3.089, 5.09], clip: 'heaven-tom', clipPieces: [{ from: 0.3, to: 3.3 }] },
  { id: 'tranquility', marks: [1.056, 3.04, 5.288], clip: 'tranquility-crash', clipPieces: [{ from: 0.3, to: 4.3, rate: 1.25 }] },
  { id: 'hollow-god', marks: [1.199, 3.198, 5.48], clip: 'hollow-god-kick',
    // Made again (the owner, 2026-12-14: the sword coming down on the fallen cultist looked grisly):
    // he gets up and Brann kicks him down the steps, past the lens; its first second a slow stir.
    clipPieces: [{ from: 1.0, to: 5.1, rate: 1.25 }] },
  { id: 'last-train', marks: [1.566, 3.78, 6.279], clip: 'last-train-farewell', clipPieces: [{ from: 0.3, to: 2.5 }],
    // Mirrored, so its camera turns right, as the horizon flick after it does (the owner, 2026-12-14).
    mirror: true },
  {
    // Last, on the Frame its clip is made from on camera (`BRIDGE`), then first of the clips.
    id: 'tavern', marks: [1.516, 3.917, 6.287],
    clip: 'tavern-play-out', clipPieces: [{ from: 0.3, to: 4.3, rate: 1.25 }],
  },
]

/** The run's order (2026-12-14, a draft): the tavern last, into its clip. */
const ORDER = [
  'wolf', 'night-market', 'camp', 'area-51', 'buffet', 'hired-hand', 'wizard', 'rain', 'lighthouse',
  'inside-job', 'heaven', 'tranquility', 'hollow-god', 'last-train', 'tavern',
]
STORIES.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))

/**
 * Each Frame's hold in the flip, quickening evenly across the run: 0.55 s to 0.25 s.
 */
const FRAMES = STORIES.reduce((n, s) => n + s.marks.length, 0)
const hold = (i: number) => 0.55 - (0.3 * i) / (FRAMES - 1)

const still = (zoom: number) => () => [{ t: 0, ...near(CENTRE[0], CENTRE[1], zoom) }]

let shown = 0
/** The flip: one beat per story, a piece per Frame, held still from just after it was marked. */
export const STORY_FLIP: Beat[] = STORIES.map((s) =>
  featureBeat({
    id: `Stories-${s.id}`,
    take: `feature-story-${s.id}`,
    pieces: s.marks.map((t) => ({ from: t + 0.05, to: t + 0.05 + hold(shown++) })),
    keys: still(PAGE_ZOOM),
  }, 0)
)


const clipSeconds = (pieces: Piece[]) => pieces.reduce((n, p) => n + (p.to - p.from) / (p.rate ?? 1), 0)
const CLIPS_SECONDS = STORIES.reduce((n, s) => n + clipSeconds(s.clipPieces), 0)

/** A story's clip laid over its page's picture, from the beat's start (pieces played in turn). */
function clipIn(clip: string, pieces: Piece[], mirror = false) {
  return function InBox() {
    const { fps } = useVideoConfig()
    let at = 0
    return (
      <div style={{ position: 'absolute', ...BOX, borderRadius: 36, overflow: 'hidden', background: '#000' }}>
        {pieces.map((p, i) => {
          const length = Math.round(((p.to - p.from) / (p.rate ?? 1)) * fps)
          const from = at
          at += length
          return (
            <Sequence key={i} from={from} durationInFrames={length} layout='none'>
              <AbsoluteFill>
                <OffthreadVideo
                  src={staticFile(`montage/${clip}.mp4`)}
                  trimBefore={Math.round(p.from * fps)}
                  playbackRate={p.rate ?? 1}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transform: mirror ? 'scaleX(-1)' : undefined }}
                />
              </AbsoluteFill>
            </Sequence>
          )
        })}
      </div>
    )
  }
}

let pushed = 0
/**
 * The clips: each story's page held on its last Frame, its clip over the picture, the camera pushing
 * in steadily from the flip's view to the picture filling the frame across all of them.
 */
export const STORY_CLIPS: Beat[] = [STORIES[STORIES.length - 1], ...STORIES.slice(0, -1)].map((s) => {
  const seconds = clipSeconds(s.clipPieces)
  const last = s.marks[s.marks.length - 1]
  const [from, to] = [pushed / CLIPS_SECONDS, (pushed += seconds) / CLIPS_SECONDS]
  const zoom = (u: number) => PAGE_ZOOM * Math.pow(FULL_ZOOM / PAGE_ZOOM, u)
  const keys: Key[] = [
    { t: 0, ...near(CENTRE[0], CENTRE[1], zoom(from)) },
    { t: seconds, ...near(CENTRE[0], CENTRE[1], zoom(to)), ease: (u: number) => u },
  ]
  return featureBeat({
    id: `Stories-clip-${s.id}`,
    take: `feature-story-${s.id}`,
    // The page still on its last Frame, slowed to last as long as the clip (it doesn't move).
    pieces: [{ from: last + 0.05, to: last + 0.05 + seconds * 0.25, rate: 0.25 }],
    keys: () => keys,
    InShot: clipIn(s.clip, s.clipPieces, s.mirror),
  }, 0)
})

/**
 * Into the clips: on the tavern's Frame 11, as the flip ends, the picture's Clip pressed, the camera
 * pulling back as the panel opens beside it, Play out, then straight into the 180 s of MiniMax H3 on the
 * PC in half a second (354×, from a file of its own); then the clips, the tavern's first, its page as
 * the flip left it (the panel shrinks the picture, so the clip plays in the page's own box). From
 * `feature-clip-bridge` (2026-12-14, light and clean: of the toolbar only Clip, of the panel only the
 * kinds, Make clip faded too as its press is cut; a clone of 62bc kept, `20261214-041231-53ca`; the rail and Message box hidden, as act 2's page has neither).
 */
export const BRIDGE: Beat = featureBeat({
  id: 'Stories-bridge',
  take: 'feature-clip-bridge',
  pieces: [
    { from: 3.0, to: 4.6 },
    { from: 5.3, to: 6.2 },
    // Straight from Play out into the making (the owner, 2026-12-14: no second click on Make clip).
    { from: 21.4, to: 198.5, rate: 354 },
  ],
  keys: () => [
    { t: 0, ...near(CENTRE[0], CENTRE[1], PAGE_ZOOM) },
    { t: 1.0, ...near(CENTRE[0], CENTRE[1], PAGE_ZOOM) },
    { t: 1.6, ...WHOLE, edges: true },
  ],
}, 0)

/** Act 2's last frame, without the act's look (`capture/still.ts Raw-Act2-Music last act2-end`). */
const ACT_2_END = 'stills/act2-end.png'
/** Its picture, the tavern's Frame 6, in output pixels (measured on the still). */
const ACT_2_PICTURE = { left: 55, top: 291, width: 1285 }
/** Where the flip shows a page's picture, in output pixels: the take's box seen through its view. */
const FLIP_VIEW = near(CENTRE[0], CENTRE[1], PAGE_ZOOM)
const FLIP_PICTURE = {
  left: (BOX.left - FLIP_VIEW.x) * PAGE_ZOOM + WIDTH / 2,
  top: (BOX.top - FLIP_VIEW.y) * PAGE_ZOOM + HEIGHT / 2,
  width: BOX.width * PAGE_ZOOM,
}
const JOIN_SECONDS = 0.9
/** The page's ground, left behind as the frame moves right (the colour act 2's stage stands on). */
const PAGE_GROUND = 'rgb(237, 225, 191)'

function Join() {
  const { fps } = useVideoConfig()
  const p = interpolate(useCurrentFrame() / fps, [0, JOIN_SECONDS], [0, 1], { easing: Easing.inOut(Easing.cubic), extrapolateRight: 'clamp' })
  const scale = 1 + (FLIP_PICTURE.width / ACT_2_PICTURE.width - 1) * p
  const x = (FLIP_PICTURE.left - ACT_2_PICTURE.left * (FLIP_PICTURE.width / ACT_2_PICTURE.width)) * p
  const y = (FLIP_PICTURE.top - ACT_2_PICTURE.top * (FLIP_PICTURE.width / ACT_2_PICTURE.width)) * p
  return (
    <AbsoluteFill style={{ background: PAGE_GROUND }}>
      <Img
        src={staticFile(ACT_2_END)}
        style={{ width: WIDTH, height: HEIGHT, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${scale})` }}
      />
    </AbsoluteFill>
  )
}

/**
 * Act 2 into the run of stories (the owner, 2026-12-14): from act 2's last frame, the camera pushes in
 * on the tavern's picture until it sits where the flip shows each page's picture, so the first cut
 * changes only the story. Its own beat, to put in where wanted; the story takes hide the rail and the
 * Message box, which act 2's page doesn't show.
 */
export const JOIN: Beat = { id: 'Act2-into-stories', seconds: JOIN_SECONDS, Component: Join }
