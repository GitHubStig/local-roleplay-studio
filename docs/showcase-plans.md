# Showcase plans

How the app gets shown to people who haven't run it: screenshots in the README, a trailer on YouTube (and on Reddit, later, if the owner is happy with it), a feature reel after it, and the showcase page that [showcase/README.md](showcase/README.md) collects material for. Settled with the owner on 2026-11-30, on the Mac. This page is what stands and what's open; everything decided, tried and dropped on the way, dated, with the Sessions and takes each shot came from, is in [research/trailer-making.md](research/trailer-making.md) (moved there 2026-12-14). Record new decisions here, briefly, and move them there once they're history.

## Where it stands (2026-12-17)

- **The icon: done** (2026-12-11): the two at a sunset with the masks on the monitor's frame, and the masks alone for the browser tab; every round in [retrospectives/app-icon/](retrospectives/app-icon/index.html).
- **The example Scenarios: done** (2026-12-01 to 04): sixteen, in `example-scenarios/`; the record in [research/example-scenarios.md](research/example-scenarios.md).
- **The trailer: cut whole, for touch-ups** (`Short-trailer` in the studio's Trailer folder, 2 min 24.3 s; `Short-trailer-no-music` is the same cut with no music, to lay a piece over), below. **Its music is made** (2026-12-17), so `Short-trailer` is the one to publish.
- **The feature reel: begun as an idea** (the owner, 2026-12-14), below. Next: an inventory of what's left over for it.
- **The README's screenshots and the showcase page: not begun.**

## The idea

The owner's, 2026-11-30. Don't overwhelm the viewer with every feature: build up to them, steering their train of thought, from one blinking caret to the whole app. A trailer that's a video of videos, as a Marvel film's opening pans out over montages of its heroes, here the app's features and its many stories (a story is limited only by imagination). It starts in silence: a very close, slightly tilted shot of the caret on Home, everything around it out of focus, someone thinking what to write, then typing a short Brief (with typing sounds) and pressing Enter. Music comes in later and grows grander as more is shown. The app's name only at the end, as a film studio's logo comes at the end of a trailer. (Whether the name shows at all is for the cut, the owner, 2026-12-08: see the End beat.) The app shown is the real one, but only as much of it as each moment needs, sped up: the screens will change, and the trailer can be made again.

## What's settled

- **Order.** The icon, then the scenarios and the Sessions made from them, then the README's screenshots (the first use of the capture scripts, and something to show early), then the trailer, then the showcase page. The screenshots and the trailer share the Sessions and the capture scripts.
- **The real app, captured and composed in code.** No mock-up of the app: scripted Playwright runs drive the running app and record each beat, and a [Remotion](https://www.remotion.dev) project composes them (the camera's moves, tilt, focus blur, speed, text and sound) and renders the video. When the screens change, capture again and render again. Remotion is free for one person or a team of up to three; its licence changes at 5.0, so check it then. The alternatives weighed: Motion Canvas and Revideo (canvas-based, weaker at a tilted, blurred screen), HyperFrames (plain HTML, newer), and editing by hand in DaVinci Resolve (iMovie can't tilt or blur a screen).
- **The Image Models by short names** (the owner, 2026-12-04): **Krea 2** for `krea-2-lora` (Krea 2 Turbo with Quiho's refusal-reduction LoRA, which only reduces refusals, so the look is Krea 2's), **Qwen-Image 2.1 Turbo** (or "Qwen-Image Turbo"; not plain "Qwen-Image 2.1", the app's base model, whose pictures look different) and **MOSS-Image**; Krea 2 first wherever several are shown, except the tavern's, which are first by Qwen-Image 2.1 Turbo (see stage 2).
- **Anything the app can do is fair; nothing outside it** (the owner, 2026-12-04). What the viewer sees should hook them and let them relate, not distract them with a glaring artifact, so every still and clip used is checked at full size first, and fixed with the app's own tools where it needs it: a Session made again with reference sheets if a face drifts (a replay of its seed and Messages, as sheets are set before the story begins), a masked edit for a detail, an Upscale for a still that fills the screen (where it looks better: SeedVR2 muddies an oil painting), and a clip made only from the fixed picture, as a clip starts from the picked version and the video model builds on what it's given. No retouching outside the app. A Frame's render always uses the Session's seed, so a weak picture is fixed by an edit, a new picture of the Frame, or its Image Prompt edited, not by Re-render.
- **Clean, not literal.** A beat shows only what makes its point: the spinner and "Expanding…" without the sentence after it, a crop of a Reply rather than the whole page. **Very important** (the owner, 2026-12-08): the captures so far are still too wordy, and the editing floor will bring many notes on the beats. What a viewer would stop to wonder about breaks the immersion: in the Message box, Suggest is fine but not the ⋯ (More) button; on a Frame's picture, the Prompt button at its top right, and while it's made, the same news said several ways at once (the swirling border, the chip "Picture · Picturing this moment… · 1 waiting", "Frame 2 is being pictured" in the middle, the strip's tile swirling too).
- **Where it goes.** The README and YouTube, both 16:9. The README shows a still from the trailer with a play button, linked to YouTube, and screenshots below it; GitHub can't embed a YouTube player. Reddit later, if ever.
- **Length by feel.** About 95–115 s at first; the owner watches each part as it's built and judges it. The cut came to 2 min 30.6 s (2026-12-14), then 2 min 24.3 s with the stories cut to thirteen and the end a second shorter (2026-12-17).
- **The tavern is the main story**, from a short Brief typed on Home and Expanded; the other Scenarios are for the montage.
- **Music that builds like a trailer's**: tried first from the app's own music model, which wrote no tune, then written note by note (2026-12-09), and at last both: our notes, played by ACE Music V1 Flash (2026-12-17). It comes in at the page's Music switch, with the tavern's own Cue.
- **Keep a record as it goes**, for the showcase and a retrospective later: the decisions, what was tried and dropped, and the pictures of it, as the icon's retrospective does.
- **What makes a good example Scenario** (relatable, open-ended, every Person written in full, a Style that showcases one look, and the rest learned as each was played) is in [scenarios.md](scenarios.md#what-makes-a-good-example).
- **Within the Limits**, as the app is by default: no Scenario or picture the Limits would refuse, romance included (feelings, nothing explicit).
- **Left out**: Undo, Restart and Clone (too detailed). 3D figures only as a quick turn, and only if a Frame gives a good one.
- **The Marvel opening is a feeling**, not something to copy: a montage of heroes from different films, here different stories and features, building to the name at the end.
- **The montage is mostly clips** (the owner, 2026-12-04): 5 s clips made in the app with MiniMax H3, which has given the owner the best results, from the Scenarios' rendered Frames, for some shots if not all; the stills are their sources. So a montage Frame is picked for the motion it can start (a capsule's lid sliding open, a swing of an axe), not only for how it looks still, and the trailer is to spark what a viewer could play, not only show the examples.

## The trailer

The app's main trailer, short: it sells the app, building from a caret to the whole of it. In `trailer/` (a Remotion project; how it's built and run in `trailer/`'s files and [research/trailer-making.md](research/trailer-making.md#5-the-remotion-project)). In the studio's **Trailer** folder: `Short-trailer` whole, with and without music, each act and each beat alone, and `For-stills`, two beats without the act's dark edges, which `capture/still.ts` takes the trailer's two held stills from.

| Part | What's shown | Length |
|---|---|---|
| Act 1, quiet | The caret on Home, the Brief typed; Expanding…; the Scenario page, the story and the People, Elara's chip flipped to "you play", Start Roleplay; the camera pushing on through it into the story beginning, Kael's Reply arriving and his picture forming | 32.3 s |
| Act 2, it comes alive | A Message sent and answered; Suggest; the story scrolled to Frame 6; Kael's voice; the Music switch, where the music comes in | 35.2 s |
| Render all and Compare | The three Image Models across two machines, the Queue, then Compare's three columns | 20.9 s |
| Into the stories | From Compare, in on Krea 2's Frame 4 to where the next page's picture sits (`Compare-into-stories`) | 0.9 s |
| The stories | The tavern's Frame 5, on from Compare's Frame 4, then thirteen stories' Roleplay pages, two Frames each, 0.3 s a Frame; the tavern's clip made (Play out, sped through); then each story's clip in its page's picture, 2.4 s quickening to 1.4 s, the camera pushing in until the picture fills the screen | 34.8 s |
| The horizon pairs | The couples of different stories facing the horizon, flicked between | 12.7 s |
| The end | Into the icon | 7.5 s |

**The music**: the tavern's Cue from act 2's Music switch, then a piece of our own from a second before the stories to the end, `trailer/assets/music/trailer-piece.flac`, both in git. It's fitted to the cut section by section, down to the last four cuts, so a change to the length of any part from the stories on needs it fitted again: [bench/trailer-music/](bench/trailer-music/README.md#the-piece), which is quick for a few seconds either way. First Step (Hans Zimmer, Interstellar), the stand-in until then, is out of the studio (2026-12-17).

**The sounds before it**: someone at home, without words (`trailer/src/AtHome.tsx`): an office chair rolled up and sat in, quiet MacBook keys, the mouse slid with the camera's moves over the Scenario page, a drink while the first Reply comes and the mug put down to type, another drink and then only clicks; the room under it all, slowly gone from 0:50 to where Kael's line is spoken. The line fades from the click on the Music switch, as the music fades in.

The couples' flick has no line over it, written or whispered: it explains itself (the owner, 2026-12-17).

## How the work is done

The owner watches in the studio (`npm run studio` in `trailer/`, port 3000) and gives notes; each is made and checked before it's shown.

- **Takes**: `npm run capture -- features --clean` with `FEATURES=…` (`trailer/capture/`), the running app driven by Playwright, its waits marked (`moment`) and sped up in the edit. Clean takes hide what a viewer would stop to wonder about, in the take rather than covered in the edit. A wide take's fast scroll comes out as jumps: scroll slowly in the take and speed it up in the edit. Past 16×, the studio can't play a piece: `node capture/speedup.ts <take> <from> <to> <rate>` writes it as a file of its own.
- **Checking**: stills through `node capture/still.ts <composition> <frame|last> <name>` (one browser for many; it removes its bundle, about 2 GB, when it ends), contact sheets with Pillow, sound by the composition's own audio (`npm run render -- <comp> out.wav --codec=wav --frames=a-b`). Never `npx remotion render`, which leaves a bundle in the temp folder each run.
- **Renders**: only when the owner asks, each to a new name in `trailer/out/`; never one written over.
- **Every option raised is made as a variant**, for the owner to judge in the edit; a doubt is a leaning, not a drop. Wordy screens are pointed out in every shot checked.
- **Heavy runs** (anything over a few minutes on a GPU) are asked for first, the PC's ComfyUI checked idle, and Settings changed through the API for a take put back after.
- **Sessions kept for the trailer**, not to delete until the owner says: `20261208-070939-100a` and `20261208-071642-6f76` (act 2's takes, full and clean), `20261208-073749-26be` (the Upscale), `20261208-082631-62bc` (the tavern's clips), `20261209-105414-2e86` (the light Make clip take's clip), `20261211-153236-8b1b` (an edit to redo), `20261212-011948-1f6b` (Make clip's dark take, since deleted), `20261214-023845-cea8` (the Hollow God's kick), `20261214-041231-53ca` (the bridge). Captures, clips, sounds and stills are in `trailer/assets/`, gitignored but for the trailer's two music files.

## The feature reel

The second video (the owner, 2026-12-14; first planned as an extended trailer): for viewers who have seen the trailer, so it repeats little of it or none, and goes over each feature slower and in more detail, maybe with a voiceover or captions. In the studio's **Feature-reel** folder: what it starts from, act 3's feature beats as they were cut for the trailer (`Old-act3`, `Features-beats`) and the beats put aside for an extended trailer (`Extended-beats`: Suggest twice, the theme switch, Chain, Models, the music); most will be made again, at its pace. **All in light** (the owner, 2026-12-17: it represents the app better), as the trailer is: the dark takes are deleted and the beats play the light ones again. Three of those predate the owner's changes of 2026-12-10 to 12, so are the first to retake: Make clip (goes through all four kinds and three models), SHARP (makes the scene on camera) and the older Camera beat (`Act3-Camera`; `Act3-CameraNight` has the newer cut, in light). The nine OFL fonts tried for the couples' line are kept in `trailer/assets/fonts/` for its captions, if one suits (the owner, 2026-12-17: none picked). **Next**: go through everything not in the trailer (those beats, and leftover takes and clips), and list the reel's beats: what each shows, what can be used again, what's to make, and what's said over it.

## Other stages

**Scenarios: done.**

Example Scenarios in `example-scenarios/`, public, so the trailer's stories can be shown and anyone can play them, each in an art style the others don't have, so the montage shows range. Its own plan, as it takes days, one by one: [research/example-scenarios.md](research/example-scenarios.md).

**README screenshots: not begun.**

The first use of the capture scripts. A few shots under the icon: a Roleplay with pictures, Compare, the Scenario page, and the phone views side by side, in light (the owner, 2026-12-17; first planned in light and dark through `<picture>`). Kept small (WebP or compressed PNG) in `docs/showcase/img/`. Below them later, the trailer's still linked to YouTube.

**The showcase page: not begun.**

Built from [showcase/README.md](showcase/README.md)'s list, in `docs/showcase/` as the screens redesign's retrospective is, with the trailer and the screenshots. Where it's hosted is open.

## Open

- The trailer's touch-ups, from the owner's notes; a wordiness pass ([the record](research/trailer-making.md#5-the-remotion-project) lists what was noted).
- What follows the icon: the app's name, a line, or nothing.
- The feature reel's list of beats.
- Where the trailer's assets are backed up (a drive, a GitHub release). The finished trailer reads 139 files that aren't in git, 344 MB of the folder's 2 GB (`trailer/assets-needed.txt`, made by `trailer/capture/needed.ts`, 2026-12-17); the largest is 21 MB, so they could go in the repo, or in a release. Until then a clone can't render it. Two recordings were cut to what's played, without re-encoding (`render-all-clean` 187 MB to 11, `feature-clip-bridge-clean` 61 to 7): the packets between are dropped and the rest keep their times, so no timing in the code changed, and both shots draw the same, frame for frame. The whole ones are in `assets/captures/full/`, which `capture/speedup.ts` needs if their waits are sped up again.
- Where the showcase page is hosted.
