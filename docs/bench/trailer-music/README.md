# Trailer music bench

Its scripts ran ACE-Step 1.5 through the app's own code, which ACE Music V1 Flash replaced on 2026-12-15 ([music-models-plans.md](../../music-models-plans.md)): to run them again, check out `52a13c1`, the last commit with ACE-Step.

One piece for the trailer's acts 2 and 3 ([showcase-plans.md](../../showcase-plans.md), stage 8), made with the app's own music client (`comfyuiMusicGenerator`, ACE-Step 1.5 XL turbo with the 4B planner) on the PC's ComfyUI, 90 s, two captions and three seeds a round, each take about 23 s. Each caption is written as a course, stage by stage, with section tags following it, as the Cues the owner liked were ([research/music-models.md](../../research/music-models.md#prompting-it)). Settled only once it's heard under the rough cut. All on 2026-12-07, judged by the owner's ear; the shapes measured with `curve.py` (loudness every 3 s) and `busy.py` (note onsets a second in each 9 s), which show a piece's shape, not whether it's liked.

Run a round with `deno run -A --config ../../../deno.json <round>.ts` (it writes to `out/`, not kept), measure with `uv run curve.py out/*.flac` and `uv run busy.py out/*.flac`. The clips kept are the ones the owner liked, as AAC: the measures read them a little differently from the FLAC (busyness within about 1 note a second).

| Round | What | Verdict |
|---|---|---|
| `tavern.ts` | Opens on the tavern's lone fiddle, cello and squeezebox (`tavern-d`'s opening), then grows into an orchestra (`tense-d`'s way of building), A minor, 100 bpm, so the in-app Cue would hand over to it | Heard; not wanted: the trailer's music isn't to be based on the tavern |
| `organ.ts` | After an organ-led space-film cue the owner named: a pipe organ repeating a ticking figure, layers stacking, drums and brass (a), or a choir (b); A minor, 120 bpm | None liked. The owner liked that cue's build-up, not its organ: "grander and grander but not forceful" |
| `grand.ts` | One quiet instrument (piano a, cello b) widening in waves: strings, a horn, soft timpani, a background choir; no pounding drums or stabs; D major, 80 bpm | `grand-a-s1` maybe; `grand-b-s3` not; "kinda gentle… not hearing like a slow rise throughout the music, it's just mostly slow all the way" |
| `rise.ts` | The same, at 110 bpm, opening in long sparse notes, the rhythm filling in (a pulse, running strings, the whole orchestra in quick flowing lines), "unhurried" taken out | `rise-b-s2` "kinda decent", `rise-b-s3` too |

- **A rise needs momentum, not only loudness.** At 80 bpm with "unhurried", the grand takes got louder but stayed slow; busyness rose only in their second half (`grand-a-s1`: about 0.5 notes a second for 36 s, then 6–8). With the rhythm told to fill in, `rise-b-s3` grew from almost none to 8–9 notes a second and from −38 to −10 dB, steadily, to its peak at 72–75 s; `rise-b-s2` was busy from about 18 s (5–9 notes a second), and loud from 24 s.
- **Four takes of six in each later round didn't build**: full within 12–18 s and level for a minute, or peaking early and sinking. So render several seeds and measure their shape before anyone listens.
- **The near-silent break before a last swell** came through only once (`grand-b-s3`, the one not liked); the edit can make it instead, by dipping the music under the end card.
