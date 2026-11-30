# TTS Audio Suite upgrade log

Newest first. The procedure is in [tts-audio-suite-upgrade.md](../tts-audio-suite-upgrade.md). TTS Audio Suite speaks for the app on the Windows PC only, through ComfyUI; the Mac speaks through mlx-audio. Before this log, the pack's history (5.8.4's worker bug, [#366](https://github.com/diodiogod/TTS-Audio-Suite/issues/366), the registry's flags) is in [comfyui.md](comfyui.md#tts-audio-suite-from-the-registry-again-open-thread).

## 5.11.5 — Windows PC, 2026-11-30

From 5.10.2, with Comfy Desktop's ComfyUI 0.46.4 (Manager 4.2.2), RTX 4070 12 GB. 5.11.5 was **pending** in the registry (2026-11-29); every release from 5.8.5 to 5.11.1 flagged, so 5.8.4 is still the newest approved. Moved because the README asked for 5.9.3 or later while setup.md said "nightly", and the PC ran neither.

What changed for the app, from the changelog and the package against the installed folder:

- **The five workflow nodes have the same inputs and defaults**; Higgs v3 and Qwen3-TTS changed only an import path and their download banner.
- **Text chunking** (5.11.0): a chunk may be up to 20,000 characters (default still 400), and a long sentence or word is now split at the limit rather than kept whole. Only a line over 400 characters is affected.
- **The Shared Runtime's profile**: NumPy's cap went from `<2.3.0` to `<3`.
- **`install.py` and `requirements.txt`**: NumPy's cap lifted the same way in ComfyUI's own Python, `zyphra-textnorm` for ZONOS3, MediaPipe; the install state version 2 to 3, so a full run reinstalls.
- The rest is engines the app doesn't use: ZONOS3-Mini, MOSS, IndexTTS, Dots, Qwen3-ASR, the lip-sync and Voice Capture nodes.

How it went:

- **The Manager's switch half worked.** `cm_cli install tts_audio_suite@5.11.5` queued a switch for the next start; on it the Manager unpacked 5.11.5's zip over the folder, logged "Failed to execute management script", and restarted. 5.11.5 loaded (62 nodes), but `install.py` hadn't run, `.tracking` was 5.10.2's, and ComfyUI's own Python was unchanged (NumPy 2.2.6, transformers 5.16.1, torch 2.13.0+cu130).
- **Designing a voice then failed**: "Shared Runtime is missing or needs repair", as the runtime's recorded profile still said `numpy<2.3.0`. Rebuilt alone (the procedure's script) in 97 s; ComfyUI's own Python still unchanged, and pip named conflicts only in Dots and Fish packages inherited from it.
- **Leftovers**: 103 dev-only files (tests, scripts, `.github`, `docs/Dev reports`, `PROJECT_INDEX.md`) from the git copy installed before 5.10.0, which the registry's packages leave out (`.comfyignore`), deleted; the two YAML files the pack reads kept. Every file 5.10.2's `.tracking` listed is still in 5.11.5. `.tracking` rewritten with 5.11.5's 2,306 files.
- **A new warning at start**: F5-TTS "not installed correctly" (`f5-tts` missing). It wasn't installed under 5.10.2 either; the app doesn't use F5.

Checked through the app: a tavern Roleplay, Frame 1 spoken (the `speak` job, which designed Kael's voice first): **done in 208 s** from cold, the Text Model writing the voice's description and directing the line around Qwen3-TTS and Higgs loading. The reference clip 8.9 s at a median 69 Hz, the line 7.4 s at 76 Hz, both a deep man's voice as described ("low-mid, gravelly"). Not run: a whispered thought, a line over 400 characters, a voice saved before the move.

**ComfyUI kept Higgs's memory once.** After that line, the pack moved Higgs to the CPU ("freed 8094MB") at the app's `/free`, but ComfyUI still reported torch holding 7.9 GB and 2.9 GB of the card free ten minutes later, with nothing queued; a second `/free` released it all within ~10 s. Meanwhile the Text Model couldn't load for a thought's direction (the Ollama crash above). **Checked over three more lines** (a new tavern Roleplay without sheets, Frames 1–3 spoken in turn, the first designing its voice; ComfyUI's `/system_stats` sampled every 2 s): each time torch's ~8 GB went 3–5 s after the line ended, well inside `released`'s 30 s, the card back to 10.8 GB free, and the Text Model loaded for the next line without trouble (lines 142, 46 and 36 s). So one `/free` is enough after those lines. **Later the same evening the hold came back**, twice more: 3 lines of 8 that day, cause unknown. The app now sends a second `/free` when the card isn't back, which released it at once the one time it was needed ([bench](../bench/commit-charge/2026-11-30/README.md#a-lines-free-sometimes-doesnt-free-the-card)).

**RAM, though, stays taken**: after the lines ComfyUI held 14.8 GB of private memory (Higgs parked on the CPU, as the pack "unloads" it, until ComfyUI restarts), and Ollama's model process 16.9 GB while the 12B was loaded (it reads the whole model into memory on Windows); with both, the commit charge reached 49.3 GB, Windows growing its page file from 12.5 to 35.7 GB to fit. It fell to ~32 GB once the Text Model was unloaded for a line.
