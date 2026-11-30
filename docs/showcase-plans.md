# Showcase plans

How the app gets shown to people who haven't run it: screenshots in the README, a trailer on YouTube (and on Reddit, later, if the owner is happy with it), and the showcase page that [showcase/README.md](showcase/README.md) collects material for. A plan in stages, updated as it goes, so a new session can pick it up from here. Settled with the owner on 2026-11-30, on the Mac.

## Where it stands

- **Stage 0, the icon: done** (2026-11-30, `1a83539`). A man and a woman by a campfire on a computer's screen, between stage curtains; light at dusk, dark at night (`web/public/icon-*.svg`, `apple-touch-icon.png`). Every round and what was decided after each: [retrospectives/app-icon/](retrospectives/app-icon/index.html).
- **Next: stage 1**, the scenarios. Nothing past the icon has been started.

## The idea

The owner's, 2026-11-30. Don't overwhelm the viewer with every feature: build up to them, steering their train of thought, from one blinking caret to the whole app. A trailer that's a video of videos, as a Marvel film's opening pans out over montages of its heroes, here the app's features and its many stories (a story is limited only by imagination). It starts in silence: a very close, slightly tilted shot of the caret on Home, everything around it out of focus, someone thinking what to write, then typing a short Brief (with typing sounds) and pressing Enter. Music comes in later and grows grander as more is shown. The app's name only at the end, as a film studio's logo comes at the end of a trailer. The app shown is the real one, but only as much of it as each moment needs, sped up: the screens will change, and the trailer can be made again.

## What's settled

- **Order.** The icon, then the scenarios and the Sessions made from them, then the README's screenshots (the first use of the capture scripts, and something to show early), then the trailer, then the showcase page. The screenshots and the trailer share the Sessions and the capture scripts.
- **The real app, captured and composed in code.** No mock-up of the app: scripted Playwright runs drive the running app and record each beat, and a [Remotion](https://www.remotion.dev) project composes them (the camera's moves, tilt, focus blur, speed, text and sound) and renders the video. When the screens change, capture again and render again. Remotion is free for one person or a team of up to three; its licence changes at 5.0, so check it then. The alternatives weighed: Motion Canvas and Revideo (canvas-based, weaker at a tilted, blurred screen), HyperFrames (plain HTML, newer), and editing by hand in DaVinci Resolve (iMovie can't tilt or blur a screen).
- **Clean, not literal.** A beat shows only what makes its point: the spinner and "Expanding…" without the sentence after it, a crop of a Reply rather than the whole page.
- **Where it goes.** The README and YouTube, both 16:9. The README shows a still from the trailer with a play button, linked to YouTube, and screenshots below it; GitHub can't embed a YouTube player. Reddit later, if ever.
- **Length by feel.** About 95–115 s to start, beat by beat (below); the owner watches each act as it's built and judges it.
- **The tavern is the main story**, from a short Brief typed on Home and Expanded; the other Scenarios are for the montage.
- **Music from the app's own music model**: one long piece that builds (a Roleplay's Cues won't), its prompt made from clips the owner liked before. A licensed track only if that can't build like a trailer needs.
- **Keep a record as it goes**, for the showcase and a retrospective later: the decisions, what was tried and dropped, and the pictures of it, as the icon's retrospective does.
- **Within the Limits**, as the app is by default: no Scenario or picture the Limits would refuse, romance included (feelings, nothing explicit).
- **Left out**: Undo, Restart and Clone (too detailed). 3D figures only as a quick turn, and only if a Frame gives a good one.
- **The Marvel opening is a feeling**, not something to copy: a montage of heroes from different films, here different stories and features, building to the name at the end.

## Stages

### 1. Scenarios

Example Scenarios in `example-scenarios/`, public, so the trailer's stories can be shown and anyone can play them. Each needs a look different from the others, so the montage shows range (period, fairy tale, sci-fi, afterlife, action, and a Look in another art style: anime, watercolour or noir).

- **Have**: the tavern (the main story), Contact in the Jungle (the Predator squad, on purpose), Knocking on Heaven's Door, the Buffet of Souls (its Character looks like Patrick Swayze; he isn't named).
- **Move in from `scenarios/`**: The Big Bad Wolf. Not The Princess and the Dark Lord (2026-11-30): it's built on captivity, which the Limits refuse by default, so a trailer showing it would show the app doing what it says it won't; and it puts Disney's named characters in a dark scene. It stays the owner's own. Its tension could come back in an original pair under another kind of pressure (a negotiation, a duel of words).
- **New: one of every kind**, for every kind of roleplayer (the owner, 2026-11-30), each in an art style the others don't have. The gaps: romance, horror, comedy, cozy and sci-fi. The owner approved this list (2026-11-30); start with the first five, then the rest:
  - *Tranquility Base* (sci-fi): 1969, two astronauts find a light on in a crater that shouldn't have one; a grainy 1960s film photo. The owner's Moon landing with aliens.
  - *The Last Train* (romance, companion; the romance written first, the owner): two strangers snowed in overnight at a rural station, its café about to close; soft watercolour.
  - *The Masquerade* (period romance): a Regency ball, and a masked stranger who knows your name; candlelit oil painting.
  - *Second Summer* (second-chance romance): home by the sea for a wedding, and the one you left ten years ago is the best man; warm film photo.
  - *The Lighthouse Keeper* (horror): relieving a keeper who's been alone too long; the lamp must never go out (a Truth); ink wash.
  - *Night Market* (cozy): a noodle stall at a lantern-lit market whose regulars bring stories; warm anime.
  - *The Worst Wizard's Apprentice* (comedy): day one with a self-important wizard and the tower's cat in charge; bright cartoon.
  - *Rain on Fifth Street* (noir): 1947, a singer walks into a private eye's office with a job she won't explain; black and white but her red dress.
  - *The Dragon's Toll* (party fantasy): four sent to pay a dragon its yearly tribute, a chest short; painterly oils. Good for a Storyboard.
  - *High Noon at Dry Creek* (western): the new sheriff, and the man you replaced still in the saloon; dusty sepia.
  - *The Velvet Job* (heist): a museum gala, the crew inside, the safecracker missing; sleek neon.
  - *Before Troy* (myth): Achilles' tent, the night before he decides to fight; Greek vase painting.
- Check each plays through the app before it's committed.

### 2. Showcase Sessions

Made through the app from those Scenarios, kept out of the repo like any Session. Their pictures and clips go public in the README and the trailer, which is the owner's OK for what's shown, picture by picture as it's picked. **Heavy GPU work: ask before each batch.** Some of it runs on one machine only: voices, mflux and LiTo on the Mac; the Queue across two machines needs both.

The tavern Session needs, in the order the trailer shows them: a Brief Expanded into 2–3 People; the opening Reply pictured with Qwen-Image 2.1 Turbo; a few Messages and a Suggest; a line's Thoughts and voice; Render All with MOSS-Image, then Krea 2, for Compare's three columns of 5–6 Frames beside Qwen-Image 2.1 Turbo, the opening's (recent and the best of them, the owner, 2026-11-30; MOSS-Image is on ComfyUI only, which gives the Queue across two machines a reason); Looks and Cast with reference sheets for two people, and a Frame whose faces come from the sheet; an edit with a mask (a tankard or a hand) on Qwen-Image 2.1 Edit; an Upscale; a SHARP scene; each of the four kinds of clip from one Frame; a Score with a few Cues.

Others: a Storyboard (its Frames filling a grid), a Chain, a Frame edited by several edit models for Compare's edit view and the Camera menu, the style scores (the Michelangelo Chain or the landscape Session, if still kept), and a Frame or two from each montage Scenario, with a clip each.

### 3. Capture scripts

In `trailer/capture/`, built from `deno task shot` (`web/scripts/shot.ts`): a script per beat that opens the running app at 4K or at twice the pixel density, sets its state (mocked jobs for work in progress, with `--mock`), types and clicks, and records video or a sequence of stills. Sped up later in the composition, not faked in the app. Light and dark, and a phone's width for the phone views.

### 4. README screenshots

The first use of the capture scripts. A few shots under the icon: a Roleplay with pictures, Compare, the Scenario page, and the phone views side by side, each in light and dark through `<picture>` as the icon is. Kept small (WebP or compressed PNG) in `docs/showcase/img/`. Below them later, the trailer's still linked to YouTube.

### 5. The Remotion project

`trailer/`, a Node project of its own, outside the Deno workspace and `deno task check` (as `docs/` bench scripts are): `src/Trailer.tsx` lists the beats with their lengths, `src/beats/` has one file per beat, `src/camera.tsx` the shared moves. `npx remotion studio` previews and scrubs it in the browser; `npx remotion render` writes the mp4. Captures, music and sounds in `trailer/assets/`, gitignored; where they're backed up (a drive, a GitHub release) is the owner's choice.

### 6. The icon, animated

The ending card. The icon's drawing moves into the trailer's TypeScript as its one source, writing the still SVGs in `web/public/` and drawing the animation, so a change reaches both. In order: the curtains closed with the gold top band back; the band rising away; the curtains parting sideways, slowly, like heavy velvet; the stars fading in one by one, the three twinkles pulsing out of step; the fire's three layers flickering on their own rhythms; the firelight on the two people flickering with it (one flicker drives both, which is what makes it read as light); the camera pulling back from the screen to the icon's tile, and the name beside it.

### 7. The beats

Three acts, set by sound. Lengths are a first guess, to be judged by eye.

| Act | Beat | Length |
|---|---|---|
| 1, quiet: only typing | A blinking caret, tilted, its surroundings out of focus; the Brief typed in | 6–8 s |
| | Expanding: the spinner and the word | 2–3 s |
| | The story: Opening and Place, the camera sliding down | 4–5 s |
| | The People, 2–3: Personality, Goal, Background | 5–6 s |
| | Start Roleplay; the first Reply, its picture forming beside it | 6–8 s |
| 2, it comes alive | A Message typed and sent; Frames arriving | 5–6 s |
| | A pause, then Suggest | 3–4 s |
| | Thoughts, then the voice: the first sound besides typing, and the music comes in under it | 6–8 s |
| 3, the tools, faster and faster | MOSS-Image picked, Render All, the Queue across two machines, then Krea 2; Compare's columns filling | 8–10 s |
| | Flashes at the middle of the video, under a second each: a Chain, the Camera menu, Compare's edit view panning in step and zooming to the mask, an Image Prompt edited, style scores, the Session manager, Settings, light and dark, phone views side by side | 8–10 s |
| | A Storyboard: its grid of Frames filling in | 3–4 s |
| | Looks and Cast's sheets; Faces from sheet flipping the Frame back and forth | 3–4 s |
| | An edit: a mask painted, Qwen-Image 2.1 Edit picked, the edit rendering | 4–5 s |
| | Upscale | 2 s |
| | SHARP, tilted to show its depth (a 3D figure turning, if one is good) | 3–4 s |
| | The four kinds of clip as a 2×2 grid | 4–5 s |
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
