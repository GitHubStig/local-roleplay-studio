# Choosing models

Which models the app uses now, and why, in short. This page is kept current: when a pick or a number changes, it's replaced here, and the old one goes to the evidence in [research/](research/), which is dated and keeps the history:

- [research/text-models.md](research/text-models.md): every Text Model bench (the Chain, the Art Agent, Suggest, Replies) and the survey of uncensored models.
- [research/image-models.md](research/image-models.md): each Image Model's trials, edits, the Upscaler, and how much of a prompt each reads.
- [research/voices.md](research/voices.md): how the voice engine was chosen and how lines are directed.
- [research/video-models.md](research/video-models.md): LTX 2.5's clips, by kind, length and guide strength.
- [research/music-models.md](research/music-models.md): the music models tried for a Roleplay's Cues, and how to prompt the pick.
- [research/ollama.md](research/ollama.md), and the upgrade logs for [mflux](research/mflux-upgrade-log.md), [ComfyUI](research/comfyui-upgrade-log.md) and [mlx-audio](research/mlx-audio-upgrade-log.md): what each runtime does, version by version.

The Mac is the development Mac (Apple silicon, M5 Pro, 48 GB); the PC is the Windows PC (RTX 4070, 12 GB, 16 GB of RAM). Numbers are one prompt and one seed unless they say otherwise.

## Text Model

**Gemma 4 12B Heretic, GGUF Q4_K_M, Thinking off, for every text job, on either machine** (`hf.co/igorls/gemma-4-12B-it-heretic-GGUF:Q4_K_M`). On a Mac with memory to spare, **Gemma 4 26B-A4B Heretic** (`gemma-4-26b-heretic:nvfp4`, built locally with `ollama create -q nvfp4` from `coder3101/gemma-4-26B-A4B-it-heretic`; [how](research/ollama.md#building-an-mlx-model-from-a-heretic-checkpoint)) is 2–3× faster and as careful. Set it in **Settings → Text Model**; it applies from the next Session.

| Model | Loaded | Chain, per Action | Art Agent, per picture | Suggest | Reply | Runs on | Verdict |
|---|---|---|---|---|---|---|---|
| **Gemma 4 12B Heretic** (GGUF Q4_K_M) | 9.5 GB Mac, 8.3 GB PC | 7.4–9.8 s | 8.5–21 s | 1.6–5.5 s | 6–13 s | both | **the pick**: right on all six Art Agent pictures, copies unchanged sentences word for word; its Suggest tidies the player's style a little |
| **Gemma 4 26B-A4B Heretic** (NVFP4) | 17–19 GB | 2.9–4.0 s | 4.7–8.1 s | 0.9–2.3 s | 2.8–4.3 s | Mac | the fastest that does every job well; right on all six pictures |
| Gemma 4 12B Heretic (NVFP4) | 8.1 GB | 6.0–8.5 s | 9.5–23 s | 2.6–5.3 s | 5.4–10.9 s | Mac | a little smaller and faster than the GGUF, but two pictures wrong |
| Qwen3.5-9B Heretic (Q6_K) | 12 GB | 6.4–7.5 s | 6.6–20.6 s | 2.1–4.1 s | 4.5–8.7 s | both | no smaller once loaded; muddled one picture, odder replies |
| Qwen3.8 27B Uncensored (MLX 4-bit) | 16 GB | 14.7–19.8 s | 17–58 s | 4.6–10 s | 9–18 s | Mac | the best staging and richest prose, at about 5× the time |
| Mistral 7B abliterated (Q4_K_M) | 4.4 GB | 2.5–3.9 s | 8–16 s | 1.6–4.8 s | 4.5–10 s | both | not usable: breaks the Chain's prompt, acts for the player |

Measured on the Mac with Ollama 0.35.1, 2026-10-05 and -06, on the same four tests, one model loaded at a time ([research/text-models.md](research/text-models.md)). On the PC the 12B writes ~52 tokens/s, 100% on the GPU (Ollama 0.40.5, 2026-10-16).

- **One Text Model for every job.** Switching models means reloading, and two loaded at once pushed the 48 GB Mac into swap.
- **Thinking stays off.** It made the Art Agent 5–22× slower with no gain in who's in the picture, and Gemma 4 catches implied changes without it.
- **Models under ~8B can't hold the Chain's prompt**: they drop sentences, write notes into it, or skip the change while saying it's done.
- **Uncensored builds change nothing about what's rendered**: the engine's Limits check every Action and every prompt, whichever model wrote it ([ADR 0002](adr/0002-guardrails-enforced-by-the-engine.md)).
- Ollama's context length matters for the GGUF on Windows: see [setup.md](setup.md#ollamas-context-length).

### What the prompts rely on

Workarounds the benches showed were needed. Check each again when the Text Model changes, and drop any it no longer needs:

- **Who's in the picture comes last** in the Art Agent's and Storyboard's replies, and no field has a `maxLength`: either way round, gemma4 wrote blank lines until its token cap. The sentences are trimmed in code instead (`trimFields`, `server/roleplay/art.ts`).
- **A reply's request names its parts in order, and says it's done only after the last** (the Storyboard plan, the Scenario page's Expand): told nothing, gemma4 took its answer as done after an early part and, with `}` barred by the parts still required, wrote whitespace until its cap ([people-in-pictures.md](research/people-in-pictures.md), [scenario-expand.md](research/scenario-expand.md)).
- **Each aspect is a field of its own** in a Storyboard Frame's or Art Agent's reply: given one string, a model squeezed all seven into a pose sentence ([ADR 0006](adr/0006-storyboards-plan-in-one-call.md)).
- **The Art Agent writes prose, not tags**: prose was right on all seven Image Models tried, tags on none ([ADR 0023](adr/0023-the-art-agent-writes-prose.md)).
- **Suggest is told the player's usual length in words** (the median of their last five Messages) and to keep their capitals and dropped "I": told only "their length and tone", every model tidied the player up.
- **Every Text Model call has a token cap and a time limit**: a runaway reply once held Ollama for 14 minutes ([design/chain.md](design/chain.md#the-frame-loop)).
- **A Roleplay's history starts with the request for the opening Reply**, so turns alternate from the start: Mistral's template refused anything else.

## Image Prompt length

Every Image Model reads the nine aspects in the same order (subject and identity → pose → expression → camera → clothing → environment → lighting → color → art style). A Chain's Image Prompt is nine sentences; a Storyboard Frame's or a Roleplay picture's is the Look's identity of each person shown, the seven sentences the Text Model wrote for that Frame, then the Look's art style, so it grows with each person in it ([CONTEXT.md](../CONTEXT.md), "Image Prompt"). The style comes last, so a model that cuts the prompt loses the style first.

- **ComfyUI cuts nothing**: every text encoder the app uses there reads the whole prompt (ComfyUI 0.41.1).
- **mflux cuts at a fixed length** (counted on mflux 0.22, template included): FLUX.2 Klein 4B and 9B and Z-Image (Turbo and full) at **512 tokens**, which the longest Roleplay pictures (~520) already pass; Krea 2 and Boogu at 1024; Qwen-Image 2.1 (and its Viggle Turbo) and ERNIE at 2048; Ming-Image not at all; Ideogram 4.6's tokenizer is Ideogram 4's, which failed past 2048 rather than cutting (read in the code, not counted). Iris-3B and its Turbo at 300 (mflux's own setting, not counted; a longer prompt renders without an error). FLUX.3 Klein, MOSS-Image and FIBO 2.0 on mflux are not counted yet.
- A Text Model's pictures run 140–380 words (about 1.7× more from Qwen3.8 than Gemma 4 26B), and the app enforces only the 280-character cap per sentence (`FIELD_LENGTH`, `server/roleplay/art.ts`).

Details, and when to count again: [research/image-models.md](research/image-models.md#how-much-of-the-image-prompt-each-model-reads-2026-10-09).

## Image Model

**Qwen-Image 2.1** (`qwen-image-2.1`, 25 steps, the default): it runs on both backends, reads the whole of every prompt, stages two people right from prose, and has been measured the most. For a quick look at what it will draw, **Qwen-Image 2.1 Viggle Turbo** (the Mac); for speed on its own terms, **FLUX.2 Klein 4B** or **FLUX.3 Klein**. Where the machine has the memory, **Krea 2 + LoRA** is the owner's own pick and the first the showcase renders with, for the widest variety of look (2026-12-04): it took most of the example Scenarios' Styles best. It stays out of the default, as it needs 34.3 GB on the Mac with mflux (84 s a picture), more than many Macs have; on the PC's ComfyUI it's int8, 17 s.

| Image Model (id) | Backends | Steps | Mac, mflux | PC, ComfyUI | Peak on the Mac | Notes |
|---|---|---|---|---|---|---|
| **Qwen-Image 2.1** (`qwen-image-2.1`) | both | 25 (step cache 0.4 on mflux) | 53 s | 20–22 s | 15.8 GB | the default; follows the words |
| Qwen-Image 2.1 Turbo (`qwen-image-2.1-turbo`) | both | 8 | 33 s | 12 s | 15.8 GB | Qwen's own distilled model: a look of its own, the least varied in style; a fine grid below 1024 px on mflux |
| Qwen-Image 2.1 Viggle Turbo (`qwen-image-2.1-viggle`) | mflux | 6 | 31 s | – | 16.6 GB | a LoRA on Qwen-Image 2.1: the nearest of any model to its picture, so a preview of it |
| FLUX.2 Klein 4B (`flux2-klein-4b`) | both | 4 | ~10 s | 9 s | ~10 GB | the fastest; keeps a subject consistent with a fixed seed; reads 512 tokens on mflux |
| FLUX.2 Klein 9B (`flux2-klein-9b`) | mflux | 4 | 19–20 s | – | 20.5 GB | stages two people a little better than 4B |
| FLUX.3 Klein (`flux3-klein`) | both | 16 | 40 s | 11 s | 10.9 GB | the most detailed; tends to age the people |
| Z-Image Turbo (`z-image-turbo`; 4-bit on mflux) | both | 9 on mflux, 8 on ComfyUI | 28–30 s | 11 s | 4.4 GB | the lightest; ignored a described skin tone and hair once |
| Z-Image (`z-image`, 8-bit) | mflux | 30 | ~190 s (0.22) | – | 7.8 GB | Turbo's undistilled base, with real guidance (4) |
| Krea 2 (`krea-2`), and Krea 2 + LoRA (`krea-2-lora`) | both | 8 | 84–85 s | 17 s | 34.3 GB | stages people best; the LoRA (Quiho's refusal reduction, 0.8) costs nothing more; int8 on the PC |
| ERNIE-Image Turbo (`ernie-image-turbo`) | mflux | 8 | 52 s | – | 23.1 GB | |
| Boogu Image Turbo (`boogu-image-turbo`) | mflux | 4 | 34 s | – | 25.2 GB | |
| Iris-3B Turbo (`iris-3b-turbo`) | mflux | 4 | 9 s | – | 7.4 GB | the fastest and lightest on the Mac; paints in pixels, no VAE; reads 300 tokens; one render tried (2026-11-02) |
| Anima Turbo (`anima-turbo`) | both | 10 | 14 s | 7–8 s | 8.1 GB | an illustration model: clean digital art, even when asked for oil paint; kept the rain outside; one prompt tried (2026-11-02) |
| Anima Aesthetic (`anima-aesthetic`; 8-bit on mflux) | both | 30 | 61 s | 22 s | 8.1 GB | Anima tuned for looks, with real guidance (4): painterly and moodier than Turbo, and staged the scene better; one prompt tried (2026-11-02) |
| Iris-3B (`iris-3b`) | mflux | 30 (mflux's 100) | 102 s (336 s at 100) | – | 8.4 GB | Turbo's undistilled base, with real guidance (3); more of an oil painting than Turbo; reads 300 tokens; one prompt tried (2026-11-02) |
| Ming-Image 0.1 Design (`ming-image`) | both | 12 | 41–43 s | 17 s | 18.5 GB | a design model: lettering right; a signature mark on the PC; goes once mflux runs 0.2 |
| Ming-Image 0.2 Design (`ming-image-0.2`) | ComfyUI | 12 | – | 17 s | – | 0.1 with better lighting and depth, the same speed and memory; lettering right; the signature mark stays |
| MOSS-Image (`moss-image`) | both | 25 (mflux's 50) | 125 s (229–265 s at 50) | 26–28 s | 16.1 GB | the closest to the words on the PC; on the Mac, as finished at 25 steps as at 50, dark scenes darker than the PC's (mflux 0.25.0) |
| MOSS-Image Turbo (`moss-image-turbo`) | both | 4 | 16 s | 9.5 s | 16.1 GB (9.4 at 8-bit) | MOSS-Image with lvladikov's 4-step LoRA: as painterly, crisper, letters right; its seeds look more alike (2026-12-19) |
| FIBO 2.0 Dev (`fibo-2.0`) | both | 50 (or 30) | 437 s | 60–63 s | 17.7 GB | slow on the Mac; prose, not `--expand-prompt` |
| FIBO 2.0 Turbo (`fibo-2.0-turbo`) | both | 4 | 21 s | 9 s | 17.4 GB | Dev's picture in a twentieth of the time on the Mac, a sixth on the PC; the Edit Turbo checkpoint as a generator |
| Ideogram 4.6 (`ideogram-4.6`; 8-bit on mflux) | both | 12 | 55–58 s | 15 s | 19.1 GB | reads prose: lettering right, props where asked, but it adds people: in 9 of 20 pictures of five crowded scenes, on both machines alike; its magic prompt left out (it made up people, signs and colours); non-commercial licence, gated for ComfyUI |

At 832×1216, wall clock from cache including the model load, unless it says otherwise. The Mac's on mflux 0.24.0 with `--low-ram` (2026-10-27; Qwen-Image 2.1, its Turbo and Viggle within a second on 0.25.0), except MOSS-Image, its Turbo, FIBO 2.0 Dev and Ideogram 4.6 (0.25.0, 2026-12-19), FLUX.2 Klein 4B (1024², 0.22) and Z-Image (1216×832, 0.22). The PC's are from cold on ComfyUI 0.43.2 with Comfy Kitchen's int8 attention, which takes 8–19% off sampling (2026-11-01), Ollama unloaded. FIBO 2.0 Dev with its VLM took 505 s (0.24.0). Each model's trials: [research/image-models.md](research/image-models.md).

### Editing a picture

| Edit model | Backend | Time | Notes |
|---|---|---|---|
| Qwen-Image 2.1 Edit | mflux (`-q 8 --low-ram`) | ~77 s at 832×1216, 13.3 GB peak (mflux 0.25.0, with its step cache) | the instruction must describe the result ("an open right hand…"), not ask for a fix; to change what's there, say so ("Replace the tin cup with…"): given only the new thing, a dark area barely changes (2026-12-04) |
| Qwen-Image 2.1 Turbo Edit | mflux (`-q 8 --low-ram`) | ~43 s at 832×1216, 12.8 GB peak (mflux 0.25.0) | 8 steps; tried only on a plain test picture (2026-10-31) |
| Qwen-Image 2.1 Edit | ComfyUI | 24 s | a smaller, cleaner result than FLUX.3's; missed one tankard in three |
| Qwen-Image 2.1 Turbo Edit | ComfyUI | 16 s | the base edit model's results in two thirds of the time, as good in a check of six edits (2026-11-01) |
| FLUX.3 Klein edit | ComfyUI | 16 s | told where by a box as well as the mask, or it paints elsewhere |
| FIBO 2.0 Dev Edit | ComfyUI | 122 s | |
| FIBO 2.0 Edit Turbo | ComfyUI | 13–14 s | about Dev Edit's result in a tenth of the time |
| Ideogram 4.6 Edit | ComfyUI | ~18 s | keeps ~90% of an unpainted picture exactly (its Snapback puts back what didn't change), where the others redraw it all a little; a change in a dark area is put back too unless painted; barely changes expressions |
| Ideogram 4.6 Edit | mflux (`--low-ram`, 8-bit) | 71–79 s at 832×1216, 27 GB peak | the same model and habits; 82–85% of an unpainted picture kept exactly; painted, it's pasted back by the app (four edits, 2026-12-19) |
| FIBO 2.0 Dev Edit | mflux (`-q 8 --low-ram`) | ~17 min at 832×1216, 11.1 GB peak (mflux 0.25.0): its Edit Turbo takes 41 s | repaints outside the mask, so the app pastes the rest back |
| FIBO 2.0 Edit Turbo | mflux (`--low-ram`) | 41 s at 832×1216 | 4 steps; pasted back like Dev Edit's; one edit tried (2026-11-02) |
| FLUX.3 Klein Edit | mflux (`--low-ram`) | 80 s at 832×1216 | 16 steps; no mask on mflux, only the box in its prompt, so it repaints the whole picture and the app pastes it back; what it draws is sized to the painted area (four edits, 2026-11-02) |

Every edit is pasted back through the painted mask, so nothing outside it changes. Several areas can be painted in one edit; each is given the whole instruction, so FLUX.3 needs telling which goes where ("… on the left, and … on the right"). The PC's times are from cold at 832×1216 on ComfyUI 0.43.2 with Comfy Kitchen's int8 attention, which takes 23–29% off an edit's sampling (2026-11-01).

### Reference sheets

The face pass ([ADR 0045](adr/0045-faces-are-repainted-from-a-reference-sheet.md)) needs Qwen-Image 2.1 or its Turbo, on either backend: its edit (**Qwen-Image 2.1 Turbo Edit** by default on a Mac, ~54 s a face against ~104 s and as good, or **Qwen-Image 2.1 Edit**, each started part-way from the render) repaints each face, and its text encoder, Qwen3-VL, finds the heads and checks each sheet. The other edit models repainted faces worse, or weren't tried. A face edit takes ~31 s on the PC (with `QwenImage21Cache` on the GPU, 2026-11-26: [bench](bench/reference-sheets/2026-11-26/cache/README.md)), ~105 s on the Mac (with mflux's `--use-step-cache`, the same day; ~210 s without); finding a head ~7 s on either; checking a sheet ~15 s on the PC, 16–19 s on the Mac. **Sheets can come from any Image Model**: Qwen-Image 2.1 and its Turbo, Krea 2 + LoRA, FLUX.3 Klein and Z-Image Turbo drew six fit sheets of six; FIBO 2.0 Turbo wrote names on 2 and Anima Turbo's views were wrong on 3 (2026-11-26, the PC: [bench](bench/reference-sheets/2026-11-26/check/README.md)).

### Upscaler

**SeedVR2 7B** (`seedvr2-7b`; 3B in **Settings → Upscaler**), to 2048 px on the long side. On the Mac (mflux 0.25.0, `--low-ram`): 34 s and 19.8 GB peak from 832×1216 (87 s on 0.24.0); 3B, 29 s and 10.4 GB. On the PC (ComfyUI, fp8, colour correction `lab`): 11–14 s from 832×1216, about 2.5× as fast as the Mac, and **Settings → Upscale with** can send a Mac's upscales there.

## Voices

On the Mac, through mlx-audio (the voice service, `python/voice/serve.py`); on the PC, through ComfyUI's TTS Audio Suite, with the same two models ([ADR 0010](adr/0010-voices-from-mlx-audio-or-comfyui.md)):

- **Qwen3-TTS VoiceDesign (1.7B) designs each Character's voice once**, from the Text Model's description of it in sound terms. The description asks for a natural adult voice: an adult age, a register, and none of the words that make a voice young or extreme ("high-pitched", "melodic").
- **Higgs TTS 3 (4B) clones that voice for every line**: untagged, at steadier sampling (temperature 0.5, top-k 30), it held the voice 24 times in 24, against 6 with emotion tags. Licensed for research only, non-commercial.
- **Lines are directed with a pace and a sound only** (a sigh, a laugh), by the Text Model at temperature 0.3, "normal" by default. Thoughts are whispered, with a pace and never a sound; the whisper also takes a low pitch tag on both machines, or a man's voice rises to a woman's ([voices.md](research/voices.md#whispers-held-low-on-the-mac-too-2026-12-07-mac)).
- **About 0.8 s per second of speech on the Mac**; ~3.7 s on the PC, where ComfyUI unloads after every job, so a line takes ~31–37 s from cold.
- Lines are saved as **MP3 at 96 kbps**; the reference clip stays WAV.

Evidence: [research/voices.md](research/voices.md), and for the PC [research/comfyui.md](research/comfyui.md#voices-through-comfyui).

## Clips

LTX 2.5 on a ComfyUI ([ADR 0025](adr/0025-clips-by-kind.md)): the 22B distilled transformer and the Gemma 4 12B text encoder (int8 on the PC), one pass of 8 steps, with its own sound. LTX 2.5 is the default (Settings, Default video model); Wan 2.2 and MiniMax H3 can be picked for any clip in its Clip section, each keeping its own clip of a kind to compare ([ADR 0026](adr/0026-clips-per-video-model.md)).

- **One workflow for every kind of clip**: the picture is guided in at the first frame, the last, or both, at strength 1.0, which lands nearest the picture (SSIM ~0.89 on a simple picture, 0.76 on a busy dark one) and still moves, more than Wan or H3.
- **About 70 s to load plus ~10–12 s per second of clip on the PC**, at ~900k pixels in the picture's shape (1280×704, 1152×800): 5 s in ~120 s, 8 s in ~170 s. The fastest of the three at every size: Wan and H3 take ~3× as long at its size. The card's 12 GB is full at any length; length is limited by time and drift, not memory.
- **Into Next between pictures that don't agree about the room** (a Roleplay's): LTX walks the people out of one and into the other; Wan and H3 morph between them, so pick one of those for it (the owner, in play; [research/video-models.md](research/video-models.md)).
- **Without dialogue, the negative prompt keeps voices out** (speech, talking, dialogue, voices); a clip with speech makes up its own voices.
- **A size per model** (Settings, Clips tab): Small (~0.4 MP) or Large (its trained size, ~0.9 MP); LTX makes Large and Wan and H3 Small unless set. At Large, Wan makes up to 5 s (longer runs out of 12 GB); the rest up to 10 s at either ([ADR 0027](adr/0027-a-clip-size-per-video-model.md)).
- **Comfy Kitchen's int8 attention on every video model**: 12–40% off a clip on the PC, the same clips with small things moved ([research/video-models.md](research/video-models.md)).
- **Spark-Attn on top, at 20%, on every video model** (ComfyUI 0.48): on the PC at Large, a third off a MiniMax H3 10 s clip (496 → 336 s) and a Wan 2.2 5 s clip (259 → 172 s), 7% off LTX 2.5's 10 s (197 → 184 s), little at Small; the same clips with small things moved, no artefacts ([research/video-models.md](research/video-models.md)).
- **Wan 2.2 14B** (fp8, the lightx2v 4-step LoRAs, 16 fps, no sound) at 640²'s pixels: a 5 s clip in ~90 s on the PC, nearest the picture of the three (SSIM ~0.86); past 5 s, the colour drifts. At 720p's pixels 3.4× slower.
- **MiniMax H3** (pruned int8, the nvfp4 32B text encoder, the 8-step turbo LoRA, 24 fps, its own sound) at 0.4 MP: 5 s in ~100 s, 8 s in ~150 s on the PC, holding at 10 s, a little darker than the picture (SSIM ~0.72): nothing LTX doesn't do faster. **Sol-H3-VAE** where it's installed: it decodes 3× faster than H3's own VAE (2.6 s against 8.6 s at 5 s Small, 9.6 s against 30 s at 10 s Large), looks the same, and fits at 10 s Large (ComfyUI 0.44.0, 2026-11-04). Doesn't fit on the 48 GB Mac: it swaps before the first step.
- **Memory on the PC**: 8–11.6 GB of VRAM and 14.1–14.7 GB of the 16 GB of RAM for every model, length and size tried, as ComfyUI streams the weights from the SSD.
- Not tried on the Mac: LTX and Wan.

Evidence: [research/video-models.md](research/video-models.md).

## Music

**ACE Music V1 Flash** ([ADR 0047](adr/0047-the-music-model-plans-for-itself.md)), on a Mac through mlx-audio or on a ComfyUI with its own nodes, 15 steps. It plans for itself from a plain brief, then writes a score, then the music. Measured 2026-12-15.

- **About as fast on either**: a minute of music takes 33–40 s on the Mac, at 9.2–9.3 GB, and 38–45 s on the PC, with 8.9–9.4 GB of the card in use. The Mac loads it in 2–4 s a Track and frees it after. The Mac's language model is 8-bit and its audio model whole; ComfyUI's checkpoint is mostly 8-bit.
- **A Reply arriving during a Track waits for it** where the Text Model runs, for under a minute. On the Mac it can't sit beside Gemma 4 26B, seen at 37 GB.
- **Its length is a cap**: 50–60 s of the 60 asked.
- **It rewrites the brief**: the instruments and tempo are its own, and a quiet brief can come out busy. Plain words help; a tempo given to it makes more Tracks repeat.
- **Now and then a Track is stuck in a loop**: one of 60 screened. New take makes another.
- **The same seed is another piece on each machine**, and the same one again on either.

Evidence: [research/music-models.md](research/music-models.md), and the clips in [bench/music-models/](bench/music-models/README.md).

## Memory

- **A heavy job unloads the Text Model on the machine it runs on** (a render, an upscale, a 3D scene or figure, a voice from a heavy engine): a render beside the 18 GB 26B pushed the 48 GB Mac into swap and took 6× as long ([ADR 0013](adr/0013-unload-the-text-model-on-the-job-machine.md)).
- **`--low-ram` is on for every mflux render and upscale**: it cut every peak by 2–27 GB, slowed no render, and cost SeedVR2 about 25% (on mflux 0.22).
- **Quantize converts as the model loads**; no quantized copies are saved. The pre-quantized repos are mflux-community's (Z-Image, Ming-Image), but for Ideogram 4.6's, OsaurusAI's.
- **The heaviest on the Mac**: Krea 2 (34 GB), Ideogram 4.6's edits (27 GB), Boogu (25 GB). Close everything else for those.
- **On the PC** ComfyUI fills the 12 GB card for every model; the 16 GB of RAM held for MOSS-Image and Ming-Image with ~2 GB to spare, with Ollama unloaded.
- **The voice service** unloads its model after a minute unused, and frees its working memory after every request.
- Python's version (3.11 against 3.14) made no difference to memory or speed: the work runs in MLX on the GPU.
