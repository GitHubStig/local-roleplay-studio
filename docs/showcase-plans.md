# Showcase plans

How the app gets shown to people who haven't run it: screenshots in the README, a trailer on YouTube (and on Reddit, later, if the owner is happy with it), and the showcase page that [showcase/README.md](showcase/README.md) collects material for. A plan in stages, updated as it goes, so a new session can pick it up from here. Settled with the owner on 2026-11-30, on the Mac.

## Where it stands

- **Stage 0, the icon: done** (2026-11-30, `1a83539`). A man and a woman by a campfire on a computer's screen, between stage curtains; light at dusk, dark at night (`web/public/icon-*.svg`, `apple-touch-icon.png`). Every round and what was decided after each: [retrospectives/app-icon/](retrospectives/app-icon/index.html).
- **Stage 1, the scenarios: done** (2026-12-01 to 12-04, the Mac): sixteen examples, each drafted to what makes a good example ([scenarios.md](scenarios.md#what-makes-a-good-example)), played from every side, rendered and rated; the ratings, the list and the record in [research/example-scenarios.md](research/example-scenarios.md).

## The idea

The owner's, 2026-11-30. Don't overwhelm the viewer with every feature: build up to them, steering their train of thought, from one blinking caret to the whole app. A trailer that's a video of videos, as a Marvel film's opening pans out over montages of its heroes, here the app's features and its many stories (a story is limited only by imagination). It starts in silence: a very close, slightly tilted shot of the caret on Home, everything around it out of focus, someone thinking what to write, then typing a short Brief (with typing sounds) and pressing Enter. Music comes in later and grows grander as more is shown. The app's name only at the end, as a film studio's logo comes at the end of a trailer. The app shown is the real one, but only as much of it as each moment needs, sped up: the screens will change, and the trailer can be made again.

## What's settled

- **Order.** The icon, then the scenarios and the Sessions made from them, then the README's screenshots (the first use of the capture scripts, and something to show early), then the trailer, then the showcase page. The screenshots and the trailer share the Sessions and the capture scripts.
- **The real app, captured and composed in code.** No mock-up of the app: scripted Playwright runs drive the running app and record each beat, and a [Remotion](https://www.remotion.dev) project composes them (the camera's moves, tilt, focus blur, speed, text and sound) and renders the video. When the screens change, capture again and render again. Remotion is free for one person or a team of up to three; its licence changes at 5.0, so check it then. The alternatives weighed: Motion Canvas and Revideo (canvas-based, weaker at a tilted, blurred screen), HyperFrames (plain HTML, newer), and editing by hand in DaVinci Resolve (iMovie can't tilt or blur a screen).
- **The Image Models by short names** (the owner, 2026-12-04): **Krea 2** for `krea-2-lora` (Krea 2 Turbo with Quiho's refusal-reduction LoRA, which only reduces refusals, so the look is Krea 2's), **Qwen-Image 2.1 Turbo** (or "Qwen-Image Turbo"; not plain "Qwen-Image 2.1", the app's base model, whose pictures look different) and **MOSS-Image**; Krea 2 first wherever several are shown.
- **Clean, not literal.** A beat shows only what makes its point: the spinner and "Expanding…" without the sentence after it, a crop of a Reply rather than the whole page.
- **Where it goes.** The README and YouTube, both 16:9. The README shows a still from the trailer with a play button, linked to YouTube, and screenshots below it; GitHub can't embed a YouTube player. Reddit later, if ever.
- **Length by feel.** About 95–115 s to start, beat by beat (below); the owner watches each act as it's built and judges it.
- **The tavern is the main story**, from a short Brief typed on Home and Expanded; the other Scenarios are for the montage.
- **Music from the app's own music model**: one long piece that builds (a Roleplay's Cues won't), its prompt made from clips the owner liked before. A licensed track only if that can't build like a trailer needs.
- **Keep a record as it goes**, for the showcase and a retrospective later: the decisions, what was tried and dropped, and the pictures of it, as the icon's retrospective does.
- **What makes a good example Scenario** (relatable, open-ended, every Person written in full, a Style that showcases one look, and the rest learned as each was played) is in [scenarios.md](scenarios.md#what-makes-a-good-example).
- **Within the Limits**, as the app is by default: no Scenario or picture the Limits would refuse, romance included (feelings, nothing explicit).
- **Left out**: Undo, Restart and Clone (too detailed). 3D figures only as a quick turn, and only if a Frame gives a good one.
- **The Marvel opening is a feeling**, not something to copy: a montage of heroes from different films, here different stories and features, building to the name at the end.
- **The montage is mostly clips** (the owner, 2026-12-04): 5 s clips made in the app with MiniMax H3, which has given the owner the best results, from the Scenarios' rendered Frames, for some shots if not all; the stills are their sources. So a montage Frame is picked for the motion it can start (a capsule's lid sliding open, a swing of an axe), not only for how it looks still, and the trailer is to spark what a viewer could play, not only show the examples.

## Stages

### 1. Scenarios

Example Scenarios in `example-scenarios/`, public, so the trailer's stories can be shown and anyone can play them, each in an art style the others don't have, so the montage shows range. Its own plan, as it takes days, one by one: [research/example-scenarios.md](research/example-scenarios.md).

### 2. Showcase Sessions

Made through the app from those Scenarios, kept out of the repo like any Session. Their pictures and clips go public in the README and the trailer, which is the owner's OK for what's shown, picture by picture as it's picked. **Heavy GPU work: ask before each batch.** Some of it runs on one machine only: voices, mflux and LiTo on the Mac; the Queue across two machines needs both.

The tavern Session needs, in the order the trailer shows them: a Brief Expanded into 2–3 People; the opening Reply pictured with Krea 2 (the owner's first pick since, for its variety, 2026-12-04); a few Messages and a Suggest; a line's Thoughts and voice; Render All with Qwen-Image 2.1 Turbo, then MOSS-Image, for Compare's three columns of 5–6 Frames in that order, Krea 2's first (MOSS-Image is on ComfyUI only, which gives the Queue across two machines a reason); Looks and Cast with reference sheets for two people, and a Frame whose faces come from the sheet; an edit with a mask (a tankard or a hand) on Qwen-Image 2.1 Edit; an Upscale; a SHARP scene; each of the four kinds of clip from one Frame; a Score with a few Cues.

**The tavern's story, decided** (the owner, 2026-12-04): played from the new tavern Scenario ([the-rain-soaked-tavern.md](../example-scenarios/the-rain-soaked-tavern.md)), the player as Elara; the opening beat's Brief is typed and Expanded on its own, as a shot of the feature, not the story's start. Played by Claude through the app, from a beat sheet, each Message written as a real player would type it into a story they're into (short, first person, plain, a little playful; one move, and maybe one line), not as Gemma 4's Suggest or Claude would write it unprompted: the owner rewrites any that don't sound like them. The one Message written by Suggest is the Suggest beat's, on purpose. The capture types each with a person's timing, a pause or a backspace.

The beats, each with its job for the trailer; the Messages in the owner's register (2026-12-04): plain words, short and a bit blunt, as people type, with a little humour; a script for the story's shape, not a fixed text, so if a Reply goes somewhere better, the next Message follows it in the same register. The opening Reply pictured first, every Frame by Krea 2:

1. The bargain, the purse on the bar: *I put the purse on the bar. "I need to get across the water tonight. Please tell me you've got a boat."*
2. **Suggest**: pressed after Kael's answer, and taken if it fits (the Suggest beat).
3. The seal, the hook between them: *I nod at the letter. "Black wax and a crane. Somebody's not happy with you."*
4. The knock, the tension: *Someone's banging on the door. "Revenue! Open up!" I grab his arm. "Hide me. I'll explain later. Maybe."*
5. The trapdoor, down to the cellar and the tunnel: *I climb down after him. "You said you didn't have a boat."*
6. The Nightjar in the sea cave, the deal: *"So you DO have a boat." I push the purse at him. "A hundred guineas. I'm not rowing."* (if he hasn't said what he owes by then: *"Name your price. I'm not rowing."*)
7. The storm, the clips' Frame: *Waves everywhere. I grab a rope and hang on. "Is it always like this?!"*
8. The far shore, the ending's Frame (the owner, 2026-12-04): landed before dawn, the Nightjar pulled up the sand, a driftwood fire, the two of them sitting by it at last, the stars still out over a first band of light, wondering what comes next: *By the fire, I finally stop shaking. "So... now what?"* Pictured from behind, laid out as the icon is (see 6), Elara's green hooded cloak and Kael's build carrying who they are; and if that isn't enough, a Frame of their faces in the firelight before it.

From these: the voice line and its Thoughts from whichever of Kael's Replies reads best aloud (likely 5 or 6); Compare's 5–6 Frames from 1 and 3–7; the mask edit on a tankard or a hand in 1 or 3; sheets for Kael and Elara made at the Cast review, a Frame with faces from them; an Upscale and a SHARP scene of the cave; the four kinds of clip from 7.

**Where each runs, and with what** (the owner, 2026-12-04): the Text Model and the voices on the Mac, as both are faster there; every Image Model on ComfyUI, except where the Queue should show two machines at once (Render All: Qwen-Image 2.1 Turbo on the Mac's mflux beside MOSS-Image on the PC's ComfyUI); SHARP on the Mac. **Edits**: one Frame by all three edit model families on ComfyUI (any three of the four, the owner: Qwen-Image 2.1 Edit, FLUX.3 Klein edit and FIBO 2.0 Edit Turbo, the three that differ most; Qwen-Image 2.1 Turbo Edit left out, as its results are the base Qwen edit's), for Compare's edit view, with and without a mask, and its zoom and pan moving in step across the columns. **Upscale**: as a player would look: zoomed in, then panning across the eyes and mouth for the detail (freckles, blemishes, the light in an eye), the soft original against the upscale. Candidates to pick from when it's time (the owner chooses, then judges whether the upscale is good enough): a face close-up; Crane's black wax seal with its crane (small, crisp, the tavern's own hook); the coins from Elara's purse; hands, lace or a braid; rain beading on the window; the harbour through the window, its far lanterns and rigging. Not handwriting: an upscale invents letters. From a photographic Style, not the tavern's: SeedVR2, the app's upscaler, is trained on video and sharpens a film still well but muddies an oil painting (the owner, 2026-12-04), so the candidates come first from the Kestrel's gritty film still (a face close-up of the captain, from its Storyboard), then the camp's 1980s still; not the paintings, the comic, the anime or Area 51's camcorder look, which is low-resolution on purpose. **Clips**: every one on MiniMax H3 at Large (~0.9 MP, up to 10 s), as Small (~0.4 MP) goes soft where the camera pushes in on a clip in a 2K capture; stills at the app's own size, shown inside its screens, except a 16:9 render for a shot that fills the screen (the campfire ending); the best of the three in the owner's use; that the app has three video models (LTX 2.5, Wan 2.2, MiniMax H3) is shown by the clip menu's picker, not by clips from the other two.

**The montage, picked** (2026-12-04, from the owner's renders and the day's Sessions, each Frame for the motion its clip can start, Claude's picks agreed by the owner but where noted; Session, Frame, Image Model): the camp, cb91 F12 Krea 2 (the killer rising from the misty lake, axe raised), and a Frame of the two teens with the ghost or Steve (to generate); The Big Bad Wolf as a three-shot gag (the owner): the werewolf bursting through the cottage door (7983 F4 Krea 2), Grandma Martha punching it to the floor, Red shocked (the last two to generate); The Last Train, 9147 F9 Krea 2 (the farewell at the train window, read as strangers parting at dawn), with a warm Frame before it if the cut has room (the two by the stove, snow falling); not the cello (the owner); Night Market, e0c3 F2 Krea 2 (the pot spilt in a burst of steam), or 6051 F1 (the cat by a steaming bowl, as a loop); The Buffet of Souls, 710d F0 Krea 2 (Patrick turning to the camera); Knocking on Heaven's Door, adf4 F3 Krea 2 (a man blown back in a golden cloud at the gate); Tranquility Base, fc3b F2 Krea 2 (the being in the glowing hatch), and a Frame with the flag planted behind the astronauts as the light flares (to generate); The Worst Wizard's Apprentice, 728d F1 Krea 2 (the axe at the broom, the flood); Area 51, b4d9 Krea 2 (the Guest frozen in the capsule); The Hollow God, 05d1 F5 Krea 2 (the idol cracking with light) or 2a92 MOSS-Image (the minotaur's axe), and to be unmistakably Conan-inspired (the owner) without the name: Brann's Looks and Wears as the archetype (a giant sun-bronzed barbarian, a square-cut black mane, smouldering blue eyes, a fur loincloth, a leather harness, a heavy broadsword), the serpent cult pushed a little (serpent pillars, a great snake carved round the altar), and one Frame in the pulp cover's pose, Brann on the altar steps over fallen guards, sword raised, Nerys at his side (to generate, after those changes to the Scenario); Inside Job, a 97e1 Frame in police blue and alarm red. To generate, as playthroughs from different sides (the owner: not only what exists): The Hired Hand as Clara and as Will, toward the harvest at golden hour, the bandits' smoke and a run through the wheat; Rain on Fifth Street (none left), toward Vivian under a streetlamp in the rain or Grey Hat in the street; a storm Frame of The Lighthouse Keeper in its two inks; the Kestrel's Storyboard; and for the play-anyone run, the tavern as Kael, The Big Bad Wolf as Red (and as Fenris, if none of the owner's fits), Area 51 as the Guest, and The Worst Wizard's Apprentice as Duchess. One batch on Krea 2 through ComfyUI, the Text Model and voices on the Mac; ask before it.

**Still to settle, before generating** (2026-12-04): how seeds are picked (each Session played text-only over two or three seeds and the best run rendered, proposed); the Chain (proposed: Night Market's stall, then rain, then dawn, then its shutters down) and the Kestrel Storyboard's Brief and length; the second picture for the storm Frame's into-next clip (the far shore?); and the Brief typed for act 1's Expand shot. Later, when there: the voice line, the face pass's Frame, the edit's instruction, the tavern's Score and Cues, the trailer's music, and the Hollow God's Scenario changes.

Others: a Storyboard (its Frames filling a grid), a Chain, a Frame edited by several edit models for Compare's edit view and the Camera menu, the style scores (the Michelangelo Chain or the landscape Session, if still kept), and a Frame or two from each montage Scenario, with a clip each.

### 3. Capture scripts

In `trailer/capture/`, built from `deno task shot` (`web/scripts/shot.ts`): a script per beat that opens the running app at 2K (2560×1440; 4K is more than needed, the owner, 2026-12-04), sets its state (mocked jobs for work in progress, with `--mock`), types and clicks, and records video or a sequence of stills. Sped up later in the composition, not faked in the app. Light and dark, and a phone's width for the phone views.

### 4. README screenshots

The first use of the capture scripts. A few shots under the icon: a Roleplay with pictures, Compare, the Scenario page, and the phone views side by side, each in light and dark through `<picture>` as the icon is. Kept small (WebP or compressed PNG) in `docs/showcase/img/`. Below them later, the trailer's still linked to YouTube.

### 5. The Remotion project

`trailer/`, a Node project of its own, outside the Deno workspace and `deno task check` (as `docs/` bench scripts are): `src/Trailer.tsx` lists the beats with their lengths, `src/beats/` has one file per beat, `src/camera.tsx` the shared moves. `npx remotion studio` previews and scrubs it in the browser; `npx remotion render` writes the mp4. Captures, music and sounds in `trailer/assets/`, gitignored; where they're backed up (a drive, a GitHub release) is the owner's choice.

### 6. The icon, animated

The ending card. The icon's drawing moves into the trailer's TypeScript as its one source, writing the still SVGs in `web/public/` and drawing the animation, so a change reaches both. In order: the curtains closed with the gold top band back; the band rising away; the curtains parting sideways, slowly, like heavy velvet; the stars fading in one by one, the three twinkles pulsing out of step; the fire's three layers flickering on their own rhythms; the firelight on the two people flickering with it (one flicker drives both, which is what makes it read as light); the camera pulling back from the screen to the icon's tile, and the name beside it.

**Into it, from the tavern's last Frame** (the owner, 2026-12-04): the viewer brought back to the main story at the end, Kael and Elara safe across the water by a driftwood fire before dawn (the tavern's beat 8), so the icon turns out to be the end of the story they've watched. Laid out as the icon is: the fire at the centre, the man left, the woman right, seen from behind, the horizon and the stars beyond; in the tavern's own Style, as candlelit oils are how firelight looks and a painting simplifies into the icon's flat shapes better than a photograph (if it's too dark or busy to, a few other painterly looks side by side for the owner to pick); preferably reached by the camera circling round them (the owner, 2026-12-04): the frontal Frame of their faces in the firelight; the view from behind made from it by a Camera edit (ADR 0038), so the fire, the beach and their clothes agree; an into-next clip between the two on MiniMax H3, prompted as the camera slowly circling from in front of them to behind (H3 tends to morph between pictures rather than move the camera, so two that agree closely give an orbit its best chance, over a few seeds; a half-circle is hard for a video model, so a slower, shorter turn may hold better; whether the Camera edit can turn round to behind isn't known, and failing it, a fresh render of the same moment); failing all of it, a cut from their faces to the view from behind; then an idle-loop clip of the view from behind on MiniMax H3, so the firelight flickers, the rim light on their shoulders breathes, sparks rise and the stars twinkle, looping seamlessly. In the composition the camera pulls back from the loop, the picture flattens into the icon's shapes, the monitor and curtains close in around it, and the icon's own animation takes over: a story told at home, the trailer's last scene before the name.

### 7. The beats

Three acts, set by sound. Lengths are a first guess, to be judged by eye.

| Act | Beat | Length |
|---|---|---|
| 1, quiet: only typing | A blinking caret, tilted, its surroundings out of focus; the Brief typed in | 6–8 s |
| | Expanding: the spinner and the word | 2–3 s |
| | The story: Opening and Place, the camera sliding down | 4–5 s |
| | The People, 2–3: Personality, Goal, Background | 5–6 s |
| | *Proposed (2026-12-04, in place of 2026-12-01's Hired Hand):* who you play, on the main story: the tavern's picker flipping from Elara to Kael, his face, then a Frame or two with Kael in the player's seat | 2–3 s |
| | Start Roleplay; the first Reply, its picture forming beside it | 6–8 s |
| 2, it comes alive | A Message typed and sent; Frames arriving | 5–6 s |
| | A pause, then Suggest | 3–4 s |
| | Thoughts, then the voice: the first sound besides typing, and the music comes in under it | 6–8 s |
| 3, the tools, faster and faster | Render all from the picker (the owner, 2026-12-01): with ~5 Frames by Krea 2, the Session's settings open, Qwen-Image 2.1 Turbo picked and "5 Frames to render with … · Render all" clicked under it, then MOSS-Image the same; the camera pans to the Queue on the rail, its badge counting up to 15, and the Queue slides out, its long list of jobs across two machines; the run sped up to its end, all done, Dismiss pressed and the list clearing at once; then a pan to Compare, its three columns of the same Frames by the three models (the owner, 2026-12-01; the minutes of rendering compressed in the composition, not faked in the app) | 12–15 s |
| | Flashes at the middle of the video, under a second each: a Chain, the Camera menu, Compare's edit view panning in step and zooming to the mask, an Image Prompt edited, style scores, the Session manager, Settings, light and dark, phone views side by side | 8–10 s |
| | *Proposed (2026-12-04):* play anyone, a flash run under a second each, with faces: The Big Bad Wolf as Red, then as Fenris the werewolf (the most familiar story, and the monster's side of it); then Area 51's Guest; then Duchess the cat in The Worst Wizard's Apprentice, last (the owner); each with a Frame of play. The Hired Hand stays in the montage | 3–4 s |
| | A Storyboard: its grid of Frames filling in | 3–4 s |
| | Looks and Cast's sheets; Faces from sheet flipping the Frame back and forth | 3–4 s |
| | An edit: a mask painted, Qwen-Image 2.1 Edit picked, the edit rendering | 4–5 s |
| | Upscale | 2 s |
| | SHARP, tilted to show its depth (a 3D figure turning, if one is good) | 3–4 s |
| | The four kinds of clip as a 2×2 grid, all MiniMax H3; the clip menu's picker with the three video models | 4–5 s |
| | Music: instruments chosen, Cues, a change between them (short) | 3–4 s |
| | Other stories: Frames and clips from each montage Scenario | 8–10 s |
| End | "Runs on your Mac. Or your PC. Or both."; the icon animated, and the name | 4–6 s |

### 8. Music and sound

Typing sounds for act 1. The music model's piece for acts 2 and 3, rising with them, its prompt built from clips the owner liked and compared with them before asking for a listen. Clips and scratch audio kept until the owner has listened.

### 9. Cut, review, render

One act at a time in Remotion's studio, the owner watching and judging each; then the whole, the README's still, and the YouTube upload (the owner's).

### 10. The showcase page

Built from [showcase/README.md](showcase/README.md)'s list, in `docs/showcase/` as the screens redesign's retrospective is, with the trailer and the screenshots. Where it's hosted is open.

## Open

- Where the trailer's assets are backed up.
- Where the showcase page is hosted.
