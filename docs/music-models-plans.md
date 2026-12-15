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
3. **The licence.** The "ACE Music" link to acemusic.ai, on the Music tab and in the README, as the ACE Music v1 Flash Community License asks.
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

- **The Mac.** Whether the int8 checkpoint runs on the Mac's ComfyUI (MPS), or the Mac makes music through mlx-audio as a second backend. The Mac's session is setting up mlx-audio now. Until one works, the Mac has no music.
