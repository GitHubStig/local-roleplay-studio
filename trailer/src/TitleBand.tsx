/**
 * The Roleplay page's bars above the stage, as the edit shows them from act 1's start to act 2's
 * music (the owner, 2026-12-09). The header with only the story's title (`title-clean.png`,
 * `capture/beats/title.ts`): its lighter ground and its line as the page has them, without "Roleplay"
 * or the header's buttons, which come in with the music beat (the band above the stage looked empty);
 * laid over each take, where the takes' own header is outside the stage's area (`Only`). And each bar's
 * ground run on past both sides to the frame's edges, the header's and, once it's shown, the strip of
 * Frames' (the bar stopping short of them, the stage's colour beyond, read as a border): over the rail
 * on the left and past the page on the right. The stills are 5120 across, as the scroll's; `k`
 * scales them to a take (2560: 0.5, 3840: 0.75).
 */
import { Img, staticFile } from 'remotion'

/** The header in the still's pixels (5120 across): from the rail's edge, the window's width. */
const HEADER = { left: 192, width: 4928, height: 180 }
/** The strip's bar below it, to its line's foot, where the stage's colour begins. */
const STRIP = { top: 180, bottom: 504 }
/** The stage's area across (`STAGE_HERE`), outside which `Only` lays the stage's colour. */
const STAGE_ACROSS = { left: 240, right: 5080 }
/** The bars' ground and the line along each one's foot (4 px at this scale). */
const GROUND = '#f4eedd'
const LINE = { colour: '#ddd2b5', height: 4 }
/** How far the ground runs on past each side, further than any framing shows. */
const ON = 2000

/** A bar's ground from `left` to `right`, `top` to `bottom`, its line at the foot. */
function Ground({ k, left, right, top, bottom }: { k: number; left: number; right: number; top: number; bottom: number }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: left * k,
        top: top * k,
        width: (right - left) * k,
        height: (bottom - top - LINE.height) * k,
        background: GROUND,
        borderBottom: `${LINE.height * k}px solid ${LINE.colour}`,
      }}
    />
  )
}

export function TitleBand({ k, title = true, strip = false }: {
  k: number
  /** The header laid with its title; else only its ground past the sides, the take's own header between. */
  title?: boolean
  /** The strip's bar shown, its ground run past the sides too. */
  strip?: boolean
}) {
  const sides = (top: number, bottom: number) => (
    <>
      <Ground k={k} left={-ON} right={STAGE_ACROSS.left} top={top} bottom={bottom} />
      <Ground k={k} left={STAGE_ACROSS.right} right={HEADER.left + HEADER.width + ON} top={top} bottom={bottom} />
    </>
  )
  return (
    <>
      {title
        ? (
          <>
            <Ground k={k} left={-ON} right={HEADER.left + HEADER.width + ON} top={0} bottom={HEADER.height} />
            <Img
              src={staticFile('captures/title-clean.png')}
              style={{ position: 'absolute', left: HEADER.left * k, top: 0, width: HEADER.width * k, height: HEADER.height * k }}
            />
          </>
        )
        : sides(0, HEADER.height)}
      {strip && sides(STRIP.top, STRIP.bottom)}
    </>
  )
}
