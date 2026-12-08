/**
 * Act 1, the story and the People (the owner's sequence, 2026-12-07): the filled Scenario page whole,
 * the camera sliding down the story to the Opening and Place, across to the People, a quick look at
 * two of them (Personality, Background, Goal), ending on Elara's chip, where
 * `who.mp4` picks up in a match cut. Over stills, not video, as the page doesn't move: the page as it
 * first shows (`story-page.png`, 5120×2880), with each column whole laid over it where it sits on the
 * page, measured to the pixel (`story-story.png` at 192, −188; `story-people.png` at 2656, 204), so the
 * camera can go below the window's edge.
 */
import { AbsoluteFill, Img, staticFile } from 'remotion'
import { Camera, type Key } from '../camera.tsx'
import type { Beat } from './beat.ts'

const PAGE_W = 5120
const PAGE_H = 10100
/** The page's header and its bar (Start Roleplay), which the story column's still would cover. */
const HEADER = 204

/**
 * Where the match cut into `who.mp4` lines up: the name in its first frame (Elara's now; Kael's, in
 * the take it was measured on, sat at the same place), Kael's on the page, and how far below his
 * Elara's is on the People still (measured by matching her name, 2026-12-08).
 */
const WHO_NAME = [380, 720]
const PAGE_KAEL = [2848, 444]
const ELARA_BELOW_KAEL = 2752
const WHO_ZOOM = 1.19

const KEYS: Key[] = [
  { t: 0, x: 2560, y: 1440, zoom: 0.5 },
  { t: 0.5, x: 2560, y: 1440, zoom: 0.5 },
  // The story: the Opening, then down to the Place.
  { t: 1.6, x: 1480, y: 1060, zoom: 1 },
  { t: 3.4, x: 1480, y: 1330, zoom: 1 },
  // Across to the People: Kael's Personality, Background and Goal.
  { t: 4.5, x: 3920, y: 1560, zoom: 1 },
  { t: 5.5, x: 3920, y: 1860, zoom: 1 },
  // Elara, the player: her Personality and Background, then up to her chip, framed as `who.mp4`
  // opens (her row is 2752 px below Kael's on the still; the header, which `who.mp4` shows above
  // her, comes in at the cut).
  { t: 6.5, x: 3920, y: 4250, zoom: 1 },
  { t: 7.3, x: 3920, y: 4380, zoom: 1 },
  {
    t: 8.2,
    x: PAGE_KAEL[0] - (WHO_NAME[0] - 1280) / WHO_ZOOM,
    y: PAGE_KAEL[1] + ELARA_BELOW_KAEL - (WHO_NAME[1] - 720) / WHO_ZOOM,
    zoom: WHO_ZOOM,
  },
]

function Story() {
  return (
    <AbsoluteFill>
      <Camera keys={KEYS} width={PAGE_W} height={PAGE_H}>
        <Img src={staticFile('captures/story-page.png')} style={{ position: 'absolute', left: 0, top: 0 }} />
        <Img
          src={staticFile('captures/story-story.png')}
          style={{ position: 'absolute', left: 192, top: -188, clipPath: `inset(${HEADER + 188}px 0 0 0)` }}
        />
        <Img src={staticFile('captures/story-people.png')} style={{ position: 'absolute', left: 2656, top: 204 }} />
      </Camera>
    </AbsoluteFill>
  )
}

export const story: Beat = { id: 'Act1-Story', seconds: KEYS[KEYS.length - 1].t, Component: Story }

