# Setting up, in detail

What the [README](../README.md)'s Requirements leave out: the longer notes on the Text Model, voices through ComfyUI, clips and music. Image Models have a page of their own, [image-model-setup.md](image-model-setup.md); which models are picked, and why, is in [models.md](models.md).

## The Text Model on Ollama

- **Gemma 4 12B Heretic, on a Mac or on a Windows/Linux box with enough VRAM:** `ollama pull hf.co/igorls/gemma-4-12B-it-heretic-GGUF:Q4_K_M`, Thinking off. Uncensored, and the most accurate of the small models tried here. **Q4_K_M** is a 4-bit quantization: the weights are stored in about 4.8 bits each on average (most in 4, some sensitive ones in 6) instead of 16, so the model is 7.4 GB on disk and ~8–9.5 GB loaded, enough for a 12 GB card or a 16 GB Mac, at little cost in quality. The same build runs on both machines, so a Session behaves the same on either. ~5 s a Reply on an RTX 4070; on a Mac, ~8 s per Chain Action.
- **Faster on a Mac with memory to spare (32 GB+):** Gemma 4 26B-A4B Heretic on Ollama's MLX engine (`gemma-4-26b-heretic:nvfp4`, made locally as [research/ollama.md](research/ollama.md#building-an-mlx-model-from-a-heretic-checkpoint) describes; 18 GB loaded), 2–3× faster than the 12B (~3.5 s per Chain Action) because only about 4B of its weights work per token. MLX builds run only on Apple silicon.

### Ollama's context length

**Ollama's context length** (the slider in Ollama's settings, or `OLLAMA_CONTEXT_LENGTH`) matters for GGUF models, the ones Ollama runs on Windows and Linux. The app sends a Roleplay's whole history with every Reply (a 30-Frame Roleplay is 8–11k tokens, each exchange adds 220–310, so 200 Frames is about 65k) and doesn't set the context itself. When a chat doesn't fit, Ollama keeps the system message, drops the oldest exchanges, and fills the context to the brim, so the Reply has no room and fails, saying the conversation no longer fits. And Ollama reserves a GGUF model's context memory when it loads it, so too much can push the model off the GPU. Set it as high as still fits (`ollama ps` should say `100% GPU`). Gemma 4 keeps most layers' cache to a short window, so its context is cheap: on a 12 GB card, Gemma 4 12B Heretic (Q4_K_M) loads at 8.1 GB, 100% GPU, at 128k, and read a 56.5k-token chat with 11.2 GB of the card in use; 64k covers a 200-Frame Roleplay. On a Mac, the MLX models (the `safetensors` ones, like the Heretic 26B) ignore the slider: they take memory only as a prompt grows (17 GB loaded, 23 GB at 67k tokens).

## Voices through ComfyUI

**ComfyUI** (a PC with an NVIDIA card of 12 GB, or any machine), at the same address as for pictures, with [TTS Audio Suite](https://github.com/diodiogod/TTS-Audio-Suite)'s custom nodes. Install them through ComfyUI's Manager (in Comfy Desktop, the Extensions button). On Windows:
- the Manager won't install while ComfyUI listens on the network: take `--listen 0.0.0.0` out of the launch arguments to install, then put it back;
- turn on long paths (in PowerShell as admin: `New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force`), then restart ComfyUI, or designing a voice fails to set up;
- install version 5.9.3 or later, which fixes designing a voice on Windows ([#366](https://github.com/diodiogod/TTS-Audio-Suite/issues/366)); the app is checked with **5.11.5**. Comfy's registry hasn't approved a release since 5.8.4, so the Manager installs 5.8.4 unless you pick another: choose 5.11.5 in its version list (it lists releases still in review, but not those the registry flagged). Then restart ComfyUI, and if designing a voice says "Shared Runtime is missing or needs repair", rebuild it as [tts-audio-suite-upgrade.md](tts-audio-suite-upgrade.md#rebuilding-the-shared-runtime-alone) shows.

On a PC with 16 GB of RAM, voices and pictures together fit only just: TTS Audio Suite keeps Higgs in RAM after each line until ComfyUI restarts, and a Roleplay with every Reply spoken and rendered took Windows' commit charge to within 0.1 GB of its limit ([bench](bench/commit-charge/2026-11-30/README.md)). Leave the page file to Windows, with 30 GB or more free on its drive, close other large programs, and restart ComfyUI after a long session with voices.

The models download into ComfyUI the first time each is used (8.9 GB for Higgs). Each voice unloads the Text Model first when it's on that machine, as a render does, since Higgs takes ~10 GB of the card. On an RTX 4070 a line takes about 3.7 s per second of speech (a Mac: 0.8 s), plus ~8 s to load Higgs after a Reply. Clips come back as FLAC, and ComfyUI keeps none: they're read from its temp folder and blanked there.

## Clips

A Frame's picture made into a few seconds of video, from its Frame tab (ADR 0025). Three video models run on a ComfyUI with an NVIDIA card: **LTX 2.5**, the Default video model (Settings, Clips tab), with its own sound; **Wan 2.2 14B**, silent, nearest the picture; and **MiniMax H3 (turbo)**, with its own sound. Any of them can be picked for a clip in its Frame's Clip section, each keeping its own clip of a kind (ADR 0026). They run on the ComfyUI chosen under **Clips on** (until one is, the one pictures go to, or else the first on the Machines tab), so a Mac can send its clips to a PC's. Install each model's files from ComfyUI's own template (Templates, then Download all): **LTX 2.5** first–last-frame, **Wan 2.2 14B** first–last-frame, and **MiniMax H3** image-to-video; the Clips tab says which files that ComfyUI is missing. On an RTX 4070 with 12 GB, a 5-second clip takes about two minutes with LTX 2.5, a minute and a half with Wan 2.2, and a minute and three quarters with H3, each at its own size; the Clips tab can set each model to Small (~0.4 MP, faster) or Large (its trained size, ~0.9 MP), which takes Wan 2.2 and H3 about three times as long. ComfyUI on a Mac isn't pursued for clips.

## Music

A Roleplay's music (Settings, Music) is made by ACE Music V1 Flash, about as fast either way; "Music on" says where, or else it goes where pictures go.

- **On a Mac** there's nothing to install past uv: `python/music/make.py` fetches its Python packages and the model (10.5 GB, from [ACE-Music/ACE-Music-V1-Flash](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash)) the first time, or ahead of time with `uv run python/music/make.py --download`. It takes about 9 GB while it runs.
- **On a ComfyUI**, 0.49 or later, put `ace_music_v1_flash_int8_convrot.safetensors` (6.9 GB, from [Comfy-Org/ACE-Music-V1-Flash](https://huggingface.co/Comfy-Org/ACE-Music-V1-Flash)) in `models/checkpoints`. It needs no custom nodes and fits a 12 GB card. Settings says if the file is missing.

Where music and the Text Model share a machine, a Reply waits for a Track being made, about 40 seconds. Where it shares one with pictures, they take turns. With two machines, put it on whichever you'd rather have wait.

ACE-Step 1.5's files (`acestep_v1.5_xl_turbo_bf16`, `qwen_4b_ace15`, `qwen_0.6b_ace15` and `ace_1.5_vae`, 20 GB), which made music before, aren't used any more and can be deleted.
