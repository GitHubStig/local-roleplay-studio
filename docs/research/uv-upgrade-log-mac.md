# uv upgrade log: Apple Silicon Mac

Newest first. The procedure is in [uv-upgrades.md](../uv-upgrades.md). This is the Mac's log; the Windows PC's is [uv-upgrade-log-windows.md](./uv-upgrade-log-windows.md).

## 2026-12-18 — uv 0.14.0

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.17 to 0.14.0 with `uv self update 0.14.0`, the same day as the PC. The [release](https://github.com/astral-sh/uv/releases/tag/0.14.0) is marked breaking; the PC's entry ([Windows log](./uv-upgrade-log-windows.md)) goes through its changes one by one, and they read the same here, with two Mac notes:

- **System certificates by default on macOS** too. `uv lock --script … --check --refresh` fetched PyPI again for all ten locks through the Keychain's roots, and resolved the same packages.
- **Content-addressed cache.** Nothing was newly cached, so there's no `files-v0` folder yet; the existing folders were reused as they are, and Comfy Desktop's uv 0.12.9 can still share `~/.cache/uv`. Among the fixes is one for wheel metadata corrupting the shared file cache on case-insensitive filesystems, which APFS is by default.

`uv python upgrade 3.15 3.14 3.13` found nothing newer: Python stays at 3.15.3, 3.14.11 and 3.13.18, with no older patches left to remove. All ten checked-in lockfiles (the app's seven and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for the app's seven and `scroll-still` with `--offline`.

With weights already cached and offline, SHARP made its 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (3.8 s load, 7.5 s make), TripoSplat made a 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (4.4 s load, 76.9 s make), and the style embedder returned CSD and CLIP vectors for the scene's image and one caption (4.0 s load, 0.5 s embed). Then the other three, one at a time:

- heads, on 3.14, run as `server/heads/mflux.ts` runs it (8-bit, `count.md`'s question), found both heads in that two-panel portrait in 6.3 s, 8.4 s with Python starting and the model loading.
- music made a 30 s instrumental with ACE Music V1 Flash from a one-line tavern brief, seed 1 (2.6 s load, 33.0 s in all, 9.2 GB peak): full length, no silences, -17 LUFS, peaking at -2.3 dBFS. Not listened to yet.
- LiTo, on 3.13, made the same 230,144-splat figure (57 MB) from the same portrait as on 2026-12-02 (241.4 s; 246.3 s then).

Voice inference wasn't run: its lock and Python are unchanged.

## 2026-12-17 — uv 0.13.17

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.16 to 0.13.17 with `uv self update 0.13.17`. The [release notes](https://github.com/astral-sh/uv/releases/tag/0.13.17) bring no new managed Python builds and no change to the lock format, so Python stays at 3.15.3, 3.14.11 and 3.13.18. The fix to installs that modified cached files through hardlinks or symlinks matters less here than on the PC, as uv installs on this Mac as APFS clones; the rest is mostly hints, preview features and small fixes.

All ten checked-in lockfiles (the app's seven and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for the app's seven and `scroll-still` with `--offline`.

With weights already cached and offline, SHARP made its 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (4.0 s load, 6.3 s make), TripoSplat made a 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (4.5 s load, 70.4 s make), and the style embedder returned CSD and CLIP vectors for the scene's image and one caption (4.1 s load, 0.3 s embed). Voice, LiTo, heads and music inference weren't run: their locks and Pythons are unchanged.

## 2026-12-16 — uv 0.13.16

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.15 to 0.13.16 with `uv self update 0.13.16`. The [release notes](https://github.com/astral-sh/uv/releases/tag/0.13.16) bring no new builds of the Pythons used here (only CPython 3.16.0a3) and no change to the lock format. Nearest to the app is a fix to a process lookup error when an `uv run` child exits during Ctrl-C; the rest is message layout, resolver and marker fixes, Windows fixes and preview features. Python stays at 3.15.3, 3.14.11 and 3.13.18.

All ten checked-in lockfiles (the app's seven, music's among them now, and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for the app's seven and `scroll-still` with `--offline`.

With weights already cached and offline, SHARP made its 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (3.9 s load, 6.2 s make), and the style embedder returned CSD and CLIP vectors for that image and one caption (4.0 s load, 0.3 s embed). The voice service, on a spare port, designed a voice and cloned four lines, byte for byte the same as under 0.13.15 earlier the same day ([mlx-audio 0.6.12's check](./mlx-audio-upgrade-log.md)). TripoSplat, LiTo, heads and music inference weren't run: their locks and Pythons are unchanged.

## 2026-12-15 — uv 0.13.15, Python 3.15.3 and 3.14.11

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.13 to 0.13.15 with `uv self update 0.13.15`. [0.13.14](https://github.com/astral-sh/uv/releases/tag/0.13.14) is mostly fixes to exit codes, the resolver and publishing; [0.13.15](https://github.com/astral-sh/uv/releases/tag/0.13.15) adds CPython 3.15.3 and 3.14.11 and rebuilds the managed builds with pip 26.3.1. `uv python upgrade 3.15 3.14 3.13` installed 3.15.3 and 3.14.11 and reinstalled 3.13.18 as the rebuilt build. Removed the leftover 3.15.2 and 3.14.10: no link pointed at them, and the two venvs whose `pyvenv.cfg` named 3.14.10 (`hf`, Google Cloud's) run through the minor-version link and were already on 3.14.11.

All nine checked-in lockfiles (the app's six and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for the app's six with `--offline`. The trailer's `scroll-still` passed too; `trailer-music` and `trailer-orbits` have no `--help` and take it as an argument: the first failed on it, the second wrote a file of that name and fetched its pose model into the repo root (both deleted). Their imports worked.

With weights already cached and offline, one job each:

- SHARP made a 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (3.9 s load, 6.2 s make).
- The style embedder returned its vectors for that image and one caption (4.0 s load, 0.3 s embed).
- TripoSplat made a 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (4.4 s load, 69.0 s make).
- heads found both heads in that two-panel portrait (4.3 s).
- The voice service, started by hand on a spare port, designed a 7.8 s reference clip (2.9 s) and cloned it for a 4.0 s line (3.2 s with Higgs loading; not run on), with 8.8 GB in use while Higgs was loaded. Both clips have sound; they haven't been listened to yet.

LiTo's inference wasn't run (about 4 minutes): it stays on 3.13.18, rebuilt.

## 2026-12-08 — uv 0.13.13

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.12 to 0.13.13 with `uv self update 0.13.13`. The [release notes](https://github.com/astral-sh/uv/releases/tag/0.13.13) bring no new managed Python builds and nothing these scripts use (new Pyodide targets, a better hint for an undeclared index in a PEP 723 script, preview proxy-index features, and fixes to `exclude-newer` and authentication), so Python stays at 3.15.2, 3.14.10 and 3.13.18.

All six checked-in lockfiles passed `uv lock --script … --check`, and none changed. `--help` passed for all six with `--offline`. With weights already cached, SHARP made its 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (4.3 s load, 6.3 s make), and the style embedder returned CSD and CLIP vectors for that image and one caption (4.6 s load, 0.4 s embed). TripoSplat, LiTo, heads and voice inference weren't run: their environments are the ones 0.13.12 built and checked on 2026-12-02, unchanged.

## 2026-12-02 — Clearing uv's cache

On the Mac (Apple silicon, 48 GB), uv's cache measured 33 GB by `du`, but uv installs here as APFS clones, which share their blocks with the cache's copy, so `du` counts them more than once. Reading each file's clone family and private size (`getattrlist`, `ATTR_CMNEXT_CLONEID` and `ATTR_CMNEXT_PRIVATESIZE`) showed `uv cache prune` would free 13.6 GB. As on the PC, though, Comfy Desktop's bundled uv 0.12.9 shares the cache (`wheels-v6`, `simple-v24`, `sdists-v9`, `git-v0`, `interpreter-v4`, which prune removes as old buckets), and prune would also have removed the six scripts' current environments, about 1.1 GB of whose packages it would have had to download again.

Instead, deleted only what nothing uses: 23 cached environments (the voice service's from before each mlx-audio upgrade, and old bench scripts'), the cache folders older uv releases left behind (`wheels-v7`, `sdists-v10`, `simple-v21`, `simple-v26`, `simple-v27`, `git-v1`, `interpreter-v5`), and 813 archives that neither uv 0.13.12's indexes, a current environment nor ComfyUI's venv was installed from (mostly torch 2.14 and mlx builds from when this Mac's uv used `wheels-v6`). Comfy's buckets and the 12 archives its venv came from stayed; those take no space of their own, as the venv shares their blocks. Nothing outside the cache pointed into it by path, and there were no local snapshots to hold the blocks. The data volume gained 12 GB, as measured beforehand, and `du` now gives 9.8 GB. All six scripts passed `uv lock --check` and `--help` with `--offline`, with nothing installed, and SHARP made its scene again (5.4 s load, 8.8 s make).

Then a second pass, measured the same way, freed another 2.1 GB: 29 archives uv 0.13.12's index still listed but no environment, tool or ComfyUI was installed from (torch 2.14.1 for 3.14, mlx-audio 0.6.6–0.6.8 and others), `git-v0` (checkouts of ml-sharp and mlx-spatial from this Mac's older uv; Comfy's has no Git dependencies, and the current uv keeps its own in `git-v2`), and the `mlx-audio` uv tool (0.5.7, from 2026-10-01), which nothing in the repo used, as the voice service has its own environment. The cache is now 8.9 GB by `du`, 4.8 GB of it its own; the rest is shared with the scripts' environments and ComfyUI's venv. All six scripts still passed `--check` and `--help` offline, and the `mflux` tool still starts.

## 2026-12-02 — uv 0.13.12, and Python 3.15 for SHARP, TripoSplat, style scoring and voice

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.10 to 0.13.12 with `uv self update 0.13.12`. The [0.13.11 notes](https://github.com/astral-sh/uv/releases/tag/0.13.11) have bug fixes and preview-only lockfile changes, nothing specific to the Mac; [0.13.12](https://github.com/astral-sh/uv/releases/tag/0.13.12) rebuilds the managed CPythons with OpenSSL 3.5.10. `uv python install 3.15` installed 3.15.2, and `uv python upgrade 3.15 3.14 3.13` reinstalled 3.14.10 (heads, the `mflux` tool) and 3.13.18 (LiTo) as the rebuilt builds; all three report OpenSSL 3.5.10. No older patch was left behind to remove.

All six checked-in lockfiles passed `uv lock --script … --check`, and none changed. `--help` passed for heads (3.14.10, mlx 0.32.5), LiTo (3.13.18) and the three torch scripts, which built new environments on 3.15.2 with torch 2.15.0, torchvision 0.29.2 and pyyaml 6.0.4 (a 132 MB torch download).

In the voice lock, sentencepiece (through mlx-audio) went from 0.2.2 to 0.2.3 and miniaudio from 1.71 to 1.73 (`uv lock --script python/voice/serve.py --upgrade-package sentencepiece --upgrade-package miniaudio`), the first versions with CPython 3.15 wheels; nothing else in the lock changed, and voice passed `--help` on 3.15.2. A scan of the other three moved locks found every package with a wheel for 3.15 on the Mac.

With weights already cached, one job each:

- SHARP made a 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp`: 4.9 s load and 9.0 s make on the new environment's first run, 4.4 s and 6.6 s on the second (4.6 s and 6.5 s on 3.14 on 2026-11-25).
- The style embedder returned CSD and CLIP vectors for that image and one caption: 5.0 s load and 0.8 s embed on the first run, 3.9 s and 0.2 s on the second (5.0 s and 0.3 s on 3.14).
- TripoSplat made a 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (4.9 s load, 74.7 s make; 4.6 s and 81.2 s on 3.14).
- LiTo, on 3.13, made a 230,144-splat figure (57 MB) from the same portrait (246.3 s; 257.8 s before).
- heads, on 3.14, run as `server/heads/mflux.ts` runs it (8-bit, `count.md`'s question), found both heads in that two-panel portrait in 4.3 s, 7.2 s with Python starting and the model loading; its first entry in this log.
- The voice service, on 3.15 and started by hand on a spare port, designed a 5.2 s reference clip with Qwen3-TTS VoiceDesign (2.3 s) and cloned it for a 2.9 s line with Higgs TTS 3 (2.4 s, 4.3 s with Higgs loading; not run on), with 8.8 GB in use while Higgs was loaded: the same as on 3.14 (2.1 s, 2.4 s, 8.8 GB). Both clips have sound at the expected lengths; they haven't been listened to yet.

`deno task test` (718 server, 525 web) and `deno task check` passed.

## 2026-11-25 — uv 0.13.10

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.9 to 0.13.10 with `uv self update 0.13.10`. The [release notes](https://github.com/astral-sh/uv/releases/tag/0.13.10) fix a low-severity advisory (GHSA-vjvj-3m3f-fgmm: wheels whose ZIP data descriptor and central directory disagree on the compressed size are now rejected), check `uv.lock` dependency requirements against the locked versions more strictly, and rebuild the managed CPython builds at the same patch versions. `uv python upgrade 3.14 3.13` reinstalled 3.14.10 and 3.13.18 (for LiTo) as the rebuilt builds; no older patch was left behind to remove.

All five checked-in Python script lockfiles passed `uv lock --script … --check`, and no lockfile or script changed. `--help` passed for all five: voice, SHARP, TripoSplat and style scoring on 3.14, LiTo on 3.13.

With dependencies and weights already cached, every script's real inference path ran, one job each:

- SHARP made a 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (4.6 s load, 6.5 s make).
- The style embedder returned CSD and CLIP vectors for that image and one caption (5.0 s load, 0.3 s embed).
- TripoSplat made a 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (4.6 s load, 81.2 s make), its first run recorded on this Mac.
- LiTo made a 230,144-splat figure (57 MB) from the same portrait (257.8 s), its first run recorded on this Mac.
- The voice service, started by hand on a spare port, designed a 5.6 s reference clip with Qwen3-TTS VoiceDesign (2.1 s) and cloned it for a 2.7 s line with Higgs TTS 3 (2.4 s, not run on), with 8.8 GB in use while Higgs was loaded.

`deno task test` (642 server, 475 web) and `deno task check` passed.

## 2026-11-17 — uv 0.13.8, then 0.13.9

On the Mac (Apple silicon, 48 GB), updated the standalone uv at `~/.local/bin/uv` from 0.13.7 to 0.13.8 with `uv self update 0.13.8` (0.13.7 had been installed without an entry here), then to 0.13.9, released the same day, with `uv self update 0.13.9`.

- **0.13.8** ([release notes](https://github.com/astral-sh/uv/releases/tag/0.13.8)) rebuilds the managed CPython builds with pip 26.3, zlib 1.4 and Expat 2.10.0, and changes nothing about script metadata, lockfiles or index resolution that these scripts use. `uv python upgrade 3.14 3.13` reinstalled 3.14.10 as the rebuilt build and moved 3.13 from 3.13.17 to 3.13.18 (for LiTo). Removed the leftover 3.13.17, after checking that no `pyvenv.cfg` under the home folder pointed at it.
- **0.13.9** ([release notes](https://github.com/astral-sh/uv/releases/tag/0.13.9)) brings no new managed Python builds, so Python stays at 3.14.10 and 3.13.18. It writes lockfiles more compactly when markers repeat (#23184) and fixes `uv lock --locked` on equivalent platform markers written differently (#23185).

On each version, all five checked-in Python script lockfiles passed `uv lock --script … --check`, and no lockfile or script changed (none was rewritten despite #23184). `--help` passed for all five: voice, SHARP, TripoSplat and style scoring on 3.14, LiTo on 3.13.

With dependencies and weights already cached, SHARP made one 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` on each version (4.7 s load and 6.3 s make on 0.13.8, 4.5 s and 6.4 s on 0.13.9), and the style embedder returned its result for that image and one caption (4.9 s load, 0.3 s embed on both). TripoSplat, LiTo and voice inference were not run, so their real inference paths are still unverified on this Mac.

## 2026-10-27 — uv 0.13.6

Updated the standalone uv installation at `~/.local/bin/uv` from 0.13.5 to 0.13.6 with `uv self update 0.13.6`. The [release notes](https://github.com/astral-sh/uv/releases/tag/0.13.6) list CPython 3.14.10 and 3.15.2 builds. The installed managed Python 3.14 was 3.14.9, so it was upgraded to 3.14.10 with `uv python upgrade 3.14`; managed Python 3.13 remains installed for LiTo.

All five checked-in Python script locks passed `uv lock --script <script> --check` with uv 0.13.6. No script metadata or lockfile changes were needed.

All five scripts' `--help` checks passed offline: voice, SHARP, TripoSplat, and style scoring on Python 3.14; LiTo on Python 3.13. With cached dependencies and weights, SHARP ran against the public `docs/bench/backends/seed7-mac.webp` image and wrote a non-empty 63 MB scene with 1,179,648 splats (5.0 s load, 8.7 s make). Style scoring processed that image and a caption, returned both embeddings, and completed in 5.3 s (4.6 s load, 0.7 s embed).

TripoSplat, LiTo, and voice inference were not run; their real inference paths remain unverified on this Mac.
