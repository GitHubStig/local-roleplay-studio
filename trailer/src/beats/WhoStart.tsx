/**
 * Act 1, a variant of who you play then Start Roleplay (the owner, 2026-12-08, to compare): one take
 * (`whoStart-clean.mp4`, the Save menu left out), Elara's chip flipped, then the page gliding up to Start Roleplay in the recording
 * itself and the click, rather than a cut between two. It opens framed as `who` is, below the page's
 * bar, so the story's pan cuts into it as it does into `who`; the camera pulls back with the glide.
 */
import { AbsoluteFill } from 'remotion'
import { Camera } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, useMarks } from '../marks.ts'
import { Pointer } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import type { Beat } from './beat.ts'
import { WHO_VIEW } from './Who.tsx'

/** Up to just after the click on Start Roleplay (4.9 s), before the page it opens shows. */
const TAKE: Piece[] = [{ from: 0, to: 4.95 }]
/** When the page starts gliding (1.2 s after the flip) and how long it takes, in the take. */
const GLIDE = { from: 2.67, seconds: 1.4 }

function WhoStart() {
  const marks = useMarks('whoStart-clean')
  const chip = clickOf(marks, 'you play')
  const start = clickOf(marks, 'Start Roleplay')
  const chipAt = chip ? shownAt(TAKE, chip.t) : undefined
  const startAt = start ? shownAt(TAKE, start.t) : undefined
  return (
    <AbsoluteFill>
      <Camera
        keys={[
          { t: 0, ...WHO_VIEW },
          { t: GLIDE.from, ...WHO_VIEW },
          { t: GLIDE.from + GLIDE.seconds, x: 1280, y: 720, zoom: 1 },
        ]}
      >
        <Capture name='whoStart-clean' pieces={TAKE} />
        {chip && chipAt !== undefined && (
          <Pointer at={chip.at} clickAt={chipAt} from={[1500, 1250]} to={[1750, 1300]} size={68} />
        )}
        {start && startAt !== undefined && (
          <Pointer at={start.at} clickAt={startAt} from={[1750, 1300]} to={[2150, 1250]} />
        )}
      </Camera>
      <Sounds marks={marks} pieces={TAKE} />
    </AbsoluteFill>
  )
}

export const whoStart: Beat = { id: 'Act1-WhoStart', seconds: piecesSeconds(TAKE), Component: WhoStart }
