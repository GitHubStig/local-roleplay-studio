/**
 * Act 2's end: the Music switch flipped on as Kael's line goes on, so a Cue plays out of the act: the
 * line carried on from the voice beat under the camera's rise, faded from the click (2026-12-12). On from
 * the voice beat without a cut (the owner, 2026-12-09): the take (`music-clean.mp4`, `music.ts`) is
 * wide, 5120 across, on the page as the voice take leaves it (its first frame the voice take's last
 * but for the header, which the voice beat never shows: 0.1% of pixels differ noticeably), so the
 * camera rises from the line to the header's switch, the stage's top edge going up with it, holds as
 * it lights, then pulls back to the page as the music plays, the header and the strip of Frames
 * staying in: the page shown a part at a time, as each comes into the story (the owner, 2026-12-09).
 *
 * Nothing on screen names the Cue, so the edit lays the first (d8fd89e9, fiddle and cello, the
 * owner's pick, 2026-12-08), which the app plays at Frames 1–3, rather than Frame 6's own (aa77b6bf,
 * driving, with a squeezebox), which the take played and the owner didn't like.
 */
import { AbsoluteFill, Audio, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, useMarks } from '../marks.ts'
import { Only } from '../Only.tsx'
import { Pointer } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import type { Beat } from './beat.ts'
import { TitleBand } from '../TitleBand.tsx'
import { SIZE, STAGE_AND_STRIP, STAGE_HERE } from './Scroll.tsx'
import { STAGE_COLOUR } from './Start.tsx'
import { LINE_CUT, LINE_HEARD, SPOKEN_VIEW } from './Voice.tsx'

/**
 * The take (2026-12-09): the switch clicked at 2.064 s, on (`plays`) at 2.146 s, its icon lit from
 * 2.267 s; it ends at 7.24 s.
 */
const PIECES: Piece[] = [{ from: 0.18, to: 6.78 }]
const CLICK = 2.064 - 0.18
const PLAYS = 2.146

/**
 * The header from the switch (at 3211, 88 in the take) to the Image Model's button: the switch, its
 * slider and "Music", Look & Cast, the model. The view's top at the take's, as the page has nothing
 * above it.
 */
const SWITCH_VIEW: View = { x: 4100, y: 720, zoom: 1 }

/**
 * The page whole, from the rail's edge to the window's (240–5120 in the take, with a margin), its top
 * the frame's: the header and the strip of Frames in, as act 2's stage framing cut them at the sides.
 */
const PAGE_ZOOM = 2560 / 5000
export const PAGE_END: View = { x: 2680, y: 720 / PAGE_ZOOM, zoom: PAGE_ZOOM }

const KEYS: Key[] = [
  { t: 0, ...SPOKEN_VIEW },
  { t: 0.25, ...SPOKEN_VIEW },
  { t: CLICK - 0.35, ...SWITCH_VIEW },
  { t: CLICK + 1.3, ...SWITCH_VIEW, zoom: SWITCH_VIEW.zoom + 0.04, ease: (u) => u },
  { t: CLICK + 3.4, ...PAGE_END },
]

/**
 * The top edge: above the strip, as the scroll opened it, with the title laid over the header
 * (`TitleBand`), then the page's own header, its buttons in, from `HEADER_IN`, while the camera is
 * still down on the Reply, the header out of shot.
 */
const HEADER_IN = 0.3

/**
 * The first Cue, from 0b66's folder, faded in over 1 s as the app turns one on. The app plays a Cue
 * from its start, but this one opens quietly (about −34 dB for 4 s, then a swell to about −19,
 * measured 2026-12-09), so the act would end before it swells: it starts 3.6 s in, the swell just
 * after the click (nothing on screen says where a Cue is).
 */
export const CUE = { file: 'music/music-cue-d8fd89e9-d7d78468.flac', from: 3.6 }
const FADE_IN = 1
const FADE_OUT = 1.5
/** Under Kael's voice before it (−22 to −30 dB a half second), rather than over it. */
export const LEVEL = 0.75

function CueSound({ seconds }: { seconds: number }) {
  const { fps } = useVideoConfig()
  const from = shownAt(PIECES, PLAYS)!
  const length = seconds - from
  return (
    <Sequence from={Math.round(from * fps)} durationInFrames={Math.round(length * fps)} layout='none'>
      <Audio
        src={staticFile(CUE.file)}
        trimBefore={Math.round(CUE.from * fps)}
        volume={(f) =>
          interpolate(f / fps, [0, FADE_IN, length - FADE_OUT, length], [0, LEVEL, LEVEL, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
      />
    </Sequence>
  )
}

/**
 * The rest of Kael's line, from where the voice beat left it, under the camera's rise to the switch,
 * faded out from the click so the Cue is heard (the owner, 2026-12-12).
 */
const LINE_FADE = 0.5
function LineGoesOn() {
  const { fps } = useVideoConfig()
  return (
    <Sequence durationInFrames={Math.round((CLICK + LINE_FADE) * fps)} layout='none'>
      <Audio
        src={staticFile(LINE_CUT)}
        trimBefore={Math.round(LINE_HEARD * fps)}
        volume={(f) => interpolate(f / fps, [CLICK, CLICK + LINE_FADE], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
      />
    </Sequence>
  )
}

/**
 * The line's speaker as it plays (■), from the voice take, laid over this take's (taken after the
 * line had ended) while the line goes on, so the page agrees with what's heard.
 */
const SPEAKER = { left: 3915, top: 2305, right: 3995, bottom: 2375 }
function StillPlaying() {
  const { fps } = useVideoConfig()
  const { left, top, right, bottom } = SPEAKER
  return (
    <Sequence durationInFrames={Math.round((CLICK + LINE_FADE) * fps)} layout='none'>
      <AbsoluteFill style={{ ...SIZE, clipPath: `inset(${top}px ${SIZE.width - right}px ${SIZE.height - bottom}px ${left}px)` }}>
        <Freeze frame={0}>
          <OffthreadVideo src={staticFile('captures/voice-clean.mp4')} trimBefore={9 * fps} muted style={{ position: 'absolute', left: 0, top: 0, ...SIZE }} />
        </Freeze>
      </AbsoluteFill>
    </Sequence>
  )
}

function Music({ cue = true }: { cue?: boolean }) {
  const t = useCurrentFrame() / useVideoConfig().fps
  const marks = useMarks('music-clean')
  const click = clickOf(marks, 'Music on')
  const top = t < HEADER_IN ? STAGE_AND_STRIP.top : 0
  const seconds = piecesSeconds(PIECES)
  return (
    <AbsoluteFill>
      <Camera keys={KEYS} width={SIZE.width} height={SIZE.height} background={STAGE_COLOUR}>
        <Only area={{ ...STAGE_HERE, top }} fade={28} background={STAGE_COLOUR}>
          <Capture name='music-clean' pieces={PIECES} size={SIZE} />
          <StillPlaying />
        </Only>
        <TitleBand k={1} title={t < HEADER_IN} strip />
        {click && (
          <Pointer at={click.at} clickAt={CLICK} from={[click.at[0] + 260, click.at[1] + 640]} to={[click.at[0] + 420, click.at[1] + 520]} size={112} />
        )}
      </Camera>
      <Sounds marks={marks} pieces={PIECES} />
      {cue && <CueSound seconds={seconds} />}
      <LineGoesOn />
    </AbsoluteFill>
  )
}

/** The vignette up round the switch while it's the shot, then centred again. */
const VIGNETTE = [
  { t: 0.25 },
  { t: CLICK - 0.35, x: 50, y: 16, w: 80, h: 55 },
  { t: CLICK + 1.3, x: 50, y: 16, w: 80, h: 55 },
  { t: CLICK + 3.4 },
]

/** Where in the Cue's file act 2 ends, for act 3 to carry it on from (until the trailer's own piece, stage 8). */
export const CUE_PLAYED_TO = CUE.from + piecesSeconds(PIECES) - shownAt(PIECES, PLAYS)!

export const music: Beat = {
  id: 'Act2-Music',
  seconds: piecesSeconds(PIECES),
  vignette: VIGNETTE,
  Component: Music,
}

/** When the app's music comes on, in the beat's seconds: where the trailer's own piece can start. */
export const MUSIC_ON = shownAt(PIECES, PLAYS)!

/** The same without the app's Cue, for the trailer's own piece to come in on the switch instead (2026-12-14). */
export const musicNoCue: Beat = { ...music, id: 'Act2-Music-no-cue', Component: () => <Music cue={false} /> }
