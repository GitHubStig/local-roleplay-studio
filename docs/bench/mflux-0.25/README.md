# mflux 0.24.0 against 0.25.0, through the app's own commands (2026-12-19)

The Mac (M5 Pro, 48 GB, macOS 27.3), on power, Ollama unloaded, one job at a time. `run.ts` builds each command with the app's `mfluxArgs`, `editArgs` and `upscaleArgs`; each case has a warm-up, then two timed runs. 832×1216, seed 42, each model's steps in the app, edits at 8 bits. The prompt is Kael at the tavern's window ([art-tags](../art-tags/prompts/gemma4-31b.json), index 6). The edits and the upscale all start from the same picture (Qwen-Image 2.1 on 0.24.0). The face edits are a simplified face pass: one masked edit from one view of a sheet, at the app's strengths, with a wording of the bench's own.

The whole of 0.24.0 ran first, then the upgrade, then 0.25.0 in the same order. Every package's version is in `versions-*.txt`. Times are wall clock, the model load included. Pictures and logs are in `out/`, which isn't committed.

## Results

| Case | 0.24.0 | 0.25.0 | Peak MLX memory | Pixels, mean / max of 255 |
|---|---|---|---|---|
| Qwen-Image 2.1, 25 steps, step cache 0.4 | 54.3, 54.0 s | 53.3, 52.9 s | 15.92 → 15.93 GB | 0.34 / 26 |
| Qwen-Image 2.1 Turbo, 8 steps | 34.1, 34.0 s | 32.9, 33.1 s | 15.92 → 15.93 GB | 0.36 / 28 |
| Qwen-Image 2.1 Viggle Turbo, 6 steps | 31.1, 31.0 s | 31.9, 31.9 s | 16.55 → 16.55 GB | 0.43 / 55 |
| Qwen-Image 2.1 Edit, whole picture | 89.7, 89.5 s | 76.7, 78.1 s | 13.62 → 13.32 GB | 1.12 / 81 |
| Qwen-Image 2.1 Edit, face from a sheet's view | 105.7, 105.7 s | 95.2, 95.4 s | 16.31 → 14.30 GB | 0.09 / 32 |
| Turbo Edit, whole picture | 47.9, 47.8 s | 43.1, 43.2 s | 13.49 → 12.78 GB | 0.33 / 40 |
| Turbo Edit, face from a sheet's view | 54.7, 54.7 s | 50.2, 50.1 s | 16.21 → 14.20 GB | 0.06 / 20 |
| **SeedVR2 7B**, to 2048×2992 | 86.8, 86.9 s | **33.6, 33.5 s** | 23.07 → 19.82 GB | 0.39 / 23 |
| SeedVR2 3B, to 2048×2992 | not compared | 28.7, 28.9 s | 10.44 GB on 0.25.0 | |

- **The upscale is 2.6× as fast**, the edits 8–14% faster in up to 2 GB less. The renders moved by 1 s or less either way: with one order of releases, not worth reading into.
- **The pictures look the same**: the edits and the upscale compared side by side, by eye (one picture and one seed, so not the app's whole face pass). Each release's own repeats are identical pixel for pixel, so the small differences come from the upgrade; which part of it (mflux, or MLX 0.32.4 → 0.32.5) wasn't separated.

## Cancel

Through the app's generator, sent 40% into the fourth step:

| | Qwen-Image 2.1 (2.8 s a step) | FIBO 2.0 Dev (7.7 s a step) |
|---|---|---|
| 0.25.0, SIGTERM as the app sent it | 1.83 s | 4.75, 4.81 s |
| 0.25.0, SIGKILL (the app since) | 0.13 s | 0.15, 0.14 s |

0.25.0 finishes its step before it stops for a SIGTERM. The first try of this test sent it just as a step ended, when mflux looks for one, and read 0.12–0.14 s: no change. No mflux process was left running in any run. Through the running app, a FIBO 2.0 Dev render cancelled 2.5 s into a step was gone in 0.02 s, and the queue cleared. 0.24.0 was timed only that first way (0.11–0.13 s); it has no handler, so a SIGTERM ended it at once anywhere.

## MOSS-Image, 0.25.0

The same prompt, which rendered black on 0.24.0. bf16, `--low-ram`, 16.09 GB peak (26.8 on 0.24.0):

| Steps, guidance | Seed 42 | Seed 7 | By eye, at full size |
|---|---|---|---|
| 50, 3 (mflux's own) | 238 s | 240 s | all that was asked for; the cleaner and better lit at both seeds |
| 25, 2.5 (ComfyUI's) | 122 s | 122 s | the same scene, darker and murkier; a muddled second sleeve at seed 7 |

25 steps at guidance 3 (one picture, seed 42, 125 s, run by itself) drew nearly what the 50 steps did, but as dark as at 2.5: mean brightness 20.2 of 255, against 20.3 at 2.5 and 22.7 at 50 steps.

## MOSS-Image made quicker

`run.ts`'s `moss-fast` (the Mac) and `moss-comfyui`, `-skip` and `-four` (the PC): three tavern scenes at seeds 42 and 7, wall clock. The 25- and 50-step runs on the Mac were stopped, as too long to be worth it. What came of it is in [image-models.md](../../research/image-models.md#moss-image-turbo-a-4-step-lora-on-both-machines-2026-12-19).

| | Window | Two people | Sign |
|---|---|---|---|
| Mac, 4-step LoRA | 15.5, 15.9 s | 16.4, 17.2 s | 16.9, 16.4 s |
| Mac, 4-step LoRA, 8-bit | 18.0 s | | |
| Mac, 8-step LoRA | 29.0, 31.0 s | 31.5, 31.1 s | 29.7, 29.4 s |
| Mac, 8-step LoRA, 8-bit | 31.1 s | | |
| PC, the app's 25 steps | 28.2, 25.8 s | 26.7, 26.9 s | 25.2, 24.5 s |
| PC, 25 steps, no negative | 24.4, 24.2 s | 24.4, 24.7 s | 23.9, 24.0 s |
| PC, 25 steps, no negative, layer skip | 25.3, 24.2 s | 24.4, 24.4 s | 23.9, 24.0 s |
| PC, 4-step LoRA | 9.6, 9.5 s | 9.6, 9.6 s | 9.5, 9.5 s |

## FIBO 2.0 Dev, 0.25.0

Its 50 steps in full, once each, with no 0.24.0 run beside them:

- **Render**: 437 s, 17.72 GB peak. All that was asked for, in sharp detail, though nearer a photograph than the oil painting in the prompt.
- **Edit** ("A man in a dark green leather coat.", the whole picture, at 8 bits): 1,011 s, about 20 s a step, 11.06 GB peak. The coat right, and the man, his pose and the room kept. Edit Turbo made the same edit well in the smoke check, at 4 steps.

## The app's face pass, 0.25.0

`twoPasses` once, as the app runs it, with Qwen-Image 2.1 Turbo Edit on the same picture and sheet: 71 s, 22 of them finding the head and 49 repainting it. The face took the sheet's likeness with his eyes still closed, the light and pipe kept and no seam showing; the cut on his cheek faded, as the sheet has only a faint one.

## 0.24.0, the baseline

| Case | Times | Peak MLX memory |
|---|---|---|
| Qwen-Image 2.1, 25 steps, step cache 0.4 | 54.3, 54.0 s | 15.92 GB |
| Qwen-Image 2.1 Turbo, 8 steps | 34.1, 34.0 s | 15.92 GB |
| Qwen-Image 2.1 Viggle Turbo, 6 steps | 31.1, 31.0 s | 16.55 GB |
| Qwen-Image 2.1 Edit, whole picture | 89.7, 89.5 s | 13.62 GB |
| Qwen-Image 2.1 Edit, face from a sheet's view | 105.7, 105.7 s | 16.31 GB |
| Turbo Edit, whole picture | 47.9, 47.8 s | 13.49 GB |
| Turbo Edit, face from a sheet's view | 54.7, 54.7 s | 16.21 GB |
| SeedVR2 7B, to 2048×2992 | 86.8, 86.9 s | 23.07 GB |

Each case's two pictures are identical pixel for pixel (`compare.py`). Cancel, through the app, after the third step: 0.11 s on Qwen-Image 2.1 (2.7 s a step), 0.13 s twice on FIBO 2.0 Dev (7.7 s a step).
