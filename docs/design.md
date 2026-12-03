# Design

How the app works now: its main behaviours, not its screens, which change too often to describe here. Which models to run is in [models.md](models.md). Terms in **bold** are defined in [CONTEXT.md](../CONTEXT.md). Why the bigger choices were made is in [adr/](adr/); what changed when is in git.

## What it is

An app for playing picture stories with local AI models, on the player's own machine and nowhere else. A story is written by a Text Model and pictured by an Image Model as it's played, and around it the app can voice the Character's lines, make a picture into a short clip, score the story with music, and make a picture into a 2.5D scene or a person into a 3D figure. It's also a testbed: a new model can be benchmarked in it, or added to it, which is what `docs/bench/` and `docs/research/` record. How it started, and what was tried along the way, is in [showcase/](showcase/README.md).

The app runs on a Mac with Apple silicon, a Windows PC with an NVIDIA card, or both together: every AI service sits behind an interface with a backend per machine (the Text Model on Ollama or a server with the OpenAI chat API, ADR 0008; the Image Model on mflux or ComfyUI, ADR 0009), Settings list the Backends on each machine and which each kind of work prefers (ADR 0022), and each extra (pictures, Upscale, edits, voices, 3D, clips) is on where a Backend can run it (`server/features.ts`), as is music, on a ComfyUI Backend.

Every Session starts from a **Brief** (typed, or a saved **Scenario**) and is one of three kinds: a **Chain**, where each Frame is made from the previous one by an **Action**; a **Storyboard**, whose Frames are planned together, reviewed and written out from the plan, then edited and rendered one by one; or a **Roleplay**, a conversation with a Character whose moments can be pictured and rendered as it goes. There are no points to win and no set end: a Session lasts until it's deleted.

The **Image Prompt** is one paragraph covering nine aspects in a fixed order: subject and identity → pose and limbs → expression → camera angle and framing → clothing → environment → lighting → color → art style and medium ([ADR 0005](adr/0005-image-prompt-is-the-state.md)). A Chain's is nine sentences, one per aspect, which the Text Model rewrites. A Storyboard's and a Roleplay's are put together by the engine from a **Look**: the identity of each Subject shown, the seven sentences the Text Model wrote for that Frame (pose to color), then the art style ([ADR 0012](adr/0012-storyboard-look-lists-each-person.md)). Anything in it can be changed; the engine's two **Limits** are the only lines an Action can't cross ([ADR 0002](adr/0002-guardrails-enforced-by-the-engine.md)).

The built-in Scenario is the Kael tavern (`example-scenarios/the-rain-soaked-tavern.md`): a smugglers' tavern on a stormy night in the 1760s, Kael the Character and a well-off traveller the player. Its first version, which the replays and benches were run on, is kept beside the replays as a bench Scenario (`server/replay/scenarios/tavern.md`, "The Tavern (bench)"), sent with each Session the replays make rather than listed on Home.

## The parts

Read the part you're working on, not all of them.

| Part | What's in it | Code |
|---|---|---|
| [Chains](design/chain.md) | The Frame loop: an Action, the Limits, the Text Model's reply, the engine's rules, the render; Undo, hand edits, and what happens when a Frame fails | `server/chain/` (its routes in `routes.ts`, what the Text Model is asked in `text.ts`), `server/textModel.ts`, `server/frames.ts` |
| [Storyboards](design/storyboard.md) | Plan, review, write; what can be done to a written Frame; Chain from a Frame | `server/storyboard/` (`routes.ts`, `text.ts`), `server/frameBody.ts` (a Frame's seven sentences and a Look as the Text Model writes them, shared with the Art Agent), `server/textModel.ts` |
| [Roleplays](design/roleplay.md) | The Cast, a Message and its Reply, the Truths' judge, Undo, Restart, Suggest; picturing a Frame (the Art Agent, the Look); Chain from a Frame; voices | `server/roleplay/`, `web/src/roleplay/` |
| [Music](design/music.md) | A Roleplay's Score, the Music Director, the cue writer, Tracks and the player | `server/roleplay/music/` (`score.ts`, `director.ts`, `hindsight.ts`, `tracks.ts`), its prompts in `server/prompts/roleplay/music/`, and the music model in `server/music/` |
| [The Scenario page](design/scenario-page.md) | How a Session starts: Expand, Suggest, who plays whom, saving a Scenario | `server/scenario.ts`, `server/scenario/` (`routes.ts`, `expand.ts`, `suggest.ts`), `web/src/scenario/` |
| [Jobs](design/jobs.md) | The queue: turns per machine, what waits for what, text calls among heavy jobs, the queue file and restarts, the Queue page | `server/jobs.ts`, `server/machine.ts`, `server/renderQueue.ts`, `server/text/turns.ts` |
| [Pictures](design/pictures.md) | The seed, a picture per Image Model, the face pass from reference sheets, Upscale, edits, clips, 3D, Compare and its export, style scores, the thumbnail | `server/pictures.ts`, `server/pictureEdits.ts`, `server/pictureJobs.ts`, `server/pictureRoutes.ts`, `server/faces/`, `server/heads/`, `server/sheets/`, `server/images/`, `server/video/`, `server/3d/`, `server/style/`, `server/export/` |
| [The Session manager](design/session-manager.md) | Each Session's size and what it holds, by part; the Session folder; what to keep, Remove the rest; the Session export and import | `server/sessionParts.ts` (the parts), `server/keep.ts`, `server/manager/` (`zip.ts`, `unzip.ts`, `routes.ts`), `web/src/views/SessionManagerView.vue` |
| [Settings, storage and the API](design/settings-and-storage.md) | What Settings hold and when they apply, autosave, where everything is kept, the call log, the API's shape | `server/settings.ts`, `server/settingsRoutes.ts`, `server/session.ts`, `server/sessionRoutes.ts`, `server/calls.ts`, `server/app.ts` (the locks, the streams and what each part's routes are lent, `appContext.ts`) |

## Stack

Deno workspace: `server/` (Deno HTTP, no framework) and `web/` (Vue 3, Vite, Tailwind 4, vue-router, VueUse), both run by Deno. Everything remembered per browser goes through one helper, `useStoredString` (`web/src/composables/storage.ts`): saved at once, never synced from other tabs, and held in memory for the visit when the browser blocks storage. Tests: `deno test` for the server, Vitest with happy-dom for the web app; the mflux CLI is exercised through a fake executable, and ComfyUI's API through a fake server (HTTP and WebSocket).
