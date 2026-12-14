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
 * Rain and the Lighthouse); and `cut`, its best second or two for the shorter run, picked by eye from a
 * contact sheet of each clip, on the action (the owner, 2026-12-14).
 */
const STORIES: { id: string; marks: number[]; clip: string; clipPieces: Piece[]; cut: Piece[]; mirror?: boolean }[] = [
  {
    id: 'wolf', marks: [1.016, 3.013, 5.046],
    clip: 'wolf-door', clipPieces: [{ from: 0.5, to: 5.5, rate: 2 }], cut: [{ from: 2.25, to: 6.5, rate: 2 }],
  },
  {
    id: 'night-market', marks: [0.97, 2.871, 4.879],
    clip: 'night-market-spill', clipPieces: [{ from: 0.3, to: 3.5, rate: 1.25 }], cut: [{ from: 2.0, to: 4.6, rate: 1.25 }],
  },
  {
    id: 'area-51', marks: [1.119, 3.033, 5.141, 7.167],
    clip: 'area-51-camcorder', clipPieces: [{ from: 0.5, to: 4.0 }], cut: [{ from: 1.5, to: 3.5 }],
  },
  {
    id: 'hired-hand', marks: [1.239, 3.26, 5.543],
    clip: 'hired-hand-run', clipPieces: [{ from: 0.5, to: 2.9, rate: 1.3 }], cut: [{ from: 0.5, to: 2.9, rate: 1.3 }],
  },
  {
    id: 'rain', marks: [1.078, 3.12, 5.136],
    clip: 'rain-headlights', clipPieces: [{ from: 0.5, to: 2.7 }], cut: [{ from: 1.0, to: 2.75 }],
  },
  { id: 'camp', marks: [1.553, 4.105, 6.139], clip: 'camp-jess', clipPieces: [{ from: 0.5, to: 2.5, rate: 1.25 }], cut: [{ from: 0.5, to: 3.0, rate: 1.25 }] },
  { id: 'buffet', marks: [0.657], clip: 'buffet-patrick', clipPieces: [{ from: 0.5, to: 3.5 }], cut: [{ from: 0.5, to: 2.4 }] },
  { id: 'wizard', marks: [0.993, 2.956], clip: 'wizard-chop', clipPieces: [{ from: 0.3, to: 4.05, rate: 1.25 }], cut: [{ from: 0.6, to: 2.85, rate: 1.25 }] },
  { id: 'lighthouse', marks: [1.075, 3.122, 5.263], clip: 'lighthouse-wave', clipPieces: [{ from: 0.5, to: 3.5 }], cut: [{ from: 0.6, to: 2.3 }] },
  { id: 'inside-job', marks: [1.207, 3.474, 5.62], clip: 'inside-job-escape', clipPieces: [{ from: 0.5, to: 3.5 }], cut: [{ from: 0.5, to: 2.15 }] },
  { id: 'heaven', marks: [1.188, 3.089, 5.09], clip: 'heaven-tom', clipPieces: [{ from: 0.3, to: 3.3 }], cut: [{ from: 1.5, to: 3.1 }] },
  { id: 'tranquility', marks: [1.056, 3.04, 5.288], clip: 'tranquility-crash', clipPieces: [{ from: 0.3, to: 4.3, rate: 1.25 }], cut: [{ from: 2.0, to: 4.0, rate: 1.3 }] },
  { id: 'hollow-god', marks: [1.199, 3.198, 5.48], clip: 'hollow-god-kick',
    // Made again (the owner, 2026-12-14: the sword coming down on the fallen cultist looked grisly):
    // he gets up and Brann kicks him down the steps, past the lens; its first second a slow stir.
    clipPieces: [{ from: 1.0, to: 5.1, rate: 1.25 }], cut: [{ from: 2.1, to: 4.0, rate: 1.3 }] },
  { id: 'last-train', marks: [1.566, 3.78, 6.279], clip: 'last-train-farewell', clipPieces: [{ from: 0.3, to: 2.5 }], cut: [{ from: 0.9, to: 2.65, rate: 1.25 }],
    // Mirrored, so its camera turns right, as the horizon flick after it does (the owner, 2026-12-14).
    mirror: true },
  {
    // Last, on the Frame its clip is made from on camera (`BRIDGE`), then first of the clips.
    id: 'tavern', marks: [1.516, 3.917, 6.287],
    clip: 'tavern-play-out', clipPieces: [{ from: 0.3, to: 4.3, rate: 1.25 }], cut: [{ from: 0.3, to: 3.15, rate: 1.3 }],
  },
]

/** The run's order (2026-12-14, a draft): the tavern last, into its clip. */
const ORDER = [
  'wolf', 'night-market', 'camp', 'area-51', 'buffet', 'hired-hand', 'wizard', 'rain', 'lighthouse',
  'inside-job', 'heaven', 'tranquility', 'hollow-god', 'last-train', 'tavern',
]
STORIES.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))

const still = (zoom: number) => () => [{ t: 0, ...near(CENTRE[0], CENTRE[1], zoom) }]

const clipSeconds = (pieces: Piece[]) => pieces.reduce((n, p) => n + (p.to - p.from) / (p.rate ?? 1), 0)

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

/**
 * The run: the flip, one beat per story, a piece per Frame shown, held still from just after it was
 * marked, the holds quickening evenly from `holds[0]` to `holds[1]` across the run; then the clips,
 * each story's page held on its last Frame, its clip over the picture, the camera pushing in steadily
 * from the flip's view to the picture filling the frame across all of them.
 */
function storyRun({ prefix, frames, clipOf, holds }: {
  prefix: string
  /** Which of a story's marked Frames the flip shows. */
  frames: (marks: number[]) => number[]
  clipOf: (s: (typeof STORIES)[number]) => Piece[]
  holds: [number, number]
}): { flip: Beat[]; clips: Beat[] } {
  const count = STORIES.reduce((n, s) => n + frames(s.marks).length, 0)
  const hold = (i: number) => holds[0] - ((holds[0] - holds[1]) * i) / (count - 1)
  let shown = 0
  const flip = STORIES.map((s) =>
    featureBeat({
      id: `${prefix}-${s.id}`,
      take: `feature-story-${s.id}`,
      pieces: frames(s.marks).map((t) => ({ from: t + 0.05, to: t + 0.05 + hold(shown++) })),
      keys: still(PAGE_ZOOM),
    }, 0)
  )
  const total = STORIES.reduce((n, s) => n + clipSeconds(clipOf(s)), 0)
  let pushed = 0
  const clips = [STORIES[STORIES.length - 1], ...STORIES.slice(0, -1)].map((s) => {
    const pieces = clipOf(s)
    const seconds = clipSeconds(pieces)
    const last = s.marks[s.marks.length - 1]
    const [from, to] = [pushed / total, (pushed += seconds) / total]
    const zoom = (u: number) => PAGE_ZOOM * Math.pow(FULL_ZOOM / PAGE_ZOOM, u)
    const keys: Key[] = [
      { t: 0, ...near(CENTRE[0], CENTRE[1], zoom(from)) },
      { t: seconds, ...near(CENTRE[0], CENTRE[1], zoom(to)), ease: (u: number) => u },
    ]
    return featureBeat({
      id: `${prefix}-clip-${s.id}`,
      take: `feature-story-${s.id}`,
      // The page still on its last Frame, slowed to last as long as the clip (it doesn't move).
      pieces: [{ from: last + 0.05, to: last + 0.05 + seconds * 0.25, rate: 0.25 }],
      keys: () => keys,
      InShot: clipIn(s.clip, pieces, s.mirror),
    }, 0)
  })
  return { flip, clips }
}

/** The first draft (2026-12-14): every marked Frame, 0.55 s to 0.25 s, and each clip whole. */
export const { flip: STORY_FLIP, clips: STORY_CLIPS } = storyRun({
  prefix: 'Stories',
  frames: (marks) => marks,
  clipOf: (s) => s.clipPieces,
  holds: [0.55, 0.25],
})

/**
 * Shorter, to fit First Step from act 2's Music switch to the end (the owner, 2026-12-14: all fifteen
 * stories kept, less of each): two Frames each, the first and the one its clip is made from, 0.43 s
 * quickening to 0.2 s; each clip cut to its best second or two (`cut`), from 2.2 s for the first to
 * 1.4 s for the last.
 */
export const { flip: SHORT_FLIP, clips: SHORT_CLIPS } = storyRun({
  prefix: 'Stories-short',
  frames: (marks) => marks.length > 1 ? [marks[0], marks[marks.length - 1]] : marks,
  clipOf: (s) => s.cut,
  holds: [0.43, 0.2],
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

/** Where the flip shows a page's picture, in output pixels: the take's box seen through its view. */
const FLIP_VIEW = near(CENTRE[0], CENTRE[1], PAGE_ZOOM)
const FLIP_PICTURE = {
  left: (BOX.left - FLIP_VIEW.x) * PAGE_ZOOM + WIDTH / 2,
  top: (BOX.top - FLIP_VIEW.y) * PAGE_ZOOM + HEIGHT / 2,
  width: BOX.width * PAGE_ZOOM,
}
const JOIN_SECONDS = 0.9

/**
 * A beat's last frame, held as a still (made without the act's look by `capture/still.ts`), the camera
 * pushing in on one picture in it until that sits where the flip shows each page's picture, so the
 * first cut changes only the story. `ground` is what shows where the still moves off the frame.
 */
function joinFrom(still: string, picture: { left: number; top: number; width: number }, ground: string) {
  return function Join() {
    const { fps } = useVideoConfig()
    const p = interpolate(useCurrentFrame() / fps, [0, JOIN_SECONDS], [0, 1], { easing: Easing.inOut(Easing.cubic), extrapolateRight: 'clamp' })
    const k = FLIP_PICTURE.width / picture.width
    const scale = 1 + (k - 1) * p
    const x = (FLIP_PICTURE.left - picture.left * k) * p
    const y = (FLIP_PICTURE.top - picture.top * k) * p
    return (
      <AbsoluteFill style={{ background: ground }}>
        <Img
          src={staticFile(still)}
          style={{ width: WIDTH, height: HEIGHT, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${scale})` }}
        />
      </AbsoluteFill>
    )
  }
}

/**
 * Act 2 into the run of stories (the owner, 2026-12-14): from act 2's last frame
 * (`capture/still.ts Raw-Act2-Music last act2-end`), in on the tavern's Frame 6 (measured on the
 * still), the page's ground (the colour act 2's stage stands on) left behind as the frame moves right.
 * Its own beat, to put in where wanted; the story takes hide the rail and the Message box, which act
 * 2's page doesn't show.
 */
export const JOIN: Beat = {
  id: 'Act2-into-stories',
  seconds: JOIN_SECONDS,
  Component: joinFrom('stills/act2-end.png', { left: 55, top: 291, width: 1285 }, 'rgb(237, 225, 191)'),
}

/**
 * Compare into the run of stories, for the short trailer, where act 3's Render all and Compare come
 * between act 2 and the stories (the owner, 2026-12-14): from Compare's last frame
 * (`capture/still.ts Raw-Act3-Compare last compare-end`), in on Krea 2's Frame 4, in the middle of the
 * grid (measured on the still).
 */
export const JOIN_COMPARE: Beat = {
  id: 'Compare-into-stories',
  seconds: JOIN_SECONDS,
  Component: joinFrom('stills/compare-end.png', { left: 1000, top: 332, width: 793 }, 'rgb(234, 234, 234)'),
}
