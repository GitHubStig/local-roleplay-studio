/**
 * Act 3's first beat, the tools: Render all from the Session's settings, with Krea 2 (the Mac's mflux)
 * then MOSS-Image (the PC's ComfyUI); the Queue opened from the rail, its renders across two machines
 * sped up to their end; then Compare, the same Frames by the three models.
 *
 * From act 2's last frame (`PAGE_END`, the page without the rail or the Message box): the camera
 * pushes in on the settings as they open, and pulls back to the whole window as the pointer goes to
 * the Queue, the rail and the Message box coming in with it, to stay (the owner, 2026-12-09: each part
 * of the page shown as its feature comes in, and kept).
 *
 * Three takes (2026-12-09, `capture/beats/renderall.ts`, all `--clean`, 5120 across): the settings
 * from `render-all-settings-clean`, without the switches the trailer hasn't come to (the owner); the
 * Queue from `render-all-clean`, the real run, joined where both have just closed the panel (0.02% of
 * pixels differ noticeably, settings 10.4 s, full 14.0 s); and `compare-clean`, cut to as the pointer
 * clicks the All Frames button at the strip's end (the owner, 2026-12-09: the camera pans to it and
 * it's clicked, before Compare), as the app opens All Frames at once, in the mode last used.
 *
 * The Queue's footer (Dismiss) is covered while it's open, and Dismiss isn't clicked (the owner,
 * 2026-12-09: pointless in the video).
 */
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, type Marks, useMarks } from '../marks.ts'
import { Only } from '../Only.tsx'
import { PointerPath } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import { TitleBand } from '../TitleBand.tsx'
import type { Beat } from './beat.ts'
import { CUE, CUE_PLAYED_TO, LEVEL, PAGE_END } from './Music.tsx'
import { SIZE, STAGE_HERE } from './Scroll.tsx'
import { STAGE_COLOUR } from './Start.tsx'

/**
 * In dark (2026-12-12), as act 3 is from its opening switch: taken again, the real run (Krea 2 on the
 * Mac, MOSS-Image on the PC, ~10 minutes; none of the six renders byte for byte 0b66's this time).
 */
const SETTINGS = 'render-all-settings-dark-clean'
const FULL = 'render-all-dark-clean'
const COMPARE = 'compare-dark-clean'

/** The settings take to the panel closed (10.6 s), a little quicker than real time. */
const SETTINGS_PIECES: Piece[] = [{ from: 0.3, to: 10.59, rate: 1.6 }]
/**
 * The full take from the same moment (13.8 s, matched to the settings take's 10.59 s: the panel shut
 * in both, 0.04 of 255 apart): the Queue clicked (14.96 s) and opening at real time, the ten minutes
 * of renders in 3 s, the last render's end (621.9 s), the Queue closed (622.66 s), and the page after
 * it held while the camera pans to the All Frames button.
 */
const QUEUE_PIECES: Piece[] = [
  { from: 13.8, to: 16.2 },
  { from: 16.2, to: 621.4, rate: 200 },
  { from: 621.4, to: 622.3, rate: 1.2 },
  { from: 622.3, to: 623.2 },
  { from: 623.2, to: 624.2, rate: 0.6 },
]
/**
 * Compare, scrolled by the edit over one tall still of it (`compare-clean-tall.png`, stitched from the
 * take by `python/scroll-still/make.py`): the take, 5120 across, got ~6 screenshots a second, so its
 * scroll jumped 48–96 px a frame, janky sped up (the owner, 2026-12-09). Its header (the tabs and the
 * models' names, sticky) and the rail stay still, from its first frame (`compare-clean-first.png`).
 * Held, then down its 2880 px of rows to Frame 6, then held.
 */
const COMPARE_STILL = { header: 380, left: 192, scroll: 2880 }
const COMPARE_SCROLL = { from: 1.8, to: 5.0 }
const COMPARE_SECONDS = 5.4

const SETTINGS_SECONDS = piecesSeconds(SETTINGS_PIECES)
const QUEUE_SECONDS = piecesSeconds(QUEUE_PIECES)
/** Compare cut to just after the All Frames button is pressed, at the Queue's take's end. */
const COMPARE_AT = SETTINGS_SECONDS + QUEUE_SECONDS
const ALL_FRAMES_CLICK = COMPARE_AT - 0.1
/** The All Frames button at the strip's end, in the take's pixels (1246, 85 in the window). */
const ALL_FRAMES_AT: [number, number] = [4984, 340]
const SECONDS = COMPARE_AT
/** The Queue panel's ✕, in the take's pixels (343, 22 in the window). */
const QUEUE_CLOSE: [number, number] = [1372, 88]

/**
 * The Queue's footer, covered while it's open: Dismiss, and the line above it (the panel 192–1466
 * across, its footer from 2742 down; the panel's colour). With no jobs it has no footer, so the panel
 * reads the same either way.
 */
const FOOTER = { left: 192, right: 1466, top: 2742, bottom: 2880, colour: '#141213' }

/** A moment of the settings take, or the full take, in the beat's seconds. */
const inSettings = (t: number) => shownAt(SETTINGS_PIECES, t)!
const inQueue = (t: number) => SETTINGS_SECONDS + shownAt(QUEUE_PIECES, t)!

/**
 * Close on the settings: the panel (3392–5056 across, 180–640 down, as the page opens it) with the
 * header's buttons above it, the view's right edge the window's and its top the page's. At 1.1, the
 * panel filled the frame (2026-12-09): 0.85 keeps the header and the story's text beside it.
 */
const SETTINGS_ZOOM = 0.85
const SETTINGS_VIEW: View = { x: 5120 - 1280 / SETTINGS_ZOOM, y: 720 / SETTINGS_ZOOM, zoom: SETTINGS_ZOOM }
/** The same corner for the All Frames button, below the header's buttons at the strip's end. */
const ALL_FRAMES_VIEW = SETTINGS_VIEW
/** The window whole, rail and all. */
export const WHOLE: View = { x: 2560, y: 1440, zoom: 0.5 }
/** A little closer on the Queue and the stage while the renders run. */
const QUEUE_ZOOM = 0.56
const QUEUE_VIEW: View = { x: 1280 / QUEUE_ZOOM, y: 1440, zoom: QUEUE_ZOOM }

/**
 * When the rail and the Message box come in: as the camera pulls back from the settings; or there
 * from the start, after the theme's switch has brought them in (`afterTheme`).
 */
const railIn = (t: number, afterTheme: boolean) =>
  afterTheme ? 1 : interpolate(t, [inSettings(9.0), inQueue(14.96) - 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

function keys(clickAt: (marks: Marks | undefined, what: string) => number | undefined, afterTheme: boolean, s?: Marks, f?: Marks): Key[] {
  const open = clickAt(s, 'This Roleplay') ?? 1
  const moss = clickAt(s, 'Render all with MOSS-Image') ?? 6
  const queue = inQueue(clickOf(f, 'Queue')?.t ?? 14.96)
  const closed = inQueue(f?.marks.filter((m) => m.what === 'Queue')[1]?.t ?? 622.66)
  const start = afterTheme ? WHOLE : PAGE_END
  return [
    { t: 0, ...start },
    { t: open + 0.05, ...start },
    { t: open + 0.8, ...SETTINGS_VIEW, edges: true },
    { t: moss + 0.5, ...SETTINGS_VIEW, zoom: SETTINGS_ZOOM + 0.03, x: SETTINGS_VIEW.x - 20, ease: (u) => u },
    { t: queue - 0.3, ...WHOLE, edges: true },
    { t: queue + 0.9, ...WHOLE },
    { t: closed - 2.0, ...QUEUE_VIEW },
    { t: closed + 0.1, ...WHOLE },
    { t: ALL_FRAMES_CLICK - 0.15, ...ALL_FRAMES_VIEW, edges: true },
  ]
}

/**
 * The Cue act 2 switched on, carried on under act 3 (the trailer's own piece comes later): laid by the
 * act, under its beats, so it runs on across their cuts.
 */
export function CueOn({ seconds }: { seconds: number }) {
  const { fps } = useVideoConfig()
  return (
    <Audio
      src={staticFile(CUE.file)}
      trimBefore={Math.round(CUE_PLAYED_TO * fps)}
      volume={(f) => interpolate(f / fps, [0, 0.3, seconds - 1.5, seconds], [0, LEVEL, LEVEL, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
    />
  )
}

/**
 * Compare, cut to as the button is pressed, from the same corner, the camera pulling back to the
 * whole of it and easing in a little as it scrolls; the pointer drifting off from the button.
 */
function Compare() {
  const seconds = COMPARE_SECONDS
  const t = useCurrentFrame() / useVideoConfig().fps
  const down = interpolate(t, [COMPARE_SCROLL.from, COMPARE_SCROLL.to], [0, COMPARE_STILL.scroll], {
    easing: Easing.inOut(Easing.sin),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const { header, left } = COMPARE_STILL
  return (
    <AbsoluteFill>
      <Camera
        keys={[
          { t: 0, ...ALL_FRAMES_VIEW },
          { t: 0.15, ...ALL_FRAMES_VIEW },
          { t: 1.3, ...WHOLE, edges: true },
          { t: seconds, zoom: 0.53, x: 2560, y: 1440 - 40, ease: (u) => u },
        ]}
        width={SIZE.width}
        height={SIZE.height}
      >
        <div style={{ position: 'absolute', left, top: header, width: SIZE.width - left, height: SIZE.height - header, overflow: 'hidden' }}>
          <Img
            src={staticFile(`captures/${COMPARE}-tall.png`)}
            style={{ position: 'absolute', left: -left, top: -header - down, width: SIZE.width }}
          />
        </div>
        <Img
          src={staticFile(`captures/${COMPARE}-first.png`)}
          style={{ position: 'absolute', left: 0, top: 0, ...SIZE, clipPath: `polygon(0 0, 100% 0, 100% ${header}px, ${left}px ${header}px, ${left}px 100%, 0 100%)` }}
        />
        <PointerPath clicks={[{ at: ALL_FRAMES_AT, clickAt: -0.1 }]} from={ALL_FRAMES_AT} to={[4700, 900]} size={112} />
      </Camera>
    </AbsoluteFill>
  )
}

function RenderAll({ afterTheme }: { afterTheme: boolean }) {
  const { fps } = useVideoConfig()
  const t = useCurrentFrame() / fps
  const s = useMarks(SETTINGS)
  const f = useMarks(FULL)
  const k = railIn(t, afterTheme)
  const settingsClick = (marks: Marks | undefined, what: string) => {
    const c = clickOf(marks, what)
    return c && inSettings(c.t)
  }
  const area = {
    left: STAGE_HERE.left * (1 - k),
    right: STAGE_HERE.right + (SIZE.width - STAGE_HERE.right) * k,
    top: 0,
    bottom: STAGE_HERE.bottom + (SIZE.height - STAGE_HERE.bottom) * k,
  }
  const clicks = [
    ...['This Roleplay', 'Krea 2', 'Render all with Krea 2', 'MOSS-Image', 'Render all with MOSS-Image'].map((what) => {
      const c = clickOf(s, what)
      return c && { at: c.at, clickAt: inSettings(c.t) }
    }),
    // The Queue opened from the rail, and closed by its ✕ (the owner, 2026-12-09), on the frame the
    // take closed it from the rail: the app closes it the same way either way.
    ...(f?.marks.filter((m) => m.kind === 'click' && m.what === 'Queue') ?? []).map((m, i) =>
      m.at && { at: i === 0 ? m.at : QUEUE_CLOSE, clickAt: inQueue(m.t) }
    ),
  ].filter((c) => c !== undefined)
  const [opened, closed] = clicks.slice(5).map((c) => c.clickAt)
  return (
    <AbsoluteFill>
      <Camera keys={keys(settingsClick, afterTheme, s, f)} width={SIZE.width} height={SIZE.height} background={STAGE_COLOUR}>
        <Only area={area} fade={28 * (1 - k)} background={STAGE_COLOUR}>
          <Capture name={SETTINGS} pieces={SETTINGS_PIECES} size={SIZE} />
          <Sequence from={Math.round(SETTINGS_SECONDS * fps)} layout='none'>
            <Capture name={FULL} pieces={QUEUE_PIECES} size={SIZE} />
          </Sequence>
          {opened !== undefined && t >= opened && t < (closed ?? SECONDS) && (
            <div
              style={{
                position: 'absolute',
                left: FOOTER.left,
                top: FOOTER.top,
                width: FOOTER.right - FOOTER.left,
                height: FOOTER.bottom - FOOTER.top,
                background: FOOTER.colour,
              }}
            />
          )}
        </Only>
        {/* The bars' ground past the sides, as act 2 ends, gone as the rail comes in. */}
        <div style={{ opacity: 1 - k }}>
          <TitleBand k={1} title={false} strip />
        </div>
        {/* Off while the renders run, rather than hovering over the list, and back for Dismiss. */}
        <PointerPath clicks={clicks.slice(0, 6)} from={[3900, 900]} to={[1500, 1300]} size={112} />
        <PointerPath
          clicks={[...clicks.slice(6), { at: ALL_FRAMES_AT, clickAt: ALL_FRAMES_CLICK }]}
          from={[1500, 2200]}
          to={[4700, 900]}
          size={112}
        />
      </Camera>
      <Sounds marks={s} pieces={SETTINGS_PIECES} />
      <Sequence from={Math.round(SETTINGS_SECONDS * fps)} layout='none'>
        <Sounds marks={f} pieces={QUEUE_PIECES} />
      </Sequence>
    </AbsoluteFill>
  )
}

export const renderAll: Beat = {
  id: 'Act3-RenderAll',
  seconds: SECONDS,
  Component: () => <RenderAll afterTheme />,
}

/** Compare, a beat of its own after Render all (the owner, 2026-12-09: a beat per feature, each to adjust alone). */
export const compare: Beat = {
  id: 'Act3-Compare',
  seconds: COMPARE_SECONDS,
  Component: Compare,
}
