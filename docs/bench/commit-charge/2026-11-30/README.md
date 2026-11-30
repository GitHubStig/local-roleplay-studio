# Commit charge on a 16 GB Windows PC, with voices and pictures (2026-11-30, the PC)

Whether a 16 GB Windows PC can run a Roleplay with every Reply spoken, pictured and rendered, the Text Model (Ollama), the voices (TTS Audio Suite 5.11.5) and the pictures (Qwen-Image 2.1, its Edit for the face pass) taking turns on one ComfyUI and one card. Earlier the same day the commit charge had reached 49 GB and Ollama's loads had crashed four times in a row ([upgrade log](../../../research/tts-audio-suite-upgrade-log.md)), and a render right after a spoken line had never been measured.

The PC: RTX 4070 12 GB, 16 GB of RAM, Windows 11, its page file managed by Windows (15.5 GB at the start), freshly rebooted with only Comfy Desktop (ComfyUI 0.46.4), Ollama 0.40.19's tray app, VS Code and the app open. The 12B Heretic GGUF at a 64k context; reference sheets on, as Settings have them.

`run16gb.ts` plays `tavern-arrival.yaml` (seed 7) through the replay tool's own steps, adding `speak: true` to the opening and each Message, so each Frame queues its line, its picture and its render in that order; it waits for a Frame's jobs before the next Message, as a player listening would. `sample16gb.ps1` records every 2 s the commit charge and its limit, free RAM, the page file's size, the private memory of Ollama's model process and of ComfyUI, and ComfyUI's free VRAM.

```powershell
powershell -File docs/bench/commit-charge/2026-11-30/sample16gb.ps1 -Out mem.log   # beside, stopped after
deno run -A --config deno.json docs/bench/commit-charge/2026-11-30/run16gb.ts run1
```

## Run 1: the page file as Windows manages it

- **Every job done**: 2 sheets (43 and 41 s), 5 lines (162 s for the first, designing the voice; 28–31 s after), 5 pictures, 5 renders with their face pass (95–108 s), each render straight after its Frame's line. The Cast 18 s, each Message 16 s.
- **One Ollama load crash** ("CUDA error: shared object initialization failed"), recovered by the app's retry: at the opening's picture (44 s against 16–17 s for the others), the first time the Text Model loaded after a line, with commit at 34.9 of 35.3 GB.
- **Commit came within 0.1 GB of its limit**, peaking at 38.3 GB; Windows grew the page file from 15.5 to 28.1 GB as it went, shrinking it between steps. Free RAM was under 0.5 GB for about 12 s in all.
- **ComfyUI kept what voices had loaded**: 3.4 GB of private memory before the first line, 11.5 GB after it (Higgs v3 moved to the CPU and kept, as TTS Audio Suite unloads it), 14.3 GB between steps after the first render, and up to 25.5 GB while rendering. Ollama's model process: up to 12.3 GB.

So a 16 GB PC can do it with Windows' own page file, but with nothing to spare: the tight moments are the Text Model loading with Higgs parked in ComfyUI, and a render with its face pass.

## Releasing Higgs v3 with the suite's own call (the same evening)

Why Higgs v3 stays, from TTS Audio Suite 5.11.5's code: its model manager keeps every model in `_model_cache`; ComfyUI's `/free` reaches `detach()`, which moves the model to the CPU and leaves it cached (`remove_model`'s comment: "Normal ComfyUI offloading still goes through `wrapper.model_unload()`/`partially_unload()` and remains reusable"); `detach()`'s `higgs_audio` branch only marks Higgs 2 invalid, which its loader then reuses in place, and `invalidate_all_caches()` only sets a timestamp. So matching `higgs_audio_v3` there wouldn't free anything. Only `remove_model` (or `clear_cache(engine=…)`, which the suite's `clear_engine_models` calls) drops a model, and the suite calls it only when switching engines or variants.

Tried with a temporary route in a file of its own in ComfyUI's `custom_nodes` (deleted after), calling the suite's own manager's `clear_cache(engine="higgs_audio_v3")` after a line: **ComfyUI's private memory 11.0 → 3.6 GB, the commit charge 23.2 → 15.7 GB, the card 2.9 → 10.8 GB free** ("freed 8096MB").

## A line's `/free` sometimes doesn't free the card

After the line above, the app's `/free` **didn't detach Higgs at all**: no "detached" in ComfyUI's log, the card at 2.9 GB free 30 s later. The next line's `/free` detached it as usual within seconds. It happened on 3 lines of 8 spoken that day: this one and this afternoon's, each the first after a ComfyUI start (a second `/free` minutes later released the afternoon's), and a later one, after one more restart's first line had been freed as usual. Its cause isn't known. It may explain run 1's Ollama crash, at the Text Model's load right after a line.

As `/free` only sets flags ComfyUI reads between prompts, asking twice is harmless, so the app now asks once more when the card isn't back after its wait (`server/comfyui/client.ts`), and logs it: "ComfyUI at … still holds N GB of its GPU after /free; asking again", then "let go of its GPU after a second /free" or "still holds …". **Its first time in the app, on that third hold, the second `/free` released Higgs at once** (7.9 GB held, "freed 8094MB"): 1 of 1 so far.

## Not run

**Run 2, a fixed 32 GB page file**: the owner would rather not change Windows' page file settings, so whether a fixed size avoids the crash is untested. The fixes left are the parts' own: TTS Audio Suite releasing its models when ComfyUI frees memory ([#391](https://github.com/diodiogod/TTS-Audio-Suite/issues/391)), and Ollama's load on Windows ([ollama#17380](https://github.com/ollama/ollama/issues/17380)).
