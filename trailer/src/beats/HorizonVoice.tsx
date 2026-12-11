/**
 * The horizon pairs' line whispered (a scratch, 2026-12-11; the written line looked cheesy to the
 * owner, kept in view): Elara's voice from the tavern (the one the app designed for her in a Session
 * where she's the Character), whispering through the app's voice service with Higgs's whisper tags,
 * slow. The first line is two takes joined, the sigh of one and the words of another (the owner's
 * picks); the second, one take ("…and yet they share the same sky", seed 6; "the one horizon" before it). In `assets/voice/`. Times are on the flick's clock, as the written
 * line's are.
 */
import { Audio, Sequence, staticFile, useVideoConfig } from 'remotion'

/** Each whisper, and when it starts: the first's words come about a second in, after its sigh. */
const WHISPERS = [
  { file: 'voice/elara-worlds.wav', at: 1 },
  { file: 'voice/elara-sky.wav', at: 8 },
]

export function HorizonVoice() {
  const { fps } = useVideoConfig()
  return (
    <>
      {WHISPERS.map(({ file, at }) => (
        <Sequence key={file} from={Math.round(at * fps)} layout='none'>
          <Audio src={staticFile(file)} />
        </Sequence>
      ))}
    </>
  )
}
