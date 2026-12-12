/**
 * Act 2, the story moving on from Suggest (Frame 2) to the voice (Frame 6) (the owner, 2026-12-09:
 * rather than a cut or a dissolve between two Frames): the transcript scrolled down as a player
 * would, each Frame's picture taking its turn beside it, as the page picks the exchange being read,
 * then in to Kael's Thought at Frame 6, where the voice beat's take begins on the same page. Over
 * stills (`scroll.ts`), not a recording, as a scroll recorded at this size would judder: the page with
 * Frame 6 picked, each picture, and the whole transcript, at device scale 4, 5120 wide.
 *
 * It opens as Suggest ends, on act 1's framing of the stage: Suggest's take (3840 wide) matched the
 * transcript still at a scroll of 920 (5120's pixels; score 0.996, 2026-12-09), its Frame 2 card where
 * this one's is.
 */
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Only, scaled } from '../Only.tsx'
import { STAGE, STAGE_COLOUR, STAGE_ZOOM, stageAt } from './Start.tsx'
import { TitleBand } from '../TitleBand.tsx'
import type { Beat } from './beat.ts'

/** How much wider these stills are than act 1's take: 5120 to 2560. */
export const K = 2
export const SIZE = { width: 5120, height: 2880 }

/** Where the stills put things (`scroll-clean.json`, 2026-12-09), in their pixels. */
const TRANSCRIPT = { left: 2893, top: 568, right: 5024, bottom: 2464 }
const PICTURE_AT = { left: 288, top: 568 }
/** The strip of Frames (`scroll-strip-<n>-clean.png`, one with each Frame picked), 4928 × 324. */
export const STRIP_AT = { left: 192, top: 180 }
/** Each exchange's place in the transcript, top to bottom, by Frame (0 the opening). */
const EXCHANGES = [
  [0, 1080],
  [1128, 2784],
  [2832, 4760],
  [4808, 6672],
  [6720, 8488],
  [8536, 10384],
]
/** The transcript scrolled to Frame 2's card, as Suggest's take ends; and to its end, at Frame 6. */
const FROM = 920
const TO = 8520

/**
 * Below act 1's stage, as Kael's longer cards run on lower (1228 in a 2560 take), with the Message
 * box out of shot below: the stage's area here, and in the voice beat's take.
 */
export const STAGE_HERE = { ...scaled(STAGE, K), bottom: 1228 * K }

/**
 * The stage with the strip of Frames above it, from Suggest (opened while the camera is down on the
 * box, so it's there as the camera comes back up) to the music beat (the owner, 2026-12-09): the
 * story has six Frames by the scroll, and the strip shows them, its picked tile following the page.
 * The page's header above stays out until the music beat rises to it.
 */
export const STAGE_AND_STRIP = { ...STAGE_HERE, top: 180 }

/** Act 1's last framing of the stage, on these stills. */
export const STAGE_END: View = stageAt(STAGE_ZOOM.to, K)
/**
 * The stage with the strip and the header above it, from Suggest's return from the box to the
 * scroll's start: a little wider than act 1's framing, which starts at the stage's left edge, where
 * the title and the strip's first tile start too (165–5135 across), its top the page's.
 */
const STRIP_ZOOM = 0.515
export const STRIP_END: View = { x: 2650, y: 720 / STRIP_ZOOM, zoom: STRIP_ZOOM }
/** The scroll's end, a little wider (act 1's push in, undone). */
const WIDER = STRIP_ZOOM * (STAGE_ZOOM.from / STAGE_ZOOM.to)

/**
 * Close on Frame 6's Thought (its line and speaker at 2943–4723 × 1090–1201, measured), in a band of
 * focus, Elara's Message above and the paragraph below soft: where this ends and the voice beat
 * begins. About the size the voice beat's close-up had it.
 */
export const THOUGHT_VIEW: View = { x: 3833, y: 1440, zoom: 1.02, blur: 7, focus: 2600, aspect: 0.11, fx: 3833, fy: 1146 }

/** How long a picture takes to give way to the next. */
const FADE = 0.25
const HOLD = 0.5
const SCROLLING = 3.4
const IN = 1.4
const SECONDS = HOLD + SCROLLING + IN

/** How far down the transcript is at `t`. */
const scrollAt = (t: number) =>
  interpolate(t, [HOLD, HOLD + SCROLLING], [FROM, TO], {
    easing: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

/**
 * The Frame the page picks at a scroll, by the app's own rule (`RoleplayView.vue`'s
 * `onTranscriptScroll`): the exchange nearest a quarter of the way down the transcript, or the
 * newest at its end.
 */
function pickedAt(scroll: number): number {
  if (scroll >= TO - 40 * K) return EXCHANGES.length - 1
  const reading = scroll + (TRANSCRIPT.bottom - TRANSCRIPT.top) / 4
  let nearest = 0
  let best = Infinity
  EXCHANGES.forEach(([top, bottom], i) => {
    const d = reading < top ? top - reading : reading > bottom ? reading - bottom : 0
    if (d < best) [best, nearest] = [d, i]
  })
  return nearest
}

function Scroll() {
  const { fps } = useVideoConfig()
  const t = useCurrentFrame() / fps
  const scroll = scrollAt(t)
  const picked = pickedAt(scroll)
  // A moment's crossfade as a picture gives way to the next, rather than a jump: since when the
  // page has picked this one, and which it picked before.
  let since = 0
  while (since < FADE && pickedAt(scrollAt(t - since - 1 / fps)) === picked) since += 1 / fps
  const before = pickedAt(scrollAt(t - since - 1 / fps))
  const fading = since < FADE && before !== picked
  const keys: Key[] = [
    { t: 0, ...STRIP_END },
    // A little wider as it scrolls, its top kept at the page's (the owner, 2026-12-12: zooming out
    // round a fixed centre showed a band of the stage's colour above the header).
    { t: HOLD + SCROLLING, ...STRIP_END, zoom: WIDER, y: 720 / WIDER },
    { t: SECONDS, ...THOUGHT_VIEW },
  ]
  const picture = (frame: number, opacity = 1) => (
    <Img
      src={staticFile(`captures/scroll-picture-${frame + 1}-clean.png`)}
      style={{ position: 'absolute', left: PICTURE_AT.left, top: PICTURE_AT.top, opacity }}
    />
  )
  const strip = (frame: number, opacity = 1) => (
    <Img
      src={staticFile(`captures/scroll-strip-${frame + 1}-clean.png`)}
      style={{ position: 'absolute', left: STRIP_AT.left, top: STRIP_AT.top, opacity }}
    />
  )
  // The transcript with the picked Frame's card lit, as the page lights it.
  const transcript = (frame: number, opacity = 1) => (
    <Img
      src={staticFile(`captures/scroll-transcript-${frame + 1}-clean.png`)}
      style={{ position: 'absolute', left: 0, top: -scroll, opacity }}
    />
  )
  return (
    <AbsoluteFill>
      <Camera keys={keys} width={SIZE.width} height={SIZE.height} background={STAGE_COLOUR}>
        <Only area={STAGE_AND_STRIP} fade={28} background={STAGE_COLOUR}>
          <Img src={staticFile('captures/scroll-page-clean.png')} style={{ position: 'absolute', left: 0, top: 0 }} />
          {fading && picture(before)}
          {fading ? picture(picked, since / FADE) : picture(picked)}
          {fading && strip(before)}
          {fading ? strip(picked, since / FADE) : strip(picked)}
          <div
            style={{
              position: 'absolute',
              left: TRANSCRIPT.left,
              top: TRANSCRIPT.top,
              width: TRANSCRIPT.right - TRANSCRIPT.left,
              height: TRANSCRIPT.bottom - TRANSCRIPT.top,
              overflow: 'hidden',
              background: STAGE_COLOUR,
            }}
          >
            {fading && transcript(before)}
            {fading ? transcript(picked, since / FADE) : transcript(picked)}
          </div>
        </Only>
        <TitleBand k={1} strip />
      </Camera>
    </AbsoluteFill>
  )
}

export const scroll: Beat = { id: 'Act2-Scroll', seconds: SECONDS, Component: Scroll }
