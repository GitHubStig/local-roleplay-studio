# Voices: findings

The evidence behind the voice setup in [models.md](../models.md): how the voice engine was chosen, how lines are directed, the audio format, and the voice service's memory. Everything here runs through mlx-audio on the Mac; what changed with each mlx-audio release is in [mlx-audio-upgrade-log.md](mlx-audio-upgrade-log.md), and voices through ComfyUI on the PC in [comfyui.md](comfyui.md#voices-through-comfyui). The lines and clips are kept in [bench/voices/](../bench/voices/).

## Choosing the engine and directing lines (2026-09-30 to 2026-10-01)

Measured 2026-09-30 on a 48 GB Mac, everything through mlx-audio. The brief: each Character's voice
**unique** (designed for them) and **expressive** (suiting each moment), and the same voice from the
first line to the last. The lines and clips are kept in [bench/voices/](../bench/voices/).

**Round 1, six lines** of Kael's (dry, a flat warning, just stabbed, menacing, exhausted, stunned),
in a voice designed from his Cast by Qwen3-TTS VoiceDesign:

| Setup | Voice | Emotion control | Per line | Peak memory | Heard |
| ----- | ----- | --------------- | -------- | ----------- | ----- |
| Higgs TTS 3 (4B), cloning | the designed clip | inline tags (`<\|emotion:anger\|>`, pauses, sighs…) | 1.5–3.5 s | ~10 GB | usable |
| Qwen3-TTS VoiceDesign (1.7B), afresh per line | redesigned from the description each time | instructions in words | 0.5–1.7 s | ~7 GB | usable, but drifts |
| Qwen3-TTS Base (1.7B), cloning | the designed clip | none: cloning ignores instructions | 0.5–1.5 s | ~9 GB | generic |
| Chatterbox, cloning | the designed clip | one intensity dial | 0.7–2 s | ~4 GB | generic |

Speech-to-text heard the right words on all but one-word lines ("Debt?" as "Oh, dead?" or
"Debts?"); no tag was ever read aloud. The two that cloned without steering the delivery sounded
generic; VoiceDesign drifts from line to line, as nothing anchors it. So: design the voice once,
clone it with Higgs.

**Round 2, the whole conversation** (29 lines, emotion, style, pace and sounds chosen by gemma4
from each Reply): **Higgs drifted**. Kael's first lines were right; then his voice rose, and six
lines were a woman's. Pitch tracked what was heard: the designed clip is 97 Hz, the lines heard as
right 86–87 Hz, the six heard as a woman's 167–336 Hz. Over eight lines, three seeds each, at
70–125 Hz:

| Higgs TTS 3 | Kael's pitch held |
| ----------- | ----------------- |
| emotion + style tags, default sampling (temperature 1.0, no top-k) | 6 of 24 |
| Boson's sampling (0.8, top-k 50) | 11 of 24 |
| steadier sampling (0.5, top-k 30) | 11 of 24 |
| steadier, emotion tag only | 14 of 24 |
| steadier, emotion tag only, an 18 s reference instead of 8 s | 16 of 24 |
| **steadier, untagged** | **24 of 24** |
| **steadier, pace, pauses and sounds only** | **24 of 24** |

The emotion and style tags pull the clone off the voice ("disgust" put "Keep it buttoned" near
240 Hz on every seed). **Round 3**, all 29 lines untagged with steadier sampling: one voice
throughout, "not gruff enough but consistent". That's what the app does: the Text Model describes
the voice from the Cast in sound terms, VoiceDesign designs it once, and Higgs clones it, untagged,
for every line. In the app's own first run, gemma4's description of Kael ("low pitch with a
gravelly, husky texture") came out deeper than the test voice: 70–79 Hz against 97, which may help
with the missing gruffness.

**Round 4, a woman's voice** (2026-10-01): ten of Elara's lines, teasing to furious, from two new
Roleplays, in a soft voice written by hand ("soft, low, warm…"), untagged:

| Setup | Pitch (ref 170 Hz) | Held the voice | Breathiness, HNR (ref 13.1 dB) | Per second of speech | Heard |
| ----- | ------------------ | -------------- | ------------------------------ | -------------------- | ----- |
| **Higgs TTS 3** | 164–214 | 9 of 10 | 13.8 | 0.8 s | **best** |
| Qwen3-TTS clone | 165–195 | 10 of 10 | 15.0 | 0.4 s | decent but bland |
| Chatterbox | 169–182 | 10 of 10 | 14.0 | 0.45 s | weird, inconsistent, "not a native speaker" |
| KugelAudio (7B, own voice) | 123–308 | 1 of 10 | 10.0 | 8 s | a man on one line |

Untagged, nothing drifted, Higgs included, as with Kael. KugelAudio can't clone in mlx-audio and
ships four preset voices, so it can't give a Character their own voice. Higgs stays.

**The voice prompt made Elara a child.** Described by gemma4 from her Cast as "a high, melodic
pitch… lyrical cadence", VoiceDesign made her 338 Hz, high and chirpy (a woman's speaking voice is
about 160–230 Hz). VoiceDesign takes words literally, so `voice.md` now asks for a natural adult
voice: an adult age ("a woman in her early twenties"), a register (low, low-mid, mid), and none of
the words that push a voice young or extreme (high-pitched, chirpy, girlish, melodic, lyrical…).
Three descriptions each, designed: Elara 165–271 Hz (one take at the upper edge; New take fixes
that), Kael 88–103 Hz, all stating an adult age.

**Round 6, more expression without breaking the voice** (2026-10-01): Kael's six test lines and
Elara's ten (soft voice), each four ways on Higgs TTS 3, deliveries set by hand so the methods are
judged and not the directing:

| Method | Voice held (pitch within 20%) | Heard |
| ------ | ----------------------------- | ----- |
| untagged (as before) | 15 of 16 | the baseline |
| **pace and sounds**: a pace, pauses between sentences when slow, a sigh, laugh or cough first | 14 of 16 | **better than untagged** |
| mood clips: each Character speaks five charged sentences (playful, angry, hurt, scared, intimate) in their own cloned voice; a line is cloned from the clip of its mood | 14 of 16 | too subtle: cloning copies the timbre, little of the mood |
| emotion tag + pitch guard: re-speak a line that strays, up to three times, else untagged | 10 of 16; 6 fell back | no different from pace and sounds |

The guard defeats itself: in Higgs a strong emotion and a pitch shift come together, so it throws
away the takes where the tag did something and keeps the subtle ones. Making Kael's mood clips
drifted the same way (angry: 345 Hz on all five tagged tries, against his 97). A voice also rises
naturally when shouting (Elara's desperate line at 214 Hz against 170 is right), so ±20% can't
tell "angrier" from "someone else"; a man turning into a woman is far outside it.

So lines are directed with a pace and a sound, by the Art Agent's model (`voice-delivery.md`, at
temperature 0.3). Asked for mood and emotion too, both gemma4s over-acted, marking nearly every
line slow. Narrowed to pace and sound with "normal" the default, the heretic gemma-4 26B-A4B still
read Kael's clipped, flat manner as weary (two lines slow, every run); two rules fixed that (their
usual manner is never a reason to change pace; when unsure, normal): the heretic 16 of 16 twice,
gemma4 31B 15 and 16. At the default temperature the same line came back slow one time in two.

**Round 7, thoughts** (2026-10-01): six thoughts each for Kael and Elara, directed as the app does
(told it's a private thought), spoken plain and with Higgs's whispering style. Whispered sounded
better, and kept the voice: Kael 82–99 Hz against his 97, Elara 175–184 against her 170, unlike the
emotion tags; Higgs's whisper is hushed and breathy rather than toneless. A cough the director put
on Kael's thought sounded wrong in the mind, so thoughts take a pace but never a sound.

Other notes:

- Gemma4 asked to write Higgs tags freely used only pauses, mid-phrase ("Keep <pause> it
  buttoned"); given fixed choices (an emotion, a style, a pace, a sound) it overused "slow",
  "sadness" and whispering. Moot while the tags stay off; pace and sounds are safe if wanted.
- Speaker-similarity scores (Qwen3-TTS's speaker encoder) didn't separate voices: a woman's scored
  0.95 against Kael, as close as his own lines. Pitch and listening are the tests.
- Also looked at: VibeVoice (long multi-speaker podcasts; no per-line emotion control; the 7B was
  withdrawn; KugelAudio, tested above, is built on it), Kokoro (preset voices only), Voxtral TTS, CSM and OmniVoice (no emotion control).
  Higgs TTS 3 is research and non-commercial licensed; Qwen3-TTS is Apache 2.0, Chatterbox MIT.
- mlx-audio doesn't map Higgs's renamed repo (`bosonai/higgs-tts-3-4b`) to its model by itself:
  load it with `model_type='higgs_audio_v3'`. Its codec needs torch.

## Lines that don't end (2026-11-24, Mac)

In the mlx-audio 0.6.8 check, a slow line with a sigh ("Ah. You want the room upstairs. It's yours, but mind the third step.", seed 3) came out 81.6 s long and took 60 s to make, on 0.6.7 as on 0.6.8. It has no words at all: from 0.2 s it's a steady buzz on a 200 Hz fundamental (harmonics at 400, 600 and 1200 Hz) that repeats almost exactly (0.999 correlation 5 s apart). Higgs makes 25 frames a second and stops at mlx-audio's default cap of 2048 frames (81.9 s). Its sampler has no guard against repeats, so once it falls into a loop nothing ends it before the cap. The other kind of run-on, seen in the renders below, is under a second of sound followed by digital silence (−89 dB) to the cap. The 48 s line in 0.6.5's check ([log](mlx-audio-upgrade-log.md#065--mac-2026-11-10)) was likely the same thing.

The renders below were cloned in-process from the same reference clip (a designed tavern keeper's voice), at the service's sampling (temperature 0.5, top-k 30) and seeds 1–12, capped at 400 frames (16 s) so a loop cost seconds. A render "ran on" if it reached the cap. The line ends normally in 5–8 s.

| Line (rest: "You want the room upstairs. It's yours, but mind the third step.") | Ran on |
|---|---|
| "Ah." + rest, slow (speed tag and a pause after each sentence) | 4/12 |
| the same, speed tag only, or pauses only | 0/12, 0/12 |
| "Hm." + rest, slow | 2/12 |
| "Oh.", "Mm.", "Well." or "No." + rest, slow; "Ah," with a comma; the rest alone | 0/12 each |
| another line ("The cellar door sticks in winter. Lean on it…"), slow, with or without a sigh | 0/12, 0/12 |
| "Ah." + rest, slow with a sigh | 2/12, then 2/12 with the fix below |
| "Ah." + rest, sigh and speed tag, no pauses | 4/12 |
| "Ah." + rest, sigh alone | 0/12 |
| "Hm." or "Well." + rest, slow with a sigh | 0/12 each |
| speed tag moved before the sigh: "Ah." + rest; the cellar line | 1/12; 3/12 |

So there are two triggers, and both need the slow pace:

- **A pause after a lone interjection.** The service paused after every sentence of a slow line, "Ah." included. With no pause after a one-word sentence, the "Ah." and "Hm." lines ran on in 0 of 24 renders (6 of 24 before). That's now how pauses are placed (`server/voice/higgs.ts`, for both engines). On the PC's ComfyUI, the slow "Ah." line came out 6.6 s long at seed 3 (one render, 2026-11-24); the seeds there aren't the Mac's, so the 12-seed runs weren't repeated.
- **The sigh's "Uh" straight before "Ah."** (`<|sfx:sigh|>Uh <|prosody:speed_slow|>Ah. …`), with or without pauses: 2–4 of 12. Moving the speed tag in front of the sigh didn't help, and made the cellar line worse. Not fixed by a tag: the cap below catches it.

### A cap on a line's frames, and one retry

Since a run-on can come from tags no one has tried, every line now has a cap on its frames, by its length, and is spoken again once if it reaches it (`maxFrames` in `server/voice/higgs.ts`, `speakToEnd` in `server/voice/voice.ts`, for both engines).

**How long lines run** ([bench/voices/cap/](../bench/voices/cap/README.md), Mac, 2026-11-24): the bench's 67 lines (Kael's conversation, the expression lines, the whispered thoughts and Elara's lines, with the deliveries chosen for them: 45 slow, 2 fast, 6 with a sound, 12 whispered, 4 to 411 characters) in two voices, Kael's and a tavern keeper's, 201 renders in 21 min, capped at 40 s. Over 30 characters, a line took a median 0.071 s a character, 0.119 at the most. Two ran on, both slow, both a few seconds of speech and then digital silence: a 114-character line to the 40 s cap, and a 55-character one for 25.6 s, when it did end by itself, after 21 s of silence. Each is a run-on as far as the player is concerned, so the cap should catch both.

**The cap**: 4 s and 0.2 s a character (Higgs makes 25 frames a second, plus 7 for its codebooks' delay). No good line came within half of its cap (the closest: 13.9 s at 138 characters, against 31.6), and both run-ons passed theirs (39.7 s against 26.8; 25.6 against 15.0). A 411-character line may run to 86 s, past Higgs's own default of 82 s, so the cap replaces it rather than sitting under it; ComfyUI's node takes 8192 frames at most.

**The retry** is at a random seed: a line's seed is fixed by its Frame, so a second fixed one would loop the same way every time the player asked again. If that runs on too, the line fails, saying so, and the player can ask again.

Checked on both machines (2026-11-24):

- **Mac**: the "Ah." line slow with a sigh at seed 3, which loops in a buzz, reached its 18 s cap in 15.8 s, and the retry made a 7.0 s line in 5.2 s: 21 s in all, where it took a minute and gave 82 s of buzz before.
- **PC** (ComfyUI, TTS Audio Suite): the node stops at its `max_new_tokens` exactly (a 64-frame cap gave a 2.28 s clip, as 57 frames at 25 a second), and the clip's FLAC header gives its length, which is how a run-on is told there, as the node doesn't count frames. A real loop wasn't caught on the PC, as its seeds aren't the Mac's.

Not known: how often a line runs on in play. Every retry is in the Session's call log (`ranOn` on the try that ran on). Check the cap again when Higgs or its sampling changes: run the bench and see that no good line comes near it.

## Whispers held low on the Mac too (2026-12-07, Mac)

In play (the showcase's tavern Session, Kael's voice designed at 93 Hz), one of four whispered thoughts came out a woman's voice, at 211 Hz, the owner hearing it as Elara's; its first take had run on, and the retry at a new seed was the one that drifted. Bench: that thought and one of Elara's, whispered through the app's own client (`voiceService`, `higgsText`, `maxFrames`) over seeds 1–8, plain and with `<|prosody:pitch_low|>` after the whisper, median pitch by autocorrelation over the voiced frames:

| | finished | pitch |
|---|---|---|
| Kael, whisper | 5 of 8 (3 ran on) | 150–235 Hz, all a woman's register |
| Kael, whisper + `pitch_low` | 6 of 8 (2 ran on) | 78–81 Hz |
| Elara (clip 250 Hz), whisper | 8 of 8 | 222–235 Hz |
| Elara, whisper + `pitch_low` | 8 of 8 | 198–232 Hz |

So the Mac now whispers with `pitch_low` as the PC has since October (`WHISPER` in `server/voice/higgs.ts`, one tag for both). Round 7's twelve thoughts had held on the Mac without it; mlx-audio and Higgs have been upgraded since. Not heard yet by ear, only measured. Also seen: this thought ran on in 5 of 16 takes, more than the cap bench's lines did; the retry at a new seed covers it.

## Audio format (2026-10-02)

Spoken lines and thoughts are saved as **MP3 at 96 kbps** (24 kHz mono, what Higgs speaks); the
voice's reference clip stays WAV, since every line is cloned from it, and lines spoken before stay
WAV and keep playing. A line is about a quarter of its WAV (a 7.7 s line: 360 KB against 90 KB; a
200-line Roleplay ~7 MB instead of ~30 MB). Listened to on Kael's voice and both Elara voices, a
line and a whispered thought each, at 64, 96 and 128 kbps: none could be told from the WAV, so 96
was picked as the margin over 64 for whispers (mostly breath, which MP3 handles worst).

- **Encoder:** libsndfile through soundfile (bundled in its wheel), in 3–4 ms a line; mlx-audio's
  own MP3, FLAC and Ogg go through ffmpeg, which the app otherwise doesn't need. libsndfile takes a
  compression level, not a bitrate: at a constant bitrate 0.4 gives 96 kbps, 0.6 64, 0.25 128.
  Its `.ogg`/`vorbis` in mlx-audio are FLAC inside Ogg, nearly FLAC-sized.
- **Memory and speed:** none to speak of. Browsers decode any format to PCM to play it, and
  encoding takes milliseconds against seconds to speak the line: the saving is disk.
- **Playback:** every browser plays MP3 (checked in Chromium: full length, `canPlayType`
  "probably"), and VS Code's audio preview opens `.mp3` and `.wav` but not FLAC or M4A. Ogg Opus
  would be ~3× smaller again but Safari's support is unconfirmed.

## The voice service's memory (2026-10-01)

The voice service held 36 GB with only Higgs (~10 GB) loaded, and later 46 GB
with nothing loaded. Two causes: MLX keeps each generation's working memory for reuse (now capped
and cleared after every request: 9.1–9.7 GB over a run of long lines), and the models hold
reference cycles, so an unloaded model stayed in memory until Python's cycle collector happened to
run: every idle unload and every switch between VoiceDesign and Higgs left one behind. Unloading
now collects them: designing, speaking and unloading three times over goes 4.6 → 8.8 → 0 GB each
round. Its `/health` reports the memory it holds (`gb`). Reloading Higgs takes 1.9 s warm and 3.2 s
straight after Qwen-Image, so it now unloads after a minute unused instead of ten.
