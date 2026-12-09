/**
 * Act 2, the voice: Kael's Thought whispered, then his line spoken, at Frame 6 (`voice-clean.mp4`,
 * the first sound besides typing), on from the scroll down to it (`Scroll.tsx`) without a cut: the
 * take wide, 5120 across, on the same page as the scroll's stills, the camera closing on the Reply. The sound decided (the owner, 2026-12-08): the Thought to "This
 * one.", its 1.3 s pause after "looks." cut from picture and sound together (the close-up doesn't
 * change over it); then the line to "Now stay quiet.", where the beat ends. The camera starts close
 * on the Thought and glides down to the line as it's spoken, the paragraph between out of focus.
 *
 * Made two ways, to compare in the cut (the owner, 2026-12-08, as a viewer might think every line
 * has to be clicked): `voice`, the pointer clicking each speaker; `voiceSpoken`, no pointer, a soft
 * ring round each speaker as its clip starts, so it reads as spoken rather than worked for.
 */
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Camera, type Key, type View } from '../camera.tsx'
import { Capture } from '../Capture.tsx'
import { clickOf, type Mark, useMarks } from '../marks.ts'
import { Pointer } from '../Pointer.tsx'
import { Sounds } from '../Sounds.tsx'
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

/**
 * The capture, from the pointer's glide to the first speaker, with the Thought's pause cut (from
 * where "looks." ends to where "This one." starts, less a breath), to just after "quiet.".
 */
const take = (from: number): Piece[] => [
  { from, to: THOUGHT_PLAYS + THOUGHT.looks },
  { from: THOUGHT_PLAYS + THOUGHT.thisOne, to: LINE_PLAYS + LINE.quiet + LINE.fade + 0.15 },
]
const WITH_POINTER = take(1.55)
const SPOKEN = take(2.25)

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
  return [
    { t: 0, ...thought },
    { t: line - 0.7, ...thought },
    { t: line + 0.5, ...spoken },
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
      <Sequence from={f(shownAt(pieces, LINE_PLAYS)!)} durationInFrames={f(LINE.quiet + LINE.fade)} layout='none'>
        <Audio src={staticFile(LINE.cut)} />
      </Sequence>
    </>
  )
}

function Voice({ pointer }: { pointer: boolean }) {
  const pieces = pointer ? WITH_POINTER : SPOKEN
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
        {pointer && thought && at(thought) !== undefined && (
          <Pointer at={thought.at} clickAt={at(thought)!} from={[thought.at[0] - 420, thought.at[1] + 520]} to={[thought.at[0] - 260, thought.at[1] + 760]} size={112} />
        )}
        {pointer && line && at(line) !== undefined && (
          <Pointer at={line.at} clickAt={at(line)!} from={[line.at[0] - 560, line.at[1] + 180]} to={[line.at[0] - 760, line.at[1] + 240]} size={112} />
        )}
        {!pointer && thought && <Ring at={thought.at} start={playsAt('thought-5-7c66376b.mp3') ?? 0} />}
        {!pointer && line && <Ring at={line.at} start={playsAt('speech-5-bd93a796.mp3') ?? 0} />}
      </Camera>
      {pointer && <Sounds marks={marks} pieces={pieces} />}
      <Voices pieces={pieces} />
    </AbsoluteFill>
  )
}

export const voice: Beat = {
  id: 'Act2-Voice',
  seconds: piecesSeconds(WITH_POINTER),
  Component: () => <Voice pointer />,
}

export const voiceSpoken: Beat = {
  id: 'Act2-Voice-spoken',
  seconds: piecesSeconds(SPOKEN),
  Component: () => <Voice pointer={false} />,
}
