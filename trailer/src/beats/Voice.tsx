/**
 * Act 2, the voice: Kael's Thought whispered, then his line spoken, at Frame 6 (`voice-clean.mp4`,
 * the first sound besides typing), on from the scroll down to it (`Scroll.tsx`) without a cut: the
 * take wide, 5120 across, on the same page as the scroll's stills, the camera closing on the Reply. The sound decided (the owner, 2026-12-08): the Thought to "This
 * one.", its 1.3 s pause after "looks." cut from picture and sound together (the close-up doesn't
 * change over it); then the line, a second of it, where the beat ends and the music beat carries the
 * line on (the owner, 2026-12-12). The camera starts close on the Thought and glides down to the line
 * as it's spoken, the paragraph between out of focus.
 *
 * No pointer: a soft ring round each speaker as its clip starts, so it reads as spoken rather than
 * worked for (the owner's pick, 2026-12-11, over the pointer clicking each speaker, as a viewer might
 * think every line has to be clicked; that version is in git).
 */
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, type Mark, useMarks } from '../marks.ts'
import { type Piece, piecesSeconds, shownAt } from '../timeline.ts'
import { TitleBand } from '../TitleBand.tsx'
import type { Beat } from './beat.ts'
import { K, SIZE, STAGE_AND_STRIP, THOUGHT_VIEW } from './Scroll.tsx'
import { STAGE_COLOUR } from './Start.tsx'
import { Only } from '../Only.tsx'

/**
 * Kael's Thought (`thought-5-7c66376b.mp3`) by Whisper's word times (2026-12-08): "Stronger than
 * she looks." 0–1.54 s, "This one." 3.00–3.92 s. Cut after "looks." to just before "This one.",
 * keeping a breath of the pause.
 */
const THOUGHT = { cut: 'voices/thought-5-cut.wav', looks: 1.7, thisOne: 2.8, cutSeconds: 1.7 + (3.95 - 2.8) }
/** His line (`speech-5-bd93a796.mp3`): "…Now stay quiet." ends at 7.18 s (Whisper, 2026-12-09). */
const LINE = { cut: 'voices/speech-5-cut.wav', quiet: 7.18, fade: 0.25 }

/** When the Thought started in the take (its `plays` mark, 2026-12-09's), and the line. */
const THOUGHT_PLAYS = 2.696
const LINE_PLAYS = 7.323
/** Where "This one." starts and the Thought ends, in the take (its word times, 3.00 and 3.92 s in). */
const THIS_ONE = THOUGHT_PLAYS + 3.0
const THOUGHT_END = THOUGHT_PLAYS + 3.95

/**
 * How much of the line is heard before the music beat takes over (the owner, 2026-12-12): a second
 * in, the camera starts for the Music switch, the line going on under it until the switch is
 * flipped, then faded so the Cue is heard (`Music.tsx`).
 */
export const LINE_HEARD = 1.0
/** The line cut in two there, the rest faded out after the switch, so the studio's preview can't play past either. */
const LINE_FIRST = 'voices/speech-5-first.wav'
export const LINE_REST = 'voices/speech-5-rest.wav'
/**
 * The capture, with the Thought's pause cut (from where "looks." ends to where "This one." starts,
 * less a breath), to a second into the line.
 */
const PIECES: Piece[] = [
  { from: 2.25, to: THOUGHT_PLAYS + THOUGHT.looks },
  { from: THOUGHT_PLAYS + THOUGHT.thisOne, to: THOUGHT_END },
  // The wait from the Thought's end to the line, at 3× (the owner, 2026-12-12: the pan over it).
  { from: THOUGHT_END, to: LINE_PLAYS - 0.05, rate: 3 },
  { from: LINE_PLAYS - 0.05, to: LINE_PLAYS + LINE_HEARD },
]

/** When his line starts, the second speaker, in the beat's seconds. */
export const LINE_AT = shownAt(PIECES, LINE_PLAYS)!

/** Close on the line as it's spoken, where the beat ends and the music beat begins. */
export const SPOKEN_VIEW: View = { x: 3833, y: 2050, zoom: 1.02, blur: 7, focus: 3000, aspect: 0.3, fx: 3833, fy: 2180 }

/**
 * Close on the Thought, as the scroll ends, then down to the line as it's spoken (2943–4695 ×
 * 1978–2380 in the take, measured), each in focus in turn.
 */
function keys(pieces: Piece[]): Key[] {
  const line = shownAt(pieces, LINE_PLAYS)!
  const thought = THOUGHT_VIEW
  const spoken = SPOKEN_VIEW
  // From as "This one." starts (the owner, 2026-12-12), landing on the line as it's spoken.
  return [
    { t: 0, ...thought },
    { t: shownAt(pieces, THIS_ONE)!, ...thought },
    { t: line + 0.05, ...spoken },
  ]
}

/** A soft ring round a speaker as its clip starts, in place of a click. */
function Ring({ at, start }: { at: [number, number]; start: number }) {
  const s = useCurrentFrame() / useVideoConfig().fps - start
  if (s < 0 || s > 1.4) return null
  return (
    <>
      {[0, 0.3].map((delay) => {
        const p = interpolate(s - delay, [0, 1.1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        const r = (22 + p * 46) * K
        return (
          <div
            key={delay}
            style={{
              position: 'absolute',
              left: at[0] - r,
              top: at[1] - r,
              width: r * 2,
              height: r * 2,
              borderRadius: '50%',
              border: `${3 * K}px solid #6b5236`,
              opacity: s < delay ? 0 : 0.55 * (1 - p),
            }}
          />
        )
      })}
    </>
  )
}

/**
 * The Thought to "This one." and the line to "Now stay quiet.", laid where the capture started each:
 * cut beforehand into files of their own (`assets/voices/thought-5-cut.wav`, the two parts joined
 * where the pause was; `speech-5-cut.wav`, faded after "quiet."), as the studio's preview played a
 * clip trimmed in the edit on past its end, under the line (the owner, 2026-12-09), though the render
 * stopped it.
 */
function Voices({ pieces }: { pieces: Piece[] }) {
  const { fps } = useVideoConfig()
  const f = (s: number) => Math.round(s * fps)
  return (
    <>
      <Sequence from={f(shownAt(pieces, THOUGHT_PLAYS)!)} durationInFrames={f(THOUGHT.cutSeconds)} layout='none'>
        <Audio src={staticFile(THOUGHT.cut)} />
      </Sequence>
      <Sequence from={f(shownAt(pieces, LINE_PLAYS)!)} durationInFrames={f(LINE_HEARD)} layout='none'>
        <Audio src={staticFile(LINE_FIRST)} />
      </Sequence>
    </>
  )
}

function Voice() {
  const pieces = PIECES
  const marks = useMarks('voice-clean')
  const thought = clickOf(marks, 'Listen to the Thought')
  const line = clickOf(marks, 'Listen')
  const at = (m: Mark | undefined) => (m ? shownAt(pieces, m.t) : undefined)
  const playsAt = (file: string) => at(marks?.marks.find((m) => m.kind === 'plays' && m.what === file))
  return (
    <AbsoluteFill>
      <Camera keys={keys(pieces)} width={SIZE.width} height={SIZE.height} background={STAGE_COLOUR}>
        <Only area={STAGE_AND_STRIP} fade={28} background={STAGE_COLOUR}>
          <Capture name='voice-clean' pieces={pieces} size={SIZE} />
        </Only>
        <TitleBand k={1} strip />
        {thought && <Ring at={thought.at} start={playsAt('thought-5-7c66376b.mp3') ?? 0} />}
        {line && <Ring at={line.at} start={playsAt('speech-5-bd93a796.mp3') ?? 0} />}
      </Camera>
      <Voices pieces={pieces} />
    </AbsoluteFill>
  )
}

export const voice: Beat = {
  id: 'Act2-Voice',
  seconds: piecesSeconds(PIECES),
  Component: Voice,
}
