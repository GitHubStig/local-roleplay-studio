/**
 * Act 1's last beat, the story beginning, live (`start-picture-clean.mp4`, the owner, 2026-12-08):
 * an empty frame, Kael's opening Reply coming in as it's written (his Thought, what he does, his
 * line) at real time, then his picture forming in the frame; the waits between sped up. The Begin
 * pressed before it is cut, as Start Roleplay is the click shown (`storyToStart`).
 */
import { AbsoluteFill } from 'remotion'
import { Camera, type Key } from '../camera.tsx'
import { Capture, Dissolve } from '../Capture.tsx'
import { Only } from '../Only.tsx'
import { Sweep } from '../Sweep.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import type { Beat } from './beat.ts'

const FORMING: Piece[] = [
  // The empty frame while the Text Model loads (2026-12-09's take, without the progress line).
  { from: 1.5, to: 6.6, rate: 3 },
  // The Reply coming in as it's written (6.72 to 8.72 s): the Thought, what Kael does, his line.
  { from: 6.6, to: 9.3 },
  // The Image Prompt written and the render begun ("Rendering…"), the frame still empty.
  { from: 9.3, to: 20.8, rate: 8 },
  // The picture forming, from a dark first preview (20.88 s) to the finished one (25.95 s), and a
  // moment held.
  { from: 20.8, to: 26.1, rate: 1.1 },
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
export const STAGE_VIEW = { x: 1328, y: 710 }
/** How close: from a little closer than whole, pushing in slowly. */
export const STAGE_ZOOM = { from: 1.03, to: 1.07 }
/**
 * The Roleplay page's stage, pushing in slowly over `seconds`: the picture and the Reply as act 1
 * shows them, and act 2 the same (the owner, 2026-12-09).
 */
export const stageKeys = (seconds: number): Key[] => [
  { t: 0, ...STAGE_VIEW, zoom: STAGE_ZOOM.from },
  { t: seconds, ...STAGE_VIEW, zoom: STAGE_ZOOM.to, ease: (u) => u },
]

function Begins() {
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
      </Camera>
    </AbsoluteFill>
  )
}

/** The story beginning, after the pointer clicks Start Roleplay over the Scenario page's stills (`storyToStart`). */
export const begins: Beat = {
  id: 'Act1-Begins',
  seconds: piecesSeconds(FORMING),
  Component: Begins,
}
