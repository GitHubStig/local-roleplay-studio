# Ollama: findings

How Ollama, the Text Model's backend on both machines, pulls, builds, loads and runs models, as found while choosing the Text Model ([text-models.md](text-models.md)). Ollama updates itself from its menu-bar app, often, so there's no upgrade routine: the owner reads each release's notes, and anything worth measuring goes under "To check" below, then into a dated section once it's run. Say which machine and which Ollama version every number is from.

## Versions seen

| Ollama | Where | When |
|---|---|---|
| 0.35.1 | Mac | 2026-10-05: the Text Model survey and builds |
| 0.40.0 | Windows PC | 2026-10-07: the GGUF on the RTX 4070 |
| 0.40.5 | both | 2026-10-16: the Mac-against-PC timing |
| 0.40.12 | both | installed on 2026-10-28 |
| 0.40.21 | Mac | 2026-12-06: a seed no longer repeats a reply; 12-07: it does from a cold model (below) |
| 0.40.22 | Mac | 2026-12-15: caches conversations on disk, up to 10% of it; capped at 20 GiB here (below) |
| 0.40.24 | Mac | 2026-12-19: unloading no longer makes a seed repeat, as prompts come back from disk (below) |

## Pulling and building models (2026-10-05, Ollama 0.35.1)

### Pulling GGUFs from Hugging Face

`ollama pull hf.co/{user}/{repo}:{quant}` works for any public GGUF repo. The quant name is case insensitive, and the full file name also works as a tag ([Hugging Face docs](https://huggingface.co/docs/hub/ollama)). Ollama 0.30 added "improved performance and GGUF model compatibility through llama.cpp" alongside the MLX engine ([Ollama blog, 2026-06-05](https://ollama.com/blog)). The installed `pdurlej/gemma-4-26B-A4B-it-heretic` is a community Gemma 4 GGUF, and `ollama show` reports `gemma4` architecture with thinking levels `false, true` and Apache 2.0. So community Gemma 4 GGUFs do get thinking control. For each new pull, check `ollama show <name>` for the architecture, thinking levels and template before benchmarking.

### Building an MLX model from a Heretic checkpoint

Ollama's MLX engine runs safetensors models, and llama.cpp runs GGUFs ([Ollama blog](https://ollama.com/blog)). `ollama create` can quantize a safetensors import as it creates it: `-q, --quantize string  Quantize safetensors model to this level (e.g. nvfp4)` (local `ollama create --help`, 0.35.1; the [source](https://github.com/ollama/ollama/blob/main/cmd/cmd.go) rejects this for GGUF imports). The import itself is a Modelfile with `FROM /path/to/safetensors/directory` ([import docs](https://github.com/ollama/ollama/blob/main/docs/import.mdx)). Ollama's [MLX performance post](https://ollama.com/blog/mlx-performance) (2026-06-11) measured Gemma 4 12B and found that NVFP4 "roughly halves the quality loss of 4-bit quantization, relative to unquantized BF16" compared with q4_K_M, and "generates about 20% faster than q4_K_M".

Whether `ollama create` accepts a directory that is *already* MLX-quantized, such as [ailexleon/gemma-4-12B-it-qat-uncensored-heretic-mlx-4Bit](https://huggingface.co/ailexleon/gemma-4-12B-it-qat-uncensored-heretic-mlx-4Bit) (6.77 GB, made with mlx-vlm 0.6.5 from llmfan46's QAT ARA heretic), is **not verified**. The create help also lists a `--force` flag to "Continue local creation when MLX validation fails", which suggests creation validates the model against the MLX engine.

### Memory and context

*Superseded:* the survey (2026-10-05) noted that the app sets no `num_ctx`, so Ollama picks the context from the memory it sees. It still sets none, and how long a context a Roleplay needs, and what it costs a GGUF on a 12 GB card, is in the README ("Ollama's context length").

### Structured outputs

Every candidate goes through the same Ollama `format` JSON schema ([structured outputs](https://github.com/ollama/ollama/blob/main/docs/capabilities/structured-outputs.mdx)). The installed MLX (`orcarouter …:mlx-4bit`) and GGUF (`pdurlej …`) models both already produce the app's schemas, so both engines handle `format`. No source reports schema reliability for any of these specific small models. The harness's Reply and Art cuts are the test. Watch for the two Gemma traps already recorded: blank lines until the token cap when yes/no fields come first, and runaway whitespace ([text-models.md](text-models.md)).

### What `ollama create` can and can't build

**Converting to MLX saves little memory; bits do.** Memory is the weights times the bits per weight, and the 4-bit formats store about the same (Q4_K_M about 4.8 bits a weight, NVFP4 about 4.5): the 12B went from 9.5 GB to 8.1. What MLX buys is speed. Ollama 0.35.1's `create -q` offers only `int4`, `int8`, `nvfp4`, `mxfp4` and `mxfp8`, so nothing under 4 bits can be built this way.

**mlx-community's ready-made MLX models don't run in Ollama when they're mixtures of experts.** `mlx-community/gemma-4-26B-A4B-it-heretic-4bit` (and its 2.6-bit sibling) imported with `ollama create` from the folder, but every request failed with "mlx runner failed: layer 0: missing MoE expert weights". mlx-vlm, which converted them, splits each layer's experts into three quantized matrices (`experts.switch_glu.gate_proj`, `up_proj`, `down_proj`); Ollama's runner wants the original layout (`experts.gate_up_proj`, `experts.down_proj`), which only an `ollama create -q` from the full-precision weights writes (2026-10-05).

**Qwen4 35B-A3B's MLX uploads are in the same split layout** (2026-12-08, read from their `config.json` and `model.safetensors.index.json`, nothing run). Both [orcarouter/Qwen4-35B-A3B-abliterated-MLX](https://huggingface.co/orcarouter/Qwen4-35B-A3B-abliterated-MLX) (gated; 34 and 43 GB folders, mixed 4–8-bit affine) and [nokeepai/Qwen4-35B-A3B-Unbound-MLX-8bit](https://huggingface.co/nokeepai/Qwen4-35B-A3B-Unbound-MLX-8bit) (59.9 GB, 8-bit affine with 208 per-layer overrides) and its [6-bit sibling](https://huggingface.co/nokeepai/Qwen4-35B-A3B-Unbound-MLX-6bit) (46.0 GB of weights, also with 208 overrides) store each layer's experts as `mlp.switch_mlp.gate_proj`, `up_proj` and `down_proj`, so they are expected to fail as above. `ollama pull hf.co/…` takes GGUFs only, so an MLX repo would need `hf download` and `ollama create`. A tag on ollama.com shows its engine in the registry manifest (`registry.ollama.ai/v2/<name>/manifests/<tag>`) with no download: one `application/vnd.ollama.image.model` layer is a GGUF, and many `application/vnd.ollama.image.tensor` layers are an MLX build (1,184 for `orcarouter/Qwen3.8-27B-Uncensored:mlx-4bit`). `orcarouter/Qwen4-35B-A3B-abliterated`'s three tags (`latest`, `mix-31g`, `mix-33g`, 30.9–33.1 GB) were all GGUFs then.

**Qwen4 35B-A3B's n-gram table can stay on disk** (2026-12-08, read from safetensors and GGUF headers, nothing run). Qwen4 carries a per-layer embedding ("PLE") n-gram table of about 20.5 billion entries, read a few rows per token, so a runtime can leave it on the SSD; oMLX reportedly does, llama.cpp has a flag for it, and no source confirmed Ollama does ([Hugging Face blog](https://huggingface.co/blog/qwen4), [libre-software.net](https://libre-software.net/ai/qwen4-35b-a3b-mac-studio-m5-ultra/)). What stays in memory if it does:

| Upload | All of it | Table | The rest |
|---|---|---|---|
| nokeepai MLX 6-bit | 46.0 GB | 16.7 GB | 29.3 GB |
| [nokeepai MLX 4-bit](https://huggingface.co/nokeepai/Qwen4-35B-A3B-Unbound-MLX-4bit) | 32.1 GB | 11.5 GB | 20.6 GB |
| [alauzalbert/Qwen4-35B-A3B-Unbound](https://ollama.com/alauzalbert/Qwen4-35B-A3B-Unbound) (Ollama, GGUF) | 37.3 GB | 14.1 GB | 23.2 GB |

The alauzalbert build is the one that could run in Ollama now: a GGUF (llama.cpp engine, architecture `qwen4exp`) in two files, a 23.2 GB Q4_K_M model (experts mostly Q4_K, attention Q8_0, imatrix-quantized) and a 14.1 GB file holding only the table (`per_layer_token_embd.weight`, Q5_0). Not yet checked: that Ollama 0.40.21 loads `qwen4exp`, and whether it keeps the table file on disk (about 23 GB in memory) or loads it (about 37 GB, which leaves little beside an image model on the Mac). Pull it and compare `ollama ps` with the free memory under a long prompt.

## Loading and speed, Mac against PC (2026-10-16)

A raw timing of Ollama, outside the app, to choose which machine to test text-only features on. Both used Ollama 0.40.5 and the same script, which unloads every model, then sends one cold request and warm ones through `/api/chat` (`num_ctx` 16384, temperature 0, seed 42, at most 300 tokens out, Thinking off). The short prompt is the tavern Scenario with a request for the innkeeper's opening line (672 tokens). The long one repeats the Scenario to 8,218 tokens, about a 30-Frame Roleplay's history. One run each. The machines ran different models (the Mac's 12B wasn't run), so this compares each machine's best Text Model, not one model on two machines.

| | PC: 12B Heretic GGUF Q4_K_M | Mac: 26B-A4B Heretic NVFP4 |
|---|---|---|
| Loaded (`ollama ps`) | 8.3 GB, 100% GPU | 19 GB, MLX |
| Cold request (load) | 13.6 s (9.4 s) | **7.1 s (2.9 s)** |
| Warm, short prompt | 4.1–4.2 s | **3.6 s** |
| Long prompt, first read | **7.6 s** | 8.5 s |
| Long prompt, read again from Ollama's cache | 4.2 s | 4.1 s |
| Writing | ~52 tok/s, 49 after the long prompt | **70 tok/s**, 54 after the long prompt |
| Reading a new prompt | **~2,600–2,950 tok/s** (1,500 cold) | 1,200–1,800 tok/s |

The PC's load may have come from Windows' file cache, as the app had the model loaded just before. The two come out about even: the Mac's 26B loads three times as fast and writes faster, and the PC reads a new prompt about 1.5× as fast. In a running Roleplay most of the history comes from Ollama's cache, so writing speed counts most there. The Mac's 12B wasn't measured here: from the per-Action timings above, it would be slower than the PC's.

## The same seed doesn't give the same reply (2026-12-06, the Mac, Ollama 0.40.21)

`gemma-4-26b-heretic:nvfp4` (Ollama's MLX engine) answered two identical requests differently: the tavern replay (`tavern-arrival.yaml`, seed 7, pictures off) run twice a minute apart sent the Cast call byte for byte the same, with the same seed (925711799, from the call log), and got two different Casts, close in meaning but worded differently ("tired, piercing eyes" and "piercing, tired eyes", another goal, another place). Every later call differed from there, as each seed and request follows from what came before. So on this model a replay gives the same Messages, not the same Replies, and comparing Replies can't show that a change to the app left a Roleplay as it was; the tests, with their stand-in models, are what can. Not tried: whether a GGUF on the llama.cpp engine (the PC's 12B) repeats exactly, or whether the second run differed because the first had left the prompt in Ollama's cache. Replays were written (2026-10-29, Ollama 0.40.12) on the understanding that a seed repeats the Replies, so this may have come with a later Ollama; to run again on 0.40.22, due 2026-12-07, and if it still differs, on 0.40.12 (the owner, 2026-12-06).

**It's Ollama's prompt cache** (2026-12-07, the Mac, Ollama 0.40.21, the same model; for the trailer's act 2, [trailer-making.md](trailer-making.md#3-capture-scripts)). A clone of the tavern's Session 0b66, taken back by Undo to its opening, was sent 0b66's first Message through the API (picture on, render off), and its Reply and Image Prompt compared with 0b66's; the Session's seed is the same and each clone counts its calls from nothing (`server/text/seeded.ts`), so every call went with 0b66's seed. Run one after another, 1 of 3 came out as 0b66's, the others parting from it a sentence or two in. With a short unrelated chat sent to the model before each, 4 of 4 came out the same as each other, but not as 0b66's, as Ollama keeps more than one prompt and the run before's was still there to reuse. With the model unloaded before each (`keep_alive: 0`), 3 of 3 came out as 0b66's, Reply and Image Prompt word for word; and Suggest after it, from a cold model, 4 of 4. So a seed repeats a call when the call reads its prompt from nothing or from the same cache it had the first time; reusing more of a cached prompt (the same request a moment before) gives a slightly different reply. 0b66 was played with nothing between its calls but the app's own (the referee, then the Reply), which a cold model reproduces. For a replay to repeat its Replies, it would have to unload the model before its first call, and nothing else use the model while it runs. Not tried: the PC's GGUF on the llama.cpp engine, and 0.40.22. **Only as far as the cache can be put back** (2026-12-08, the same): 0b66's later Replies came seconds after the one before, so each was written with the one before still cached, and its Frames 2–3 beside the Text Model's look-overs of its reference sheets. Messages 1–5 sent back to back on a clone from a cold model matched at Frame 2 and parted from Frame 3, in 2 runs of 2; and Frame 5 and 6's Messages sent from cold on a clone taken back to Frame 4 matched neither, with or without Frame 5's Image Prompt between. So a Session played with other Text Model work beside it can't be repeated past that point. And what runs between two calls counts: with Speak replies on, the app writes the line's delivery after the Reply and before the Image Prompt, and Frame 2's Image Prompt then came out otherwise, the same both times (2 runs of 2).

**Since the disk cache, unloading isn't enough** (2026-12-19, the Mac, Ollama 0.40.24, the same model). The tavern replay again (`tavern-arrival.yaml`, seed 7, no pictures or sheets), compared call by call from the call log. Three back to back: the same Cast request gave three different Casts. Three with the model unloaded before each: the Cast was the same in 3 of 3, the opening Reply in 2 of 3, and all three had parted by Frame 2's Reply.

The cause is the disk cache (0.40.22, below). One of those replays' 11 calls were then sent as logged, through the app's client, to a second Ollama with its own cache folder, the model unloaded before each run:

| Disk cache | Runs | Replies |
|---|---|---|
| Off (`OLLAMA_KV_CACHE_DISK_SIZE=0`) | 4 one call at a time, 4 with the Look beside the opening, as the app sends it | all 11 the same within each four; the two orders part from Frame 2, as they leave another cache behind |
| On, the folder empty | 1, one at a time | all 11 the same as with it off |
| On, the prompts now on disk | 3 one at a time, 4 with the Look beside | all 11 the same in all 7, but nearly all other than the first run's (only some of the judge's short answers matched) |

So a prompt read from disk gives another reply than the same prompt read from nothing, and each gives its own reply every time. In Ollama's log a prompt found on disk shows as a second `prefix_cache` line for the same call (`total=634 matched=630 left=4`). That's why unloaded replays part a little later each time: a changed reply makes the next prompt a new one, not on disk yet. For a replay to repeat its Replies, the disk cache has to be off as well as the model unloaded first. It's off only for the whole of Ollama, read as it starts, so `deno task replay` can't do it by itself. Not tried: the PC's GGUF (the disk cache is the MLX engine's only).

**A replay repeats its Replies again** (2026-12-19, the Mac, Ollama 0.40.24, the disk cache off). `deno task replay` now unloads the Text Model before its first call. That alone gave two versions of the tavern replay, two runs of each: the Look and the opening Reply are asked for at the same moment, and whichever reached Ollama first left another cache behind, which changed the Replies from Frame 2. So the replay also waits for the Look (and its sheets) before it begins, and then all 11 calls were the same, request and reply, in 4 runs of 4 (no pictures or sheets). In play the two still race, so a Roleplay played by hand can part there. With pictures, their prompts are written beside the next Reply, so a replay may still differ: not tried.

**Ollama knows, and won't change it** (looked up 2026-12-19). [#16860](https://github.com/ollama/ollama/issues/16860) (2026-06-22) reported the same on the MLX engine with the cache in memory, and [#16861](https://github.com/ollama/ollama/pull/16861), which turned the cache's reuse off, was closed unmerged. An Ollama contributor's answer: how much of a prompt is cached changes the batch size, and so which kernels run, whose results are equally valid but differ in floating point; making it repeat would cost too much speed, and no flag is planned. They say GGUFs on a Mac are steadier, though not always, and on CUDA behave like MLX, so the PC's GGUF may not repeat either. No report was found of the disk cache doing it.

## The conversation cache on disk, and its limit on the Mac (2026-12-15, Ollama 0.40.22)

Since [0.40.22](https://github.com/ollama/ollama/releases/tag/v0.40.22), models on the MLX engine save their processed prompts to disk, in `~/Library/Caches/ollama/kv-v1`, and reuse them after the model unloads or Ollama restarts. By default the cache takes up to 10% of the disk (about 93 GB on the Mac) and drops what's unused for 24 hours. An afternoon of several hundred chats filled 89 GB. Up to 0.40.21 the cache was only in memory, and went with the model. Its files are named `.pending-<number>.kv`, which are finished files, not leftovers: with the model unloaded and loaded again, a repeated prompt was read from them (12 of 16 tokens). With the limit at `0` nothing was written, and nothing reused.

**The Mac's disk cache is off** (limit `0`, since 2026-12-19; 20 GiB from 2026-12-15), so that a Text Model unloaded first reads its prompts from nothing and a seed can repeat its replies (above). The Mac's Text Model is the one used for benches and for reproducing a reply, so it has to stay off here; the PC, mostly for testing and playing, is left as it is (the owner, 2026-12-19). The cost: after an unload (to render a picture, say) or a restart of Ollama, the next call reads its whole prompt again; the cache in memory still works while the model stays loaded. It's set outside Ollama, as its app had no setting for it that we knew of: a LaunchAgent, `~/Library/LaunchAgents/local.ollama-kv-cache-limit.plist`, runs `launchctl setenv OLLAMA_KV_CACHE_DISK_SIZE 0` at each login. Ollama reads it only as it starts. Not checked yet: that after a restart of the Mac the agent runs before Ollama opens.

- **To check** which limit Ollama started with (nothing after the colon is the default, 10%): `grep -o 'OLLAMA_KV_CACHE_DISK_SIZE:[^ ]*' ~/.ollama/logs/server.log`
- **To change it**: edit the value in the plist, run `launchctl setenv OLLAMA_KV_CACHE_DISK_SIZE <size>` (`20GiB`, `5%`, or `0` for no disk cache), then quit and reopen Ollama.
- **To revert it**, say once Ollama's app can set this itself, run these, then quit and reopen Ollama:

```
launchctl bootout gui/$(id -u)/local.ollama-kv-cache-limit
rm ~/Library/LaunchAgents/local.ollama-kv-cache-limit.plist
launchctl unsetenv OLLAMA_KV_CACHE_DISK_SIZE
```

The other settings (how long it's kept, where, how much stays in memory) are in [Ollama's FAQ](https://docs.ollama.com/faq#how-do-i-control-the-mlx-conversation-cache).
