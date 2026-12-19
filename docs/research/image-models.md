# Image Models: findings

The evidence behind the Image Models in [models.md](../models.md): each one's trials when it was added, on mflux (Mac) and ComfyUI (Windows PC), the edits, the Upscaler, and how much of an Image Prompt each reads. Each section is dated and says which machine; numbers taken on an older mflux or ComfyUI may not hold on the current one. What changed with each mflux release (the step cache, `--low-ram`, saved copies, the repos moved to mflux-community) is in [mflux-upgrade-log.md](mflux-upgrade-log.md); ComfyUI's are in [comfyui-upgrade-log.md](comfyui-upgrade-log.md) and [comfyui.md](comfyui.md). Whether an Art Agent should write prose or tags for an Image Model is in [text-models.md](text-models.md#tags-instead-of-prose-2026-09-29).

## The first table (2026-09-25 to 2026-10-13)

The Image Model section of models.md as it stood before 2026-10-28, kept for its notes on each model; the current figures are in [models.md](../models.md).


**Use Qwen-Image 2.1** (`qwen-image-2.1`, the default since 2026-10-08), 25 steps: the model both backends run (mflux on the Mac, ComfyUI on either; "mflux and ComfyUI side by side" in [research/comfyui.md](comfyui.md)), and the one measured most here (the steps trial, the step cache and Viggle's turbo, below). On the Mac at 832×1216: 96.5 s with mflux, 55.7 s with the step cache; on the RTX 4070 through ComfyUI, ~21 s. For speed on a Mac alone, FLUX.2 Klein 4B (`flux2-klein-4b`, 4 steps, ~10–13 s) was the default until then; ComfyUI runs it too since 2026-10-15 (below).

| Model | Time per image | Notes |
|---|---|---|
| **FLUX.2 Klein 4B** | 832×1216: ~10–13 s · 512×768: ~5 s · 512×512: ~4 s | Follows the subject description (skin, hair) and keeps her consistent across Frames with a fixed seed. Peak memory ~17.6 GB at 832×1216, ~10.5 GB at 512 px. |
| FLUX.2 Klein 9B | 832×1216: ~22 s · 512×768: ~10 s · 512×512: ~8 s (4 steps) | Stages two people a little better than 4B from prose (someone up on a balcony stays up there); no better from tags. Peak memory ~28 GB at 832×1216, ~21 GB at 512 px. Not yet checked for keeping a subject consistent across Frames. |
| Z-Image Turbo (4-bit) | 832×1216: ~42 s (9 steps) | Ignored the subject's described skin tone and hair. |
| Z-Image (8-bit) | 1216×832: ~190 s (30 steps, our default) · ~155 s (25) · ~300 s (50, mflux's default) | Added 2026-10-13, measured on the Mac (M5 Pro, mflux 0.22, bfloat16). Turbo's undistilled base: real guidance (the app passes 4, as mflux's README does; mflux's own default is 0, no CFG), so each step costs ~6 s against Turbo's ~4 s. mflux-community's saved 8-bit copy (11 GB; the 4-bit one is 5.9 GB, the original ~31 GB), downloaded in ~3 min. Peak memory ~7.8 GB. **Steps:** 8 Frames of one Chain (painterly styles), rendered at 50 in the app, then again at 30 and 25 with the same prompt and seed: the same composition, figure, palette and finish each time; only small things move between them (a drape there or not, a cherub or a hand added or lost), no more often at 25 or 30 than between the two. Up close, 50 is a little smoother and 25–30 show a little more brush grain. So 30 is the default; 25 is close. |
| Krea 2 (Turbo) | 512×512: ~32 s (8 steps) | Peak memory ~39 GB. |
| ERNIE-Image Turbo | 512×512: ~18 s (8 steps) | Peak memory ~25 GB. |
| Boogu Image Turbo | 512×512: ~16 s (4 steps) | Peak memory ~29 GB. |
| Qwen-Image 2.1 | 512×512: ~23 s (25 steps) · ~38 s (40, mflux's default) | 25 steps looks as good as 40 at 512 px, so it's our default; it holds at 1024² too, where 20 hasn't settled yet ([bench/steps](../bench/steps/README.md)). Peak memory ~35 GB. |
| Qwen-Image 2.1 Viggle Turbo | 512×512: ~13.5 s (6 steps; Mac, 2026-10-14) · 1024²: ~30 s | Qwen-Image 2.1 with Viggle's turbo LoRA, an Image Model of its own since 2026-10-14 (Settings → Fast before; ADR 0016). The nearest of any model to Qwen-Image 2.1 at 25 steps: a quick preview of it ("Viggle or Qwen's Turbo", below). |
| Ming-Image 0.1 Design | 512×512: ~14 s (12 steps) | Added 2026-10-11 (mflux 0.22). A design model (posters, cards, lettering) rendering RGBA, flattened onto white (`--flatten-alpha`; the file comes out RGB). Runs the saved copy mflux's README recommends: DiT at 8 bits, its ~16B MoE text encoder at 5 (18 GB on disk; the original is 53 GB). Peak memory ~13.2 GB. From the Art Agent's kind of prose, one test scene: everything described, the sign's lettering right, painterly. *Since 2026-10-27* it runs mflux-community's 8-bit copy instead (25.2 GB: the text encoder at 8 bits, not 5): peak memory 18.5 GB at 832×1216, the same speed, lettering still right ([research/mflux-upgrade-log.md](mflux-upgrade-log.md)). |
| FIBO 1.5 (8-bit) | 512×512: ~82 s (6 steps) | Added 2026-10-12 (mflux 0.22). Bria's distilled FIBO (DMD, then DMD-R for realism): 4–6 steps at guidance 1, against FIBO's 50 at 5, so the app passes both (mflux reads it as FIBO); the test render bore them out. mflux-community's saved 8-bit copy (14 GB; CC BY-NC like FIBO). Trained on long JSON captions: a prose Image Prompt is first written out as one by FIBO's own VLM (`briaai/FIBO-vlm`, 8.3 GB, always seed 42), freed before rendering. The 6 steps took ~14 s of the 82; the rest is loading both models and the VLM writing, not timed apart. Peak memory footprint 28.7 GB. Reads up to 2048 tokens. One test scene from prose: everything described, the sign's lettering right but partly hidden behind a carved stag. **Quoted lines break it** (2026-10-12): the VLM copies a prompt's straight double quotes (a speech bubble's line) into its JSON unescaped, and mflux fails on the JSON (`JSONDecodeError`), whatever the seed (the VLM's is fixed at 42 in mflux anyway; the Frame's seed reaches only the render). The app sends FIBO curly quotes instead; the Frame that failed then rendered (832×1216: 131 s, 37.3 GB peak), its bubbles' lines legible. Removed from the app 2026-11-05, superseded by FIBO 2.0, which takes prose without a VLM ([ADR 0033](../adr/0033-no-json-captions-from-the-art-agent.md)). |
| Ideogram 4 (8-bit) | 512×512: ~57 s (20 steps) · ~36 s (12) | Added 2026-10-11 (mflux 0.22). A typography model. Runs mflux-community's saved 8-bit copy (26 GB): the same size as the FP8 original, without dequantizing at each step. Gated: accept its terms on Hugging Face and `hf auth login` once. Peak memory ~30.4 GB. A preset sets the steps (and its guidance schedule): Steps offers its three, 12 (turbo), 20 (the default) and 48 (quality). **Needs JSON captions**: from prose it stamped a line of garbled lettering across the middle of the picture (both presets); the same scene as a JSON caption came out clean, sign spelled right. Captions from the Art Agent were decided against ([ADR 0033](../adr/0033-no-json-captions-from-the-art-agent.md)). |

Ming-Image and Ideogram 4 were timed on the 48 GB Mac (2026-10-11; FIBO 1.5 2026-10-12; mflux 0.22, seed 42, with the app's own arguments, `--low-ram` included): one image each, wall time including loading, with no Text Model loaded; peak is macOS's peak memory footprint. Timings for the four before those are one test image each (2026-09-25, 48 GB Mac, no quantization, including model loading), not a comparison of how well they follow the prompt or keep a subject consistent. FLUX.2 Klein 9B (added 2026-09-29) is about twice as slow as 4B and needs twice the memory, which next to gemma4 on a 48 GB Mac is tight.

## On ComfyUI with an RTX 4070: four Image Models (2026-10-15)

Three Image Models joined Qwen-Image 2.1 on ComfyUI, each from ComfyUI's own template (`workflows/` in `server/images/comfyui/`), with Comfy-Org's files:

- **Qwen-Image 2.1 Turbo** (`qwen-image-2.1-turbo`): Qwen's own distilled DiT (`qwen_image_2.1_turbo_int8_convrot`, 7.3 GB), not mflux's Viggle LoRA (a separate Image Model, `qwen-image-2.1-viggle`). It shares Qwen-Image 2.1's text encoder and VAE. The template fixes 8 steps (`ManualSigmas`), so Steps offers only 8, and adds `QwenImage21Cache` (the prompt's part of each step kept rather than recomputed). The template's optional prompt rewriter is left out.
- **FLUX.2 Klein 4B** (`flux-2-klein-4b`, 7.8 GB, bf16: Comfy-Org has no smaller build): the template's distilled half, 4 steps.
- **Z-Image Turbo** (`z_image_turbo_int8_convrot`, 6.2 GB): 8 steps. Its template names the fp8 Qwen3 4B, but the bf16 one Klein uses (`qwen_3_4b`, 8.0 GB) is the same file in both of Comfy-Org's repos, so one download serves both.

Measured on the Windows PC (RTX 4070 12 GB, 16 GB of RAM, ComfyUI 0.40.0), through the app's own ComfyUI generator: one picture each at 832×1216, seed 42, one prose prompt (the tavern scenario's opening: two people, rain, firelight), ComfyUI's models freed before each, Ollama unloaded. The second of two passes (the first ran while a download was still writing to the disk, and was up to twice as slow):

| Model | Steps | From cold | Sampling and decoding | What it drew |
|---|---|---|---|---|
| Qwen-Image 2.1 | 25 | 32.5 s | 12.4 s | (not looked at: the reference) |
| Qwen-Image 2.1 Turbo | 8 | 12.2 s | 4.3 s | everything asked for, painterly |
| FLUX.2 Klein 4B | 4 | 9.8 s | 3.0 s | everything, but an old grey innkeeper, resting rather than polishing; the most cartoon-like |
| Z-Image Turbo | 8 | 11.4 s | 4.8 s | everything, illustrated; rain falling inside the tavern too |

"From cold" includes loading the models from disk; the rest of it is loading and the text encoder. ComfyUI filled the card for every model (~11.6 GB peak VRAM in each), so VRAM doesn't tell them apart. Not checked: keeping a subject consistent across Frames, prompts from tags, or more than one picture each.

## FLUX.3 Klein on ComfyUI with an RTX 4070 (2026-10-16)

**FLUX.3 Image Klein** (`flux3-klein`), added with ComfyUI 0.41 ([research/comfyui.md](comfyui.md), "Image Models built into ComfyUI"): BFL's distilled checkpoint (`flux3_image_klein_sd_int8_convrot`, 5.4 GB) with its Qwen3-VL-4B encoder (`qwen3vl_4b_int8_convrot`, 4.5 GB) and FLUX.2's VAE, 16 steps, no guidance, no prompt upsampler. Gated on Hugging Face (`black-forest-labs/flux-3-image-klein-comfy`: accept the FLUX Kommunity License).

Measured on the Windows PC (ComfyUI 0.41.1), through the app's own ComfyUI generator: one prose prompt written from the tavern scenario (Kael behind the bar with the letter, the traveller in the doorway, the lamp, the rainy window, the scenario's style), seed 42, 832×1216, each from cold (the generator frees ComfyUI's models after a render), Ollama unloaded, one after another:

| Model | Steps | From cold | From step 1 | What it drew |
|---|---|---|---|---|
| FLUX.3 Klein | 16 | 12.7 s, then 10.9 s | 6.3 s, 5.9 s | everything, the most detailed and painterly; Kael older than 42, his scars as red smears on his coat as well as his face; the staircase seen through the doorway, outside |
| FLUX.2 Klein 4B | 4 | 10.5 s | 3.3 s | everything; the scars as cuts on his face; her in a long coat and trousers, more modern than 18th-century |
| Qwen-Image 2.1 Turbo | 8 | 13.7 s | 4.9 s | everything, the darkest and most chiaroscuro; the letter held up in his hands |

So FLUX.3 Klein costs about as much as the other quick models on the 4070, and needs no step setting changed. Not checked: the Mac (ComfyUI or mflux), keeping a subject consistent across Frames, tags, more than one seed, and whether the Text Model's Image Prompts are full enough captions without BFL's upsampler (this prompt was, by hand).

## MOSS-Image on ComfyUI with an RTX 4070 (2026-10-19)

**MOSS-Image** (`moss-image`), added with ComfyUI 0.42 ([research/comfyui.md](comfyui.md), "Image Models built into ComfyUI"): OpenMOSS's instruction-tuned checkpoint, **Apache-2.0** and not gated, from Comfy-Org's repack (`Comfy-Org/MOSS-Image`): `moss_image_sft_int8_convrot` (5.4 GB), **Qwen3.5-9B** as its text encoder (`qwen3.5_9b_w4a8_gptq`, 7.3 GB) and a smaller FLUX.2 VAE (`flux2-vae_small`, 0.25 GB). ComfyUI's template settings: 25 steps, real CFG 2.5 with a short negative (the template's, less its "nsfw"), `er_sde`. No prompt upsampler, as for FLUX.3 Klein. `_base_` files are the checkpoint for fine-tuning, so they're never picked.

Measured on the Windows PC (ComfyUI 0.42.1), through the app's own ComfyUI generator: the same prose prompt as the 0.42 check (a traveller in a wet cloak at a corner table, a broad innkeeper with rolled sleeves setting down a mug, firelight, rain on the window), seed 42, 832×1216, ComfyUI's models freed before each, Ollama unloaded:

| Model | Steps | From cold | Peak VRAM | Least RAM free | What it drew |
|---|---|---|---|---|---|
| MOSS-Image | 25 | 24.8 s, then 25.8 s | 12.0 GB | 1.8 GB of 16 | everything asked for, and closest to the words: the innkeeper broad, sleeves rolled, setting the mug down; warm, photographic |
| Qwen-Image 2.1 | 25 | 22.6 s | 12.0 GB | 2.7 GB | everything, but the innkeeper seated across from him rather than serving; much darker |

So on the 4070 MOSS-Image costs about what Qwen-Image 2.1 does, despite its 12.7 GB of weights and two passes a step. The 16 GB of RAM held, with the least free 0.9 GB lower than Qwen's. Not checked: more than one seed or prompt, several Frames in a Session (and Ollama loaded beside it, which the RAM may not allow), tags, its layout captions (`MOSSImageLayoutPrompt`), and the Mac.

## Ming-Image on ComfyUI with an RTX 4070 (2026-10-20)

**Ming-Image 0.1 Design** (`ming-image`, the same id as mflux's) runs on ComfyUI too: it's built into 0.42.1 (`comfy_extras/nodes_ming.py`), no custom nodes. Comfy-Org's repack (`Comfy-Org/Ming-Image`, MIT): the DiT `ming_image_0.1_design_int8_convrot` (5.75 GB), its ~16B MoE text encoder Ling-mini 2.0 as **w4a8** (`ming_image_0.1_ling_mini_2.0_w4a8`, 11.9 GB) and its VAE (0.24 GB). ComfyUI's template names the int8 encoder instead, but at 18.2 GB it's more than the PC's 16 GB of RAM; the app takes w4a8 first and falls back to int8, then bf16. The `_layer_` files are Ming-Image-Layer (a picture split into layers), never picked. The workflow is the template's (12 steps, no CFG, euler, simple, `ModelSamplingFlux` at the picture's size) without its prompt enhancer (Qwen3.8-27B), and sent as RGB (`SplitImageWithAlpha`), as Qwen-Image 2.1's is; mflux flattens onto white instead, which a scene with no transparency doesn't tell apart.

It keeps the template's **Comfy Kitchen int8 attention** (`ModelAttentionBackend`): attention's queries and keys rounded to 8 bits and multiplied on the card's int8 tensor cores. Where it can't run (no NVIDIA or AMD card, as on a Mac) the node logs a warning and falls back to PyTorch's attention, so the workflow still runs there (read in ComfyUI's code; not run on the Mac).

Measured on the Windows PC (ComfyUI 0.42.1), through the app's own ComfyUI generator: one prose prompt from the tavern scenario (a traveller in a rain-soaked cloak at a corner table by the window, a broad innkeeper with rolled sleeves setting a mug down, firelight, lanterns, beams), seed 42, 832×1216, ComfyUI's models freed before each, Ollama unloaded. Ming-Image twice with each attention, alternating:

| Model | Steps | From cold | From step 1 | Peak VRAM | Least RAM free | What it drew |
|---|---|---|---|---|---|---|
| Ming-Image, Kitchen attention | 12 | 15.8–16.0 s (18.3 s the first time, its files read from disk) | 5.7–6.1 s | 10.0–10.9 GB | 1.9 GB of 16 | everything asked for, and closest to the words: the cloak beaded with rain, the innkeeper setting the mug down; painterly. A scrawled signature at the bottom right |
| Ming-Image, PyTorch attention | 12 | 16.8–17.6 s | 6.6–6.9 s | 9.7–10.4 GB | 1.9 GB | the same composition, small things moved (the window's panes, a chair); the signature too |
| Qwen-Image 2.1 | 25 | 20.8 s | 12.9 s | 11.4 GB | 4.6 GB | everything, the innkeeper standing at the table rather than setting the mug down; the traveller seen from behind |

So on the 4070 Ming-Image is a little faster than Qwen-Image 2.1, and Kitchen attention takes ~15% off its sampling (about a second at this size, more at larger ones). The 16 GB of RAM held, about as close as MOSS-Image's. Each run gave the same file each time for a seed. Not checked: more seeds or prompts, the signature's frequency (a design model's habit; a negative can't be given with no CFG), several Frames in a Session (and Ollama loaded beside it), and tags. Kitchen attention on the other ComfyUI Image Models: "Comfy Kitchen attention on every ComfyUI Image Model" (2026-11-01), below.

## Ming-Image 0.2 on ComfyUI with an RTX 4070 (2026-12-02)

**Ming-Image 0.2 Design** (inclusionAI, 2026-11-25, MIT; `ming-image-0.2`) is 0.1 with its 6B DiT, connector and heads retrained (the Ling-mini 2.0 encoder and the VAE are 0.1's, by the hashes of inclusionAI's files, 2026-12-15), in new files of the same sizes (Comfy-Org's int8 DiT 6.18 GB, w4a8 encoder 12.81 GB; 0.1's VAE). Against 0.1 on ComfyUI 0.47.0 (and again on 0.47.1, the same file), through the app's Ming workflow, three prompts (a still life, two people in a tavern, a lettered sign) at seeds 42 and 7, 832×1216, 12 steps, Ollama unloaded: the same speed (16.7–17.7 s against 17.0–18.7 s), peak VRAM (9.7–11.3 GiB) and RAM left (~2 GiB of 16). 0.2 keeps 0.1's layout for a seed, with better lighting and depth and smoother brushwork; it painted the firelight asked for where 0.1 left it out, and placed a person where asked where 0.1 didn't. The sign right in both; the signature mark stays. Picked by the owner to replace 0.1, which stays until mflux runs 0.2 (open threads). The pictures and timings are in [comfyui-upgrade-log.md](comfyui-upgrade-log.md#0471--the-windows-pc-2026-12-02).

## Ming-Image 0.2 on mflux (2026-12-15, Mac)

**0.2's weights run on mflux 0.24.0's 0.1 port with no code changes** (M5 Pro, 48 GB). Between inclusionAI's two repos, every config, the tokenizer, the Ling-mini text encoder and the VAE are the same files; only the DiT, connector and heads differ, with the same tensor names, shapes and dtypes. Those three were converted to 8 bits with mflux's own loader and saver, and put beside the text encoder and VAE of `mflux-community/ming-image-0-1-mflux-q8`. The full repo (53 GB) was not downloaded or run, nor the app's mflux generator.

Against 0.1's q8 copy, with `mflux-generate-ming` directly, 832×1216, 12 steps, three made-up prompts (a lettered tavern sign, a festival poster with four texts, two people in a tavern) at seeds 42 and 7, six pictures each, by eye at full size:

- **Lettering**: the sign right in all four. The poster right in both of 0.1's and one of 0.2's; 0.2 at seed 42 wrote the date line twice.
- **Look**: 0.2's posters are plainer (0.1 adds ornaments, and orange in the lettering). Its night street has more blue in the shadows and its tavern softer brushwork. The people and poses are close to 0.1's.
- **Signature mark**: in one of 0.2's six (the two people, seed 42), none seen in 0.1's.
- **Memory**: 21.74 GB peak MLX for both, without `--low-ram`.
- **Time**: 42 s against 44 s in the first pair, run with no other render going. The later ten (0.2 46–52 s, 0.1 42–44 s) started while the app's queue was running, so they don't compare the two.

## Ideogram 4.6 on ComfyUI with an RTX 4070 (2026-12-10)

**Ideogram 4.6** (Ideogram, 2026-12; [ideogram-ai/Ideogram-4.6-dev-Comfy](https://huggingface.co/ideogram-ai/Ideogram-4.6-dev-Comfy), gated, under a non-commercial licence) runs on ComfyUI 0.48's core nodes: an 8.9 GB int8 DiT (9.59 GB on disk), the same Qwen3-VL 8B int8 encoder as Qwen-Image 2.1 (read through ComfyUI's `ideogram4` type), the FLUX.2 VAE, 12 steps with `Ideogram4Scheduler`'s 4.6 profile, and a "magic prompt": a 0.84 GB LoRA on the encoder, with which `Ideogram46MagicPrompt` rewrites the prompt into the JSON caption the model was trained on. [ADR 0033](../adr/0033-no-json-captions-from-the-art-agent.md) left open whether Ideogram 4's successor reads prose; 4.6 does.

The Windows PC (ComfyUI 0.48.0, RTX 4070), 832×1216, the template's graph through the app's ComfyUI client, three made-up prompts (the tavern still life; Kael seated at a corner table and Elara standing at the bar holding a lantern, looking back at him; a sign reading "THE DROWNED LANTERN" over a rainy street), each as written and through the magic prompt, seeds 42 and 7, Ollama unloaded:

- **As written, the prose renders right**: the sign's words spelled and lettered cleanly at both seeds, with none of Ideogram 4's stamped lettering (ADR 0033); Kael seated cloaked with a mug and Elara in grey at the bar with the lantern, at both (neither turned to look back at him); the still life painterly, all three things and the fire there. 15.5 s a picture (its 12 steps 6–7 s), peak VRAM 11.0–11.2 GiB, 7.6–7.9 GiB of RAM free.
- **The magic prompt makes things up**: its captions (2,600–4,700 characters) added patrons and a sleeping cat to the tavern, signs nobody asked for ("THE RAVEN & ROSE", "THE ROYAL OAK EST. 1184"), a cat on a step and a green lantern by the sign, Elara's dress red where the prompt says grey; and one still life (seed 7) came out a photograph, the candle a tea light. Richer light and depth, but not the picture asked for, and 40–54 s a picture, as the encoder writes the caption first. So the app leaves it out.
- **Taken up** as `ideogram-4.6` (the owner, the same day), the template without the magic prompt, with Comfy Kitchen's int8 attention as every ComfyUI Image Model has: through the app's `comfyuiImageGenerator`, the three prompts at seed 42 came out as above, in 15.1–15.3 s (the 12 steps 5 s).

Each picture by eye at full size; one run each, not a bench. Not tried: other sizes, a picture with more than two people, longer prompts, and the Mac (mflux has Ideogram 4 only).

**Its edit** (the same day, the owner having read that it edits well), from the template `image_ideogram_4_6_image_edit`: the picture as the first reference (`ReferenceMultiLatent`), an empty latent, the same 12 steps, then `Ideogram46Snapback`, which puts back every pixel the edit didn't move by 15 levels or more after a blur, so a picture doesn't drift over repeated edits. Four edits by instruction at seed 42 on the PC (the candle made an oil lamp on the Qwen-Image still life; on Ideogram's own tavern picture, Elara's dress made deep green, and Kael made to smile; the sign's words changed to "THE SILVER STAG"), against the app's FLUX.3 Klein and Qwen-Image 2.1 edits with nothing painted:

| Edit | Ideogram, as written | Ideogram, magic prompt | FLUX.3 Klein | Qwen-Image 2.1 |
|---|---|---|---|---|
| Candle to oil lamp | right | right | right | right |
| Dress to green | the bodice only | the bodice only | right | right |
| The sign's words | right, only the words changed | right | right | right |
| Kael smiles | no change | a small smile | made Elara smile | a clear smile |
| Pixels left exactly | 88–93% | 88–96% | 2–8% | 12–17% |
| Time | ~18 s | 28–32 s | ~16 s | ~24 s |

- **Snapback is what keeps the rest**: the others redraw the whole picture a little. It's also what undid the dress's dark skirt: without it the whole dress went green; at a threshold of 8 too, but then the sign edit kept 32% of the picture rather than 93%, the lamp 78% rather than 92%, and at 4 little. So the template's 15 stays, and a change in a dark area is painted.
- **The magic prompt** reads the picture when editing, so it made nothing up here (captions of 960–1,676 characters), and it got a small smile where the instruction alone didn't; it costs ~12 s. Left out, as in the generator: Qwen-Image 2.1 Edit already does expressions best.
- **Painted areas**: started from the picture under a noise mask, as FLUX.3 Klein's edit is, it barely changed the area (the candle stayed a candle; the dress went green only at the top). Edited whole from the empty latent as the template does, with Snapback given the mask so it keeps all of the painted area and the picture pasted back outside it, both came out right, nothing outside the area changed, and no seam showed at a box's edge (the background just inside differs a little).
- **Taken up** as `ideogram-4.6-edit` (the owner), ComfyUI only, without the magic prompt: through the app's `edit`, the two whole edits as above (92% and 93% left exactly, ~18.5 s) and the two painted ones right (~18.3 s).

Not tried then: other seeds and pictures, several painted areas, reference pictures and faces; the last two since, below.

**For the face pass: the better likeness, but it loses the expression** (2026-12-18, the PC, ComfyUI 0.49.2, sent from the Mac). The app's own face pass (`twoPasses`, its instruction as it is) with `ideogram-4.6-edit`, in a scratch copy where the edit takes the sheet's view as its second image (`ReferenceMultiLatent`'s `images.image1`): four renders of the showcase tavern Session (one by Krea 2 + LoRA, one by MOSS-Image, two by Qwen-Image 2.1 Turbo), Kael and Elara in each, two seeds, beside the Qwen-Image 2.1 Edit pass each already had. By eye:

- **The face and the light are better than Qwen's**: Kael took his sheet's beard and scars on every seed and kept the scene's light, where Qwen turned him amber on Krea's render. ~19 s a face, against ~30 s for the saved Qwen passes.
- **The expression goes to the sheet's**: his fear became a glare at both seeds, and his smile faded at one of two. Keeping the moment is why the face pass is a pass of its own (ADR 0045), so it isn't the default.
- **Starting part-way from the render didn't help**: with the first one or two of its 12 steps skipped (`SplitSigmas`, the render's latent), three pictures at two seeds each came out much as from noise. Skipping more, its magic prompt, and other wordings are untried.
- **Offered as a choice** (the owner, the same day; `EDIT_MODELS`' `faces`, with a note of what it can change), from noise always. Through the app from the Mac, with edits set to the Mac's mflux, the pass went to the PC's ComfyUI by itself: two faces in 38 s, after 27 s finding the heads. On the cases left, two seeds each on the PC: Elara's tears kept on 4 of 4; a cut just made kept on 4 of 4, an earlier edit's cap on 2 of 4 (the Turbo kept 4); the Lantern of Vael took its sheet's shape on 4 of 4 with no face in its glass, but lost its glow on all and shrank where it was held.
- **On the Mac since 2026-12-19**, with mflux 0.25.0: the next section.
- **It turns a head to the view it's given**: Elara turned the wrong way at one seed, from a view of the wrong side ([the head finder's mistake](people-in-pictures.md#which-side-a-head-faces-2026-12-18)); with the right one she didn't.

## Ideogram 4.6 on the Mac (2026-12-19)

The Mac (M5 Pro, 48 GB, mflux 0.25.0, `--low-ram`, 12 steps, Ollama unloaded) beside the PC (RTX 4070, ComfyUI, int8), through the app's own arguments, by eye at full size. Scripts and how to run them: [bench/ideogram-4.6](../bench/ideogram-4.6/README.md).

**Taken up** as `ideogram-4.6` and `ideogram-4.6-edit` on mflux, from [OsaurusAI's 8-bit copy](https://huggingface.co/OsaurusAI/Ideogram-4.6-dev-mflux-8bit), and Ideogram 4 removed (the owner).

| | Time | Peak (footprint) |
|---|---|---|
| PC, int8 | 16–19 s | not measured |
| Mac, full weights (bf16) | 65–76 s; 158 and 144 s for two, cause unknown | 35–36 GB |
| Mac, mflux's own 8-bit, converted as it loads | 56–68 s | 23 GB |
| Mac, OsaurusAI's 8-bit copy (the sign, twice) | 55–58 s | 20 GB |

- **Renders hold up**: the bench tavern's three scenes (a sign, one man, two people) at seed 42 as good as the PC's, "THE DROWNED LANTERN" spelled right in all.
- **8-bit is as good as the full weights** in those and in nine Scenarios' styles: faces, hands, lettering and style alike, some nearly the same picture, the rest as different as another seed's. It saves memory, not time.
- **It adds people**, on both machines: a fourth in a scene of three, a second Red beside the wolf, a second tiger. At seed 42, in two of the nine scenes on the PC, five on the Mac at full weights and four at 8-bit; those five scenes again at seed 7, two on the PC and one on the Mac, so 4 of 10 and 5 of 10. The scenes were picked for having gone wrong, so the usual rate is lower. The one with three people went wrong every time. MOSS-Image had the number right in all nine at seed 42.
- **The 8-bit copy isn't quite mflux's own conversion**: the text encoder is the same, and 504 of the transformer's 529 tensors; 25 differ, 23 of them in under 300 of 9.4 million values, the other two (the timestep's) in more, about as near the full weights. The sign came out the same by eye, not pixel for pixel. `mlx-community/Ideogram-4.6-dev-8bit` matches mflux in all 25, so it may be the exact one (the rest not checked). mflux-community has none yet.

**Edits**, seed 42, one picture each: 71–79 s and 26–27 GB on the Mac, 18–23 s on the PC.

- **A sign's words changed**: right on both, the letters a little rougher on the Mac; 85% of the picture left exactly, 88% on the PC.
- **A brown coat made dark green, unpainted**: only partly green on both, as the snapback puts a dark area back. **Painted**: nearly the whole coat on the Mac, one cuff left brown and a faint pale patch at the area's edge; on the PC the sleeves stayed brown. mflux's edit takes no mask, so it runs with `--no-snapback` and the app pastes the rest back.
- **A face from a sheet's view**: a good likeness on both, with a line across the neck on the PC and none seen on the Mac; but closed eyes came out open on both, as the sheet has them. So it stays a choice, not the default.

**Through the app** (the public tavern as a one-Frame Storyboard with reference sheets, seed 7, all on mflux): a render in 61 s, with both people right; a painted edit in 73 s, the shirt green inside the area and everything outside it as it was; and a face pass of two people in 203 s, 41 of them finding the heads. Both faces blended in with no seam seen, Kael's anxious look kept, though his head turned a little further to the side.

Not tried: longer prompts than these, other sizes, and the 8-bit copy in the nine styles (they ran on mflux's own conversion).

## Krea 2 on ComfyUI with an RTX 4070 (2026-11-01)

**Krea 2 Turbo** (`krea-2`, the same id as on mflux), from ComfyUI's template `image_krea2_turbo_t2i_int8`: 8 steps, CFG 1 with a zeroed negative, euler, simple, without the template's optional prompt rewriter and style LoRA, plus Comfy Kitchen's int8 attention as on every ComfyUI Image Model. ComfyUI's other template, `image_krea2_turbo_t2i`, is the same workflow on the fp8 DiT (`krea2_turbo_fp8_scaled`), so the app takes either, int8 first. Not bf16: it is the biggest build, and too big for the PC's 16 GB of RAM. Comfy-Org's files (`Comfy-Org/Krea-2`): the DiT `krea2_turbo_int8_convrot` (13.5 GB) and Qwen-Image's first VAE (`qwen_image_vae`, 254 MB, not 2.1's). The template's text encoder is `qwen3vl_4b_fp8_scaled`, but ComfyUI recognises Krea 2's encoder as a Qwen3-VL-4B (`CLIPLoader` type `krea2` reads 12 of its layers), so the PC runs it on the `qwen3vl_4b_int8_convrot` that FLUX.3 Klein and FIBO 2.0 use, saving a 5.2 GB download. Krea's own fp8 build comes first where it's installed, as on the Mac's ComfyUI.

On the Windows PC (ComfyUI 0.43.2, Ollama unloaded), through the app's own ComfyUI generator: the tavern scenario's Opening as prose, seed 42, 832×1216, from cold (ComfyUI's models freed before each), twice: **17.1–17.9 s**, of which 8.8–9.1 s from the first step to the picture. It drew everything asked for: Kael behind the bar with the letter, looking warily across at the traveller in the open doorway, rain behind her and on the leaded window, the oil lamp lighting him, browns and amber, painterly. On the shared int8 encoder it showed no sign of a mismatch. Peak VRAM was 11.4 GB of 12.3 (nvidia-smi, sampled every 0.5 s on a third and fourth pass, which ran 19.5–21.3 s with the sampling going): it fills the card like every ComfyUI Image Model. Free RAM went from 5.7 GB of 16 before the render to 1.9 GB at its lowest, with the desktop's own ~10 GB in use. That's against 11–12 s for the other 8-step models here (Z-Image Turbo, Qwen-Image 2.1 Turbo), and 84–85 s for Krea 2 on mflux on the Mac.

Not checked: Krea's own fp8 encoder beside the int8 one, more prompts or seeds, two-person staging (where Krea 2 did best on mflux, research/text-models.md), and running the workflow on the Mac's ComfyUI.

**Krea 2 + LoRA** (`krea-2-lora`), the same day: Quiho's refusal-reduction LoRA (`Krea2_TextFusion_Refusal_Reduction`, 28 MB, ungated, in ComfyUI's `loras`) at 0.8, as on mflux, through `LoraLoaderModelOnly` after the DiT, as the template loads its style LoRA. On the int8 DiT ComfyUI attached its 32 patches with no unloaded keys logged. The same prompt and seed: 17.3–18.2 s from cold, 8.8–9.1 s sampling, as without it; the same file both passes. It changed the composition (a closer shot, the traveller just inside with a hand on the door, more clutter on the bar, the lamp lighting Kael less from below), still with everything asked for. That prompt has nothing a model would refuse, so what the LoRA is for was not tested.

## MiniMax H3 Image on ComfyUI with an RTX 4070 (2026-11-11)

ComfyUI 0.45.0 added MiniMax H3 Image ([#17655](https://github.com/Comfy-Org/ComfyUI/pull/17655)): text-to-image and editing with reference pictures in one checkpoint, H3's 33B DiT without its audio stream, distilled to 6 steps at CFG 1 ([model card](https://huggingface.co/MiniMaxAI/MiniMax-H3-Image)). Tried on the Windows PC (ComfyUI 0.45.1, comfy-kitchen 0.2.41, RTX 4070 12 GB, 16 GB of RAM), not in the app: a scratch workflow from ComfyUI's `image_minimax_h3_image_t2i` and `image_minimax_h3_image_edit` templates (`UNETLoader`, `CLIPLoader` type `minimax`, `MiniMaxH3ImageConditioning`, `ConditioningZeroOut` as the negative, `KSampler` 6 steps, CFG 1, euler, simple) without the templates' prompt expander, sent through the app's `runWorkflow`. Files: Comfy-Org's int8 DiT (`minimax_h3_image_pruned_int8_convrot`, 21.0 GB) and VAE (`minimax_h3_image_vae_fp16`, 1.2 GB), downloaded for this; the text encoder is the nvfp4 Qwen3-VL 32B the PC already had for H3's clips (the same file). Prompt: the Art Agent's prose for Frame 9 in `docs/bench/art-tags/prompts/gemma4-31b.json`, seed 42, each run from cold, Ollama unloaded.

| Run | From cold | To the first step | Sampling | Peak VRAM |
|---|---:|---:|---:|---:|
| 832×1216, Kitchen attention (twice) | 35.0–36.7 s | 16.9–17.2 s | 16.1–16.8 s | 11.2 GB |
| 832×1216, PyTorch attention | 34.2 s | 17.1 s | 15.1 s | 11.2 GB |
| 1664×2432 (~4 MP, the size it's tuned for), Kitchen | 36.2 s | 17.3 s | 15.1 s | 11.2 GB |
| Edit, the whole of a Qwen-Image 2.1 render (832×1216) as `<Picture 1>` | 37.0 s | 20.0 s | 15.0 s | 11.2 GB |

- **About 35 s a picture, at any size up to 4 MP**: sampling took the same ~2.5 s a step at 1 MP as at 4 MP, so it is bound by streaming the 21 GB DiT from the SSD each step (Dynamic VRAM), not by computing. Against the same prompt and size on the same day: Qwen-Image 2.1 20 s, FLUX.3 Klein 11 s, FIBO 2.0 Turbo 9.5 s.
- **Comfy Kitchen's attention does nothing here**: with and without it, the same file to the byte. (It takes 24–40% off H3's clips, research/video-models.md.)
- **The pictures**: at 832×1216 an oil painting with the prompt's people, the stairs, the lamp and the towel, but Kael older and more battered than "42, lean", and Elara leaning over the stair rail with her legs showing oddly through the balusters. At 4 MP a cleaner, more coherent picture (Elara on the balcony, Kael pointing up from the foot of the stairs, a lamplit bar behind), in a flatter, greyer illustration style; Kael again older and coarser-faced. Neither better than Qwen-Image 2.1's render of the same prompt; the owner found the people deformed and the pictures ugly, so it was dropped, and its DiT and VAE deleted the same day (the text encoder stays, for H3's clips).
- **The edit held the picture**: the people, poses, light and composition stayed as they were. Told to make "the lit candles on the tables" tall green candles where there were none, it added a dozen green candles about the room (Qwen-Image 2.1 Edit, given the same instruction, added a candelabra and a table of them).
- One prompt and seed each, so not a quality verdict. Not checked: the w4a8 DiT (12.6 GB, which this card runs natively), multiple reference pictures, the template's prompt expander, masked edits, and the Mac (where H3's clips, with the same text encoder and a DiT of the same size, didn't fit: research/comfyui.md, "Memory and speed").

## mflux 0.23: FLUX.3 Klein and Qwen-Image 2.1 Turbo on the Mac (2026-10-17)

mflux 0.23 (2026-10-16) runs two Image Models the app had only on ComfyUI, so both are now mflux Image Models too, under the same ids: **FLUX.3 Klein** (`flux3-klein`, `mflux-generate-flux3`, the distilled checkpoint: 16 steps, no guidance; 20.3 GB from Black Forest Labs' gated repo, and since 2026-10-27 18.5 GB from mflux-community's ungated copy) and **Qwen-Image 2.1 Turbo** (`qwen-image-2.1-turbo`, Qwen's own 8-step checkpoint through `mflux-generate-qwen-2.1`, no CFG, no step cache; 32.5 GB).

Measured on the Mac (M5 Pro, 48 GB, 2026-10-17, mflux 0.23, float16, `--low-ram`, as the app runs them), one tavern prompt (two people, a letter, lamps, rain), seed 42, times including the model load:

| Image Model | 832×1216 | 512² | Peak memory | The picture at 832×1216 |
|---|---|---|---|---|
| Qwen-Image 2.1, 25 steps, step cache 0.4 | 55.9 s | | 16.7 GB | everything asked for, painterly |
| Qwen-Image 2.1 Viggle Turbo, 6 steps | 30.2 s | | 18.0 GB | nearly the same picture as 25 steps |
| **Qwen-Image 2.1 Turbo**, 8 steps | 33.2 s, 33.4 s | 11.7 s | 16.9 GB | everything; a little cleaner, less brushy than 25 steps; reruns pixel-identical |
| **FLUX.3 Klein**, 16 steps | 40.9 s, 39.2 s | 11.6 s | 13.3 GB | everything, the most detailed (bottles, more lamps, the rain lit), the only one showing the scars; but the man made old and grey, as on the PC |

**Qwen Turbo below 1024 px**, as mflux warns: at 512² the picture has a fine crosshatched grid over it, seen when zoomed. Not at 832×1216. **Qwen Turbo's text encoder is Qwen-Image 2.1's**: all 750 tensors byte-identical, only split into one file instead of four, so 17.5 GB of its 32.5 GB repeats what's on disk (the Hugging Face cache never shares files across repos, so a fresh install that runs both stores it twice too). Its VAE is the base VAE cast to bf16 (all 238 tensors equal after the cast; 0.7 GB against 1.4). Its transformer is distilled: 234 of 297 tensors differ. Rechecked 2026-10-18 with MLX array comparisons as well as byte hashes, with the transformers as a control. Not checked: either model over many Frames, or keeping a Subject consistent.

The 0.22 to 0.23 upgrade itself is in [research/mflux-upgrade-log.md](mflux-upgrade-log.md#0230--mac-2026-10-17).

Also in 0.23, not used yet: `mflux-generate-flux3-edit` (up to ten reference images, a lighter candidate for Subject consistency than Qwen-Image 2.1's edit; open-threads.md), FLUX.3 LoRAs, and `mflux-generate-krea2-controlnet` (Krea 2 Turbo from a depth map).

## MOSS-Image on mflux 0.24.0 (2026-10-27, Mac): added, but black

Added as `moss-image` (the same name as on ComfyUI, "MOSS-Image on ComfyUI", above), from mflux-community's bf16 copy (26.2 GB; Apache-2.0), with mflux's own 50 steps and guidance 3 (ComfyUI's template runs 25 and 2.5; not compared on mflux). Measured on the Mac (M5 Pro, 48 GB, mflux 0.24.0, 832×1216, seed 42, `--low-ram`, bf16): download 633 s; peak MLX memory 26.83 GB; a 50-step render took 249 s and 246 s from cache, **but the picture is black**: mflux 0.24.0's Qwen3.5 text encoder returns NaN for prompts over about 200 tokens, and every Image Prompt is longer. So the times above are of a run that drew nothing. Fixed in 0.25.0 (next). Details and the prompt-length bisect: [mflux-upgrade-log.md](mflux-upgrade-log.md).

## MOSS-Image on mflux 0.25.0 (2026-12-19, Mac): it draws

mflux 0.25.0 fixes the black pictures. The bench tavern's Kael at the window (832×1216, `--low-ram`, bf16, seeds 42 and 7; [bench/mflux-0.25](../bench/mflux-0.25/README.md#moss-image-0250)): everything asked for at both seeds (the pipe, closed eyes, scars, rain, an oil painting's dark and amber). **50 steps at guidance 3** (mflux's own) took 238–240 s; **25 at 2.5** (ComfyUI's) 122 s, darker and murkier at both, with a muddled sleeve at one. Peak 16.1 GB either way. So the app kept 50 and 3 at first (25 since the nine styles, below). Through the app, the tavern Chain's Opening Frame (1216×832, two people, 231 s): Kael at the bar with the letter, Elara in her wet cloak, each as described, though she stands at the bar rather than by the door. Beside ComfyUI's pictures, at 8 bits and with the step-distilled LoRAs: the next section. **25 steps at guidance 3** (the same day, one picture, seed 42): 125 s, and nearly the 50-step picture, its staircase included, where guidance 2.5 drew a plain floor. But it's as dark as at 2.5: mean brightness 20.2 of 255 against 20.3, and 22.7 at 50 steps (at seed 7, 15.6 at 25 steps and 2.5, 17.8 at 50 and 3). So the guidance changed what was drawn, and the steps how light it came out.

**25 steps at guidance 2.5 and 3, in nine styles** (the same day, the Mac; one Image Prompt each from nine of the example Scenarios, 1216×832, seed 42), to see whether the Mac's default can go from 50 steps to 25. The two guidances gave nearly the same picture, within 3 of 255 in mean brightness every time, with nothing harsh at 3. Every style looked finished at 25 steps, and the six brighter scenes are as light as the PC's or near it (94–154 against 86–157). The three dark ones are darker than the PC's: the camp at night 22 against 45, the woodcut 28 against 37, the crime comic 31 against 37. 123–128 s a picture with the Mac to itself.

**50 steps beside 25, in the same nine styles: the default is now 25** (the same day, the Mac; guidance 3, seed 42, 1216×832, by eye at full size; the owner agreed). Nothing looked unfinished at 25. Six scenes were nearly the same picture, with small things clearer at 50 in three (a whistle, a paw, a weathered face); the crime comic kept its layout but turned one man's head. The other two moved further, and 25 was closer to the words in both: the watercolour was staged anew at 50, with two mugs where one was asked for, and the Impressionist field gained a second plume of smoke. The three dark scenes came out 8–12% lighter at 50 (the camp 22.4 to 24.6, the woodcut 27.6 to 30.8, the crime comic 31.1 to 33.7), still darker than the PC's 25 steps at guidance 3 (43.1, 36.4, 37.0), so the steps aren't the main reason the Mac's are darker; what is isn't known. The rest changed by 4% or less. 229–265 s at 50, the later renders of the batch the slower. The player can still pick 50. Not checked: a second seed in these styles.

## MOSS-Image Turbo: a 4-step LoRA, on both machines (2026-12-19)

**Taken up** as `moss-image-turbo` (the owner): MOSS-Image with [lvladikov's 4-step LoRA](https://huggingface.co/lvladikov/MOSS-SFT-Distill-4step-LoRA) (Apache-2.0, 0.6 GB), so the Mac has something as quick and as good as ComfyUI's 25 steps. Three scenes of the bench tavern (Kael at the window, Kael and Elara, a sign reading "THE DROWNED LANTERN") at seeds 42 and 7, by eye ([bench/mflux-0.25](../bench/mflux-0.25/README.md#moss-image-made-quicker)):

| | Time | Peak | By eye |
|---|---|---|---|
| PC, ComfyUI 0.49.3, 25 steps, guidance 2.5 | 25–28 s | not measured | painterly, the roughest brushwork; the sign right |
| **PC, 4-step LoRA** (int8) | **9.5–9.6 s** | not measured | painterly, crisper; the sign right |
| **Mac, 4-step LoRA** (bf16) | **16–17 s** | 16.1 GB | the same look as the PC's |
| Mac, 4-step LoRA, `-q 8` (one picture) | 18 s | 9.4 GB | the same man, the window and floor changed |
| Mac, [lodestones' 8-step LoRA](https://huggingface.co/lodestones/MOSS-Image-SFT-8-steps-dmd) | 29–32 s | 16.1 GB | darker, nearer a photograph, raindrops in a dot pattern; the sign right |

- **Its seeds look more alike** than the 25 steps' do: the same pose from the same side, where the 25 steps change it.
- **Sampled the same on both**: guidance 1 (one pass a step, so no negative prompt) on the noise levels it was trained on, 1.0, 0.91, 0.717 and 0.024, which mflux's own schedule gives. ComfyUI's `simple` scheduler misses them, so the workflow names them (`ManualSigmas`, euler). ComfyUI takes the author's `_comfyui` file, which makes up for what its merge loses. The author measured it on the bf16 MOSS file, not the int8 one used here.
- **The 8-step LoRA was dropped**: a work in progress, trained on JSON captions and for a sampler mflux doesn't have.
- **ComfyUI's negative prompt and layer skip hardly matter** (25 steps, the same six pictures): with the negative empty, and with that and the template's `SkipLayerGuidanceDiTSimple` on layer 22, the composition, faces and lettering stayed, and only small things moved. 24–25 s either way: an empty negative still costs its pass, and only guidance 1 saves it. The workflow stays as the template has it, with the skip off.

- **It keeps the style** (the same day): one Image Prompt each from nine of the example Scenarios (watercolour, Impressionist, a 1980s slasher film, Technicolor, anime, a woodcut, a pulp fantasy cover, a crime comic, a newspaper comic), 1216×832, seed 42, on the PC at 25 steps and as the Turbo on both. Every style came through on all three, with up to three people right. The two Turbos staged each scene nearly alike; against the 25 steps they're crisper and more contrasted, and stand nearer their subject (a wide shot asked for came out closer), with less of the Impressionist's loose brushwork. 9.6–10.1 s on the PC and 16–18 s on the Mac.

Not tried: the author's 2-step LoRA, more than three people, the nine styles at a second seed, and the bf16 MOSS file on the PC.

## FIBO 2.0 Dev on mflux (2026-10-27, Mac)

Added as `fibo-2.0` (the same name as on ComfyUI, "FIBO 2.0 on ComfyUI", above), `mflux-generate-fibo2` on mflux-community's bf16 copy (25.1 GB; not gated, CC BY-NC like Bria's own; Bria's repo is gated). Measured on the Mac (M5 Pro, 48 GB, mflux 0.24.0): 832×1216, seed 42, `--low-ram`, bf16, with the app's prose Image Prompt (the tavern one, 350 tokens, a sign reading "THE RUSTY LANTERN"), first through `--expand-prompt`, then as plain prose. Download 796 s. A repeat of each render gave a byte-identical picture.

| | Wall clock from cache, including loads | Peak MLX memory |
|---|---|---|
| 50 steps, guidance 5 (mflux's, the model card's and ComfyUI's), with `--expand-prompt` | 513 s, then 505 s | 17.85 GB |
| 30 steps, `--cfg-end 0.6` (mflux's faster setting), with `--expand-prompt` | 292 s | 17.85 GB |
| 50 steps, guidance 5, plain prose (no VLM) | about 410 s (a render beside a download, so not timed for the record) | not kept |
| FIBO-vlm alone, writing the caption | 92 s (load 5.4 s, writing 86.5 s, 5,762 characters) | 11.88 GB |
| The same prose, ComfyUI on the RTX 4070 (int8, no VLM, 50 steps, CFG 5) | 62.8 s, then 60.7 s | not measured |

- **The VLM is about 92 s of the 505 s** (a fifth), and about a third of the 30-step run. A JSON caption written by the Art Agent would skip it, but FIBO 2.0 takes prose, so none is written ([ADR 0033](../adr/0033-no-json-captions-from-the-art-agent.md)).
- **The pictures**: on mflux both people, the letter in Kael's hand, the doorway behind him, the sign spelled right (though the VLM's `text_render` was empty), rain on the window. Photographic, though the caption's `style_medium` is "oil painting" (it also adds a `photographic_characteristics` block), and the lamp doesn't light his face from below. The 30-step picture has the same scene and elements (mean difference 14.5 of 255, PSNR 18.9 dB, a letter on the bar and a window curtain are new). On ComfyUI the same words give a real oil painting, with the sign spelled right (broken over two lines) and a signature-like mark at the bottom left, but Kael left of the doorway rather than in the foreground. One prompt, one seed each.
- **`--expand-prompt` made it worse here.** Four pictures of the same prompt and seed: mflux with the caption is photographic, with Kael in the foreground; mflux with plain prose is an oil painting, with the composition and style close to ComfyUI's prose picture; ComfyUI given the same VLM caption is still a painting. So the photograph came from mflux's caption path (it drops empty fields and scores and sends a compact caption; not checked), not from the weights. One prompt and one seed. mflux's README says prose "works less well"; not seen here.
- **The app's entry**: 50 steps, guidance 5, plain prose (no `--expand-prompt`: the VLM is about 92 s more, and the picture was the one that missed the style asked for); Settings' Steps offer 50 or 30 (`--cfg-end 0.6`, as mflux's README suggests). No `float16` (not tried) and no Quantize measured: converting as it loads has not lowered the peak or sped up anything elsewhere (below), and 17.85 GB fits without it.
- **Quoted lines** pass through straight. FIBO 1.5's VLM broke on them, and this one's captions passed mflux's caption check for five prompts (including `says "Yo!"` and a sign reading "OPEN", about 50–67 s each); with plain prose the VLM isn't used at all, so no `curlyQuotes`.
- **Edit**: `mflux-generate-fibo2-edit` runs on the community Dev copy (no refusal for missing `config.json`, unlike Qwen-Image 2.1's): "Replace the mug with a pewter tankard" at 8 steps took 151 s, peak 18.79 GB, and swapped the mug for a tankard. With `--mask-path` (a box over the mug) 154 s, but the picture changed outside the mask too (mean 6.6 of 255, up to 245), so mflux doesn't paste the rest back as the app's ComfyUI edit does. *In the app* (2026-11-02, Mac, mflux 0.24): both FIBO 2.0 edit models run on mflux, with the mask as `--mask-path` and the result pasted back through it in the server (`pasteBack`, the same blend as ComfyUI's `ImageCompositeMasked`). Edit Turbo through the app's mflux generator (bf16, `--low-ram`, 4 steps, seed 43), a box over the mug on a Turbo render at 832×1216, "A pewter tankard of foaming ale": 40.9 s from cache, a tankard in place, no pixel outside the box changed (largest difference 0); the foam's top was cut flat by the box's hard edge. Dev Edit at its 50 steps not timed.
- **Not tried**: a LoRA, Quantize or the saved q8 (13.4 GB), more prompts or seeds, `float16`, keeping people consistent across Frames, and Windows (no mflux).

## FIBO 2.0 Turbo on mflux (2026-10-27, Mac): Dev's picture in 21 s

Added as `fibo-2.0-turbo`: Bria's **Edit Turbo** checkpoint (Dev distilled to 4 steps without guidance; CC BY-NC) run as a generator, which mflux's README says it can do (`mflux-generate-fibo2 --model mflux-community/fibo-2-0-edit-turbo-mflux-bf16 --base-model fibo2-edit-turbo`). Download 360 s for 25.1 GB. Same Mac, prompt, seed and size as Dev above, bf16, `--low-ram`, 4 steps (mflux's default, guidance 1):

| | Wall clock from cache | Peak MLX memory |
|---|---|---|
| Plain prose | **21 s** | 17.40 GB |
| With `--expand-prompt` | 114 s, then 117 s (the repeat gave the identical picture) | 17.49 GB |

- **The picture from plain prose** is an oil painting with both people, the letter in Kael's hand, the lamp on the bar, rain at the window and the sign spelled right (over two lines): as good on this prompt as Dev's 505 s one, in about a twentieth of the time and with the same memory. One prompt and one seed, with no side-by-side against Dev over several scenes yet.
- **The app's entry**: no `--expand-prompt`, and a single step preset (4), so Settings' Steps, whatever they are, render at 4. mflux's own default guidance of 1 isn't passed.
- **Not tried**: more prompts and seeds, Quantize or the q8 copy (13.4 GB), a LoRA, keeping people consistent across Frames, and the edit command with it ([open-threads.md](../open-threads.md)).

## Iris-3B and its Turbo on mflux (2026-11-02, Mac): a picture in 9 s, or 102 s from the base

Added as `iris-3b-turbo`: Speridlabs' Iris-3B Turbo (Apache-2.0), a 3B model that paints in pixels rather than a VAE's latents, distilled to 4 steps without guidance, with Qwen3-VL-4B's language tower as its text encoder. `mflux-generate-iris` (mflux 0.24.0) from mflux-community's bf16 copy (`iris-3b-turbo-mflux-bf16`, 14.0 GB with the text encoder; the download and first render took 202 s). One prompt (a rain-soaked tavern, a hooded traveller at a window table, an innkeeper in a leather apron setting down a pewter mug, as an oil painting), seed 42, 832×1216, `--low-ram`:

- **8.7 s from cache, peak 7.43 GB**: the fastest and lightest Image Model on the Mac.
- **The picture**: both people, staged as asked (the innkeeper setting the mug down in front of the traveller), the rain-streaked window, the lamps, the apron; a painterly look. Rain falls inside the room as well as outside it, and the mugs are glass, not pewter.
- **Steps**: mflux runs Turbo's fixed 4-step schedule and warns that `--steps` is ignored, so the app's single step preset passes none.
- **Prompt length**: mflux reads 300 tokens (its `max_sequence_length`); a prompt of about 250 words, repeated, rendered in 8.6 s with no error or warning, so past that it's cut silently.
- **The undistilled base** (`iris-3b`, mflux's `iris-3b-base`: 100 steps of a second-order solver with guidance 3, so two passes a step), from mflux-community's bf16 copy (`iris-3b-mflux-bf16`, 14.0 GB with its own copy of the text encoder; the download and first render took 526 s). Same prompt and seed, from cache, peak 8.41 GB at any steps:

| Steps | Wall clock | Against 100 steps |
|---|---|---|
| 100 (mflux's, the upstream code's) | 336 s | – |
| 50 | 168 s | mean difference 21.6 of 255, PSNR 16.8 dB |
| 30 | 102 s | mean difference 25.2, PSNR 16.4 dB |

- **The base's pictures** are more of an oil painting than Turbo's, with visible brushwork; the mug a lidded pewter stein at 100 steps. The step counts give different takes of one scene (the people, window, lamps and apron in the same places, poses and light changed), not a worse one at fewer steps: 30 is darker, with the innkeeper behind the table and a signature-like mark at the bottom. Rain falls indoors in every one. So the app's entry defaults to 30, with Settings' Steps free up to 100. One prompt and one seed.
- **Not tried**: more prompts and seeds, Quantize (mflux's README: `-q 8` 8.8 GB peak with little change, `-q 4` visibly softer), and keeping people consistent across Frames.

## Anima Turbo and Aesthetic on mflux (2026-11-02, Mac): illustration in 14 s, or 61 s

Added as `anima-turbo`: CircleStone Labs' Anima (a 2B fine-tune of NVIDIA's Cosmos-Predict2-2B for anime and illustration, with a Qwen3-0.6B text encoder and the Qwen-Image VAE), its distilled Turbo at mflux's 10 steps and guidance 1. `mflux-generate-anima` (mflux 0.24.0) from mflux-community's bf16 copy (`anima-turbo-mflux-bf16`, 5.3 GB on disk). The tavern prompt used for Iris above, seed 42, 832×1216, `--low-ram`, two runs each:

| Prompt | Wall clock from cache | Peak MLX memory |
|---|---|---|
| The prose Image Prompt as it is | 15.6 s, then 13.8 s | 8.13 GB |
| With the model card's opening (`masterpiece, best quality, score_7, safe, `) | 13.9 s, then 14.0 s | 8.13 GB |

- **The picture**: a clean digital illustration, like game or comic art, not the oil painting asked for. Both people staged as asked, pewter mugs, the lamps, the apron, and rain on the window only: the first model in these tests to keep it out of the room. The innkeeper pours from one mug into another rather than setting it down.
- **The card's opening** gave a slightly cleaner take of the same picture, so the app sends the prose as it is.
- **Prompt length**: mflux reads up to 4096 tokens (`max_sequence_length`); 512 is only the context the transformer pads to.
- **Aesthetic** (`anima-aesthetic`): the aesthetic-tuned checkpoint, undistilled, at mflux's 30 steps and guidance 4, so two passes a step. mflux-community's bf16 copy had no files yet, so their saved 8-bit copy (`anima-aesthetic-mflux-q8`, 4.0 GB, 3.7 GB on disk). Same prompt and seed: **61.2 s**, peak 8.14 GB; with the card's negative prompt (`worst quality, low quality, artist name, blurry, jpeg artifacts, chromatic aberration`, its `score_*` tags left out, as the card says for Aesthetic) 62.8 s and nearly the same picture, so the app sends none. Against Turbo's: painterly rather than flat digital art, darker and moodier, the innkeeper leaning over the table setting the mug down (Turbo's poured from one mug into another); the mugs reddish rather than pewter, the rain on the window only.
- **Safety tags**: the card's prompts carry one of `safe`, `sensitive`, `nsfw` or `explicit`, which Anima was trained on, in the positive and the negative prompt. With the Limits off, Aesthetic's prompt starts with `nsfw, explicit, ` (`prompts/images/anima-limits-off.md`); with them on, the Image Prompt goes as it is. Not rendered with the tags yet, and Turbo doesn't get them.
- **Not tried**: more prompts and seeds, Turbo's 8 or 12 steps, Quantize for Turbo, Danbooru tags, Aesthetic in bf16, and Base (30 steps with guidance 4, a plainer style, the one to train LoRAs on).

### On ComfyUI (2026-11-02, Windows PC)

The same two ids on ComfyUI 0.43.2. It has a template for Anima Base (`image_anima_base_v1`: `CLIPLoader` type `stable_diffusion`, `EmptyLatentImage`, euler, simple, 30 steps at CFG 4, with an optional Turbo LoRA) but none for Turbo or Aesthetic, so the app's workflows are that template with CircleStone Labs' own checkpoints in place of Base, plus Comfy Kitchen's int8 attention as on every ComfyUI Image Model: Turbo at 10 steps and CFG 1 with a zeroed negative, Aesthetic at 30 steps and CFG 4 with an empty negative, as on mflux. The files are CircleStone Labs' bf16 `split_files` (`circlestone-labs/Anima`, no Comfy-Org repack): `anima-turbo-v1.1` and `anima-aesthetic-v1.1` (4.2 GB each; v1.0 is taken if that's what's installed, never Aesthetic's v1.0b, the card's alternate without v1.0's merged style LoRAs), the Qwen3-0.6B `qwen_3_06b_base` (1.2 GB), and Qwen-Image's first VAE, already there for Krea 2. Which version mflux-community's copies were made from isn't stated.

Through the app's own ComfyUI generator, a prompt written to the description above (the Mac's exact text isn't kept), seed 42, 832×1216, from cold (ComfyUI frees its models after every job), Ollama unloaded:

| Model | From cold | Sampling | Peak VRAM |
|---|---|---|---|
| Anima Turbo | 8.3 s, then 7.4 s | 3.5–3.9 s | 8.1 GB |
| Anima Aesthetic | 22.8 s, then 22.4 s | 18.3–18.4 s | 7.2 GB |

- **The fastest Image Model on the PC**, and the lightest: about half Z-Image Turbo's 11 s, and 2–3 GB of the card left free, where every other model fills it.
- **The pictures** looked as on the Mac: Turbo's a flat, clean digital illustration, Aesthetic's a painterly oil with visible brushwork and a signature-like mark at the bottom right. Both kept the rain outside on the window and set the mug down in front of the traveller; both gave the innkeeper a brimmed hat. The same seed gave the same file each time.
- **The Limits off**: Aesthetic's prompt then starts with `nsfw, explicit, ` on ComfyUI too (the shared `server/images/modelPrompt.ts`), and the render differed from the one with the Limits on. The picture wasn't looked at.

## Viggle or Qwen's Turbo: a quick Qwen-Image 2.1 (2026-10-17)

Two Image Models render Qwen-Image 2.1 in about half its time: **Viggle's turbo LoRA** on it (`qwen-image-2.1-viggle`, 6 steps) and **Qwen's own distilled Turbo** (`qwen-image-2.1-turbo`, 8 steps). Compared on the Mac (mflux 0.23) on the Chain of 31 Frames that the style scores were chosen on, each Frame asking for an art style of its own, all three rendered from the same Image Prompts and seed, then embedded for the Compare dialog's style scores ([research/style-scores.md](style-scores.md)):

| Image Model | Render, mean of 31 | Distance from Qwen-Image 2.1's picture of the same Frame, CSD (style) · CLIP | Distinct styles (CSD Vendi) | Matches its Frame (top 3) |
|---|---|---|---|---|
| Qwen-Image 2.1, 25 steps, step cache 0.4 | 55.1 s | | 4.38 | 29% |
| Viggle LoRA, 6 steps | 30.9 s | 0.052 · 0.038 | 4.18 | 23% |
| Qwen's Turbo, 8 steps | 33.2 s | 0.130 · 0.080 | 3.58 | 16% |

- **Viggle is a preview of Qwen-Image 2.1**: its picture was the nearer to Qwen-Image 2.1's in 31 of 31 Frames by CSD (30 of 31 by CLIP), and the nearest of the eleven other models by both; the next, FLUX.3 Klein, was at 0.294 · 0.139. The owner's eye agreed: Viggle's look like the 25-step pictures, Turbo's are pictures of their own.
- **Qwen's Turbo is a model of its own**, and the least varied in style of the twelve: last on distinct styles and on matching its Frame, so in a Chain that changes style each Frame it follows the change least.
- So both stay: Viggle to see quickly what Qwen-Image 2.1 will draw, Turbo as a fast model in its own right. Not checked: fine detail and small text side by side, more than one seed, the PC.

## How much of the Image Prompt each model reads (2026-10-09)

mflux tokenizes the prompt, inside each model's own template or chat template, and silently cuts it at a fixed length (mflux 0.22, from each model's weight definition). Counted with mflux's own tokenizers on the Mac, over the 37 Image Prompts in the local Sessions (35 from Roleplays' Art Agent, 2 from a Chain; 120–380 words, median 253 for the Roleplays):

| Image Model | Cut at (tokens) | Template | Median prompt | Longest | Cut |
|---|---|---|---|---|---|
| FLUX.2 Klein 4B and 9B | 512 | 12 | 352 | 523 | 1 of 37 |
| Z-Image Turbo | 512 | 8 | 348 | 519 | 1 of 37 |
| Krea 2 | 1024 | 39 | 379 | 550 | 0 |
| Boogu | 1024 | 0 | 340 | 511 | 0 |
| ERNIE-Image | 2048 | 1 | 347 | 525 | 0 |
| Qwen-Image 2.1 | 2048 | 22 | 362 | 533 | 0 |
| Z-Image (full) | 512 | 8 | 259* | 414* | 0 of 198* |
| Qwen-Image 2.1 Viggle Turbo | 2048 | 22 | 273* | 428* | 0 of 198* |
| Ming-Image 0.1 Design | none | 26 | 280* | 435* | 0 of 198* |
| FIBO 1.5 | 2048, on the JSON caption; the prose: none | 0; the VLM's: 11 | 262* (prose) | 417* (prose) | prose: 0 of 198*; caption: not measured |
| Ideogram 4 | none: fails past 2048 | 8 | 259* | 414* | 0 of 198* |

\* Counted 2026-10-16 on the Mac (mflux 0.22, the same method) over a different, shorter set: the 198 Image Prompts in `docs/bench/two-people/prompts/`, from the public tavern scenario (99–307 words, median 185). Every count includes the template.

- **Qwen-Image 2.1, the default, reads all of every prompt**, with room for four times as much.
- **Klein and Z-Image already lose the end of the longest** (a 380-word Roleplay picture, by 7–11 tokens). The end is the **art style**, as every Image Prompt ends with it (ADR 0005), so those are the words a 512-token model drops first.
- **The caps allow more than was seen**: seven sentences of up to 280 characters each come to about 450 tokens on their own, before the identities and the style, so a busy Frame with both people could reach ~600. A Storyboard Frame adds an identity for each person it shows (up to three); no Storyboard was saved here to measure.
- **ComfyUI cuts nothing** (checked 2026-10-16 in ComfyUI 0.41.1's code, `comfy/text_encoders/`, on the PC): every text encoder the app uses on it sets `max_length=99999999`, unpadded: Qwen3-VL 8B for Qwen-Image 2.1 and its Turbo, Qwen3-VL 4B for FLUX.3 Klein, Qwen3 4B for FLUX.2 Klein 4B and Z-Image Turbo; and past a tokenizer's length ComfyUI starts another chunk rather than cutting (`sd1_clip.py`). So on ComfyUI the whole prompt is always read; the cuts above are mflux's.
- **None of the bench's prompts is cut by the five models added since** (2026-10-16). Their longest, 297 words from a long Chain, is 414–435 tokens. But that set is shorter than the Sessions'.
- **Z-Image (full) reads like Z-Image Turbo**: the same token ids over all the bench's prompts, the same 8-token template, the same cut at 512 (`z_image_weight_definition.py`). So it would also lose the end, the art style, of the longest Session prompt.
- **Viggle's LoRA leaves the text side alone**: it changes only the transformer's blocks (`qwen21_lora_mapping.py`), so the Turbo reads as Qwen-Image 2.1 does.
- **Ming-Image cuts nothing**: its weight definition gives 1024, but `MingImage.encode_prompt` calls the tokenizer itself, without a length. Its template is the checkpoint's chat template, written out in `ming_condition_encoder.py`.
- **Ideogram 4 fails rather than cuts**: `Ideogram4Tokenizer.tokenize_one` raises an error past 2048 tokens, so an over-long prompt fails the render instead of losing its end. The app sends it prose, which mflux passes on as it is, with a warning that it isn't a JSON caption. A JSON caption would go through the same path, as compact JSON text.
- **FIBO 1.5 cuts the caption, not the prose**: FIBO's VLM (`FiboVLM.generate`) reads the whole prose prompt in an 11-token template, uncut (the 1024 in its weight definition isn't used on that path). It writes a JSON caption of up to 4096 tokens, and FIBO's text encoder reads that caption, without a template, cut at 2048 (`fibo_weight_definition.py`, `fibo_text_encoder/prompt_encoder.py`). How long the captions run wasn't measured: the app doesn't keep them, and counting them needs the VLM run on each prompt.
- A limit is set by the model's text encoder and by mflux's or ComfyUI's code, so it changes only with a new model or an upgrade of either: check again then, as above (mflux 0.22, ComfyUI 0.41.1).

"About 250 words" (2026-09-27) was a measure of what the Art Agent wrote, not a target; the limit in force is the 280-character cap per sentence (`FIELD_LENGTH`, `server/roleplay/art.ts`).

## Qwen-Image 2.1 Edit: fixing a hand with a painted mask (2026-10-23, Mac)

The first step of "Editing a Frame's picture" (open-threads.md): `mflux-generate-qwen-2.1-edit` (mflux 0.23) on a malformed hand in a painted 1216×832 Frame, with a soft ellipse painted over the hand (`--mask-image`, white repainted), the output at the picture's own size, seed 1, the tool's other defaults (strength 1.0). M5 Pro, 48 GB, with Edge and VS Code open (~8 GB) and ~4 GB in swap throughout.

| Run | Time | Peak |
|---|---|---|
| full weights | 169–174 s | 38.9–39.3 GB |
| `-q 8` | 177 s | 39.4 GB |
| `--low-ram` | 168 s | 25.9 GB |
| **`-q 8 --low-ram`** | **179 s** | **15.1 GB** |

- **What isn't painted stays as it was**: in every run, no pixel outside the mask moved by more than 9 of 255, and their mean change rounds to 0.
- **The instruction has to describe the result, not ask for a fix.** "Fix the hand…: an open, well-formed right hand…, in the same style" gave back the same malformed hand, only sharper (a mean change of 4.5 of 255 inside the mask). Saying what to paint instead ("Replace the hand… with a new, anatomically correct right hand reaching forward: palm facing down, index finger extended, the other fingers relaxed…, five distinct fingers") repainted it cleanly (a mean change of 19), in the picture's brushwork, with no visible seam at the mask's edge.
- **`-q 8` and `--low-ram` change nothing visible**: within 1.3 of 255 of the full run inside the mask. `-q 8` alone saves nothing (it quantizes after loading the full weights); with `--low-ram` the peak falls to 15.1 GB, so that's the pair to run, as for renders. Nothing to download: it runs on Qwen-Image 2.1's own weights.
- About 3 minutes an edit at this size, every way, against ~90 s for a 1024² render with the saved 8-bit copy (above); likely the picture passed as a reference and the edit tool's guidance, as in the reference-portrait trial, not separated.

**Two areas in one edit, and dark areas** (2026-10-23, Mac, `-q 8 --low-ram`, seed 42, a 1024² FLUX.2 Klein 9B picture from a Session: a lit face, a shirt in shadow, and a lit object apart from the face). Seven edits, ~3 minutes each, mean change of 255 in each area, nothing outside them moving by more than 1:

| Painted | Told | Face | Second area |
|---|---|---|---|
| face + shirt (in shadow under the gun) | terse: "laughing face, red shirt" | 26.6 | 1.9 |
| face + shirt | each area described ("In the painted area over his face: … In the painted area over his shirt: …") | 27.8 | 1.9 |
| face | terse: "laughing face" | 26.5 | – |
| face | described: "The same man's face, laughing, mouth wide open…" | 27.5 | – |
| shirt | "The same shirt, bright red." | – | 2.5 |
| face + the object (lit, apart from the face) | each area described, the object to be "painted bright red" | 26.1 | 22.1 |
| object | "The same [object], painted bright red." | – | 19.0 |

- **Several areas take one instruction each, in one edit**: the face laughed and the object turned red together, as each did alone. Saying which painted area gets what is enough; Qwen's own way, coloured outlines drawn on the picture with the prompt naming the colours, wasn't needed, and the mask keeps the rest exactly as it was.
- **Dark areas resist**: a shirt in deep shadow went only faintly dark red, alone or with the face, as two objects asked for on a dark shelf on 2026-10-23 came back as the bottles that were there. Something bright painted into shadow stays mostly shadow.
- **Told to replace, a dark area changes** (2026-12-04, the PC's ComfyUI, sent from the Mac; one seed each, on a dark, candlelit Qwen-Image 2.1 Turbo Frame of the showcase tavern). Given only the new thing ("a modern raincoat" over a near-black cloak, "a takeaway coffee cup" over a dark tin cup), Qwen-Image 2.1 Edit left both as they were, and its Turbo Edit did the same with the cup; FLUX.3 Klein edit and FIBO 2.0 Edit Turbo changed both. Told to replace what's there ("Replace the tin cup with a paper takeaway coffee cup", "Replace her cloak with a bright yellow modern raincoat"), Qwen repainted both cleanly. Something added to a lit area ("a watch on his wrist", "a neon sign") needed no more. So the resistance above may have been the wording, as the hand's was: "The same shirt, bright red" named no change. Not tried again on mflux.
- **A face responds to terse or described wording alike**: an edit of a face that changes nothing is likelier asking in words the model doesn't know than painted wrong.

## Edits through ComfyUI (Windows PC)

ComfyUI now has four edit models (`server/images/comfyui/models.ts`, `COMFYUI_EDITORS`). The first two described here use their Image Model's own files, so nothing more is downloaded: Qwen-Image 2.1 Edit (`qwen_image_2.1_int8_convrot`, `qwen3vl_8b_int8_convrot`, `qwen_image_2.1_vae_bf16`) at 25 steps, and FLUX.3 Klein distilled (`flux3_image_klein_sd_int8_convrot`, `qwen3vl_4b_int8_convrot`, `flux2-vae`) at 16, as in ComfyUI's templates. The pictures were rendered from the public tavern scenario (`scenarios/tavern.md`), not taken from a Session. RTX 4070 (12 GB), 16 GB of RAM, ComfyUI 0.42.5.

**First trials** (2026-10-24), with the first workflows, which gave the model the picture but not the painted area, and pasted the result back through the mask; a hand repainted at 832×1216:

- **Both fit the 4070 at the app's portrait size**: Qwen's lowest free VRAM was 1.32 GB and free RAM 2.80 GB; FLUX.3's 1.55 GB and 4.63 GB, in about 17 s.
- **Qwen's hand came out brighter and more sharply textured** than the oil painting around it. FLUX.3's kept the painting's dark palette and brushwork, once its oval covered the whole hand and wrist (one that missed part of the hand left stray fingertips).

**Telling the model where to paint** (2026-10-26). The owner found FLUX.3's edits did nothing useful. A hand is already in the picture, so "change the hand" says where; something new isn't, and the model put it where it liked. Asked for "a pewter tankard of foaming ale" on a bare bar, FLUX.3 drew a large tankard in the middle of the bar and the mask kept a cut-off slice of it. Four ways (seed 43, one oval mask over the bar top; the mean change per pixel, of 255, inside the mask and outside it, before it's pasted back):

| FLUX.3 told | Inside | Outside | Tankard |
|---|---|---|---|
| the instruction, as built | 20.5 | 11.6 | a slice of one drawn elsewhere |
| + the area as a box (`<obj_1>` and its bbox, as ComfyUI's `Flux3LayoutPrompt` writes) | 35.9 | 9.9 | whole, in place |
| + the area as the latent's noise mask (`SetLatentNoiseMask`) | 13.3 | 1.6 | cut off |
| **both** | 29.7 | **1.7** | **whole, in place** |

- **So both went in**: the box tells FLUX.3 where, and the noise mask holds the rest of the picture while it paints. Qwen has no boxes, but takes the noise mask the same way. Each edit is still pasted back through the mask, so nothing outside it moves.
- **Through the app** (`comfyuiImageGenerator().edit`, the same picture and mask): FLUX.3 in 13.6 s, a whole tankard in place, though with a stray strap down one side; Qwen in 29.1 s, a smaller, cleaner one. Outside the mask a mean change of 0.01 each, the most 17–22 in the softened rim the paste-back blends across.
- **On mflux** (2026-11-02, Mac, mflux 0.24): `mflux-generate-flux3-edit` takes no mask, only the boxes appended to its prompt (the same `flux3-edit` prompt, shared as `editPrompt`), so it is the box-only row above, then pasted back through the mask in the server. Through the app's mflux generator (bf16, `--low-ram`, 16 steps, seed 43), on a FIBO 2.0 Turbo render at 832×1216 with a hard-edged box over a mug, "A pewter tankard of foaming ale": 80.2 s from cache, nothing outside the box changed (largest difference 0). The tankard filled the box from edge to edge, its saucer cut off at the box's bottom, and the box's outline showed faintly against the wall behind it, where the repainted background didn't quite match the picture. FIBO 2.0 Edit Turbo on the same picture and box (41 s) drew a smaller tankard inside it, only its foam cut flat at the top edge. Again with masks softened as the web softens them (an 8 px ramp, like its 4 px blur), 80–81 s each, nothing outside changed: the same box gave no seam, the tankard blending into the bar; a larger box (290×260 px) gave a tankard as large as the box; an oval painted over the mug gave one that fit, but the saucer's rim, drawn into the box's corners outside the oval, faded out there. So the hard edge made the seam, and FLUX.3 sizes what it draws to the box around what's painted: paint it the size it should be. One seed each. *The rows* (same day): until now each painted area went in as a generation row (`id`, `bbox`, `desc`, as ComfyUI's `Flux3LayoutPrompt` writes), but BFL documents other rows for edits (docs.bfl.ai, `flux3_image_bounding_boxes`: `id`, `from`, `src_bbox`, `tgt_bbox`, `desc`; a new or replaced element has `from` and `src_bbox` null). The soft box and the oval again with those, same seed: the same tankard in the same place, only details changed (a mean of 7.3 and 2.8 of 255 inside the mask), no better or worse, so the app now sends BFL's edit rows, on ComfyUI too (not run there).

**The hand again, two areas, and Qwen-Image 2.1 Turbo Edit** (2026-11-01, the Windows PC, ComfyUI 0.43.2 with Comfy Kitchen's int8 attention). A new picture from the public tavern scenario (Qwen-Image 2.1, seed 42, 832×1216: Kael behind the bar, his left hand flat on it, the left of the bar bare), then each edit through the app's `edit()` on seeds 43, 44 and 45, with soft-edged oval masks as the web paints them. Peak VRAM was 11.2–11.5 GB for every edit, with 5.9–6.1 GB of RAM free at the least; not one pixel outside a mask changed.

| Edit | Time, from cold | Result |
|---|---:|---|
| Qwen-Image 2.1 Edit, hand → "his left hand clenched into a fist on the bar" | 23.9–24.5 s | a fist on all three, in the painting's dark palette and brushwork; two leave a small smudge where a fingertip was |
| Qwen-Image 2.1 Turbo Edit, the same | 15.9–16.2 s | a fist on all three, much like the base model's, the brushwork a little smoother |
| Qwen-Image 2.1 Edit, bare bar → "a pewter tankard of foaming ale" | 23.9–24.5 s | a tankard on two; seed 43 left the bar bare (a mean change of 3.8 inside the mask) |
| Qwen-Image 2.1 Turbo Edit, the same | 15.8–16.6 s | a tankard on all three, in place and whole |
| FLUX.3 Klein, two areas (the bar and the bar's front right) → "a pewter tankard of foaming ale and a folded letter sealed with red wax" | 16.3–17.2 s | both areas painted, whole and in place, on all three; but each box is given the whole instruction, so the first area got the tankard *and* the letter every time, and the second another tankard |

- **Qwen's hand is fixed by the noise mask**: the first trial's hand (2026-10-24, without it) came out brighter and sharper than the painting; now it matches.
- **Qwen-Image 2.1 Turbo Edit runs on ComfyUI** (`qwen-image-2.1-turbo-edit`, from ComfyUI's `image_qwen_image_2_1_turbo_image_edit` template: Turbo's own DiT, already installed, on 8 fixed sigmas with `QwenImage21Cache`): a third less time than the base edit model, with the same memory and results as good here.
- **Two areas in one FLUX.3 edit work, once the instruction says which goes where**: "a pewter tankard of foaming ale on the left, and a folded letter sealed with red wax on the right" put the tankard in the left area and the letter in the right on all three seeds (16.2–17.1 s), each whole; one tankard had a faint stray handle beside it, and one letter a pale glow around it. So an instruction per area isn't needed.
- Not checked: Turbo Edit with nothing painted, pictures from other Image Models, more prompts.

## Qwen-Image 2.1's edits on ComfyUI at a 1024² budget (2026-11-11, Windows PC, from the Mac)

The app's Qwen-Image 2.1 Edit and Turbo Edit workflows gave the reference at its own size (`TextEncodeQwenImage21`'s `resolution` 0, as ComfyUI's template starts), so the edit was worked on a canvas the picture's size. On ComfyUI 0.45.2 that came out grainy wherever it was repainted: on a whole picture (nothing painted) the walls, ceiling and floor turned over-sharpened and noisy, a mean change of 23–29 against the original even where nothing was asked, with or without Comfy Kitchen's int8 attention, at 25 or 40 steps, with `QwenImage21Cache` off. On a painted area, only that area showed it (the repainted hand "brighter and more sharply textured", above). mflux's Qwen-Image 2.1 Edit on the Mac, at the picture's own size, was clean (a mean change of 9.6, 177 s at 1216×832).

What fixed it: the picture scaled to a 1024² budget, each side a multiple of 32, as mflux sizes a reference (`budgetSize`, `server/images/comfyui/comfyui.ts`: 1216×832 becomes 1248×832), as both the reference and the canvas, the result scaled back to the picture's size. A canvas at the picture's own size with the reference at the budget was as noisy as before; the encoder's own latent as the canvas left a dark rim around a painted area, as it isn't the picture. Through the app's `edit()`, on a 1216×832 render of two people, seed 42:

| Edit | Time | Whole picture: "make the man's flannel shirt bright red" | Painted area (his shirt): "a bright red flannel shirt" |
|---|---:|---|---|
| Qwen-Image 2.1 Edit (25 steps) | 25 s | clean, the shirt red, a mean change of 4.7 | clean, no rim; nothing outside the area changed |
| Qwen-Image 2.1 Turbo Edit (8 steps) | 16 s | clean, 5.2 | the same |

Both also moved the camera when told to ("seen from a low angle: the camera near the floor, looking up at them"), as mflux's did, the people and the room kept: [the camera bench](../bench/camera/README.md).

## Qwen-Image 2.1 Turbo Edit often draws nothing in a painted area (2026-11-26, Windows PC, from the Mac)

Found while benching the face pass after an edit ([bench](../bench/reference-sheets/2026-11-26/edits/README.md)), in the tavern's Frames through the app: a red cloth painted on the counter and a grey woollen cap painted over Kael's head came back from the Turbo Edit (~17 s) all but unchanged, where Qwen-Image 2.1 Edit drew both. Its camera moves (the whole picture repainted) worked. Two edits, one seed each: not yet a finding about the Turbo as a whole, but worth checking before it's anyone's default for painted areas.

## What Qwen-Image 2.1 Turbo Edit can and can't fix in a painted area (2026-12-05, Mac)

Fixing the showcase playthroughs' pictures (Krea 2 and Qwen-Image 2.1 Turbo renders at 1216×832) with masked edits through the app, the Turbo Edit on the Mac, one seed each, 26 edits:

- **Took the first time (16 edits):**
  - removing something: three painted signatures, a stray wolf, a stray figure in a doorway, garbled camcorder text in nine places (three of them in edits that then wrote the new stamp badly), and a pair of leftover feet;
  - replacing something: a light bulb with an oil flame, red eyes with ordinary ones, a woman drawn where a man should be;
  - drawing something new where told: a cat on a shelf, and a figure moved behind glass.

  Unlike the two edits of 2026-11-26 above, it drew in every painted area it was told to fill.
- **Wrote small text badly:** told to write a camcorder date stamp ("NOV 12 1994  23:41") in a box of about 330×70, one of six came out nearly right, four came out garbled ("1294", "1324", "·21352") and one was left unchanged. Where a picture needs a stamp, erasing it is the reliable fix.
- **Barely changed a face's age:** told twice to make a man of about 50 look thirty, in a box of about 140×170 around his head, it kept the face nearly as it was. A new picture is the way to get a different face.
- **Kept a half-visible object at the picture's edge:** a key cut off by the bottom edge stayed through two edits told to remove it, though the first did remove the two whole keys beside it.

## People seen from behind: a camera move, not prompts or patches (2026-12-06, the PC's ComfyUI and the Mac)

Eight showcase shots of a pair from behind (six at first, two added at the end) looking at the horizon (one-Frame Storyboards on Krea 2, the tavern's on Qwen-Image 2.1 Turbo), judged at full size:

- **Prompts:** over three rounds of Actions ("seen from directly behind … their heads face forward … no face is seen"), Krea 2 turned three, four and then nearly all six pairs' faces to the camera or over a shoulder, though the Image Prompt said otherwise word for word. The Look's identities, which open every Image Prompt, describe each person's eyes, and "no faces" names faces.
- **A pair painted into an empty place,** through the same two boxes in each picture, so the pairs matched exactly: Qwen-Image 2.1 Turbo Edit (the Mac) drew them faint, tiny or see-through, three of three, as it drew little in a painted area on 2026-11-26 (above); Qwen-Image 2.1 Edit (the PC) drew them whole, five of six (the sixth too big for its box, cut off at its edge). They looked pasted in, lit apart from their place, and the owner found them lifeless.
- **Level ground for the horizon:** "the camera at a standing person's eye height, looking perfectly level", on a heath, a plain, a low pier or an open roof, put seven of eight empty places' horizons 43–50% down (four places, two seeds each), where a valley, hills or a raised pier had put them 23–35%. With the pair drawn in, Krea moved it up again in some.
- **The back of a head painted over a face** (Qwen-Image 2.1 Edit, a box per head, up to seven edits stacked on a picture): seams and lumps at the boxes' edges, a stray figure, a wolf's head turned to a shapeless lump, and once a woman's head from behind on a body still facing us. Judged from half-size grids, these were passed as working; the owner's rule since: one edit at most, masking the whole body, else start again.
- **What worked: let the model draw them facing us, then move the camera.** Krea 2 drew each pair facing the camera cleanly; one **From behind** move (the Edit dialog's wording, "Move the camera behind them, seeing them both from behind as they look out at the horizon. Keep everything else exactly as in the image.") then turned them, with no mask. Sixteen moves, sixteen clean at full size: faces gone, clothes, hair, light and place kept. The Turbo Edit kept them big but lost details (a head towel turned into a cap, a werewolf all cloak, a red dress hidden); Qwen-Image 2.1 Edit pulled back a little and kept them (the towel, the muzzle past an ear, the red hem). Added to the move, "their shoulders turned slightly toward each other" changed nothing: they stood straight. On the woodcut of a woman standing over a figure on the floor (above), the same kind of move had barely moved the camera.

Two things about edits that cost time: each edit model keeps a line of its own, and an edit is made from the newest edit by the same model ([design/pictures.md](../design/pictures.md)), so a Turbo Edit after Qwen-Image 2.1 Edit's edits started from the render, whatever version was shown; and a retry (`retry: true`) deletes the edit it replaces, its file with it.

## Single shots for the showcase: what Krea 2 and the Turbo Edit wouldn't do (2026-12-06, the PC's ComfyUI and the Mac)

One-Frame Storyboards on Krea 2 (Qwen-Image 2.1 Turbo for the tavern), fixed by masked edits with Qwen-Image 2.1 Turbo Edit on the Mac:

- **People drawn small:** told "small in the bottom third", "a wide shot", "the horizon across the exact middle", six pairs seen from behind were still drawn large, the horizon anywhere from 40% to 60% down, and four of the six turned their heads to the camera, though told twice the faces aren't seen. The Look's identities, which open every Image Prompt with each face, may pull the heads round.
- **Eyes in small faces:** in a dark pulp oil painting, faces about 100 px tall came out with blank white eyes, no iris or pupil ("glaring", "smouldering blue eyes"), checked at full size on the last of the day's covers, and pale on the ones before it. Edits of only the eyes gave each face one coloured eye and one still white, then a grey one beside an amber one. SeedVR2's upscale sharpened the eyes it was given and smoothed the oil paint into airbrush, as the showcase plan expected of it.
- **Hair words:** "a square-cut black mane" (Howard's phrase for Conan) drew a blunt bob with a fringe; "long, thick, wild … swept back, no fringe" a neat centre-parted fall; "straight, to his shoulders" a sleek, girlish cut. What drew the classic barbarian's hair, on a fresh render: "thick, coarse, shaggy black hair roughly hacked off at his shoulders as if with a knife, matted and unkempt, no parting, ragged hanks hanging over his brow". The same words in a hair-only edit drew ropey, almost dreadlocked strands: a fresh render followed hair words where the edit didn't.
- **A face's gaze stays:** edits telling a running girl to look back over her shoulder changed her mouth (a scream) but never where her eyes went, twice. A new render moved the gaze, and changed the rest.
- **Camera moves on a woodcut:** the Edit dialog's Low angle, a custom "down to the floorboards beside the wolf's head" and High angle, each from the same picture (an old woman standing over a wolf on his back), came back nearly the picture they started from, reframed a little. On the camera bench's pictures the same wording moved the camera ([camera bench](../bench/camera/README.md)).
- **Red marks on a hockey mask:** an identity reading "an old white hockey goalie mask" drew the famous film killer's red chevrons on four close renders of five; an edit painting the mask plain took each time, and a re-render brought them back. "Goalie mask" also drew full goalie pads and gloves until told "no other hockey gear".
- **A light that isn't there:** with a flashlight beam in the prompt, Krea gave the man the beam was meant to light a lamp and beam of his own, on four renders; an edit took it out once of twice.

## An edit on its picture's own seed replays its noise (2026-11-22, Windows PC, from the Mac)

ComfyUI draws a sampler's starting noise from the seed on the CPU, so the same seed at the same latent size gives the same noise on any machine. A Qwen-Image 2.1 edit given that seed and size starts from exactly the noise its picture was made from, with the picture spliced in as a reference, and converges back onto it: the picture comes back over-sharpened and garish, the instruction having no effect. Found while trying reference portraits on ComfyUI 0.46.2, first taken for a regression; the explanation is in ComfyUI's [#16435](https://github.com/Comfy-Org/ComfyUI/issues/16435) (a comment of 2026-11-20), and [#16607](https://github.com/Comfy-Org/ComfyUI/issues/16607) calls it "noise replay".

- **The app's own edit**, its `qwen-image-2.1-edit` workflow filled as `comfyui.ts` fills it, on a 1024² Qwen-Image 2.1 render made with seed 7: with seed 7, "make the woman's white dress deep red" repainted the whole picture garishly and barely changed the dress (33 s); with seed 8, the dress turned red and nothing else changed (33 s).
- **Ruled out first**, each still garish at the same seed: Comfy Kitchen's int8 attention, `QwenImage21Cache` off, the encoder's own latent or `EmptyLatentImage` as the canvas, a short prompt, the prompt's wording.
- **The app hit it**, until fixed the same day: a picture rendered with the Session's seed, and its first edit used the same seed (`server/pictureEdits.ts`; a retry added one). The edit is worked at the picture's 1024² budget size (`budgetSize`), so it replayed when that was the size the picture was sampled at: a 1024² picture's first edit, and an edit of an edit at any size, as the earlier edit was sampled at that budget with that seed. The landscape edits of 2026-11-11 (above) were clean because a 1216×832 picture is edited at 1248×832. Now each edit is seeded one more than what it's made from, and a retry one more than the edit it replaces (the rule is in [design/pictures.md](../design/pictures.md), with a test in `server/pictureEdits_test.ts`).
- Not checked: whether the Turbo Edit and FLUX.3 Klein's and FIBO 2.0's edits on ComfyUI do the same (each passes its picture as a reference and draws noise the same way), and mflux, whose Qwen-Image 2.1 edit at the render's seed composed new pictures in the reference-portrait trial (2026-10-06).

## FIBO 2.0 on ComfyUI (2026-10-27, Windows PC)

With the int8 Comfy-Org repack on the RTX 4070 (12 GB VRAM, 16 GB RAM), ComfyUI 0.43.0 (0.43.1 for Turbo's text-to-image, added 2026-10-28), using the app's `comfyuiImageGenerator` directly against its local API. One render each at 832×1216; the prompt described a rain-soaked tavern, a traveller at a window table, and an innkeeper setting down a mug. FIBO Dev and Turbo text-to-image used seed 42; both edits used the same render, seed 43, and a rectangular mask over the mug. **FIBO 2.0 Turbo** (`fibo-2.0-turbo`) is the Edit Turbo checkpoint (`fibo2_edit_turbo_int8_convrot`, already installed for the edit, so no new download) run as a generator, as on mflux ("FIBO 2.0 Turbo on mflux", above): Dev's text-to-image graph (`fibo-2.0-turbo.json`) at 4 steps and CFG 1.

| Model and task | Steps / CFG | App call | Peak VRAM | Least free RAM | Result |
|---|---:|---:|---:|---:|---|
| FIBO 2.0 Dev, text-to-image | 50 / 5 | 63.0 s | 11,518 MiB | 3,491 MiB | Rainy tavern scene with both people and the innkeeper serving the mug; painterly, with illegible sign text and a signature-like mark |
| FIBO 2.0 Turbo, text-to-image | 4 / 1 | 10.0 s, then 9.3 s | – | – | Both people, the lamps, the rain and the sign's lettering drawn correctly; a different composition from Dev's (warmer, a larger sign) |
| FIBO 2.0 Dev Edit, painted mug | 50 / 5 | 127.7 s | 11,451 MiB | 2,439 MiB | Replaced the mug with a silver tankard and blue stag; preserved the scene |
| FIBO 2.0 Edit Turbo, painted mug | 4 / 1 | 13.4 s | 11,490 MiB | 3,069 MiB | Similar tankard edit in about one tenth of the Dev Edit time |

Memory was sampled about twice a second with `nvidia-smi` and Windows' available physical memory counter; VRAM includes roughly 1.3 GiB already in use before each run. Pixel comparison of each edit with its source found a mean absolute RGB change of 23.2 (Dev) and 26.0 (Turbo) inside the mask, and exactly 0 outside it across 993,512 pixels. Turbo's text-to-image run (a dash above) was timed only, with its sign added to the prompt and no memory sampled; a second Dev render of that prompt took 59.6 s and drew the sign legibly. Turbo took about a sixth of Dev's time, less than the twelfth that 4 steps against 50 steps of two passes each would give, as each call includes loading and encoding; whether ComfyUI skips the negative pass at CFG 1 was not measured (that needs the sampler's seconds per step). These are single runs, not a benchmark; the text model was not loaded. The tests used the typed instruction directly; adding a box-style location caption as with FLUX.3 was not compared.

The FIBO edit workflows use the reference image's VAE-encoded latent with the painted noise mask; both edits changed only pixels inside the mask. Only int8 weights were run. The file picker accepts the named bf16 DiT and text-encoder alternatives, but neither was tested with an actual render.

## Comfy Kitchen attention on every ComfyUI Image Model (2026-11-01, Windows PC)

Ming-Image's template sets Comfy Kitchen's int8 attention (`ModelAttentionBackend`, "Ming-Image on ComfyUI", above); this tried it on the other ComfyUI Image Models. ComfyUI 0.43.2 (comfy-kitchen 0.2.40, PyTorch 2.13 on CUDA 13.0), RTX 4070. Each model's own workflow through the app's `runWorkflow`, the node added after the UNet loader (or Ming's own switched to PyTorch's attention). The prompt was the Art Agent's prose for Frame 9 in `docs/bench/art-tags/prompts/gemma4-31b.json` (Kael at the foot of the stairs pointing up at Elara on the balcony), seed 42, 832×1216, each model's default steps and CFG. Each run started from cold, as ComfyUI's models are freed after every job, with Ollama unloaded. Each model was run twice with each attention, alternating (Kitchen, PyTorch, PyTorch, Kitchen). "Sampling" is from the first step's progress message to the last.

| Model | Steps / CFG | Sampling, Kitchen | Sampling, PyTorch | Saved | From cold, Kitchen | From cold, PyTorch | What changed in the picture |
|---|---|---:|---:|---:|---:|---:|---|
| Qwen-Image 2.1 | 25 / 1 | 9.7–10.1 s | 11.5 s | ~14% | 19.6–21.6 s | 21.4–21.7 s | the same composition; Kael's stance, lower arm and coat a little different |
| Qwen-Image 2.1 Turbo | 8 / 1 | 2.6 s | 3.0–3.1 s | ~15% | 12.4 s | 12.9–13.1 s | almost identical; small details only |
| MOSS-Image | 25 / 2.5 | 15.7–15.9 s | 19.4–19.5 s | ~19% | 26.3–28.4 s | 28.6–28.9 s | the same composition and light; Kael's clothes changed (a cravat and waistcoat against an open shirt), and his pose a little |
| FIBO 2.0 Dev | 50 / 5 | 51.1–51.5 s | 61.3–61.5 s | ~17% (10 s) | 59.9–62.6 s | 70.3–70.7 s | almost identical, down to the "Kael Vance" signature both drew |
| FIBO 2.0 Turbo | 4 / 1 | 1.3 s | 1.5 s | ~13% | 9.3–9.5 s | 10.2 s | almost identical; the signature's lettering differs |
| FLUX.3 Klein | 16 / 1 | 4.3 s | 5.1–5.2 s | ~17% | 10.7 s | 11.5–11.6 s | almost identical |
| FLUX.2 Klein 4B | 4 / 1 | 1.2 s | 1.3 s | ~8% | 9.4 s | 9.7–10.5 s | almost identical |
| Z-Image Turbo | 8 / 1 | 2.8 s | 3.3 s | ~15% | 10.9–11.0 s | 11.5–11.6 s | the same composition; Elara's hand and the towel's folds moved |
| Ming-Image 0.1 Design | 12 / none | 4.7 s | 5.7–5.8 s | ~18% | 16.6–17.4 s | 17.7–17.9 s | **a different composition**: Kael seen from above and cropped, against standing side-on below the balcony; both fit the prompt equally well |

So Kitchen attention took 8–19% off sampling on every model, most where sampling is longest (FIBO 2.0 Dev saves 10 s, MOSS-Image 3.6 s), and less from cold, where loading and encoding don't change. Each attention gave the same file both times, so the differences above are the attention's, not noise. Peak VRAM was 10.2–11.3 GB either way (Ming-Image's ~0.3 GB more with Kitchen, as before). The least RAM free was 0.9–5.1 GB of 16, lowest for MOSS-Image, as the desktop had ~13 GB in use before the runs; the earlier from-cold numbers were taken with more free, so totals here are not comparable with them, only with each other. In none of the pictures was quality worse with Kitchen attention: rounding queries and keys to 8 bits shifts the result a little, which, as with a different seed, can move a pose or, once in nine here (Ming-Image, unlike with its own prompt on 0.42.1), the whole composition. So the same seed doesn't give the same picture with and without it, nor on a Mac, which falls back to PyTorch's attention. All eight workflows now set it, and the app's own workflows, run unchanged after the edit, gave the same files as the Kitchen runs.

**Edits**, the same day and setup, through the app's edit path (`edit()` in `server/images/comfyui/comfyui.ts`: the editor's files, steps, CFG and prompt; FLUX.3's with its box). The picture was Qwen-Image 2.1's Kitchen render above. A painted box (332×186 px) covered the towel on the floor, with the instruction "a folded grey wool blanket lying on the floorboards", seed 43, each edit model twice with each attention, alternating:

| Edit model | Steps / CFG | Sampling, Kitchen | Sampling, PyTorch | Saved | From cold, Kitchen | From cold, PyTorch | Changed inside the mask (mean RGB), Kitchen / PyTorch |
|---|---|---:|---:|---:|---:|---:|---:|
| FIBO 2.0 Dev Edit | 50 / 5 | 110.5–110.8 s | 154.8–155.9 s | ~29% (45 s) | 121.6–121.8 s | 166.6–167.4 s | 31.4 / 31.3 |
| FLUX.3 Klein edit | 16 / 1 | 8.5 s | 11.6 s | ~27% | 16.1–16.3 s | 19.6–19.7 s | 25.7 / 27.1 |
| FIBO 2.0 Edit Turbo | 4 / 1 | 2.8–2.9 s | 3.9 s | ~27% | 13.0–13.9 s | 14.6–14.8 s | 37.6 / 37.5 |
| Qwen-Image 2.1 Edit | 25 / 1 | 11.1 s | 14.5 s | ~23% | 23.9 s | 27.4–27.6 s | 35.6 / 36.4 |

The edits gain more than text-to-image (23–29% of sampling against 8–19%), likely because the picture's own tokens ride along as the reference, so attention covers a longer sequence and takes a bigger share of each step. Each pair drew the same blanket, with only the fibres and the folds' shapes a little different; no result was worse with Kitchen attention. Not one pixel outside the mask changed in any of the 16 edits, as the paste-back keeps it. Peak VRAM was 11.0–11.3 GB either way. The four edit workflows now set it too, and the app's own `edit()`, run after that, gave the same files as the Kitchen runs. (FLUX.3 Klein's edit took 14 s in an earlier check without Kitchen attention, but at another size; today's 832×1216 took 19.6 s without it.)

Not checked: more prompts, pictures and seeds, edits with nothing painted, and running the workflows on a Mac's ComfyUI.

## Upscaler

Upscale uses **SeedVR2 7B** by default (`seedvr2-7b`, `mflux-upscale-seedvr2 --resolution 2048`); 3B can be chosen in **Settings → Upscaler**. From a 512×512 image to 2048×2048: 7B ~46 s, 3B ~41 s, most of it loading the model (832×1216 to 2048×2992 with 7B: 64–66 s, through the app or the CLI alike, 2026-10-07; the upscale itself ~15 s); both add real texture (fabric weave, skin) over plain resizing, 7B slightly cleaner. Peak memory ~39 GB for either, so, like the larger Image Models, it can push a 48 GB Mac into swap next to gemma4.

**`--low-ram` on SeedVR2** (2026-10-09, Mac, mflux 0.22, 7B, a 1024×1024 picture to 2048×2048, twice each): **57 s and 20.1 GB with it, against 45–47 s and 36.4–36.5 GB without**, the same picture to the pixel. Unlike the Image Models it costs time, about 25%, but it nearly halves the peak, so the app passes it to every upscale too.

**On ComfyUI with an RTX 4070** (2026-10-07; Comfy-Org's fp8 builds, ComfyUI's built-in SeedVR2): 512×512 to 2048×2048 in **9.5 s with 7B, 7.9 s with 3B**, about 5× the Mac; 832×1216 to 2048×2992 in 11–14 s. Settings → "Upscale with" can send Upscale there from a Mac rendering with mflux. Its colour correction is `lab`: without it the result came out 11% darker. Details in [research/comfyui.md](comfyui.md).

Model loading is only ~5 s of an image, so keeping the Image Model loaded in a separate process isn't worth it yet ([open-threads.md](../open-threads.md)).

## Memory, and Python

The Text Model and the Image Model share the Mac's memory. gemma4 31B (~19 GB) plus FLUX.2 Klein (~10.5 GB at 512 px, ~17.6 GB at 832×1216) fits comfortably on a large-memory Mac; on a smaller one, use the 512 px sizes. The larger Image Models (Krea 2, Qwen-Image 2.1, Boogu, ERNIE) peak at 25–39 GB even at 512 px: next to gemma4 on a 48 GB Mac they can push the system into swap.

**Python's version doesn't change memory or speed** (2026-10-01, uv's Python 3.14.4 against 3.11.15, same Mac, nothing else loaded): FLUX.2 Klein 4B at 512 px peaked at 10.53 GB on both and rendered in ~4.0 s against ~4.4 s (within `uv run`'s own overhead); Higgs TTS 3 peaked at 10.1 GB on both and spoke the same three lines in 2.55–2.84 s on both. The work runs in MLX's compiled code on the GPU; Python only drives it. The memory is the models' weights: see the memory headroom thread in [open-threads.md](../open-threads.md). mflux, mlx-audio and the voice service run on uv's own Python (`--managed-python`, `python-preference = "only-managed"`), apart from any other Python on the Mac.

## Qwen-Image 2.1 Turbo's text encoder stored twice (open thread)

*Moved from open-threads.md on 2026-11-10, as it stood; its short entry stays there.*

**Qwen-Image 2.1 Turbo's text encoder stored twice** (noted 2026-10-17, Mac, mflux 0.23). Turbo's repo holds Qwen-Image 2.1's text encoder byte for byte (all 750 tensors), split into one file instead of four, and its VAE is the base VAE in bf16, so the cache keeps 17.5 GB (and 0.7 GB) twice (image-models.md); a fresh install does too, since the Hugging Face cache never shares files across repos. Linking Turbo's `text_encoder/` to the base model's files would free it, but it's a hand edit inside the Hugging Face cache that an mflux upgrade could undo; the owner chose to keep both for now. Still so on mflux 0.25.0 (2026-12-19). Check with each mflux release: whether mflux loads Turbo's text encoder from the base repo (an issue drafted for mflux, 2026-10-18). Turbo and the base model now both load from mflux-community's copies (2026-10-31), whose text encoders are the same size (16 GB on disk), so the doubling stays. Or drop Turbo, if Viggle's LoRA (about as fast, 1.3 GB) serves as well.
