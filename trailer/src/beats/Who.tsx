/**
 * Act 1, who you play: Elara's chip flipping to "you play" (`who.mp4`, the click the edit's pointer
 * makes), as the main story is played as her. Playing Kael (Session a24f's Frames) went to act 3's
 * play-anyone run (the owner, 2026-12-08: after the flip, his Frames read as the story begun).
 */
import { AbsoluteFill } from 'remotion'
import { Camera } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, useMarks } from '../marks.ts'
import { Pointer } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import type { Beat } from './beat.ts'

const CHIP: Piece[] = [{ from: 0, to: 2.6 }]

function Who() {
  const marks = useMarks('who')
  const chip = clickOf(marks, 'you play')
  const clickAt = chip ? shownAt(CHIP, chip.t) : undefined
  return (
    <AbsoluteFill>
      <Camera keys={[{ t: 0, x: 1280, y: 720, zoom: 1 }]}>
        <Capture name='who' pieces={CHIP} />
        {chip && clickAt !== undefined && (
          <Pointer at={chip.at} clickAt={clickAt} from={[1500, 1250]} to={[1750, 1300]} size={68} />
        )}
      </Camera>
      <Sounds marks={marks} pieces={CHIP} />
    </AbsoluteFill>
  )
}

export const who: Beat = { id: 'Act1-Who', seconds: piecesSeconds(CHIP), Component: Who }
