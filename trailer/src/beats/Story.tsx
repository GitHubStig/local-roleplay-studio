/**
 * Act 1, the story and the People: the camera on the Opening and its label, pushing in, sliding down to the Place, across to
 * Kael, back to the filled Scenario page whole, and in to Elara's chip, where
 * `who.mp4` picks up in a match cut. Over stills, not video, as the page doesn't move: the page as it
 * first shows (`story-page-clean.png`, 5120×2880, the Save menu left out), with each column whole laid over it where it sits on the
 * page, measured to the pixel (`story-story.png` at 192, −188; `story-people.png` at 2656, 204), so the
 * camera can go below the window's edge.
 */
import { AbsoluteFill, Img, staticFile } from 'remotion'
import { Camera, type Key } from '../camera.tsx'
import type { Beat } from './beat.ts'
import { WHO_VIEW } from './Who.tsx'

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

/** Where `who`'s first frame, as its camera frames it, sits on the page. */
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

function Story() {
  return (
    <AbsoluteFill>
      <Camera keys={KEYS} width={PAGE_W} height={PAGE_H}>
        <Img src={staticFile('captures/story-page-clean.png')} style={{ position: 'absolute', left: 0, top: 0 }} />
        <Img
          src={staticFile('captures/story-story-clean.png')}
          style={{ position: 'absolute', left: 192, top: -188, clipPath: `inset(${STORY_FROM + 188}px 0 0 0)` }}
        />
        <Img src={staticFile('captures/story-people-clean.png')} style={{ position: 'absolute', left: 2656, top: 204 }} />
      </Camera>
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

