/**
 * Act 1, the Expand (`expand-clean.mp4`): Open clicked under the typed Brief, then only the spinner
 * and "Expanding…" (the app's longer line said shorter in the recording browser; the header and the
 * quote, the Brief again twice, left out of the shot), the camera pushing slowly in on it, to ready
 * the viewer for the page of story that follows (the owner, 2026-12-08).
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
const CLICK: Piece[] = [{ from: 0.4, to: 1.44 }]
/** The spinner, 2.5 s (the owner, 2026-12-14: a second quicker than the 3.5 s it was). */
const SPINNER: Piece[] = [{ from: 1.75, to: 4.25 }]

/** The spinner and the word, in the capture's pixels, and nothing else of the page. */
const WORD = { left: 196, right: 580, top: 660, bottom: 740 }

function Expand() {
  const marks = useMarks('expand-clean')
  const open = clickOf(marks, 'Open')
  const clickAt = open ? shownAt(CLICK, open.t) : undefined
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={frames(pieceSeconds(CLICK[0]))}>
        <Camera keys={[{ t: 0, x: 1280, y: 720, zoom: 1 }]}>
          <Capture name='expand-clean' pieces={CLICK} />
          {open && clickAt !== undefined && (
            <Pointer at={open.at} clickAt={clickAt} from={[1300, 1350]} to={[900, 1400]} />
          )}
        </Camera>
        <Sounds marks={marks} pieces={CLICK} />
      </Sequence>
      <Sequence from={frames(pieceSeconds(CLICK[0]))}>
        <Camera keys={[{ t: 0, x: 388, y: 700, zoom: 1.1 }, { t: pieceSeconds(SPINNER[0]), x: 388, y: 700, zoom: 2.1, ease: (u) => u * (2 - u) }]}>
          <Only area={WORD}>
            <Capture name='expand-clean' pieces={SPINNER} />
          </Only>
        </Camera>
      </Sequence>
    </AbsoluteFill>
  )
}

export const expand: Beat = { id: 'Act1-Expand', seconds: piecesSeconds([...CLICK, ...SPINNER]), Component: Expand }
