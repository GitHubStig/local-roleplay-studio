/**
 * The trailer's own music, from the Music switch (the owner, 2026-12-17): the tavern's first Cue, held
 * back under the screens as it grows, then the piece made for the trailer, changed to as the app changes
 * a Cue, a 3 s crossfade with both gains in a straight line. The piece has its fade in it. Both files are
 * in git, unlike the rest of `assets/`; how the piece is made, and fitted to the cut, is in
 * `docs/bench/trailer-music/`, whose `join.py` has the same times and levels.
 */
import { Audio, Easing, interpolate, Sequence, staticFile, useVideoConfig } from 'remotion'
import { CUE } from './beats/Music.tsx'

/** The piece's start, in seconds from the Music switch: a second before the stories. */
const CHANGE = 25.433
/** The Cue's bar that the change falls on, in its own seconds, and how long the crossfade is. */
const CUE_BAR = 29.78, FADE = 3
/** The Cue's level beside the piece's, and how it's held back (dB) over its first 12 s and to the change. */
const LEVEL = 0.623
const HELD = [-4, -8, -11]
/** Faded in from the switch, as the line before it fades out (the owner, 2026-12-17: it came in strong). */
const IN = 0.5

function cueVolume(t: number) {
  const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
  const held = 10 ** (interpolate(t, [0, 12, CHANGE], HELD, clamp) / 20)
  return LEVEL * held * interpolate(t, [0, IN], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) }) * interpolate(t, [CHANGE, CHANGE + FADE], [1, 0], clamp)
}

export function TrailerMusic() {
  const { fps } = useVideoConfig()
  return (
    <>
      <Sequence durationInFrames={Math.round((CHANGE + FADE) * fps)} layout='none'>
        <Audio src={staticFile(CUE.file)} trimBefore={Math.round((CUE_BAR - CHANGE) * fps)} volume={(f) => cueVolume(f / fps)} />
      </Sequence>
      <Sequence from={Math.round(CHANGE * fps)} layout='none'>
        <Audio src={staticFile('music/trailer-piece.flac')} />
      </Sequence>
    </>
  )
}
