# mlx-audio upgrade log

Newest first. The procedure is in [mlx-audio-upgrade.md](../mlx-audio-upgrade.md). mlx-audio runs the voice service (`python/voice/serve.py`) and music (`python/music/make.py`) on the Apple Silicon Mac only; the Windows PC does both through ComfyUI.

## 0.6.12 — Mac, 2026-12-16

From 0.6.11, in both locks (`python/voice/serve.py.lock` and `python/music/make.py.lock`, the first upgrade since music had one). Only mlx-audio moved in each: the voice service stays on mlx 0.32.4, transformers 5.20.2 and torch 2.15.0, music on mlx 0.32.5 and transformers 5.27.1, and the Python range is unchanged. The release is two changes: smaller Phonon text-to-speech models (4.5M to 13.3M, #1320), all in `pocket_tts`, and a flaky test (#1321). Read in the code diff from 0.6.11, nothing in Qwen3-TTS, Higgs, ACE Music or the loading they share changed.

Checked on both versions (Python 3.15.3):

- **Voices**, through the service's own HTTP routes (port 8799, with `serve.py` beside each lock): one voice designed from a fixed description (seed 7) and four lines cloned from 0.6.11's clip (seed 3: plain, slow with a sigh and a pause, fast, and a whispered thought), with tavern-style text, the app's tags (`higgsText`) and its frame cap (`maxFrames`). **Everything is byte for byte the same**, WAV and MP3, so a Character's saved voice sounds exactly as before. The same time, 2.8–6.8 s a line on both, 2.8 s to design (3.1); memory polled from `/health` peaked at 7.6 GB designing and 10.9 GB speaking (7.1 and 10.5 on 0.6.11). None of the lines ran on, and the same two known warnings, none new. (The lines are longer than in the checks before, so their times don't compare with those.)
- **Music**, through `make.py`: one track from a tavern brief (60 s asked, seed 7) is **byte for byte the same**, the plan too, in 31.9 s (31.1) at 9.2 GB on both. `parity.py`, now on 0.6.12, still finds each text as ComfyUI sends it.
- **The app**: a Roleplay of two Frames from the bench tavern Scenario designed Kael's voice, spoke both Replies and, with music sent to this machine, made the opening's Track (36 s). The Session was deleted after.

## 0.6.11 — Mac, 2026-12-15

From 0.6.10. In the lock, mlx-audio moved and filelock with it (4.2.4 to 4.6.1; mlx-audio now asks for 4.3.0 or later, after security advisories). mlx stays 0.32.4, transformers 5.20.2 and torch 2.15.0, and the Python range is unchanged. A new `music` extra, which wants mlx 0.32.5, isn't installed. Read for the voice service:

- **Qwen3-TTS** (designing, #1276): it now refuses a reference clip or its text on any model but the Base one, and options that conflict with cloning. `serve.py` designs with only the text and the description, so nothing is refused.
- **Loading** (#1303): `load_model` lets a caller's options override fields of a model's config, and drops its own hold on the weights once they're loaded. `serve.py` passes one option, `model_type` for Higgs, and both models load as before.
- **Higgs** (speaking): nothing changed.
- The rest are speech recognition, speech-to-speech and separation, the mlx-audio server's new UI, fixes to other text-to-speech models (VoxCPM, Irodori, Pocket TTS, Soprano, Voxtral, KittenTTS, Zonos2, IndexTTS), and a music model, ACE Music V1 Flash (#1303; noted in [open-threads.md](../open-threads.md)). `serve.py` uses none of them.

The same check as for 0.6.10, run on both versions through the service's own HTTP routes (port 8799, with `serve.py` beside each lock; Python 3.15.3): one voice designed from a fixed description (seed 7) and four lines cloned from 0.6.10's clip (seed 3: plain, slow with a sigh and a pause, fast, and a whispered thought), with tavern-style text, the app's tags (`higgsText`) and its frame cap (`maxFrames`):

- **Everything is byte for byte the same**, the designed voice and all four cloned lines. A Character's saved voice sounds exactly as before.
- **The same time**: 2.7–4.5 s a line on both, 3.0 s to design (3.3). Memory polled from `/health` peaked at 7.8 GB designing and 9.9 GB speaking (7.4 and 10.1 on 0.6.10). None of the four lines ran on.
- The same two known warnings (transformers on the `qwen3_tts` type, the leaked semaphore at shutdown), none new.
- Not run: the app itself (step 6). `serve.py` is unchanged and the service's outputs are identical.

## 0.6.10 — Mac, 2026-12-08

From 0.6.9. Only mlx-audio moved in the lock: mlx stays 0.32.4, transformers 5.20.2 and torch 2.15.0 (now on Python 3.15). Its Python range and required dependencies are unchanged. The one `pyproject` change caps `opentelemetry-api` in the `server` and `all` extras, which aren't installed. Read for the voice service:

- **Encodec** (#1269): fixes to its Metal LSTM and batched decode. Only Bark, Vocos and Spark import it; neither Higgs nor Qwen3-TTS does.
- **Higgs** (speaking) and **Qwen3-TTS** (designing): nothing changed.
- The rest add Cohere Transcribe 2 and Nano (speech recognition), make the mlx-audio server leave `lang_code` to the model (#1278), and fix Maya-2's normalizer and Chatterbox Turbo. `serve.py` uses none of them.

The same check as for 0.6.9, run on both versions through the service's own HTTP routes (port 8799, with `serve.py` beside each lock): one voice designed from a fixed description (seed 7) and four lines cloned from 0.6.9's clip (seed 3: plain, slow with a sigh and a pause, fast, and a whispered thought), with tavern-style text, the app's tags (`higgsText`) and its frame cap (`maxFrames`):

- **Everything is byte for byte the same**, the designed voice and all four cloned lines. A Character's saved voice sounds exactly as before.
- **The same time**: 2.5–4.8 s a line on both, 2.1 s to design (2.6). Memory polled from `/health` peaked at 4.6 GB designing and 9.7 GB speaking (7.7 and 10.3 on 0.6.9, with identical outputs). None of the four lines ran on.
- The same two known warnings (transformers on the `qwen3_tts` type, the leaked semaphore at shutdown), none new.
- Not run: the app itself (step 6). `serve.py` is unchanged and the service's outputs are identical.

## 0.6.9 — Mac, 2026-12-01

From 0.6.8. Only mlx-audio moved in the lock: mlx stays 0.32.4, transformers 5.20.2 and torch 2.14.1. Its Python range and required dependencies are unchanged; the new `v2a` extra (PyAV, for video-to-audio with HunyuanVideo-Foley) isn't installed. Read for the voice service:

- **Writing audio** (#1243): `audio_io.write`, which writes the designed reference clip, now scales float16 input like float32 (it was truncated to near-silence), shifts wider integer PCM into int16 rather than wrapping it, and converts MLX bfloat16. `serve.py` hands it a float32 NumPy array, whose path is unchanged.
- **Qwen3-TTS** (designing, #1234): a load predicate so checkpoints that store their embeddings quantized load. It applies only to a quantized checkpoint; the service's VoiceDesign model is bf16.
- **Normalizing** (#1244): `normalize_loudness` and `normalize_peak` leave silent or empty audio as it is, rather than making NaNs. It changes nothing for audio with sound in it.
- **Higgs** (speaking): nothing changed.
- The rest are speech recognition and speech-to-speech (STS packages load only when used, #1247), and fixes to other models (Kokoro, KittenTTS, Zonos2, Ming Tiny, LingV3, SAM Audio, DeepFilterNet, Moonshine). `serve.py` uses none of them.

The same check as for 0.6.8, run on both versions through the service's own HTTP routes (port 8799, with `serve.py` beside each lock): one voice designed from a fixed description (seed 7) and four lines cloned from 0.6.8's clip (seed 3: plain, slow with a sigh and a pause, fast, and a whispered thought), with tavern-style text and the app's frame cap:

- **Everything is byte for byte the same**, the designed voice and all four cloned lines. A Character's saved voice sounds exactly as before.
- **The same time**: 2.6–4.9 s a line (2.6–5.6 on 0.6.8, its first line slower), 2.5 s to design (2.6). Memory polled from `/health` peaked at 8.4 GB designing and 10.3 GB speaking (7.8 and 9.8 on 0.6.8). None of the four lines ran on.
- The same two known warnings (transformers on the `qwen3_tts` type, the leaked semaphore at shutdown), none new.
- Not run: the app itself (step 6). `serve.py` is unchanged and the service's outputs are identical.

## 0.6.8 — Mac, 2026-11-24

From 0.6.7. Only mlx-audio moved in the lock: mlx stays 0.32.4, transformers 5.20.2 and torch 2.14.1, and its requirements and Python range are unchanged. Read for the voice service:

- **Qwen3-TTS** (designing): the one change (#1118) keeps one KV cache across steps in `continuous_batching.py`, its batched path, which `serve.py` doesn't use.
- **Loading**: `load_model` now warns when non-strict loading leaves parameters at their initial values (#1138). Neither model set it off, so both load every weight.
- **Audio files**: ffmpeg decoding now reads the first audio track that has samples (#1214). `serve.py` reads its WAV reference clips with `load_audio`, which doesn't go through ffmpeg for a WAV.
- The rest are speech recognition (Qwen3-ASR, Nemotron, SOV-Transcribe, FireRedASR2, MiMo), the mlx-audio server's seeded transcriptions (#1226), and fixes to other text-to-speech models (Kokoro, Ming Tiny, MeloTTS, Maya-2, MOSS-TTS-Nano, LingV3). `serve.py` uses none of them.

The same check as for 0.6.7, run on both versions through the service's own HTTP routes: one voice designed from a fixed description (seed 7) and four lines cloned from 0.6.7's clip (seed 3: plain, slow with a sigh, fast, and a whispered thought), with tavern-style text:

- **Everything is byte for byte the same**, the designed voice and all four cloned lines. A Character's saved voice sounds exactly as before.
- **The same time**: 2.9–4.2 s a line for the three that end (2.8–4.1 on 0.6.7), 2.3 s to design (2.7). Memory polled from `/health` peaked at 6.6 GB designing and 13.3 GB speaking (7.8 and 12.2 on 0.6.7), with the outputs identical.
- **The slow line with a sigh ran on to 81.6 s** (60 s to render) on both versions alike, as one did at 0.6.5's check (48 s): Higgs didn't end the line. It isn't a regression: the line is a buzz loop with no words, which 0.6.7 made too. What sets it off is in [voices.md](voices.md#lines-that-dont-end-2026-11-24-mac).
- The same two known warnings (transformers on the `qwen3_tts` type, the leaked semaphore at shutdown), none new.
- Not run: the app itself (step 6). `serve.py` is unchanged and the service's outputs are identical.

## 0.6.7 — Mac, 2026-11-20

From 0.6.6. Only mlx-audio moved in the lock: mlx stays 0.32.4, transformers 5.20.2 and torch 2.14.1, and its own requirements and Python range are unchanged. Nothing in the release touches the voice service's two models: the code diff from 0.6.6 leaves Qwen3-TTS, Higgs and `generate` alone, and `load_model` only gains a mapping for the new Reverb TTS. The rest add Reverb, speed up Whisper, Parakeet and Kokoro, load speech-recognition packages only when their model is used (#1201), fix text normalizers (MeloTTS, Soprano), let the mlx-audio server take a seed (#1221) and make its CLI exit nonzero when generation fails (#1218); `serve.py` uses none of them.

The same check as for 0.6.6, rerun on both versions through the service's own HTTP routes: one voice designed from a fixed description (seed 7) and four lines cloned from 0.6.6's clip (seed 3: plain, slow with a sigh, fast, and a whispered thought), with tavern-style text:

- **Everything is byte for byte the same**, the designed voice and all four cloned lines. A Character's saved voice sounds exactly as before.
- **The same time**: 2.6–4.9 s a line (2.7–5.0 on 0.6.6), 2.4 s to design (2.7). Memory, polled from `/health` during the runs this time rather than read once, peaked at 4.6 GB designing and 10.3 GB speaking (7.7 and 9.7 on 0.6.6; the 7.7 likely caught Qwen3-TTS mid-generation, as the outputs are identical).
- The same two known warnings (transformers on the `qwen3_tts` type, the leaked semaphore at shutdown), none new.
- Not run: the app itself (step 6). `serve.py` is unchanged and the service's outputs are identical.

## 0.6.6 — Mac, 2026-11-17

From 0.6.5. mlx stays 0.32.4, transformers 5.20.2 and torch 2.14.1. mlx-audio now sets security floors on its HTTP and Hugging Face dependencies (#1199), which added requests 2.34.2, urllib3 2.8.0, certifi 2026.10.23 and charset-normalizer 3.5.2 to the lock, and raised its own Python minimum to 3.11, below the service's 3.14. Read for the voice service's two models:

- **Higgs** (speaking): its audio tokenizer resamples the reference clip from 24 to 16 kHz for its semantic encoder with a shared MLX `sinc_resample` in place of its own NumPy one (#1126, listed under fish-drama3). On this check's reference clip the two agree to within 9×10⁻⁸ (−140 dB), but that's enough for the cloned lines to come out as other takes. It also ends the known divide warning in Higgs's codec, which came from the old function. The top-k change (#1152) only touches a `top_k` at or above the vocabulary, not the service's 30.
- **Qwen3-TTS** (designing): nothing changed.
- The rest add models (ZONOS3-Mini, Stable Audio 3 small and medium, SOV-Transcribe-1, Fluid Speech Pro, Haru-4B, FastDialogueSidon) and fix others, the mlx-audio server and its CLI's reference transcription (#1182, `tts/generate.py`, which `serve.py` doesn't call; it passes `ref_text`). MiniMax Music 3 now vocodes each chunk as it's made (#1172), if music ever runs through mlx-audio.

The same check as for 0.6.5, rerun on both versions: one voice designed from a fixed description (seed 7) and four lines cloned from it (seed 3: plain, slow with a sigh, fast, and a whispered thought), with tavern-style text:

- **Speaking gives other takes**: cloned from 0.6.5's clip on 0.6.6, none of the four lines is byte for byte the same, because of the resampling above. Their median pitch stays in the reference's range (109 Hz): 107, 106, 120 and 101 Hz against 110, 118, 119 and 93 Hz on 0.6.5, with three of the four a little shorter (3.9–4.0 s against 4.3). So a Character's saved voice should still sound like the same voice, though not the identical take. Not judged by ear yet.
- **Designing is byte for byte the same**.
- **The same time and memory**: 3.1–4.3 s a line (3.4–4.3 on 0.6.5), 2.3 s to design (2.8), with 4.6 GB held while designing and 8.8 GB while speaking.
- Two of the three known warnings remain (transformers on the `qwen3_tts` type, the leaked semaphore at shutdown), and none is new.
- Not run: the app itself (step 6). `serve.py` is unchanged, and the check went through the service's own HTTP routes.

## 0.6.5 — Mac, 2026-11-10

From 0.6.4. Only mlx-audio moved in the lock: 0.6.5 lets mlx be later than 0.32.4 (#1128) rather than pinning it, but `--upgrade-package mlx-audio` leaves it at 0.32.4, with transformers 5.20.2 and torch 2.14.1. The project has moved from `Blaizzy/mlx-audio` to `Neywa-Labs/mlx-audio` (the old address redirects). Read for the voice service's two models:

- **Qwen3-TTS** (designing): its speech decoder now keeps to the model's sliding window of 72 frames, 5.76 s, rather than looking back over the whole clip (#1117, which brings it in line with the PyTorch decoder), and frames whose first code is 0 are no longer cut from the end of the audio (#1116). Both change the decoded audio, so a new design can come out as another take.
- **Higgs** (speaking): `top_k=1` was broken and is fixed (#1134). At the service's `top_k=30` the old and new slices pick the same logit, so nothing changes there. The top-p fix (#1149) touches other models, not Higgs or Qwen3-TTS.
- The rest add Nemotron Unified speech recognition, fix text normalizers (Zonos2, IndexTTS, Soprano, LongCat, MeloTTS, PocketTTS) and fix other models. The service uses none of them.

The check was the same as for 0.6.4, rerun on both versions: one voice designed from a fixed description (seed 7) and four lines cloned from it (seed 3: plain, slow with a sigh, fast, and a whispered thought), with tavern-style text:

- **Speaking is unchanged**: the four lines cloned from 0.6.4's clip on 0.6.5 are byte for byte the same. A Character's saved voice sounds exactly as before.
- **Designing gives another take**, as expected from #1116 and #1117: the same length (7.52 s), with a median pitch of 146 Hz against 142. The lines cloned from it followed it (111, 142 and 109 Hz against 108, 113 and 105). Not judged by ear.
- **The same time and memory**: 2.0–4.9 s a line (the first includes loading Higgs), 2.9 s to design (3.5 on 0.6.4), with 4.6 GB held while designing and 12–14 GB while speaking. The higher figure is the long line below, not a change.
- The same warnings, none new.
- **Found by the way, on both versions alike**: cloned from 0.6.4's clip, the slow line with a sigh ran on to 48 s (36 s to render), with a steady sound at about −21 dB for 40 s after the words, so Higgs looped and didn't end. Cloned from 0.6.5's take at the same seed, the same line was 12.6 s. One seed on one clip, so it isn't known how often it happens. Not listened to yet.
- Not run: the app itself (step 6). `serve.py` is unchanged and speaking is byte for byte the same.

## 0.6.4 — Mac, 2026-11-06

From 0.6.1, skipping 0.6.2 and 0.6.3. Only mlx-audio moved in the lock: mlx stays 0.32.4 (0.6.4 pins it), transformers 5.20.2, torch 2.14.1, and mlx-audio now asks for `transformers[chat-template]`, whose jinja2 was already locked. The releases add models (Ming 3.0, Maya-2, Audio8-TTS, LFM3-Audio, Nemotron and Granite speech recognition) and fix others; two touch the voice service's: Higgs prefills a shared reference once per batch (#1091, in its batched path, which `serve.py` doesn't use), and Qwen3-TTS primes its streaming decoder with the reference's codes when cloning (#1096, not VoiceDesign, and not streamed here). The same check as for 0.6.1, rerun on both versions: one voice designed from a fixed description (seed 7) and four lines cloned from it (seed 3: plain, slow with a sigh, fast, and a whispered thought), with tavern-style text:

- **Everything is byte for byte the same**, the designed voice included, and so are the four lines cloned from 0.6.1's clip on 0.6.4. A Character's saved voice sounds exactly as before, and a new one designed from the same description comes out the same too.
- **The same time and memory:** 2.3–5.3 s a line (the first includes loading Higgs), 3.9 s to design once Qwen3-TTS is loaded from a warm disk (10.1 s on the first, cold, run on 0.6.1); 4.6 GB held while designing, 8.8 GB while speaking.
- The same three warnings, none new.
- Not run: the app itself (step 6). `serve.py` and its calls are unchanged and the service's outputs are identical, so a Roleplay in the app was skipped.

**Music.** mlx-audio has had a music side since 2026-08 (`mlx_audio.music`, already in 0.6.1), with one model, MiniMax Music 3 (a Qwen3 planner, an RVQ depth decoder, a flow-matching transformer and a stereo 44.1 kHz vocoder; songs from a caption and tagged lyrics, or `[instrumental]`, up to 360 s). mlx-community has it at bf16, 8-, 6- and 4-bit, mxfp8 (the one its docs recommend for lyrics), mxfp4 and nvfp4. Not tried yet: see the open thread on music.

## 0.6.1 — Mac, 2026-10-21

From 0.5.9, with transformers 5.20.1 to 5.20.2. One voice designed from a description and four lines cloned from it (three said, one whispered thought), the same text and seeds on each version:

- **Speaking is unchanged:** cloned from the same reference clip, every line and the thought came out byte for byte the same on 0.6.1, in the same time (2.6–3.9 s a line). A Character's saved voice sounds exactly as before.
- **Designing a voice changed:** the same description and seed gave another take (a median pitch of 139 Hz against 149, 5.1 s against 4.6 for the reference sentence; lines cloned from it followed it down). Voice design passes no sampling of its own, and 0.6.0 made Qwen3-TTS use the model's own sampling settings by default and changed how it reads in the text ("prefill full text to avoid slow speech"). Speaking passes its own (`SPEAK_SAMPLING`), so it's untouched. Not judged by ear yet whether the new takes are better.
- The same three warnings are logged on both versions (transformers on the `qwen3_tts` type, a divide in Higgs's codec, a leaked semaphore at shutdown), so none is new.

## 0.5.9 — Mac, before 2026-10-21

The version locked when each Python program first got a lock (`build(python): lock each program's packages at the versions in use`); the voice benches of 2026-09-30 to 2026-10-02 ([voices.md](voices.md)) ran on an mlx-audio of that time, not recorded.
