<p align="center">
  <img src="docs/retrospectives/app-icon/icon.svg" width="160" alt="The app's icon: a man and a woman watching a sunset over mountains on a computer's screen, comedy and tragedy masks on its frame">
</p>

# Local Roleplay Studio

Local Roleplay Studio is a local-first studio for creating and iterating on image prompts, then trying them with image-generation models. It offers three ways to work:

- **Chain** (short for Chain of Events): start with one picture and change it one step at a time. For each new Frame, tell the Text Model what to change in the previous Frame's Image Prompt (the instruction is called an Action). For example, start with “A red fox sits beneath a streetlamp in a rainy city.” Then use the Action “Move the fox onto a rooftop and make the rain stop.” The model carries forward details not affected by your Action, and the Image Model can render the revised prompt. The built-in Scenario is a rain-soaked 18th-century tavern, where Kael, a retired smuggler, meets a well-off traveller.
- **Storyboard:** describe the story you want from beginning to end and choose how many Frames it should have (1–32; for example, an 8–10 panel manga). The Text Model proposes a sequence for you to review, then writes an Image Prompt for each Frame using a shared Look. You can edit and render the Frames individually.
- **Roleplay:** play a Persona in a conversation with a Character who has a goal of their own and is played by the Text Model. Each exchange is a Frame; the Character replies with a thought, what they do and what they say. When you choose to picture a moment, the Art Agent writes an Image Prompt based on the conversation so far.

It runs on your own machines: a Mac with Apple silicon, a Windows PC with an NVIDIA card, or both together. Every kind of Session works with a Text Model alone; add image generation, voices and 3D on machines that support them. No cloud is needed, though a cloud Text Model is an option. See [Requirements](#requirements) to check what your machine can run.

With Limits on, the engine enforces two rules on what the models write: no sexual or nude imagery, and no restraint or captivity. Age is not restricted, and real people are allowed. Settings can turn the Limits off; when off, none are enforced.

The vocabulary (Scenario, Session, Image Prompt, Frame, Action, …) is defined in [CONTEXT.md](CONTEXT.md). The design is in [docs/design.md](docs/design.md).

## Requirements

**To run the app:**

- **[Deno](https://deno.com) 2.9+** runs the server and builds the web app. It's one command to install: `curl -fsSL https://deno.land/install.sh | sh` on a Mac or Linux, `irm https://deno.land/install.ps1 | iex` in PowerShell on Windows (or `brew install deno`, `winget install DenoLand.Deno`).
- **A Text backend**: [Ollama](https://ollama.com) with a Text Model (below), or any server with the OpenAI chat API (LM Studio, llama.cpp's server, vLLM, or a cloud service such as OpenRouter), added on the Machines tab of Settings with its address and API key; see [ADR 0008](docs/adr/0008-own-text-client.md) for what it can't do that Ollama can.
- **[uv](https://docs.astral.sh/uv/)** for the optional Python extras (voices, music on a Mac, SHARP, TripoSplat, LiTo): each installs its own Python packages on first use.

**To work on it**, add **Node.js 24+**, only for the Vue type check in `deno task check` (see [Known quirks](#known-quirks)).

Everything else is optional: what a machine can run is worked out at startup and shown on the Settings page ([What runs where](#configuration)).

### The Text Model

One model does every text job ([docs/models.md](docs/models.md) has the comparison; [docs/research/ollama.md](docs/research/ollama.md) how to build one). Small models (4–8B) can't reliably follow the prompt format.

- **On either machine:** Gemma 4 12B Heretic, `ollama pull hf.co/igorls/gemma-4-12B-it-heretic-GGUF:Q4_K_M`, Thinking off. Uncensored; 7.4 GB on disk and ~8–9.5 GB loaded, enough for a 12 GB card or a 16 GB Mac. The same build runs on both machines, so a Session behaves the same on either.
- **Faster on a Mac with memory to spare (32 GB+):** Gemma 4 26B-A4B Heretic on Ollama's MLX engine (18 GB loaded, 2–3× faster), made locally as [docs/research/ollama.md](docs/research/ollama.md#building-an-mlx-model-from-a-heretic-checkpoint) describes.
- **On Windows and Linux, set Ollama's context length** as high as still fits on the GPU: the app sends a Roleplay's whole history with every Reply and doesn't set the context itself. 64k covers a 200-Frame Roleplay ([docs/setup.md](docs/setup.md#ollamas-context-length)).

### Pictures (optional)

The default Image Model is **Qwen-Image 2.1**. Choose a backend in Settings, under Images:

- [**mflux**](https://github.com/mflux-community/mflux) (Apple Silicon Macs; mflux 0.23+): FLUX.2 Klein 4B and 9B, FLUX.3 Klein, Z-Image Turbo and Z-Image, Krea 2 and Krea 2 + LoRA, ERNIE-Image Turbo, Boogu Image Turbo, Qwen-Image 2.1, Qwen-Image 2.1 Turbo, Qwen-Image 2.1 Viggle Turbo, Ming-Image 0.1 Design, MOSS-Image (needs a release after mflux 0.24.0, which renders black from long prompts), FIBO 2.0 Dev and Turbo, and Ideogram 4.
- [**ComfyUI**](https://www.comfy.org) (any machine): Qwen-Image 2.1, Qwen-Image 2.1 Turbo, FLUX.2 Klein 4B, FLUX.3 Klein, Ming-Image 0.1 Design, MOSS-Image, FIBO 2.0 Dev and Turbo, Z-Image Turbo, and Krea 2 and Krea 2 + LoRA. ComfyUI must be installed and running; it can be on another machine.

**Image edits:** Qwen-Image 2.1 Edit and Qwen-Image 2.1 Turbo Edit on mflux or ComfyUI; FLUX.3 Klein Edit, FIBO 2.0 Dev Edit, and FIBO 2.0 Edit Turbo on ComfyUI.

**Upscaling:** SeedVR2 7B or 3B on either backend.

Across all three Session types, any pictured Frame can be re-rendered, edited, upscaled or turned into 3D when those features are available on your machine. In Roleplay, the Character's lines can also be spoken aloud in their designed voice.

mflux downloads model files the first time you render with a model. ComfyUI model files must be installed in ComfyUI separately; the app checks for missing files. See [docs/image-model-setup.md](docs/image-model-setup.md) for setup and download details, and [docs/models.md](docs/models.md) for model comparisons.

### Pictures and sharing

**Compare**, in a Session's All Frames view (the button at the end of its strip), lays out its pictures by Frame, with a column per Image Model, so you can view the results side by side. A picture's star, on hover, makes it the **thumbnail** that shows the Session on Home (without one, Home shows the newest picture); the filled star is what Home shows now. **Export** makes a standalone page with the comparison and its pictures that you can open locally or publish on a static host. If you include Style scores, the exported page can switch between the pictures and the scores.

Examples: [image comparison](https://vivid-sorbet-76fq.here.now/) · [style scores](https://vivid-sorbet-76fq.here.now/?view=scores)

### Voices (optional)

For Roleplay Characters, two models: Qwen3-TTS VoiceDesign designs a voice from its description, and Higgs TTS 3 clones it for every line. "Speak with" in Settings, under Voice, says what runs them:

- **The voice service** (a Mac): uv runs `python/voice/serve.py` (mlx-audio), and the two models (about 12 GB) download the first time each is needed; `uv run python/voice/serve.py --download` fetches both ahead of time. mlx-audio is MLX, so Apple Silicon only.
- **ComfyUI** (a PC with an NVIDIA card of 12 GB, or any machine), at the same address as for pictures, with [TTS Audio Suite](https://github.com/diodiogod/TTS-Audio-Suite)'s custom nodes, version 5.9.3 or later. Installing them on Windows takes a few steps: [docs/setup.md](docs/setup.md#voices-through-comfyui).

### Clips (optional)

A Frame's picture made into a few seconds of video, from the Clip button on its picture (ADR 0025). Three video models run on a ComfyUI with an NVIDIA card: **LTX 2.5**, the Default video model (Settings, Clips), with its own sound; **Wan 2.2 14B**, silent, nearest the picture; and **MiniMax H3 (turbo)**, with its own sound. They run on the ComfyUI chosen under **Clips on**, so a Mac can send its clips to a PC's. Installing each model's files, the sizes and how long a clip takes: [docs/setup.md](docs/setup.md#clips).

### Music (optional)

A Roleplay's music, following the story as it's played (Settings, Music; off by default), made by **ACE Music V1 Flash** ([ACE Music](https://acemusic.ai)), about 40 seconds for a track of up to a minute. "Music on" in Settings says what runs it, or else it goes where pictures go:

- **This machine** (a Mac): uv runs `python/music/make.py` (mlx-audio), and the model (10.5 GB) downloads the first time it's needed; `uv run python/music/make.py --download` fetches it ahead of time. A Reply waits for a track being made, as the Text Model takes turns with it.
- **ComfyUI** (0.49 or later), at the same address as for pictures, with ComfyUI's own nodes: put `ace_music_v1_flash_int8_convrot.safetensors` (6.9 GB, from [Comfy-Org/ACE-Music-V1-Flash](https://huggingface.co/Comfy-Org/ACE-Music-V1-Flash)) in `models/checkpoints`.

The model is under the [ACE Music v1 Flash Community License](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash/blob/main/LICENSE).

### 3D (optional)

Each runs once per scene or figure through uv, downloading its weights with the first one (`uv run python/<tool>/make.py --download` fetches them ahead of time):

- **SHARP** (`python/sharp/make.py`; Apple's [apple/Sharp](https://huggingface.co/apple/Sharp), 2.8 GB, research-only license: fine at home, not for anything commercial) makes a picture a 2.5D scene. On a Mac's GPU (~11 s) or an NVIDIA one (~31 s on an RTX 4070, peaking at 11.9 GB of its 12).
- **TripoSplat** (`python/triposplat/make.py`; its code in `python/triposplat/vendor/`, MIT; weights 4.2 GB, [VAST-AI/TripoSplat](https://huggingface.co/VAST-AI/TripoSplat)) lifts the person out as a figure. On a Mac's GPU (70–100 s) or an NVIDIA one (~52 s on an RTX 4070).
- **LiTo** (`python/lito/make.py`, through mlx-spatial, Python 3.13; weights 4.4 GB, [appautomaton/lito-research-mlx](https://huggingface.co/appautomaton/lito-research-mlx), Apple's research-only, non-commercial license) does the same another way, cutting the person out with TripoSplat's BiRefNet first. Apple Silicon Macs only.

### Style scores (optional)

With two Image Models or more, Pictures' **Style scores** measure how much each Image Model's art style varies across a Session's Frames. `python/style/make.py` runs once per scoring through uv, on the GPU (a Mac's or an NVIDIA one) or slowly on the CPU, and downloads its two models the first time (CSD, 2.4 GB of which 1.2 GB is used, CC-BY-4.0; CLIP ViT-L/14, 1.7 GB). On a Mac, 340 pictures take about 35 s.

### Two machines

The app finds ComfyUI and Ollama by address, so any machine can use another's on the local network, either way round. A common case is a Mac rendering and upscaling on a Windows PC's ComfyUI. Under Settings' Machines, add a ComfyUI at the PC's address (`http://<its IP>:8188`), and choose it under "Render on" and "Upscale on" (Images tab). On the tested pair, a picture took ~21 s instead of 56–97 s with mflux, and an upscale 14 s instead of ~66 s. The Text Model can live on the other machine the same way (an Ollama or a server at its address, chosen under "Text Model runs on"), e.g. to keep the Mac's memory for mflux. What runs as a local program can't be shared yet: mflux, the voice service, SHARP, TripoSplat and LiTo run where the app runs (ADR 0022).

For another machine to reach ComfyUI, it must listen beyond its own machine: in Comfy Desktop, add `--listen 0.0.0.0` to the installation's launch arguments, and let the firewall allow TCP 8188 on the private network (Windows Firewall on a PC). ComfyUI has no login, so anything on that network can use it. Ollama likewise needs `OLLAMA_HOST=0.0.0.0` set where it runs.

## Getting started

```sh
deno install        # install web dependencies
ollama serve        # if Ollama isn't already running
deno task dev       # starts the API on :8787 and the web app on :5180
```

The same on Windows, in PowerShell. Open <http://localhost:5180>, go to **Settings**, choose a Text Model (on another machine: add it under Machines first) and, for pictures, an Image Model (on Windows, add your ComfyUI on the Machines tab first; it must be running), then go **Home** (click **Local Roleplay Studio**) and press **Start Session**. Your Sessions are listed on Home; open one to carry on. The Session manager (the folder in the rail) shows how big each is, and renames, deletes, exports and imports them.

## Tasks

| Command | What it does |
|---|---|
| `deno task dev` | API server (auto-restarts on change) plus the Vite dev server |
| `deno task dev:lan` | The same, with the web app open to other devices on the local network, at `http://<this machine's IP>:5180` (Vite prints it) or `http://<its name>.local:5180`. The app has no login, so anyone on that network can use it |
| `deno task test` | Server tests (`deno test --parallel`, a file per worker) and web tests (Vitest), side by side |
| `deno task check` | Checks the formatting (`deno fmt --check`), lints both (`deno lint`), then type-checks the server with Deno and the web app with `vue-tsc` |
| `deno task replay <file>` | Rebuilds a test Session from a replay file (`server/replay/replays/`) through the running app |
| `deno task shot <path>` | Screenshots the running app in a headless browser (`web/scripts/shot.ts`) |
| `deno task build` | Production build of the web app into `web/dist`, which the API server then serves too, at <http://localhost:8787>, with no Vite |
| `deno task compile` | The app as one executable, `dist/local-roleplay-studio`, with the web app, the export page and the Python tools inside; `--target <triple>` for another system ([installing.md](docs/research/installing.md)) |
| `deno fmt` | Formats the TypeScript files |

## Configuration

| Environment variable | Default | Purpose |
|---|---|---|
| `PORT` | `8787` | API server port, and where the web app's dev server sends `/api`. `DENO_SERVE_ADDRESS` (`tcp:127.0.0.1:8787`), where it's set, wins over it, as `deno desktop` sets it |
| `WEB_PORT` | `5180` | The web app's dev server port |
| `VOICE_PORT` | `8791` | The Mac's voice service port (`python/voice/serve.py`) |
| `OLLAMA_HOST` | `http://localhost:11434` | Where Ollama listens |
| `IMAGE_GENERATOR` | (Settings' backend) | Set to `placeholder` to render SVG cards instead, for working without a GPU |
| `DATA_DIR` | the repo's folder | One folder for Settings, the queue, Scenarios, Sessions and exports ([Storage](docs/design/settings-and-storage.md#storage)) |

The web app's dev server is pinned to port **5180** (or `WEB_PORT`) and fails, rather than picking another port, if something else is using it.

To run a second checkout beside the first (a `git worktree`, say), give it other ports, and a Sessions folder of its own in its own `settings.json`, so the two never write to the same Sessions: `PORT=8797 WEB_PORT=5190 VOICE_PORT=8792 deno task dev`, and `deno task replay … --server http://127.0.0.1:8797`. The two don't take turns on a machine, so keep heavy work to one at a time.

Everything else is chosen in Settings (in sections: Text, Images, Reference sheets, Voice, Music, Clips and 3D for the models; Machines, Appearance and Advanced for the app; the Session folder is chosen on the Session manager) and saved to `settings.json`, including each Backend's API key (never sent back to the browser).

**What runs where.** Only a Text backend is required: Ollama, or a server with the OpenAI chat API. At startup the server works out which extras this machine can run, and says so in its log and on the Settings page:

| | Mac (Apple silicon) | Windows or Linux, NVIDIA card |
|---|---|---|
| Pictures | mflux, or ComfyUI | ComfyUI |
| Upscale | mflux, or ComfyUI | ComfyUI |
| Voices | mlx-audio (uv), or ComfyUI | ComfyUI (TTS Audio Suite) |
| Clips | not pursued | ComfyUI (LTX 2.5, Wan 2.2, MiniMax H3) |
| Music | mlx-audio (ACE Music V1 Flash), or ComfyUI | ComfyUI (ACE Music V1 Flash) |
| SHARP, TripoSplat | yes (uv) | yes (uv) |
| LiTo | yes (uv) | no |

Where mflux or the voice service can't run (a PC), Settings start on ComfyUI for pictures, Upscale and voices (run from a clone; an installed app starts with none, for the player to add), and the log says whether ComfyUI answers at its address and has what they need. ComfyUI can be on another machine, so a Mac can use a PC's ([Two machines](#two-machines)). One that can't run is off and its buttons are hidden, with the reason in Settings; one that can is on, and can be switched off there. Without pictures, every kind of Session still runs on the Text Model alone: a Roleplay is a conversation, a Chain writes each Frame's prompt and a Storyboard plans and edits, ready to render on a machine that can.

## Where things live

Run from a clone, the player's data is kept in the repo's folder, as below (or in `DATA_DIR`); an installed app keeps it in the system's folders instead ([Storage](docs/design/settings-and-storage.md#storage)).

```
example-scenarios/  The example Scenarios, one Markdown file each (see docs/scenarios.md)
scenarios/        Your own Scenarios (gitignored)
settings.json     Your Settings (gitignored; created on first save)
queue.json        The job queue, kept across restarts (gitignored)
sessions/<id>/    Each Session: session.json plus its pictures, voices and 3D files (gitignored)
exports/<id>/     A Session's Compare table exported as a page, with its pictures (gitignored)
server/           Deno API: the app, Sessions, Settings, the job queue, what all kinds of Session share
  chain/          a Chain's Frames and jobs
  storyboard/     a Storyboard's plan and edits
  roleplay/       a Roleplay: its engine, Art Agent, voices and jobs
  scenario/       the Scenario page's Expand
  text/           the Text backends (Ollama, OpenAI-compatible) behind one Chat interface
  images/         the Image backends: mflux/, comfyui/ (its workflows in comfyui/workflows/),
                  and the placeholder
  voice/          the Voice backends: the voice service's client, and comfyui/ (its workflows in
                  comfyui/workflows/)
  comfyui/        what talking to ComfyUI takes, for pictures, voices and clips alike
  video/          clips from a Frame's pictures: comfyui/ (LTX 2.5, Wan 2.2 and MiniMax H3, their workflows in
                  comfyui/workflows/)
  music/          a Roleplay's music: ACE Music V1 Flash through mlx-audio/ or comfyui/
  sheets/         reference sheets of a Look's Subjects: made, redone, changed and ticked
  heads/          finding heads in a picture, and looking a reference sheet over, by Qwen-Image
                  2.1's Qwen3-VL on mflux or a ComfyUI
  faces/          the face pass: each face a render or an edit shows repainted from its sheet
  3d/             SHARP scenes, TripoSplat and LiTo figures
  style/          Compare's style scores: the embedder, the measures and the job
  export/         the Compare table as a page of its own, its pictures as WebP
  replay/         `deno task replay`: a test Session rebuilt through the API from a replay file
  migrations/     each data file's versions, and the steps that bring an older one up to date
  prompts/        what the Text Model is told, one Markdown file each: chain/, storyboard/,
                  roleplay/, scenario/, and shared/ for what more than one uses
shared/           Types and plain values the server and the web app both use (no code that needs Deno
                  or a browser)
web/              Vue 3 + Vite + Tailwind 4 web app; export.html is the exported Compare page
python/           What uv runs, each in its own folder, its packages in the file and locked beside it
                  (`make.py.lock`), so both machines run the same versions:
  voice/          the voice service (mlx-audio, so Mac only)
  music/          ACE Music V1 Flash, a track at a time (mlx-audio, so Mac only)
  sharp/          Apple's SHARP: a picture as a 2.5D scene
  triposplat/     TripoSplat: the person in a picture as a 3D figure (VAST's code in vendor/)
  lito/           Apple's LiTo, through mlx-spatial: the same, another way
  style/          CSD and CLIP: the pictures as vectors, for Compare's style scores
  heads/          Qwen-Image 2.1's Qwen3-VL asked about a picture: where a Subject's head is,
                  whether a sheet is fit
docs/             Design, models, research, Scenario format, ADRs and open threads
CONTEXT.md        Glossary of the game's terms
```

Sessions stay on disk until you delete them on the Session manager (or remove their folder in `sessions/` while no Frame is running). A Session exported there as a zip can be imported on another machine.

`session.json`, `settings.json`, `queue.json` and each Scenario file say which version they are. One from an older app is brought up to date as it's read, and saved at the new version when the app next writes it, so it can't then be opened by the older app; one from a newer app is refused rather than misread ([ADR 0041](docs/adr/0041-data-files-are-versioned-and-migrated.md)).

## Writing a new Scenario

Save one from the Scenario page, import a file with *Import…* on Home, or add a Markdown file to `scenarios/` (yours, gitignored; the examples in `example-scenarios/` are copied into it when there's no such folder yet, as the app starts). It appears on Home, under *New Session*, without a restart. If a file has a problem, Home lists every issue found in it. The format is documented in [docs/scenarios.md](docs/scenarios.md).

## Known quirks

- **`vue-tsc` runs on Node, not Deno.** Volar hooks into how TypeScript loads files, and Deno's Node compatibility doesn't support that. `deno task check` therefore calls `node …/vue-tsc`. Everything else runs on Deno.
- **TypeScript is on 6.0, not 7.** `vue-tsc` 3.3 can't run on TypeScript 7 (the Go rewrite no longer ships `lib/tsc`). Upgrade once Vue's tooling supports it.
- **One Frame at a time.** A Session accepts no new Action, Message or edit while one is being written or rendered. Pictures, upscales, voices and 3D asked for meanwhile are queued, and every Session shares one render queue, as one GPU can't usefully render two at once.

## Documentation

- [docs/design.md](docs/design.md): how the app works, an overview with a page per part in [docs/design/](docs/design/) (Chains, Storyboards, Roleplays, music, jobs, pictures, storage)
- [docs/scenarios.md](docs/scenarios.md): the Scenario file format
- [docs/setup.md](docs/setup.md): setting up the Text Model's context, voices through ComfyUI and clips, in detail
- [docs/image-model-setup.md](docs/image-model-setup.md): image model setup and optional prefetching
- [docs/models.md](docs/models.md): which Text, Image and voice models the app uses now, and why
- [docs/hf-cache.md](docs/hf-cache.md): removing models from the Hugging Face cache, and checking the disk space came back
- [docs/uv-upgrades.md](docs/uv-upgrades.md): how to update uv and validate its Python scripts on Windows and Mac
- [docs/mflux-upgrade.md](docs/mflux-upgrade.md), [docs/comfyui-upgrade.md](docs/comfyui-upgrade.md), [docs/mlx-audio-upgrade.md](docs/mlx-audio-upgrade.md): how to review and install a release of each
- [docs/research/](docs/research/): the evidence and history, dated: every Text, Image Model and voice trial, Ollama, the upgrade logs, and surveys (ComfyUI, image to 3D, LLM libraries)
- [docs/adr/](docs/adr/): architecture decisions and why they were made
- [docs/open-threads.md](docs/open-threads.md): ideas deliberately deferred
- [docs/showcase/](docs/showcase/README.md): material for a public page about the app: what was built, how, and what was tried and dropped
- [CONTEXT.md](CONTEXT.md): glossary
