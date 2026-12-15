# Music in play: what's left

What playing with music has shown, and what was planned and not built, kept for when music is worked on again (2026-11-22). How music works now is in [design/music.md](../design/music.md); the models in [music-models.md](music-models.md), the Music Director in [music-director.md](music-director.md). The short list is in [open-threads.md](../open-threads.md). What was learnt of ACE Music V1 Flash on 2026-12-15 is in [ADR 0047](../adr/0047-the-music-model-plans-for-itself.md), with the evidence in the benches of [the models](../bench/music-models/README.md) and [the briefs](../bench/music-cues/README.md#briefs-for-ace-music-v1-flash-and-plainer-ones-2026-12-15-mac).

## How well the music fits

**It'll do.** With Flash, the owner scored a 100-Frame Roleplay again and listened: "it's not the best but it'll do" (2026-12-15). With ACE-Step 1.5 a whole story had been "sort of passable" (2026-11-09). So the fit isn't an open thread; what follows is where to start if it's taken up again.

What bears on it with Flash:

- **Flash has the last word.** It rewrites the brief into a plan of its own, so the Score's instruments and a Cue's tempo are requests. A tavern's fiddle and squeezebox came out as cello and guitar, and a slow brief at up to 158 beats a minute.
- **Slow isn't calm.** The beat can be set, and the music stays as busy; what calms it, partly, is a brief in plain words.
- **Awe may want images.** Plainer briefs did better in two moments of four, but Heaven's door was better with "a feeling of vast, golden light". Heaven never came out as awe with ACE-Step either.
- **A Track is a piece with an ending**, crossfaded into its start. The owner likes it so, and a rest between was "very jarring".
- **Now and then a Track is stuck**, one of 60. New take makes another; the app could find them itself, as the bench's [loops.py](../bench/music-models/README.md#screening-tracks-for-loops-2026-12-15) does.
- **There's no steering a Cue any more** (2026-12-15): a box for "more piano, darker" went, to simplify. What the player likes goes in the Music taste.
- **The Music taste works**, best set before the Score is written: then 55 of 60 of Flash's plans kept it. Added later, a genre the Score isn't in doesn't get through until the Score is written again ([bench](../bench/music-cues/README.md#does-the-music-taste-reach-the-music-2026-12-15-mac)).

Where to start, in this order:

1. **Play a whole story with its pictures, and list the Frames where the music fits worst**, hearing each Cue after the one before with its scene on screen. For each, the Music tab shows where it went wrong: the Director (the music changing in the wrong place), the cue writer (the right moment, the wrong brief) or Flash (the right brief, the wrong music: "What ACE Music V1 Flash made of it").
2. **Rework the Score's prompt**, as every Cue's brief is built from it. A harbour tavern's Score has had harpsichord, viola and a hammered dulcimer, where the owner liked fiddle, cello and squeezebox. It hasn't been changed for this since the bench.

Not heard yet:

- **A choir under a spoken line.** If it's a problem: lower the music further under a line when the Cue has voices, or have the cue writer avoid them while lines are spoken.
- **How strongly danger comes in** after a quiet Cue, where ACE-Step's fixed thriller score was "too strong or actiony".
- **The app itself on the PC**: the player, and the music job in a browser on Windows. Only its ComfyUI has been used, from the Mac.

## End credits song

The owner's idea (2026-11-06): a song for the end of a story, the way a film ends, usually with vocals. A Roleplay lasts until deleted, but its story can end: the Persona or the Character dies, or the player wraps it up. The player can **trigger the song** (a button, pressed at any point and again later; it ends nothing), and the page plays it. Only the song: no credits roll with names or pictures, and nothing shown in time with its lines (corrected by the owner, 2026-11-08). With the story in hand, the Text Model writes the lyrics (checked against the Limits like any text), in the Score's identity.

**What the song is about** (the owner, 2026-11-08): mostly the ending, not the whole story. A Roleplay's start and middle are often the player trying all sorts of things, inconsistent and not meant to add up; when a player wraps a story up, it's the ending they've built towards that matters. So the lyrics draw on the last stretch (where Score the Roleplay's last chunk begins, or the last few turns of its course); earlier parts at most as a passing memory. How far back to reach may be the player's to set when triggering it ("from Frame 40"), as it differs by player.

Suggestions from the plan, not asked for by the owner, to raise when this is built: the Director noticing an ending (a decision of its own) and offering the song, rather than playing it, as a death can be undone two Messages later; and the lyrics working in a few of the lines that mattered, which each transition's note already quotes.

Whether the song has vocals is a choice of its own, as nothing is spoken over it. The bench's song was "decent, believable" on ACE-Step, and "fine as well" on Flash, whose voice they thought better. Flash makes a 150 s song in about 73 s on the Mac and 72 s on the PC, and it holds up Replies on one machine as a Cue's track does.

## Music for Storyboards

Worth keeping (the owner, 2026-11-09). A Chain has no story to follow, but a Storyboard has a start and an end set before it's made, unlike a Roleplay. The owner's first idea of a Storyboard (2026-11-22) is something like a 30-second ad or a music video, so its music may not be Cues at all: for one under 30 or 60 seconds, a single continuous tune or song over the whole of it, or Cues so short they're really one piece. Which it is is open.

The prompts and code sit in the Roleplay's part for now (`server/roleplay/music/`, `server/prompts/roleplay/music/`): what doesn't read a Roleplay (the cue writer, the Behaviour prompts, the Cue types) moves to a shared `music/` part when this is built.
