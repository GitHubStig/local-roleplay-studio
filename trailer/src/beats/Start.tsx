/**
 * Act 1's last beat: Start Roleplay clicked (`start-click-clean.mp4`), then the story beginning,
 * live (`start-picture-clean.mp4`, the owner, 2026-12-08): an empty frame, Kael's opening Reply
 * coming in as it's written (his Thought, what he does, his line) at real time, then his picture forming
 * in the frame; the waits between sped up. The Begin pressed before it is cut, as Start Roleplay is
 * the click shown.
 */
import { AbsoluteFill, Sequence } from 'remotion'
import { Camera } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, useMarks } from '../marks.ts'
import { Only } from '../Only.tsx'
import { Pointer } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { Sweep } from '../Sweep.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import { frames } from '../video.ts'
import type { Beat } from './beat.ts'

/** Up to the click: the Roleplay page it opens shows its header (the Image Model's name) at ~1.45 s. */
const CLICK: Piece[] = [{ from: 0.45, to: 1.44 }]
const FORMING: Piece[] = [
  // The empty frame while the Text Model loads.
  { from: 1.5, to: 7.8, rate: 3 },
  // The Reply coming in as it's written (7.9 to 10.1 s): the Thought, what Kael does, his line.
  { from: 7.8, to: 10.4 },
  // The Image Prompt written and the render begun ("Rendering…"), the frame still empty.
  { from: 10.4, to: 24.0, rate: 8 },
  // The picture forming, from dark (24.0 s) to sharp (~28.2 s), and a moment held.
  { from: 24.0, to: 28.3, rate: 1.1 },
  { from: 28.3, to: 29.3 },
]
/** The picture's box in this take (measured), round which the sweep turns until it's made. */
const PICTURE = { left: 144, right: 1398, top: 282, bottom: 1140 }
/**
 * The picture and the Reply, without the header and its strip above or the Message box below: the
 * picture at 144–1397 × 282–1139 in this take (measured), the Reply beside it.
 */
const STAGE = { left: 120, right: 2540, top: 262, bottom: 1160 }
/** The Roleplay stage's colour, darker than the page's (sampled from the capture). */
const STAGE_COLOUR = '#ede1bf'

function Start({ click = true }: { click?: boolean }) {
  const marks = useMarks('start-click-clean')
  const start = clickOf(marks, 'Start Roleplay')
  const clickAt = start ? shownAt(CLICK, start.t) : undefined
  const clickEnd = click ? frames(piecesSeconds(CLICK)) : 0
  return (
    <AbsoluteFill>
      {click && (
      <Sequence durationInFrames={clickEnd}>
                <Camera keys={[{ t: 0, x: 1880, y: 720, zoom: 1.25 }, { t: 1.3, x: 1940, y: 720, zoom: 1.32 }]}>
          <Capture name='start-click-clean' pieces={CLICK} />
          {start && clickAt !== undefined && (
            <Pointer at={start.at} clickAt={clickAt} from={[1650, 1200]} to={[2150, 1250]} />
          )}
        </Camera>
        <Sounds marks={marks} pieces={CLICK} />
      </Sequence>
      )}
      <Sequence from={clickEnd}>
        <Camera
          keys={[{ t: 0, x: 1328, y: 710, zoom: 1.03 }, { t: piecesSeconds(FORMING), x: 1328, y: 710, zoom: 1.07, ease: (u) => u }]}
          background={STAGE_COLOUR}
        >
          <Only area={STAGE} background={STAGE_COLOUR}>
            <Capture name='start-picture-clean' pieces={FORMING} />
            <Sweep area={PICTURE} radius={24} width={8} from={0} to={shownAt(FORMING, 28.2) ?? piecesSeconds(FORMING)} />
          </Only>
        </Camera>
      </Sequence>
    </AbsoluteFill>
  )
}

export const start: Beat = {
  id: 'Act1-Start',
  seconds: piecesSeconds([...CLICK, ...FORMING]),
  Component: () => <Start />,
}

/** The story beginning alone, for `whoStart`, whose take clicks Start Roleplay itself. */
export const begins: Beat = {
  id: 'Act1-Begins',
  seconds: piecesSeconds(FORMING),
  Component: () => <Start click={false} />,
}
