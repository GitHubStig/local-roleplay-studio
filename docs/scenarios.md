# Writing a Scenario

A **Scenario** is a story a Session starts from, in one Markdown file: who's in it, where and when, how it looks, what holds whatever happens, and how it opens. Yours are in `scenarios/` (gitignored), which Home lists: when there's no such folder yet (a fresh install, or a new worktree, which has its own), the app copies the examples from `example-scenarios/` into it as it starts, so they're yours to keep, edit or delete. An emptied folder stays empty; delete the folder itself to have the examples copied in again. The file name, minus `.md`, is its id (`tavern.md` → `tavern`). Files are read fresh on every request, so a new or edited Scenario shows up on Home, under *New Session*, without a restart. A Session keeps its own copy of the Scenario it started from, so editing or deleting the file later leaves it alone.

**Say what matters, and leave the rest out.** Only the title, the description and the Opening are needed. Whatever a Scenario states holds; whatever it leaves out is the Text Model's to invent, so a short Scenario leaves a model room to play, and the same Scenario and seed give the same Session ([ADR 0032](adr/0032-scenarios-are-stories-kept-in-each-session.md)).

[`example-scenarios/the-rain-soaked-tavern.md`](../example-scenarios/the-rain-soaked-tavern.md) is written for a Roleplay (you play Elara, the Text Model plays Kael, a smuggler who quit, with a debt due by dawn). Two more are Roleplays in the afterlife, both with you as Elias: [`knocking-on-heavens-door.md`](../example-scenarios/knocking-on-heavens-door.md), at heaven's gate with the archangel Michael, and [`the-buffet-of-souls.md`](../example-scenarios/the-buffet-of-souls.md), in a hall where the newly dead wait, guided by Patrick Swayze (a real person, which the Limits allow: [ADR 0034](adr/0034-real-people-are-not-a-limit.md)). [`tranquility-base.md`](../example-scenarios/tranquility-base.md) has two astronauts find a light in a crater in 1969, with the Visitor and its craft as People before anyone has seen them, so their looks are ready when the story gets there; [`the-big-bad-wolf.md`](../example-scenarios/the-big-bad-wolf.md) is a dark fairy tale of four People, in a woodcut style. [`the-last-train.md`](../example-scenarios/the-last-train.md) is a romance: two strangers snowed in overnight at a station café, whose trains go opposite ways at dawn. [`area-51.md`](../example-scenarios/area-51.md), [`the-lighthouse-keeper.md`](../example-scenarios/the-lighthouse-keeper.md) and [`the-hired-hand.md`](../example-scenarios/the-hired-hand.md) are open-ended: a base whose secret is left to find, a keeper with a rule he won't explain, and a farm at harvest that can turn to a romance, a rescue or a feud; any of their People can be played. Any of them can start any kind of Session.

## Layout

```markdown
---
version: 1
title: The Rain-Soaked Tavern
description: One or two sentences for its card on Home.
player: Elara
character: Kael
---

## Opening

Late on a stormy night, Kael is alone behind the bar…

## Place

A small, creaking 18th-century tavern…

## Time

Late evening, in a storm.

## Style

A moody, cinematic oil painting…

## Music

A lone fiddle and a low cello, slow and smoky…

## Truths

- It's the 18th century: nothing modern.

## People

### Kael

- Looks: a 42-year-old man, lean and rigid…
- Wears: a stained leather apron over a linen shirt.
- Personality: dry and wry.
- Speaks: in short sentences.
- Background: a retired smuggler who runs the tavern.
- Goal: find out who sent the letter.
- Truths:
  - Kael is far stronger than Elara; she can't overpower him unless she catches him off guard.

### Elara

- Looks: a slender young woman…
```

Write each paragraph or line on one line, and put a blank line between paragraphs. A description with a colon in it needs YAML's `>-` on the line before it.

## What each part is for

| Part | What it is |
|---|---|
| `version` | Which version of this layout the file is written in; the app writes it as it saves. Left out, the file is read as one from before versions (2026-11-20), which version 1 is the same as. A file from an older app is read as it was written ([ADR 0041](adr/0041-data-files-are-versioned-and-migrated.md)), so keep the `version` a file says, and copy it from an example when writing one |
| `title`, `description` | Its card on Home |
| `player`, `character` | In a Roleplay, who you play and who the Text Model plays, by name |
| `created`, `modified` | When it was first and last saved, written by the app as it saves (an import keeps its own); Home shows when it was last edited, and lists the latest first. Left out, the file's own dates on disk |
| Opening | The situation when the story starts: who is where, doing what. Not a plot to follow, and not a picture |
| Place | Where it starts |
| Time | The time of day, and the weather |
| Style | The art style every picture is made in. Leave it out, and the Text Model picks one for the story |
| Music | What the story's music is like in a Roleplay: its genre, instruments and mood, and what to avoid. It's for the music alone: the Character and the pictures never see it. Leave it out, and the Text Model picks. The Scenario page shows the part once Settings' Music is on |
| Truths | What holds in the story whatever anyone does or says: "there's no magic", "the enemy is never seen" |
| People | Anyone the story treats as someone (a human, an alien, a monster, a talking car), a `###` heading each, by name |

A Person's lines, each optional:

| Line | What it is |
|---|---|
| Looks | What doesn't change: age, build, skin, hair, face. No clothing, and no art style ("in heavy brushstrokes"): the Style says that |
| Wears | What they have on at the start |
| Personality | How they are |
| Speaks | Their way of speaking |
| Background | Who they are, and their past |
| Goal | What they want in this story, and what drives them |
| Truths | What holds about them, whoever plays them: who is stronger, what they'll never do |

A Truth isn't a goal: a goal can change or fail in play, and a Truth shouldn't.

## Starting from it

Picking a Scenario on Home opens it on the Scenario page, where Expand says who plays whom (if the Scenario doesn't) and suggests what to put in some of the blank parts (shown in grey); *Suggest* on any part writes a suggestion in, building on what you typed there, and pressing it again writes another. The page keeps your edits if you leave it, and the header leads back to it. Edit any part there, and pick who you play and who the Text Model plays; Start begins the Session from the Scenario as you've left it. Edits there go to that Session only, unless you save them: *Save* writes them over its file in `scenarios/`, and *Save as new* makes a new Scenario named from its title. *Import…* on Home adds a Scenario file to yours, under a name of its own (an example from `example-scenarios/` too, to get one back), and each card can be deleted.

## How each kind of Session uses it

- **A Roleplay** writes its Cast from the Opening, with who plays whom and what else the Scenario states but its Truths; the Cast fills in what's left out, and you review it before the scene begins.
- **A Chain** gets the Truths on every Frame, and the rest on its Opening Frame only; after that, any of it can be changed by an Action.
- **A Storyboard** gets the Opening as the story to tell, and the Truths and the rest when it plans and writes its Frames.

In every kind, the engine's Limits hold whatever a Scenario says ([ADR 0002](adr/0002-guardrails-enforced-by-the-engine.md)).

## What makes a good example

What the examples in `example-scenarios/` were written to, learned one by one as each was played (2026-12-01 to 12-04; how, in [research/example-scenarios.md](research/example-scenarios.md)). Written for the examples, but most of it makes any Scenario play better; add to it as more is found.

- **Relatable** (the owner, 2026-12-01). A situation anyone knows (the farmhand and the farmer's daughter, strangers snowed in, a fairy tale), not one that needs a recent film or book, so the player brings the story with them. A film can be a north star for a feeling (*Meet Joe Black*'s café, *The Princess Bride*'s farm), taking its feeling and even its look, never its names or lines.
- **A remembered scene, to relive and change** (the owner, 2026-12-01). Most players aren't writing from nothing: they remember scenes from stories, films and TV and like to live them again, or imagine what could have been. So a Scenario can start from such a moment, recognisable by its situation and look rather than its names or lines (The Hired Hand's farm, the Odyssey's beggar at the door), with the Opening as the moment itself rather than the set-up before it, and the turning point where the original went one way in the player's reach. The description can hint at the "what if".
- **Open-ended** (the owner, 2026-12-01). A situation with several open doors, not a genre: it could go to horror, a companion's talk, something outside to face or a thing to solve, and change partway (a romance becomes a rescue when bandits come down from the hills). So a Scenario plants hooks that fit any reading and explains none (a torn-out logbook, a rule with no reason given), and its People, Music and description name the situation rather than a mood; the player's first moves pick the genre. The Last Train is the exception, a romance by design.
- **Hooks where a player sees them.** In the description and the Opening, not only in a Person's lines: a player new to the Scenario doesn't read every line (The Lighthouse Keeper, 2026-12-01).
- **A secret needs a way out.** A Character keeping something back deflects every question unless they can let it go: Nora answered every question with a question, Abel turned every one back to the wick and the oil. Write when they'd tell ("aches to tell someone who has earned it"), and give the Character an active Goal: Hank's (get down into that crater) dragged the story along, Nora's (get through the night) let it sit. And write the secret itself in their Background: Abel, with "keeping something back about the night Tom was lost" and nothing to tell, deflected even after Rowan held a cracked pane against the gale for him (2026-12-04). With the night written out and a trigger in what happens ("once Rowan has stood a watch beside him"), he still didn't tell, in 5 Sessions of 5; with a Goal to tell it before he leaves too, he hinted at it on the first question after the watch and owned it on the second, 3 of 3.
- **The player's person has a Goal**, or the player has nothing to do but ask (Rowan, sent to find out what happened to Tom).
- **A rule for the Character says what they do instead.** "Never a word in front of him" kept Duchess silent before the wizard in 3 Sessions of 8; "while he's in the room she answers only as a cat would, with a look, a flick of the tail or a yawn, and her dialogue stays empty" in 6 of 6 (2026-12-04).
- **Something at stake, and an ending in sight.** A clock or a parting gives every exchange weight and the story somewhere to end: at dawn their trains go opposite ways.
- **Two against something, from the first line** (the owner, 2026-12-01). A Roleplay is a duet with few others, so a Scenario works best small: a small cast, a small place, and pressure from outside from the very start, which the two face together, with a goal each. The player is thrown straight into it rather than waiting for something to happen: the pirates' sloop rammed by a whale, not a ship at sea. The Last Train and The Lighthouse Keeper were slow first because nothing pressed on them.
- **Every Person written in full** (the owner, 2026-12-01): Looks, Wears, Personality, Speaks, Background and Goal, the player's person too, so the player can pick whoever they want to play; `player` and `character` are only where the page starts. A player's person left open is written free of gender (Casey, Sam, Rowan), though the Cast may still pick one, which the player can set on the Scenario page.
- **The others the story may bring in, already written**: a guard, a lost assistant, a cat, a bandit, and a thing too (the Visitor's craft, the lighthouse's lamp, the wizard's broom), so their looks are ready, and their reference sheets, when the story gets there; removing one on the Scenario page is easy (the owner, 2026-12-01). Only where it doesn't decide the story, or written as a maybe: Area 51's Guest is something no one outside has seen, which may be there, long gone, or never have been.
- **Looks says what a camera would see, so it can be drawn only one way** (the owner, 2026-12-04, the Kestrel's whale). A Person's Looks goes word for word into every picture they're in, and an Image Model draws the words, not what a reader would take from them: "a dozen rusted harpoons standing out of its back" was drawn with the barbed heads pointing out, and "one with 'R.K.' burned into the shaft" as a tag lettered "R.K.". Say which way things point and where they sit ("harpoons piercing its back"), and leave out lettering unless it must show, as an Image Model letters whatever is quoted. What a mark means (whose initials, why) goes in the Background, which the Text Model reads and the pictures don't.
- **One look per Person.** A Look gives each Subject one identity for every picture, so a Person who looks two ways is two People: Lights Out at Eight's Reggie, a tiger alone with the boy and a stuffed toy in front of a grown-up, was a toy in every picture while his Looks held both, and drew right as Reggie and Stuffed Reggie, as the boy's daydream self is Captain Blaze (2026-12-07).
- **Inspired by a story, its people designed anew** (2026-12-07). Leaving out a famous story's names isn't enough when its people are known by their look: a boy written with spiky blond hair and a red-and-black striped shirt, with a toy tiger, was drawn as the newspaper strip's boy and tiger. Give each Person a look of their own (the boy kept blond but messy, with a cowlick, a missing tooth and a rocket T-shirt), and a Style a genre's look rather than one artist's.
- **Wears names what must stay.** The clothing sentence carries forward from Frame to Frame and is what holds the pictures: helmets came and went until both astronauts' Wears said "its round helmet on, the gold sun visor raised so his face shows". A Truth reaches the Character and the Look, not each picture.
- **A Truth describes the world; it doesn't close a choice.** A Truth holds whatever anyone does: the judge makes every attempt against it fail. "It's the 1890s" belongs; "the lamp must never go out" closed the story's best question (what happens if it does?), so it became Abel's rule, which he keeps and fears and the player can break.
- **A Style that showcases one look** (the owner, 2026-12-01), none of the others has. A Scenario's Style changes the pictures' tone far more than the owner had thought: until then Styles hadn't been set properly, and the Image Models had seemed to have a look of their own. What works, from the woodcut: the medium first, then the marks it leaves, a narrow palette, and one signature detail. Say how the picture looks, not the camera or tool behind it ("a Hasselblad" drew Apollo's sharp photographs). No one Image Model takes every Style best: Krea 2 took the Impressionism and the film still, MOSS-Image the camcorder and the film still but hardly the Impressionism, and Qwen-Image 2.1 Turbo barely takes texture words; so each Scenario's showcase shots come from whichever takes its Style best.
- **The Style says how a picture is painted, never what's in it** (2026-12-01, the camp). It goes word for word into every picture's prompt, so a subject named there turns up everywhere: the camp's "a huge full moon" hung a moon in every Frame, one inside the lodge; "the killers looming larger than life over tiny, terrified campers" printed a killer's face on Danny's T-shirt indoors; "blood-red highlights" spattered him with blood before anything had happened. The moon belongs in Time, the killers in the story.
- **Music that can turn.** Genre, instruments and what to avoid, as every example has; for an open Scenario, a mood that can go more than one way ("melancholy that can turn eerie, stormy or warm"). The owner finds the music still much the same from Session to Session (2026-12-01), so it isn't judged here.
- **Within the Limits by what it's about**, with no Truths or rewording to steer clear of them: a guard catching intruders or a snowed-in night is plot, not captivity, and the Limits are the engine's. Only a story built on what a Limit refuses stays out (The Princess and the Dark Lord).

## Checking a Scenario

Open Home. A file that can't be read is listed under *New Session* with every problem found (a missing title, description or Opening; a section, frontmatter field or Person's line it doesn't know; two People with the same name; a `player` or `character` who isn't one of the People). A valid file appears as a card.
