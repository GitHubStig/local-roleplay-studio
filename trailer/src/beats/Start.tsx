/**
 * Act 1's last beat, the story beginning, live (`start-picture-clean.mp4`, the owner, 2026-12-08):
 * an empty frame, Kael's opening Reply coming in as it's written (his Thought, what he does, his
 * line) at real time, then his picture forming in the frame; the waits between sped up. The Begin
 * pressed before it is cut, as Start Roleplay is the click shown (`storyToStart`).
 */
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Capture, Dissolve } from '../Capture.tsx'
import { Only } from '../Only.tsx'
import { Sweep } from '../Sweep.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import { TitleBand } from '../TitleBand.tsx'
import type { Beat } from './beat.ts'

const FORMING: Piece[] = [
  // The empty frame while the Text Model loads (2026-12-09's take, without the progress line), at 6×:
  // about a second before the Reply comes (the owner, 2026-12-12: nearly 3 s of waiting).
  { from: 1.5, to: 6.6, rate: 6 },
  // The Reply coming in as it's written (6.72 to 8.72 s): the Thought, what Kael does, his line.
  { from: 6.6, to: 8.8 },
  // From the line's last letter: the Image Prompt written and the render begun ("Rendering…"), the
  // frame still empty, at 30× (0.4 s, from a file of its own), and the picture forming, from a dark
  // first preview (20.88 s) to the finished one (25.95 s), at 9× (0.6 s): the picture there a second
  // after the line's last letter (the owner, 2026-12-12: 6.7 s before); then a moment held.
  { from: 8.8, to: 20.8, rate: 30 },
  { from: 20.8, to: 26.1, rate: 9 },
  { from: 26.1, to: 27.1 },
]
/** The empty frame giving way to the first, dark preview, eased (`Dissolve`). */
const FIRST_PREVIEW = 20.88
/** The picture's box in this take (measured), round which the sweep turns until it's made. */
export const PICTURE = { left: 144, right: 1398, top: 282, bottom: 1140 }
/**
 * The picture and the Reply, without the header and its strip above or the Message box below: the
 * picture at 144–1397 × 282–1139 in this take (measured), the Reply beside it.
 */
export const STAGE = { left: 120, right: 2540, top: 262, bottom: 1160 }
/** The Roleplay stage's colour, darker than the page's (sampled from the capture). */
export const STAGE_COLOUR = '#ede1bf'
/** Where the camera looks on the Roleplay page's stage, in a 2560-wide take. */
export const STAGE_VIEW = { x: 1310 }
/** How close: from a little closer than whole, pushing in slowly. */
export const STAGE_ZOOM = { from: 1, to: 1.04 }
/**
 * The Roleplay page's stage, pushing in slowly over `seconds`: the picture and the Reply as act 1
 * shows them, and act 2 the same (the owner, 2026-12-09).
 */
export const stageKeys = (seconds: number): Key[] => [
  { t: 0, ...stageAt(STAGE_ZOOM.from) },
  { t: seconds, ...stageAt(STAGE_ZOOM.to), ease: (u) => u },
]

/**
 * The stage framed at `zoom`, its top the page's, so the header (`TitleBand`) is whole above it
 * however close (the owner, 2026-12-09); on a take `k` times as wide as act 1's 2560.
 */
export const stageAt = (zoom: number, k = 1): View => ({ x: STAGE_VIEW.x * k, y: (720 / zoom) * k, zoom: zoom / k })

/**
 * Into the story from Start Roleplay's click, over the cut that jumped from the Scenario page's bar,
 * close, to the wide, empty stage (the owner, 2026-12-14): the click's last frame (a still,
 * `capture/still.ts Raw-Act1-StoryToStart last act1-start-click`) fading out over the stage in 0.45 s,
 * the camera going on into the button (at 2120, 100 in the frame) as it fades.
 */
const INTO_SECONDS = 0.45
const BUTTON = [2120, 100] as const

function Into() {
  const { fps } = useVideoConfig()
  const p = interpolate(useCurrentFrame() / fps, [0, INTO_SECONDS], [0, 1], { extrapolateRight: 'clamp' })
  if (p >= 1) return null
  const scale = 1 + 1.5 * Easing.in(Easing.cubic)(p)
  return (
    <AbsoluteFill style={{ opacity: 1 - Easing.inOut(Easing.sin)(p) }}>
      <Img
        src={staticFile('stills/act1-start-click.png')}
        style={{ width: '100%', height: '100%', transformOrigin: `${BUTTON[0]}px ${BUTTON[1]}px`, transform: `scale(${scale})` }}
      />
    </AbsoluteFill>
  )
}

function Begins({ into }: { into: boolean }) {
  return (
    <AbsoluteFill>
      <Camera
        keys={stageKeys(piecesSeconds(FORMING))}
        background={STAGE_COLOUR}
      >
        <Only area={STAGE} background={STAGE_COLOUR}>
          <Capture name='start-picture-clean' pieces={FORMING} />
          <Dissolve name='start-picture-clean' pieces={FORMING} at={[FIRST_PREVIEW]} area={PICTURE} />
          <Sweep area={PICTURE} radius={24} width={8} from={0} to={shownAt(FORMING, 25.9) ?? piecesSeconds(FORMING)} />
        </Only>
        <TitleBand k={0.5} />
      </Camera>
      {into && <Into />}
    </AbsoluteFill>
  )
}

/**
 * The story beginning, after the pointer clicks Start Roleplay over the Scenario page's stills
 * (`storyToStart`), pushing on through the button into it (the owner's pick, 2026-12-14, over a
 * dissolve, since dropped, and the hard cut).
 */
export const begins: Beat = {
  id: 'Act1-Begins',
  seconds: piecesSeconds(FORMING),
  Component: () => <Begins into />,
}

/** The same by the hard cut it was, kept to compare. */
export const beginsCut: Beat = { ...begins, id: 'Act1-Begins-cut', Component: () => <Begins into={false} /> }
