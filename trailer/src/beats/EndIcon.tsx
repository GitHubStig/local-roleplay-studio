/**
 * The trailer's end (the plan's stage 6, 2026-12-11): a moment of Hired Hand's Idle Loop (1.5 s from
 * its middle, the owner: a whole round stood idle too long), then a clip made on MiniMax H3 from the
 * loop's picture to the icon's own sunset (the owner's idea), the painting flattening into it as the
 * camera pulls back until it sits in the icon's screen, the monitor coming in from outside the frame,
 * on the app's page colour as act 1 is (the owner; black and the tile's own gradient tried). A 4 s
 * dissolve from the loop into the icon's art was tried first and dropped: the clip's pair and the
 * icon's showed at once. The icon (`docs/retrospectives/app-icon/icon.svg`) is drawn in layers that
 * `deno task icons` writes into `assets/end/` on each machine: `monitor.svg`, the monitor, with the
 * screen cut out and no tile, so no edge shows on the page; `masks.svg`, dropping onto it at the end;
 * and `art.svg`, the screen's picture alone, faded in over the clip's last frame, which is that picture.
 */
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import type { Beat } from './beat.ts'
import { HEIGHT, PAGE, WIDTH } from '../video.ts'
import { loopPlace } from './OrbitFlick.tsx'

/** The icon's screen, in its 64-unit viewBox (its drawing moved 3 down on the tile, 2026-12-11). */
const SCREEN = { x: 8, y: 14, width: 48, height: 30 }
const CLIP = { width: 1248, height: 704 }
/** The icon's size at the start, its screen a little past the frame's edges, and at the end. */
const START = 1.12 * Math.max(WIDTH / (SCREEN.width / 64), HEIGHT / (SCREEN.height / 64))
const END = 900
/** The loop, and the clip from its picture to the icon's sunset (H3, first and last frames). */
const LOOP = 'hired-v3'
const MORPH = 'hired-to-icon'
/** The part of the loop played before the morph, in its own seconds (the owner, 2026-12-11). */
const LOOP_PART = [3, 4.5]
/**
 * When the morph starts (after that part), the camera pulls back, the icon's art fades in over the
 * clip's end, and the masks drop onto the frame (they'd hang into the shot before it), in seconds: as the
 * pull back settles, and the end, each a second sooner than at first (the owner, 2026-12-17).
 */
const MORPH_AT = LOOP_PART[1] - LOOP_PART[0]
/** The morph (124 frames at 24 fps, 5.17 s) played a second quicker (the owner, 2026-12-11). */
const MORPH_RATE = 5.17 / 4.17
const PULL = [MORPH_AT + 1.2, MORPH_AT + 4.2]
const DISSOLVE = [MORPH_AT + 3.85, MORPH_AT + 4.15]
const MASKS = [MORPH_AT + 3.4, MORPH_AT + 4.2]
const SECONDS = MORPH_AT + 6

/** The icon's place on screen at the start, before the pull back. */
const AT_START = (() => {
  const unit = START / 64
  const left = WIDTH / 2 - 32 * unit, top = HEIGHT / 2 - (SCREEN.y + SCREEN.height / 2) * unit
  return { left: left + SCREEN.x * unit, top: top + SCREEN.y * unit, width: SCREEN.width * unit, height: SCREEN.height * unit }
})()
/**
 * The clip at the start, as a share of the screen's hole: as the flick frames Hired Hand's loop, so
 * her head and size carry on from its cuts (the owner, 2026-12-11).
 */
const FROM = (() => {
  const p = loopPlace('hired')
  return {
    left: (p.left - AT_START.left) / AT_START.width,
    top: (p.top - AT_START.top) / AT_START.height,
    width: p.width / AT_START.width,
    height: p.height / AT_START.height,
  }
})()
/** And by the end, covering the hole, its sides cut, as it's wider (16:9 against 16:10). */
const TO = (() => {
  const width = (SCREEN.height / SCREEN.width) * (CLIP.width / CLIP.height)
  return { left: (1 - width) / 2, top: 0, width, height: 1 }
})()

/**
 * The clip inside the hole, eased from the flick's framing to covering the hole as the camera pulls
 * back, and enlarged about the middle of what's seen of the hole where it would leave any of it bare
 * (at the start the hole runs past the frame's edges, which the flick's framing needn't reach).
 */
function clipIn(hole: { left: number; top: number; width: number; height: number }, left: number, top: number, pulled: number) {
  const mix = (k: 'left' | 'top' | 'width' | 'height') => FROM[k] + (TO[k] - FROM[k]) * pulled
  const clip = { left: mix('left') * hole.width, top: mix('top') * hole.height, width: mix('width') * hole.width, height: mix('height') * hole.height }
  // What's seen of the hole, in the hole's own coordinates.
  const seen = {
    left: Math.max(0, -(left + hole.left)),
    top: Math.max(0, -(top + hole.top)),
    right: Math.min(hole.width, WIDTH - (left + hole.left)),
    bottom: Math.min(hole.height, HEIGHT - (top + hole.top)),
  }
  const mid = { x: (seen.left + seen.right) / 2, y: (seen.top + seen.bottom) / 2 }
  const need = (edge: number, from: number, at: number) => (at !== from && (edge - from) / (at - from) > 1 ? (edge - from) / (at - from) : 1)
  const scale = Math.max(
    need(seen.left, mid.x, clip.left),
    need(seen.right, mid.x, clip.left + clip.width),
    need(seen.top, mid.y, clip.top),
    need(seen.bottom, mid.y, clip.top + clip.height),
  )
  return {
    left: mid.x + (clip.left - mid.x) * scale,
    top: mid.y + (clip.top - mid.y) * scale,
    width: clip.width * scale,
    height: clip.height * scale,
  }
}

function EndIcon() {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const t = frame / fps
  const ease = { easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
  const pulled = interpolate(t, PULL, [0, 1], ease)
  // Zoomed on a log scale, so the pull back reads as one steady move.
  const size = Math.exp(interpolate(pulled, [0, 1], [Math.log(START), Math.log(END)]))
  // The screen's middle at the frame's middle to start with, the icon's middle by the end.
  const centre = { x: 32, y: interpolate(pulled, [0, 1], [SCREEN.y + SCREEN.height / 2, 32]) }
  const left = WIDTH / 2 - (centre.x / 64) * size
  const top = HEIGHT / 2 - (centre.y / 64) * size
  const unit = size / 64
  const hole = { left: SCREEN.x * unit, top: SCREEN.y * unit, width: SCREEN.width * unit, height: SCREEN.height * unit }
  const clipStyle = { position: 'absolute', ...clipIn(hole, left, top, pulled) } as const
  const art = interpolate(t, DISSOLVE, [0, 1], ease)
  const masks = interpolate(t, MASKS, [0, 1], { easing: Easing.out(Easing.back(1.6)), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: PAGE, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left, top, width: size, height: size }}>
        <div style={{ position: 'absolute', ...hole, overflow: 'hidden' }}>
          {t >= MORPH_AT
            ? (
              <Sequence from={Math.round(MORPH_AT * fps)} layout='none'>
                <OffthreadVideo src={staticFile(`orbits/close/idle/${MORPH}.mp4`)} playbackRate={MORPH_RATE} muted style={clipStyle} />
              </Sequence>
            )
            : (
              <OffthreadVideo
                src={staticFile(`orbits/close/idle/${LOOP}.mp4`)}
                trimBefore={Math.round(LOOP_PART[0] * fps)}
                muted
                style={clipStyle}
              />
            )}
        </div>
        <Img src={staticFile('end/art.svg')} style={{ position: 'absolute', inset: 0, width: size, height: size, opacity: art }} />
        <Img src={staticFile('end/monitor.svg')} style={{ position: 'absolute', inset: 0, width: size, height: size }} />
        <Img
          src={staticFile('end/masks.svg')}
          style={{
            position: 'absolute',
            inset: 0,
            width: size,
            height: size,
            opacity: Math.min(1, masks * 2),
            transform: `translateY(${(masks - 1) * 12 * unit}px)`,
          }}
        />
      </div>
    </AbsoluteFill>
  )
}

/** Hired Hand's loop: its sunset over fields is the nearest to the icon's. */
export const endIcon: Beat = {
  id: 'End-icon-morph',
  seconds: SECONDS,
  Component: EndIcon,
  // The soft look's vignette suits the loop, not the page it pulls back onto: gone by the end.
  vignette: [{ t: 0 }, { t: PULL[0] }, { t: PULL[1], strength: 0 }],
}
