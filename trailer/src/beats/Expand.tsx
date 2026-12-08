/**
 * Act 1, the Expand (`expand.mp4`): Open clicked under the typed Brief, then, clean rather than
 * literal, only the spinner and "Expanding", the rest of the line (which the app says in full) and the
 * header and quote (the Brief again, twice) left out of the shot.
 */
import { AbsoluteFill, Sequence } from 'remotion'
import { Camera } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, useMarks } from '../marks.ts'
import { Only } from '../Only.tsx'
import { Pointer } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { type Piece, pieceSeconds, piecesSeconds, shownAt } from '../timeline.ts'
import { frames } from '../video.ts'
import type { Beat } from './beat.ts'

/** Up to the click on Open: the page that follows shows the Expand's whole sentence, wide. */
const CLICK: Piece[] = [{ from: 0.4, to: 1.42 }]
const SPINNER: Piece[] = [{ from: 1.75, to: 4.25 }]

/** The spinner and the word, in the capture's pixels, and nothing else of the page. */
const WORD = { left: 196, right: 510, top: 660, bottom: 740 }

function Expand() {
  const marks = useMarks('expand')
  const open = clickOf(marks, 'Open')
  const clickAt = open ? shownAt(CLICK, open.t) : undefined
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={frames(pieceSeconds(CLICK[0]))}>
        <Camera keys={[{ t: 0, x: 1280, y: 720, zoom: 1 }]}>
          <Capture name='expand' pieces={CLICK} />
          {open && clickAt !== undefined && (
            <Pointer at={open.at} clickAt={clickAt} from={[1300, 1350]} to={[900, 1400]} />
          )}
        </Camera>
        <Sounds marks={marks} pieces={CLICK} />
      </Sequence>
      <Sequence from={frames(pieceSeconds(CLICK[0]))}>
        <Camera keys={[{ t: 0, x: 358, y: 700, zoom: 1.5 }, { t: 2.5, x: 358, y: 700, zoom: 1.6 }]}>
          <Only area={WORD}>
            <Capture name='expand' pieces={SPINNER} />
          </Only>
        </Camera>
      </Sequence>
    </AbsoluteFill>
  )
}

export const expand: Beat = { id: 'Act1-Expand', seconds: piecesSeconds([...CLICK, ...SPINNER]), Component: Expand }
