/**
 * Act 3's opening: the trailer turns dark (the owner, 2026-12-11: one screen, the theme switched, and
 * every take after it dark), on the page as act 2 ends it (`theme-switch-clean`, taken by
 * `capture/beats/renderall.ts` with `RENDERALL_THEME=1`, 5120 across). The camera pulls back from act
 * 2's last framing to the whole window, the rail and the Message box coming in with it, to stay; the
 * pointer presses the rail's theme button, and the app's switch, all at once, is eased by a dissolve.
 * Render all goes on from the whole window (`renderAll`, `afterTheme`).
 */
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key } from '../camera.tsx'
import { Capture, Dissolve } from '../Capture.tsx'
import { clickOf, useMarks } from '../marks.ts'
import { Only } from '../Only.tsx'
import { PointerPath } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import { TitleBand } from '../TitleBand.tsx'
import type { Beat } from './beat.ts'
import { PAGE_END } from './Music.tsx'
import { WHOLE } from './RenderAll.tsx'
import { SIZE, STAGE_HERE } from './Scroll.tsx'
import { STAGE_COLOUR } from './Start.tsx'

const TAKE = 'theme-switch-clean'
/** The take: the page held, the theme button pressed at 1.57 s, dark after it. */
const PIECES: Piece[] = [{ from: 0.3, to: 3.6 }]
/** The click, if the take's marks haven't loaded. */
const CLICK = 1.573
/** The theme button on the rail, in the take's pixels (if the marks haven't loaded). */
const BUTTON: [number, number] = [94, 2584]

function ThemeSwitch() {
  const t = useCurrentFrame() / useVideoConfig().fps
  const marks = useMarks(TAKE)
  const click = clickOf(marks, 'Dark')
  const clickAt = shownAt(PIECES, click?.t ?? CLICK)!
  // The rail and the Message box in as the camera pulls back, before the pointer gets there.
  const k = interpolate(t, [0.15, clickAt - 0.35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const area = {
    left: STAGE_HERE.left * (1 - k),
    right: STAGE_HERE.right + (SIZE.width - STAGE_HERE.right) * k,
    top: 0,
    bottom: STAGE_HERE.bottom + (SIZE.height - STAGE_HERE.bottom) * k,
  }
  const keys: Key[] = [
    { t: 0, ...PAGE_END },
    { t: 0.15, ...PAGE_END },
    { t: clickAt - 0.35, ...WHOLE, edges: true },
  ]
  return (
    <AbsoluteFill>
      <Camera keys={keys} width={SIZE.width} height={SIZE.height} background={STAGE_COLOUR}>
        <Only area={area} fade={28 * (1 - k)} background={STAGE_COLOUR}>
          <Capture name={TAKE} pieces={PIECES} size={SIZE} />
          <Dissolve name={TAKE} pieces={PIECES} at={[click?.t ?? CLICK]} seconds={0.7} size={SIZE} />
        </Only>
        {/* The bars' ground past the sides, as act 2 ends, gone as the rail comes in. */}
        <div style={{ opacity: 1 - k }}>
          <TitleBand k={1} title={false} strip />
        </div>
        <PointerPath clicks={[{ at: click?.at ?? BUTTON, clickAt }]} from={[1400, 1700]} to={[1500, 2200]} size={112} />
      </Camera>
      <Sounds marks={marks} pieces={PIECES} />
    </AbsoluteFill>
  )
}

export const themeSwitch: Beat = { id: 'Act3-ThemeSwitch', seconds: piecesSeconds(PIECES), Component: ThemeSwitch }
