# ACE Music V1 Flash in place of ACE-Step 1.5

A plan in stages (2026-12-15, the PC), for picking up from this file. When it's done, its pieces move into [design/music.md](design/music.md), an ADR, CONTEXT.md and `docs/research/`, and this file is deleted.

## Why

The owner listened to ACE Music V1 Flash on the music bench's five cases (2026-12-15, the PC). They were "quite impressed", and liked its choir and its song better than ACE-Step 1.5's, though the tavern lost its fiddle. ACE-Step 1.5's music never satisfied them, and every Session sounds much the same ([open-threads.md](open-threads.md), Music).

Flash plans for itself: its language model turns a plain description into a caption, tempo, key, metre and score. Its own plan did as well as ours or better. Fed our plan, which was tuned for ACE-Step, it looped a beat on two of the five cases. ACE-Step 1.5 can't do the same. In ComfyUI its 4B model only writes audio codes from the caption, tempo and key it's given (`comfy/text_encoders/ace15.py`), which is why the cue writer grew its shapes, danger wording, key list and choir lines.

So ACE-Step 1.5 goes, with everything built only for it. The cue writer writes a **brief**: what you'd tell a composer, in plain words, naming no model. The music model turns it into music. Tuning a cue prompt for each model takes music expertise the owner doesn't have, and doesn't scale.

## The shape

- **A Cue's values are the story's.**
  - The cue writer writes `mood`, `energy`, `density`, `tempo` (as a word), `instruments`, `vocals` and the `brief`, from the director's reading, the Score and the player's taste.
  - Gone: `shape`, `key`, `caption` and `lyrics`.
- **`MusicGenerator` takes the brief, whether there are voices, and the length.** It returns the track, with the tempo and key the model chose (read from Flash's plan) and the track's real length.
  - Flash's duration is a cap: it ran 54.6–60.0 s for 60 asked.
  - The plan Flash wrote is kept with the track, for the Music tab and for a retake.
- **A model per folder** (`server/music/<model>/`). A second model, or Flash on the Mac through mlx-audio (0.6.11 runs it), is a folder of its own. There's no picker until there's a second model.

## Where it stands (2026-12-15)

- **Stage 1 is done** (`b50a11c`).
- **Stage 2 is written on the PC, and its tests and `deno task check` pass, but it hasn't run through the app.** It goes on on the Mac, as the cue prompts were tuned with Gemma 4 26B there and its Sessions test the migration. The PC serves Flash: its ComfyUI at `http://192.168.50.85:8188` (Comfy Desktop, `--listen 0.0.0.0`, the checkpoint installed), which the Mac's Settings list as a ComfyUI that music goes to.
- **What's written:**
  - **The model:** `server/music/aceMusicFlash.ts`, plus `server/music/comfyui/` with Flash's workflow, in place of ACE-Step's. `MusicGenerator` takes the brief and returns the track's real length, tempo, key and plan.
  - **The cue writer:** `cue.md` and `cue-steer.md` are rewritten for the brief; the danger prompts are gone.
  - **The Score:** its tempo range and avoid list are gone.
  - **The data:** session v8, with its test.
  - **The Music tab:** it shows the brief, and what Flash made of it.
  - **The licence:** an "ACE Music" link in Settings, Music, and in the README. It was beside the Roleplay's music player too; the owner took it out of there (2026-12-15), knowing the licence asks for it on the screen where music is made or played.
  - **Settings:** the music check looks for Flash's checkpoint.
  - **The old benches:** the music-cues and trailer-music benches point at `52a13c1` to run ACE-Step again.
- **Checked on the PC, with Gemma 4 12B:** the cue call sent straight to Ollama over seeds 1–8 (a script in the PC's scratchpad, not kept). Every reply ended, with no trailing whitespace, but most briefs told a change from the music before ("a sudden shift from the shanty"), which Flash never hears. A paragraph saying to describe the music itself was added to `cue.md`; it's not checked yet.
- **The Mac makes music itself too** (2026-12-15, the Mac; the owner asked for both first): `server/music/mlx-audio/` runs `python/music/make.py` once per track, behind the same `MusicGenerator`. Settings' "Music on" offers this machine wherever the voice service runs, and music goes where pictures go until one is chosen.
  - Checked through the app with a five-Frame tavern replay in a throwaway data folder, on Gemma 4 26B: two tracks on the Mac (45–46 s), then a new take on the PC (49 s). The Music tab, the "ACE Music" link and Settings were looked at; the tests and `deno task check` pass. Cancelling a track ends the script and leaves no file.
  - A Reply waits for a track being made on the Mac: 55 s once, against 7–8 s for the others.
  - Still to judge: Flash's plans came out faster and busier than the briefs asked ([bench](bench/music-models/README.md#ace-music-v1-flash-2026-12-15-mac)), and one of the two briefs still told a change from the music before.
- **Next, on the Mac:**
  1. Send the cue call over seeds 1–8 on Gemma 4 26B, and check that the briefs describe the music, not a change.
  2. Copy `sessions/` before running the migration, then open a few Roleplays with music: their Score, their Cues and their tracks playing.
  3. Run a music replay through the app (`deno task replay server/replay/replays/music-tavern-lost-daughter.yaml`, with Music on), and listen to its tracks.
  4. Look at the Music tab and the bar with `deno task shot`.

## Stages

1. **Record the Flash bench.**
   - Commit `docs/bench/music-models/ace.py` (FLASH, PLAN), its results and the clips. Seven of the ten are converted so far.
   - Add the owner's listening notes to [research/music-models.md](research/music-models.md) and the bench README.
   - Update the open thread.
2. **Flash in, ACE-Step out.**
   - `server/music/comfyui/`: Flash's workflow (from the bench's, on its own plan) in place of ACE-Step's, with `modelFiles` for its checkpoint.
   - What the model gets: the brief as its caption, and `[Instrumental]` for a Cue without voices; a choir is said in the brief.
   - What comes back: the plan's tempo and key, read for the track.
   - The cue writer's prompt (`cue.md`, `cue-request.md`) rewritten to write the brief. Deleted: the shapes, the `cue-danger-*` prompts, `CUE_KEYS`, `CUE_SHAPES`, `bpmOf`, and the voices and lines helpers.
   - The Score drops its avoid list and tempo range (`score.md`, its schema). The palette stays, as words for the brief. The Music tab's flag for an instrument outside it goes.
   - The hindsight pass and steers follow.
   - A session migration:
     - an old Cue's caption becomes its brief, and its shape, key and lyrics go;
     - its track stays playable;
     - the Score's avoid list and tempo range go.
   - Check it in play: a replay through the app, listened to.
3. **The licence. Done** (2026-12-15): the "ACE Music" link to acemusic.ai, in Settings and the README.
4. **The docs.**
   - An ADR replacing [ADR 0035](adr/0035-music-from-ace-step-through-comfyui.md); [design/music.md](design/music.md).
   - [models.md](models.md), [setup.md](setup.md) and the ComfyUI upgrade guide's smoke check (its music model and download).
   - A showcase line for ACE-Step's going, and CONTEXT.md if "brief" becomes a term.
   - Delete this file.
5. **ACE-Step's files.** The owner deletes ACE-Step 1.5's models on each machine, once Flash works there. Their downloads aren't the agent's to delete.

## Decided (the owner, 2026-12-15)

- ACE-Step 1.5 goes, and everything made only for it.
- Flash plans for itself; the app doesn't tune a plan for it.
- The avoid list goes.

## Open

- **Quiet briefs.** Flash plans slow, sparse briefs fast and busy, though the owner found the tracks fine. Plainer briefs helped (`cue.md`, [bench](bench/music-cues/README.md#briefs-for-ace-music-v1-flash-and-plainer-ones-2026-12-15-mac)). A number of beats a minute steers the tempo, words don't, but however it was given the tracks repeated more and were no calmer, so the app leaves the tempo to Flash ([bench](bench/music-models/README.md#the-tempo-set-first-as-flashs-own-program-does-2026-12-15)).
