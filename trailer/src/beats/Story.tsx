/**
 * Act 1, the story and the People: the camera on the Opening and its label, pushing in, sliding down to the Place, across to
 * Kael, back to the filled Scenario page whole, and in to Elara's chip, where
 * `who.mp4` picks up in a match cut. Over stills, not video, as the page doesn't move: the page as it
 * first shows (`story-page-clean.png`, 5120×2880, the Save menu left out), with each column whole laid over it where it sits on the
 * page, measured to the pixel (`story-story.png` at 192, −188; `story-people.png` at 2656, 204), so the
 * camera can go below the window's edge.
 */
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key } from '../camera.tsx'
import { Pointer } from '../Pointer.tsx'
import type { Beat } from './beat.ts'

const PAGE_W = 5120
const PAGE_H = 10100
/**
 * Where the story column's still starts showing on the page: just above "THE STORY", as the page
 * shows it, rather than the Scenario's summary above it (scrolled out of the page's own view), whose
 * last line would show under the header.
 */
const STORY_FROM = 360

/**
 * Where the match cut into `who.mp4` lines up: the name in its first frame (Elara's now; Kael's, in
 * the take it was measured on, sat at the same place), Kael's on the page, and how far below his
 * Elara's is on the People still (measured by matching her name, 2026-12-08).
 */
const WHO_NAME = [380, 720]
const PAGE_KAEL = [2848, 444]
const ELARA_BELOW_KAEL = 2752
const WHO_ZOOM = 1.19

/**
 * How the cut to `who.mp4` framed Elara (the take since dropped for the pan, 2026-12-09), kept as
 * the measure of where the camera holds on her chip: closer than the take, below the page's bar,
 * her Looks and Wears whole.
 */
const WHO_VIEW = { x: 1150, y: 880, zoom: 1.28 }

/** Where the camera holds on Elara's chip, on the page. */
const ELARA = {
  x: PAGE_KAEL[0] + (WHO_VIEW.x - WHO_NAME[0]) / WHO_ZOOM,
  y: PAGE_KAEL[1] + ELARA_BELOW_KAEL + (WHO_VIEW.y - WHO_NAME[1]) / WHO_ZOOM,
  zoom: WHO_ZOOM * WHO_VIEW.zoom,
}

/** The Opening's text and the Place's, on the page, for the camera to hold in focus. */
const OPENING = { x: 1650, y: 760 }
/** The Opening with its label, "Opening", in the frame (the owner, 2026-12-08: the text alone had no context). */
const OPENING_LABELLED = { x: 1390, y: 890 }
/** The label "Opening" itself, on the page. */
const LABEL = { x: 400, y: 540 }
const PLACE = { x: 1560, y: 1340 }
/** "PEOPLE" and Kael's name at the top of the frame, his Looks, Wears and Personality below. */
const KAEL = { x: 3920, y: 900 }

/**
 * Close first, then wide (the owner, 2026-12-08: the whole page first was wordy too soon): close on
 * the Opening, all around it out of focus as the Brief's caret was; down to the Place; across to Kael's
 * name and what's below it, the focus opening up; back to the whole page; in to Elara's chip.
 */
const KEYS: Key[] = [
  // A moment on "THE STORY" and "Opening", in focus, before the text they name (the owner,
  // 2026-12-08: so the wall of text that follows reads as the Opening).
  { t: 0, ...OPENING_LABELLED, zoom: 1.08, blur: 12, focus: 1800, fx: LABEL.x + 300, fy: LABEL.y + 60 },
  { t: 1.3, ...OPENING_LABELLED, zoom: 1.1, blur: 12, focus: 1800, fx: LABEL.x + 300, fy: LABEL.y + 60, ease: (u) => u },
  { t: 2.7, ...OPENING, zoom: 1.3, blur: 12, focus: 1900, fx: OPENING.x, fy: OPENING.y, ease: (u) => u * (2 - u) },
  { t: 3.9, x: PLACE.x, y: PLACE.y, zoom: 1.3, blur: 12, focus: 1900, fx: PLACE.x, fy: PLACE.y },
  // Across to Kael, his name in view (the owner, 2026-12-08: whose Wears and Personality they are).
  { t: 5.2, ...KAEL, zoom: 1, blur: 0, focus: 4000, fx: KAEL.x, fy: KAEL.y },
  { t: 6.1, x: KAEL.x, y: KAEL.y + 60, zoom: 1, ease: (u) => u },
  { t: 7.4, x: 2560, y: 1440, zoom: 0.5 },
  { t: 7.9, x: 2560, y: 1440, zoom: 0.5 },
  { t: 9.6, x: ELARA.x, y: ELARA.y, zoom: ELARA.zoom },
]

/** The page as stills: the story column and the People laid over it, the People flipped from `flipAt` seconds. */
function Scenario({ keys, flipAt }: { keys: Key[]; flipAt?: number }) {
  const now = useCurrentFrame() / useVideoConfig().fps
  const flipped = flipAt !== undefined && now >= flipAt
  return (
    <Camera keys={keys} width={PAGE_W} height={PAGE_H}>
      <Img src={staticFile('captures/story-page-clean.png')} style={{ position: 'absolute', left: 0, top: 0 }} />
      <Img
        src={staticFile('captures/story-story-clean.png')}
        style={{ position: 'absolute', left: 192, top: -188, clipPath: `inset(${STORY_FROM + 188}px 0 0 0)` }}
      />
      <Img
        src={staticFile(`captures/story-people${flipped ? '-flipped' : ''}-clean.png`)}
        style={{ position: 'absolute', left: 2656, top: 204 }}
      />
      {flipAt !== undefined && <Clicks />}
    </Camera>
  )
}

function Story() {
  return (
    <AbsoluteFill>
      <Scenario keys={KEYS} />
    </AbsoluteFill>
  )
}

export const story: Beat = {
  id: 'Act1-Story',
  seconds: KEYS[KEYS.length - 1].t,
  Component: Story,
  // The screen's light on "Opening" (at about 8%, 24% of the frame) while the camera holds there,
  // then back to the centre as it pushes in to the text; its edge half as dark as
  // centred, as the ellipse is smaller (1.7× was far too dark).
  vignette: [
    { t: 0, x: 16, y: 28, w: 50, h: 52, strength: 0.5 },
    { t: 1.3, x: 16, y: 28, w: 50, h: 52, strength: 0.5 },
    { t: 2.7 },
  ],
}


/**
 * The story and the People, then who you play and Start Roleplay, in one camera over the stills
 * (the owner, 2026-12-09: a pan "like normal", rather than the page's close-up slid in a recording,
 * whose pinned bar slid in with it): Story's camera to Elara's chip, the pointer flipping it (the
 * People still swapped for the one taken after the flip, `story-people-flipped-clean.png`), then up
 * the page to Start Roleplay and its click. Cutting the pan later leaves `who` then `start`'s framing.
 */
const CHIP = [3476, 3195] as const
const START = [4720, 100] as const
/** Start Roleplay and its bar, the People column whole below it ("PEOPLE", Kael), the page at its own size. */
const BAR = { x: 3880, y: 720, zoom: 1 }
const FLIP_AT = KEYS[KEYS.length - 1].t + 0.8
const START_AT = FLIP_AT + 3.0
const TO_START: Key[] = [
  ...KEYS,
  { t: FLIP_AT + 0.7, x: ELARA.x, y: ELARA.y, zoom: ELARA.zoom },
  { t: FLIP_AT + 2.3, ...BAR },
]

function Clicks() {
  return (
    <>
      <Pointer at={[CHIP[0], CHIP[1]]} clickAt={FLIP_AT} from={[CHIP[0] + 260, CHIP[1] + 320]} to={[CHIP[0] + 420, CHIP[1] + 360]} size={110} />
      <Pointer at={[START[0], START[1]]} clickAt={START_AT} from={[START[0] - 380, START[1] + 520]} to={[START[0] + 120, START[1] + 420]} size={100} />
    </>
  )
}

function StoryToStart() {
  const { fps } = useVideoConfig()
  return (
    <AbsoluteFill>
      <Scenario keys={TO_START} flipAt={FLIP_AT} />
      {[FLIP_AT, START_AT].map((t) => (
        <Sequence key={t} from={Math.round(t * fps)} durationInFrames={Math.round(fps / 2)} layout='none'>
          <Audio src={staticFile('sounds/click.wav')} />
        </Sequence>
      ))}
    </AbsoluteFill>
  )
}

/** Where a point of the page shows in the frame at a view, in percent of the frame, for the vignette. */
const inFrame = (p: readonly [number, number], v: { x: number; y: number; zoom: number }) => ({
  x: (((p[0] - v.x) * v.zoom + 1280) / 2560) * 100,
  y: (((p[1] - v.y) * v.zoom + 720) / 1440) * 100,
})
const AT_ELARA = KEYS[KEYS.length - 1].t

export const storyToStart: Beat = {
  id: 'Act1-StoryToStart',
  seconds: START_AT + 0.35,
  Component: StoryToStart,
  // Story's, then the light closing in on Elara's chip as the camera arrives and while it flips (the
  // owner, 2026-12-09), opening up for the pan, and on Start Roleplay for its click.
  vignette: [
    ...(story.vignette ?? []),
    { t: AT_ELARA - 0.8 },
    { t: AT_ELARA, ...inFrame(CHIP, ELARA), w: 42, h: 44, strength: 0.6 },
    { t: FLIP_AT + 0.7, ...inFrame(CHIP, ELARA), w: 42, h: 44, strength: 0.6 },
    { t: FLIP_AT + 1.5 },
    { t: FLIP_AT + 2.3, ...inFrame(START, BAR), w: 55, h: 60, strength: 0.5 },
  ],
}
