# Trailer music bench

The music for the trailer ([showcase-plans.md](../../showcase-plans.md)), from its Music switch to the end. The piece it uses was made here with ACE Music V1 Flash on 2026-12-15 to 17, [below](#the-piece); the rounds before it, with ACE-Step 1.5, are [at the end](#ace-step-15-2026-12-07).

## The piece

A piano over violins and double bass ([trailer-piece.flac](../../../trailer/assets/music/trailer-piece.flac), 56 s, at full quality): it starts as the stories do, stops as a clip is made, gathers speed through the clips, opens onto long notes as the couples come in, with a faint choir, and ends on one note as the last couple does. In the trailer it follows the tavern's own Cue, 81.5 s in all. Everything that makes it is in `piece/`, and run again on the Mac it comes out the same, sample for sample (2026-12-17):

    uv run arrange.py piece/tune.json piece/climb.abc     # the score, from its chords
    uv run perform.py piece/takes.json                    # Flash plays the climb and the ending: 45 s, 9.2 GB
    uv run join.py piece/join.json piece/out/whole.flac ../../../trailer/assets/music/trailer-piece.flac   # fitted to the cut: with the Cue, and alone

- **The notes are ours, the playing is Flash's.** The score is one figure rolling up through chords; `ending.abc` is the climb's last four bars and the long notes, at another octave. Flash's scores hold one melody line, chord names and section names, so the instruments and the swells come from the words (`takes.json`), and the loudness from `join.py`.
- **It's two recordings**, as no one take had both the climb and the ending liked. They cross where both play the same bar. Where they played different bars for half a second, the owner heard "2 different melody interleaving".
- **To fit it to a changed cut**, change `cut` in `piece/join.json`, and `notes` if the last four cuts move, as the last four notes are put on them. The clips here are a bar (3 s) shorter than the score, so a bar is left out of the climb, `leave_out`.
- **The trailer plays two files**, the Cue and the piece, both in git (`trailer/assets/music/`, the rest of `assets/` isn't; the owner's OK for the Cue, which is the tavern Session's first), and crossfades them itself (`trailer/src/TrailerMusic.tsx`), with the times and levels `join.py` has. So a machine where Flash can't make the same music again (one seed is another take on the PC) still has the trailer's.
- The bars' times in `join.json` were heard by SheetSage2 (Flash's makers' pick for turning a recording into a score), run outside the repo.
- `perform.py` is held to mlx-audio 0.6.11, which made it.

## How it was found (2026-12-15 to 17, Mac)

Each round was heard under the trailer: a page that plays a take and the cut in step, from any point. The verdicts are the owner's.

| Round | What | Verdict |
|---|---|---|
| First Step, as a score | A private test, its takes never to be used: the reference itself turned into a score and played by Flash, to see whether the tune or the player was the trouble | The tune came through. "let's give ace music a chance to do this" |
| Flash's own | Eight takes over the whole length, from a brief of a slow rise | Four "decent", "a little moody", "they all handle the end well". Most plans peaked in the middle and went back to a quiet piano |
| Three pieces | One each for the screens, the stills and the clips | Put on hold before it was heard whole; the last shape came back to it |
| Bandoneon, lyre, lute, hand drum | The owner's picks | "no to all the instruments". Left to plan, Flash made them a guitar and an accordion |
| Timed | The sections' times given in words, in the score, and in both | The score's were kept, the words' weren't. "still not the tunes" |
| Organ, and a tune of ours | A figure that lands on a chord it didn't come from | The music changing with the stills, and the hush after, were liked: "i'd like the music to pick up like exactly as it went almost silent" |
| The tavern's Cue first | Then the track from the stills | The switch to the organ "way too sharp", then "still jarring" from a fiddle; right once it was the app's own crossfade, a second before the cut |
| Strings; ten endings | Bells, celesta, music box, harp, glass, then lower | "it just doesn't feel right", for all of them |
| Seven palettes | The same notes on piano, synths, piano and synths, guitar, marimba, woodwinds, voices | Synths and marimba no; the felt piano "a good blend"; the small choir liked, not its melody |
| Piano and choir | The choir behind, holding chords, over three melodies | Only the choir's last "ooh" liked, with no melody |
| Gathering speed | From one note a beat | "too slowly", and the piano alone "doesn't seem enough" |
| Violins and bass, a deeper piano, faster | The score written at twice the tempo | `bass-s2` "alright", but "note-y" at 9 notes a second after 55 s |
| The choir on its own | A layer laid under a new ending | "sounds nothing like the choir we ditched" |
| The ending made whole | The choir and the piano played together, twelve takes | `like-held-s3` "is good": the ending used |

## What was learnt

- **A score is followed closely; words aren't.** Which section starts when, how many notes there are and when it's silent all come out as written. Times in the words did nothing.
- **Put your own words in the plan.** From a brief, Flash plans its own: "film score" became crashing cymbals, and an organ was dropped from seven of eight. With its description replaced (its own program's `--plan-caption`), the instruments asked for were mostly the ones heard. But the best shape of the first round was one it planned itself.
- **It doesn't play loud and soft as told.** Takes came out nearly level, so `join.py` draws the rise by loudness, which took the owner's "wow" from a few dB to over 20.
- **It plays nothing quicker than sixteenths at the score's tempo.** Thirty-seconds at 80 bpm came out as about 5 notes a second; the same notes written at 160 bpm, as 9 or 10.
- **A choir is made with the music, not laid on it.** Alone, it has none of the room or the swell it has with a piano, and asked to be distant it came out nearer an organ.
- **Dropping a whole palette beat adjusting it.** Strings, horns, organ and bells were tuned for a day; one round of seven quite different ones settled it.
- **Ninety seconds rendered at once is fine**: 35 to 50 s and 9.2 GB.

## Measuring a take

`uv run curve.py <files>` gives loudness every 3 s and `uv run busy.py <files>` note onsets a second in each 9 s, which show a piece's shape, not whether it's liked; [loops.py](../music-models/loops.py) finds a stuck loop. `clips/` keeps the ones the owner liked, as AAC: the measures read them a little differently from the FLAC (busyness within about 1 note a second).

## ACE-Step 1.5 (2026-12-07)

Made with ACE-Step 1.5, which ACE Music V1 Flash replaced in the app on 2026-12-15 ([ADR 0047](../../adr/0047-the-music-model-plans-for-itself.md)). Each round's script went with it: they're in `52a13c1`, the last commit with ACE-Step.

One piece for the trailer's acts 2 and 3, made with the app's own music client (`comfyuiMusicGenerator`, ACE-Step 1.5 XL turbo with the 4B planner) on the PC's ComfyUI, 90 s, two captions and three seeds a round, each take about 23 s. Each caption is written as a course, stage by stage, with section tags following it, as the Cues the owner liked were ([research/music-models.md](../../research/music-models.md#prompting-ace-step)). Judged by the owner's ear.

| Round | What | Verdict |
|---|---|---|
| `tavern.ts` | Opens on the tavern's lone fiddle, cello and squeezebox (`tavern-d`'s opening), then grows into an orchestra (`tense-d`'s way of building), A minor, 100 bpm, so the in-app Cue would hand over to it | Heard; not wanted: the trailer's music isn't to be based on the tavern |
| `organ.ts` | After an organ-led space-film cue the owner named: a pipe organ repeating a ticking figure, layers stacking, drums and brass (a), or a choir (b); A minor, 120 bpm | None liked. The owner liked that cue's build-up, not its organ: "grander and grander but not forceful" |
| `grand.ts` | One quiet instrument (piano a, cello b) widening in waves: strings, a horn, soft timpani, a background choir; no pounding drums or stabs; D major, 80 bpm | `grand-a-s1` maybe; `grand-b-s3` not; "kinda gentle… not hearing like a slow rise throughout the music, it's just mostly slow all the way" |
| `rise.ts` | The same, at 110 bpm, opening in long sparse notes, the rhythm filling in (a pulse, running strings, the whole orchestra in quick flowing lines), "unhurried" taken out | `rise-b-s2` "kinda decent", `rise-b-s3` too |

- **A rise needs momentum, not only loudness.** At 80 bpm with "unhurried", the grand takes got louder but stayed slow; busyness rose only in their second half (`grand-a-s1`: about 0.5 notes a second for 36 s, then 6–8). With the rhythm told to fill in, `rise-b-s3` grew from almost none to 8–9 notes a second and from −38 to −10 dB, steadily, to its peak at 72–75 s; `rise-b-s2` was busy from about 18 s (5–9 notes a second), and loud from 24 s.
- **Four takes of six in each later round didn't build**: full within 12–18 s and level for a minute, or peaking early and sinking. So render several seeds and measure their shape before anyone listens.
- **The near-silent break before a last swell** came through only once (`grand-b-s3`, the one not liked); the edit can make it instead, by dipping the music under the end card.
