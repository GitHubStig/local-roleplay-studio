---
status: accepted
---

# The music model plans for itself, from a plain brief

A Roleplay's music was made by ACE-Step 1.5 through ComfyUI ([ADR 0035](0035-music-from-ace-step-through-comfyui.md)). It needed everything worked out for it: a caption in its own style, a key, a tempo and section tags. So the cue writer had grown four captions the owner liked to adapt, a fixed one for danger, a key list, a tempo mapping and lines for a choir to sing, and every Session still sounded much the same. ACE Music V1 Flash came out with a language model that turns a plain description into a plan of its own (a caption, tempo, key and metre), then a score, then the music. Benched on both machines (2026-12-15, [bench](../bench/music-models/README.md#ace-music-v1-flash-2026-12-15-windows-pc)), the owner was "quite impressed". Decided with them:

- **ACE Music V1 Flash makes the music, and ACE-Step 1.5 goes**, with everything built only for it. There's no music model to pick in Settings until there's a second worth having.
- **The cue writer writes a brief, and Flash plans the rest.** A Cue's brief is what you'd tell a composer: the feeling, the instruments and how the piece moves, with no tempo, key or length. Tuning a prompt for each music model takes music expertise the owner doesn't have, and doesn't scale. The Track records what Flash chose: its tempo, key, real length and own caption.
- **The brief is plain**: what plays and how, with no images. Flash hears the drama in "strikes like ice", not the quiet, so two thirds of the calm or restrained briefs were planned as intense; told to write plainly, under half are ([bench](../bench/music-cues/README.md#briefs-for-ace-music-v1-flash-and-plainer-ones-2026-12-15-mac)).
- **It runs on the Mac itself, through mlx-audio, or on a ComfyUI**, about as fast on either: 33–40 s for a minute of music on the Mac, 38–45 s on the PC. "Music on" in Settings picks, or else it goes where pictures go.
- **Both treat a brief alike.** `python/music/make.py` calls mlx-audio's parts itself, rather than its `generate`, to do each step as ComfyUI's nodes do, which is as Flash's own program does: the whole Track rendered at once, the plan written on from the length asked for, the same loudness with no peak cut flat. One seed still gives another piece on each.
- **The player keeps the loop**: a Track crossfades from its end into its start for 3 s. Flash's Tracks are finished pieces that end, but ending, resting and playing again was "very jarring" (the owner).

- **No steering a Cue** by the player's own words ("more piano, darker"). Flash rewrites whatever it's told, "slower" had done nothing with ACE-Step, and whether a steer got through Flash wasn't known when the owner took it out to simplify (2026-12-15). New take makes another, and the Music taste says what the player likes, for every Cue.

## Considered Options

- **Our own plan for Flash**, its tempo and key given. Built from ACE-Step's captions, it looped a beat on two of five cases, and Flash's own plan did as well or better.
- **Only the tempo given**, as a slow Cue is often planned fast. A number steers it and words don't, but however it was given more Tracks got stuck repeating, and the music was no calmer: slow isn't calm.
- **A brief that doesn't say the music loops**, to stop the stuck ones. No fewer over 30 moments each way; one Track in 60 was stuck.
- **Music on the Mac's own ComfyUI.** Not tried: mlx-audio needs no ComfyUI running, and loads in 2 to 4 s.
- **A service, as for voices.** With so little to load, a script run once per Track frees its memory when it's done, and cancelling one ends it.
- **Keeping ACE-Step beside it.** It's quicker on the PC (19–21 s a minute) and keeps to the key and length asked, but needs all of the above kept for it.

## Consequences

- **Steps written for ACE-Step went**: the Score's range of tempo and avoid list, and each Cue's shape, key, caption and lyrics. Session version 8 turns an older Cue's caption into its brief, and older Tracks play on.
- **The length is a cap**: Tracks run 50–60 s of the 60 asked.
- **A Reply still waits for a Track on the Text Model's machine**, for under a minute rather than up to 3.5. The Text Model is unloaded first: Gemma 4 26B was seen at 37 GB, so with Flash's 9 it wouldn't fit in 48.
- **`make.py` leans on mlx-audio's insides**, which an upgrade may change; `docs/bench/music-models/parity.py` checks it ([upgrade guide](../mlx-audio-upgrade.md)).
- **Its licence**, the ACE Music v1 Flash Community License, asks for an "ACE Music" link to acemusic.ai on the screen where music is made or played, and on the project's page. It's in Settings and the README. The owner took it off the Roleplay's bar (2026-12-15), knowing this.
