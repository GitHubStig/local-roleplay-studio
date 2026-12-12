/**
 * Act 2, it comes alive, on from act 1 without a cut (the owner, 2026-12-09): the camera leaving act
 * 1's framing of the Roleplay page for the Message box, Elara's first Message typed and sent, and
 * back up to the stage as Kael's Reply streams into its card and his picture forms beside it
 * (`message-clean.mp4`); then down to the box again, and Suggest writing her next Message into it
 * (`suggest-clean.mp4`). Both live, and the main story's own: the Reply, the picture and Suggest's
 * Message came out as 0b66's (2026-12-09). The waits (the Text Model thinking, the Image Prompt
 * written and the render queued) are sped up; the Reply streaming and the picture forming play at
 * real time.
 *
 * Both takes wide, 3840 across (`record`'s `width`), so the camera can move over them and push in on
 * the box and stay sharp; act 1's framing, measured on a 2560 take, is scaled to match (`K`).
 */
import { AbsoluteFill, Audio, Freeze, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Capture, Dissolve, type Size } from '../Capture.tsx'
import { PICTURE, STAGE, STAGE_COLOUR, STAGE_ZOOM, stageAt } from './Start.tsx'
import { clickOf, useMarks } from '../marks.ts'
import { Only, scaled } from '../Only.tsx'
import { Pointer } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { Sweep } from '../Sweep.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import type { Beat } from './beat.ts'
import type { VignetteKey } from '../ScreenLook.tsx'
import { TitleBand } from '../TitleBand.tsx'
import { K as SCROLL_K, STAGE_AND_STRIP, STRIP_AT, STRIP_END } from './Scroll.tsx'

/** How much wider these takes are than act 1's: 3840 to 2560. */
const K = 1.5
const SIZE: Size = { width: 3840, height: 2160 }

/** Act 1's last framing of the stage, on these takes. */
const STAGE_END: View = stageAt(STAGE_ZOOM.to, K)
/**
 * The Message box where it is, near the frame's bottom, the frame's bottom edge on the take's (the
 * owner, 2026-12-09: centred, the frame looked past the page's edge, a solid band under the box's
 * shadow); the box (876–3105 × 1941–2085 in these takes, measured) in focus and the vignette on it,
 * the Reply above soft. A page pixel to a frame pixel or less, so it stays sharp.
 */
const BOX_FOCUS = { blur: 6, focus: 3300, aspect: 0.18, fx: 1990, fy: 2013 }
const boxView = (zoom: number): View => ({ x: 1990, y: SIZE.height - HALF_HEIGHT / zoom, zoom, ...BOX_FOCUS })
const HALF_HEIGHT = 720
const BOX_VIEW = boxView(0.94)
/** Where the vignette is while the box is the shot: low, round the box. */
const ON_BOX = { x: 50, y: 88, w: 80, h: 45, strength: 0.8 }
/** Past the take's bottom edge, so the stage's edge below (`StageOnly`) shows the box whole. */
const BEYOND = SIZE.height + 60

/** The stage's area: act 1's, its bottom edge where a moment of the shot puts it. */
const STAGE_AREA = scaled(STAGE, K)
/**
 * Below act 1's stage, as Kael's card here runs on lower (to 1215 in a 2560 take, measured; 1240
 * while the Reply streams), with the Message box still out of shot below (from 1290).
 */
const REPLY_BOTTOM = 1228 * K

/**
 * The stage's bottom edge over the shot: act 1's, down past the box as the camera goes to it, and
 * back; and its top, act 1's, or from `stripFrom` up past the strip of Frames (`Scroll.tsx`).
 */
function StageOnly({ bottom, stripFrom, children }: { bottom: [number, number][]; stripFrom?: number; children: React.ReactNode }) {
  const t = useCurrentFrame() / useVideoConfig().fps
  const edge = interpolate(t, bottom.map(([at]) => at), bottom.map(([, y]) => y), {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const top = stripFrom !== undefined && t >= stripFrom ? STAGE_AND_STRIP.top * (K / SCROLL_K) : STAGE_AREA.top
  return (
    <Only area={{ ...STAGE_AREA, top, bottom: edge }} fade={21} background={STAGE_COLOUR}>
      {children}
    </Only>
  )
}

/**
 * The take (2026-12-09, wide): the caret in the empty box for a moment, the Message typed from 1.42 s
 * to Enter at 22.55 s, Kael's card waiting ("…", the Text Model thinking) to 30.43 s, his Reply
 * streaming in to 32.43 s, where the page moves to Frame 2's empty frame, "Rendering…" while its Image
 * Prompt is written and the render queued, to 46.63 s, then the picture forming from a dark first
 * preview (a preview a second) to 50.67 s. The wait and the picture forming in 1 s together (the owner,
 * 2026-12-12: they took 5.6 s), the wait at 35× (0.4 s, from a file of its own), the forming at 7×.
 */
const PIECES: Piece[] = [
  { from: 0, to: 1.4 },
  { from: 1.4, to: 22.6, rate: 3.5 },
  { from: 22.6, to: 30.3, rate: 7 },
  { from: 30.3, to: 32.5 },
  { from: 32.5, to: 46.6, rate: 35 },
  { from: 46.6, to: 50.8, rate: 7 },
  // The finished picture held, at 2× (the owner, 2026-12-12: 2 s quicker from it to Suggest).
  { from: 50.8, to: 52.4, rate: 2 },
]
const at = (t: number) => shownAt(PIECES, t) ?? 0
const ENTER = at(22.55)
const SECONDS = piecesSeconds(PIECES)
/**
 * Where the app switches the page at once, eased by a dissolve: Frame 1's dark picture to Frame 2's
 * light empty frame, and that to the first, dark preview (the owner, 2026-12-09: "weird flashing").
 */
const SWITCHES = [32.43, 46.63]

/**
 * Held on act 1's framing a moment, down to the box, then back up to the stage as the Reply comes,
 * pushing in as act 1's does, no closer, so the picture's edge stays in the frame.
 */
const KEYS: Key[] = [
  { t: 0, ...STAGE_END },
  { t: 0.4, ...STAGE_END },
  { t: 1.6, ...BOX_VIEW },
  { t: ENTER, ...boxView(BOX_VIEW.zoom + 0.03), ease: (u) => u },
  { t: ENTER + 1.1, ...stageAt(STAGE_ZOOM.from, K) },
  { t: SECONDS, ...STAGE_END, ease: (u) => u },
]

function Message() {
  const marks = useMarks('message-clean')
  return (
    <AbsoluteFill>
      <Camera keys={KEYS} width={SIZE.width} height={SIZE.height} background={STAGE_COLOUR}>
        <StageOnly bottom={[[0.4, STAGE_AREA.bottom], [1.6, BEYOND], [ENTER, BEYOND], [ENTER + 1.1, REPLY_BOTTOM]]}>
          <Capture name='message-clean' pieces={PIECES} size={SIZE} />
          <Dissolve name='message-clean' pieces={PIECES} at={SWITCHES} area={scaled(PICTURE, K)} size={SIZE} />
          <Sweep area={scaled(PICTURE, K)} radius={24 * K} width={8 * K} from={at(32.5)} to={at(50.6)} />
        </StageOnly>
        <TitleBand k={K / SCROLL_K} />
      </Camera>
      <Sounds marks={marks} pieces={PIECES} />
    </AbsoluteFill>
  )
}

/** A take played in pieces, and the clicks in it to draw the pointer on. */
interface Part {
  name: string
  pieces: Piece[]
  clicks: string[]
}

/**
 * Suggest (2026-12-09, wide): down from the stage to the box, Suggest pressed at 2.65 s, the box
 * empty while it writes (sped up), its Message in at 7.32 s and held to read, a little slowed (the
 * page doesn't move), then Send pressed (drawn by the edit: the take doesn't press it) and the box
 * emptied, then back up to the stage, where the scroll on to Frame 6 begins (`Scroll.tsx`). The way
 * down to Suggest at 1.8× and its wait at 8× (the owner, 2026-12-12: quicker, Suggest more instant).
 */
const SUGGESTED: Part = {
  name: 'suggest-clean',
  pieces: [
    { from: 0.3, to: 2.9, rate: 1.8 },
    { from: 2.9, to: 7.25, rate: 8 },
    { from: 7.25, to: 10.58, rate: 0.8 },
  ],
  clicks: ['Suggest'],
}
/** When the camera starts down to the box, and is there: before Suggest is pressed (1.3 s in). */
const DOWN_FROM = 0.15
const DOWN_AT = 1.0
/** Send, in the take's pixels, pressed this long before the camera goes back up (the owner, 2026-12-12). */
const SEND: [number, number] = [2993, 2018]
const SEND_BEFORE_UP = 0.35
/** The box, a little beyond it, and when in the take it was empty (while Suggest wrote). */
const BOX = { left: 800, right: 3200, top: 1800, bottom: 2160 }
const EMPTY_AT = 5.0

/**
 * Suggest pressed twice (the owner, 2026-12-09: a player who doesn't like what it wrote presses it
 * again): `suggest-twice-clean` (`capture/beats/suggest-twice.ts`), pressed at 2.62 s, another
 * Message than 0b66's streaming in from 2.83 to 3.35 s and held to read, a little sped, then pressed
 * again at 6.70 s; on from just after that press with the one-press take, from just after its own
 * (the same page at Frame 2, the box emptied as Suggest writes: 0.4–1% of pixels differ, all in the
 * box), which writes 0b66's Message, the one the story goes on from.
 */
const SUGGESTED_TWICE: Part[] = [
  {
    name: 'suggest-twice-clean',
    pieces: [
      { from: 0.3, to: 3.5 },
      { from: 3.5, to: 6.82, rate: 1.3 },
    ],
    clicks: ['Suggest', 'Suggest again'],
  },
  { ...SUGGESTED, pieces: [{ from: 2.78, to: 7.25, rate: 4 }, SUGGESTED.pieces[2]], clicks: [] },
]

/**
 * When the strip of Frames opens above the stage: while the camera is down on the box, out of shot,
 * so it's there as the camera comes back up (the owner, 2026-12-09), not rolling in after.
 */
const STRIP_OPENS = 1.7
/** Back up to the stage, raised for the title over the strip, as the scroll starts (`STRIP_END`). */
const RAISED: View = { x: STRIP_END.x * (K / SCROLL_K), y: STRIP_END.y * (K / SCROLL_K), zoom: STRIP_END.zoom / (K / SCROLL_K) }

const partsSeconds = (parts: Part[]) => parts.reduce((sum, p) => sum + piecesSeconds(p.pieces), 0)

/** One take of the box, from `from` seconds into the beat. */
function BoxTake({ part, from }: { part: Part; from: number }) {
  const { fps } = useVideoConfig()
  return (
    <Sequence from={Math.round(from * fps)} durationInFrames={Math.round(piecesSeconds(part.pieces) * fps)} layout='none'>
      <Capture name={part.name} pieces={part.pieces} size={SIZE} />
    </Sequence>
  )
}

/**
 * The pointer on a take's clicks, drawn in the beat's time rather than inside its take, so it drifts
 * off after a click on which the next take takes over.
 */
function BoxPointers({ part, from }: { part: Part; from: number }) {
  const marks = useMarks(part.name)
  return (
    <>
      {part.clicks.map((what) => {
        const click = clickOf(marks, what)
        const at = click ? shownAt(part.pieces, click.t) : undefined
        return click && at !== undefined && (
          <Pointer key={what} at={click.at} clickAt={from + at} from={[click.at[0] - 260, click.at[1] + 330]} to={[click.at[0] + 180, click.at[1] + 380]} size={84} />
        )
      })}
    </>
  )
}

function BoxSounds({ part, from }: { part: Part; from: number }) {
  const { fps } = useVideoConfig()
  const marks = useMarks(part.name)
  return (
    <Sequence from={Math.round(from * fps)} durationInFrames={Math.round(piecesSeconds(part.pieces) * fps)} layout='none'>
      <Sounds marks={marks && { ...marks, marks: marks.marks.filter((m) => m.kind !== 'click' || part.clicks.includes(m.what ?? '')) }} pieces={part.pieces} />
    </Sequence>
  )
}

function Suggest({ parts }: { parts: Part[] }) {
  const t = useCurrentFrame() / useVideoConfig().fps
  const seconds = partsSeconds(parts)
  const toStage = seconds - 1.35
  const sendAt = toStage - SEND_BEFORE_UP
  const starts = parts.map((_, i) => partsSeconds(parts.slice(0, i)))
  return (
    <AbsoluteFill>
      <Camera
        keys={[
          { t: 0, ...STAGE_END },
          { t: DOWN_FROM, ...STAGE_END },
          { t: DOWN_AT, ...BOX_VIEW },
          { t: toStage, ...boxView(BOX_VIEW.zoom + 0.04), ease: (u) => u },
          { t: seconds, ...RAISED },
        ]}
        width={SIZE.width}
        height={SIZE.height}
        background={STAGE_COLOUR}
      >
        <StageOnly bottom={[[DOWN_FROM, REPLY_BOTTOM], [DOWN_AT, BEYOND], [toStage, BEYOND], [seconds, REPLY_BOTTOM]]} stripFrom={STRIP_OPENS}>
          {parts.map((part, i) => <BoxTake key={i} part={part} from={starts[i]} />)}
          <Sent at={sendAt} />
          {/* The scroll's strip, six Frames with Frame 2 picked, over this take's two: the same on both sides of the cut. */}
          <Img
            src={staticFile('captures/scroll-strip-2-clean.png')}
            style={{ position: 'absolute', left: STRIP_AT.left * (K / SCROLL_K), top: STRIP_AT.top * (K / SCROLL_K), width: 4928 * (K / SCROLL_K) }}
          />
          {parts.map((part, i) => <BoxPointers key={i} part={part} from={starts[i]} />)}
          <Pointer at={SEND} clickAt={sendAt} from={[SEND[0] - 300, SEND[1] + 330]} to={[SEND[0] + 160, SEND[1] + 380]} size={84} />
        </StageOnly>
        <TitleBand k={K / SCROLL_K} strip={t >= STRIP_OPENS} />
      </Camera>
      {parts.map((part, i) => <BoxSounds key={i} part={part} from={starts[i]} />)}
      <Sequence from={Math.round(sendAt * useVideoConfig().fps)} layout='none'>
        <Audio src={staticFile('sounds/click.wav')} />
      </Sequence>
    </AbsoluteFill>
  )
}

export const message: Beat = {
  id: 'Act2-Message',
  seconds: SECONDS,
  Component: Message,
  // Round the box while it's typed in; then the Reply as it streams in, then the picture as it forms.
  vignette: [
    { t: 0.4 },
    { t: 1.6, ...ON_BOX },
    { t: ENTER, ...ON_BOX },
    { t: ENTER + 0.6 },
    { t: at(30.3), x: 72, y: 58, w: 60, h: 70, strength: 0.8 },
    { t: at(32.5), x: 72, y: 58, w: 60, h: 70, strength: 0.8 },
    { t: at(46.6), x: 32, y: 52, w: 60, h: 70, strength: 0.8 },
    { t: at(50.8) },
  ],
}

export const suggest: Beat = {
  id: 'Act2-Suggest',
  seconds: partsSeconds([SUGGESTED]),
  Component: () => <Suggest parts={[SUGGESTED]} />,
  vignette: suggestVignette([SUGGESTED]),
}

/** Suggest pressed twice, the second writing 0b66's Message: to compare. */
export const suggestTwice: Beat = {
  id: 'Act2-Suggest-twice',
  seconds: partsSeconds(SUGGESTED_TWICE),
  Component: () => <Suggest parts={SUGGESTED_TWICE} />,
  vignette: suggestVignette(SUGGESTED_TWICE),
}

function suggestVignette(parts: Part[]): VignetteKey[] {
  const seconds = partsSeconds(parts)
  return [{ t: DOWN_FROM }, { t: DOWN_AT, ...ON_BOX }, { t: seconds - 1.35, ...ON_BOX }, { t: seconds }]
}

/**
 * The box emptied as Send is pressed: the take's box from while Suggest wrote (the page the same
 * either side), laid over it just after the click, faded in over a few frames.
 */
function Sent({ at }: { at: number }) {
  const { fps } = useVideoConfig()
  const t = useCurrentFrame() / fps - at - 0.08
  if (t < 0) return null
  const { left, right, top, bottom } = BOX
  return (
    <AbsoluteFill
      style={{
        ...SIZE,
        opacity: interpolate(t, [0, 0.12], [0, 1], { extrapolateRight: 'clamp' }),
        clipPath: `inset(${top}px ${SIZE.width - right}px ${SIZE.height - bottom}px ${left}px)`,
      }}
    >
      <Freeze frame={0}>
        <OffthreadVideo src={staticFile('captures/suggest-clean.mp4')} trimBefore={EMPTY_AT * fps} muted style={{ position: 'absolute', left: 0, top: 0, ...SIZE }} />
      </Freeze>
    </AbsoluteFill>
  )
}
