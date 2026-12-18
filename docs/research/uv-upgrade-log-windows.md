# uv upgrade log: Windows PC

Newest first. The procedure is in [uv-upgrades.md](../uv-upgrades.md). This is the Windows PC's log; the Mac's is [uv-upgrade-log-mac.md](./uv-upgrade-log-mac.md).

## 2026-12-18 — uv 0.14.0

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.17 to 0.14.0 with `uv self update 0.14.0`. The [release](https://github.com/astral-sh/uv/releases/tag/0.14.0) is marked breaking. Its changes that could touch this machine, checked one by one:

- **Content-addressed cache.** The cache keeps its folders (`wheels-v8`, `archive-v0`, `environments-v2`, from uv's source at the tag) and adds `files-v0` for files shared between wheels. Existing entries are reused as they are, so the script environments started without downloading anything, and Comfy Desktop's older uv can still share the cache. Wheels with two entries for one path, or names that differ only in case, are now refused, but only as they're newly cached: a lock upgrade will be the first test of that.
- **System certificates by default on Windows.** `uv lock --script … --check --refresh` fetched PyPI and the PyTorch `cu132` index again through them, and resolved the same packages.
- **Download sizes as a limit.** The locks record no size for the torch and torchvision wheels from the PyTorch index, so it doesn't apply to them.
- **Lock revisions can't go down.** The locks are at version 1, revision 5, and 0.14.0 checks them without rewriting them. Once a uv writes a newer revision, an older one refuses to rewrite the lock, so the two machines should run the same uv.
- The rest (flags removed, `uv pip` build policies, invalid specifiers and markers) don't concern the app, which calls only `uv run --quiet` on its scripts.

Python stays at 3.15.3, 3.14.11 and 3.13.18. All ten checked-in lockfiles (the app's seven and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for SHARP, TripoSplat and style scoring.

With weights already cached and offline, SHARP made one 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (12.7 s load, 11.0 s make), TripoSplat made one 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (15.2 s load, 31.2 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (11.0 s load, 0.6 s embed). These are smoke runs, not a full test of the scripts or their download paths.

## 2026-12-17 — uv 0.13.17

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.16 to 0.13.17 with `uv self update 0.13.17`. The [release](https://github.com/astral-sh/uv/releases/tag/0.13.17) has no new builds of the managed Pythons and no change to the lock format, so Python stays at 3.15.3, 3.14.11 and 3.13.18. The fix that matters here: installing a wheel or tool no longer modifies cached files through hardlinks, which is how the script environments and ComfyUI's venv share this machine's cache. Comfy Desktop installs with its own older uv, which doesn't have the fix.

All ten checked-in lockfiles (the app's seven and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for SHARP, TripoSplat and style scoring.

With weights already cached and offline, SHARP made one 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (12.4 s load, 10.2 s make), TripoSplat made one 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (14.9 s load, 31.1 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (10.5 s load, 0.7 s embed). These are smoke runs, not a full test of the scripts or their download paths.

## 2026-12-16 — uv 0.13.16

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.15 to 0.13.16 with `uv self update 0.13.16`. The [release](https://github.com/astral-sh/uv/releases/tag/0.13.16) has no new builds of the Pythons used here and no change to the lock format, so Python stays at 3.15.3, 3.14.11 and 3.13.18. Two of its fixes are for Windows: `uv run` waits for its child to finish after Ctrl+Break, and slow temporary-file moves no longer stall other operations.

All ten checked-in lockfiles (the app's seven and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for SHARP, TripoSplat and style scoring.

With weights already cached and offline, SHARP made one 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (12.3 s load, 10.1 s make), TripoSplat made one 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (15.0 s load, 31.3 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (10.6 s load, 0.6 s embed). These are smoke runs, not a full test of the scripts or their download paths.

## 2026-12-15 — uv 0.13.15, Python 3.15.3 and 3.14.11

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.13 to 0.13.15 with `uv self update 0.13.15`. 0.13.15 adds CPython 3.15.3 and 3.14.11 and rebuilds the managed builds with pip 26.3.1: `uv python upgrade 3.15 3.14 3.13` installed 3.15.3 and 3.14.11 and reinstalled 3.13.18. Removed the leftover 3.15.2 and 3.14.10 after checking that no `pyvenv.cfg` under the user folder or `C:\github` pointed at them: the script environments and the `hf` tool run through the minor-version links, and moved to the new patches by themselves. ComfyUI was open but idle throughout; its venv is built on Comfy Desktop's own Python (3.13.12), not uv's.

All nine checked-in lockfiles (the app's six and the trailer's three) passed `uv lock --script … --check`, and none changed. `--help` passed for SHARP, TripoSplat and style scoring, again after the old patches were removed.

With weights already cached and offline, SHARP made one 1,179,648-splat scene (66 MB) from `docs/bench/backends/seed7-mac.webp` (13.3 s load, 10.7 s make), TripoSplat made one 524,288-splat figure (36 MB) from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (15.4 s load, 31.6 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (10.5 s load, 0.6 s embed). These are smoke runs, not a full test of the scripts or their download paths.

## 2026-12-08 — uv 0.13.13

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.12 to 0.13.13 with `uv self update`. The release changes no managed Python builds, and `uv python upgrade` found 3.15.2, 3.14.10 and 3.13.18 already the latest. Its lock fixes concern `exclude-newer` overrides, which no script uses: all six checked-in Python script lockfiles passed `uv lock --script … --check` with uv 0.13.13, and no lockfile or script changed. `--help` passed for SHARP, TripoSplat and style scoring.

With dependencies and weights already cached, SHARP made one 1,179,648-splat scene from `docs/bench/backends/seed7-mac.webp` (14.3 s load, 11.1 s make), TripoSplat made one 524,288-splat figure from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (15.5 s load, 31.6 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (11.4 s load, 0.6 s embed). These are smoke runs, not a full test of the scripts or their download paths.

## 2026-12-02 — Clearing uv's cache

uv's cache had grown to 35 GB as counted, about 20 GB on disk: the cached script environments are hardlinks to its packages, and so is Comfy Desktop's ComfyUI venv, which its own uv 0.12.9 installs from the same cache. Packages with no file linked from anywhere outside the cache (checked for every file by its link count, and no `.pth`, `pyvenv.cfg` or config under the user folder, Comfy Desktop or the repo pointing into it by path) came to 8.5 GB: the 3.14 cu132 torch the scripts used before 3.15, two temporary environments from one-off runs (a CPU torch and open_clip from 2026-10-22, librosa from 2026-11-09) and what only they used, and older versions of ComfyUI's own packages. Deleting them freed 8.5 GB, and uv took a package deleted from under its index as a cache miss.

`uv cache prune` after that removed another 22 GB as counted: every cached script environment (including the `cutout` bench's, on torch 2.11.0+cu128), and the packages Comfy Desktop's older uv had indexed, among them torch 2.13.0+cu130, which ComfyUI's venv is linked to. ComfyUI still starts from its venv's own copy, but its next install downloads them again, and the bench environments are made again when next run. The cache is now 3.6 GB; SHARP, TripoSplat and style scoring rebuilt their environments from it in 11–16 s with nothing downloaded. Don't prune on this machine ([uv-upgrades.md](../uv-upgrades.md)).

## 2026-12-02 — Python 3.15 for SHARP, TripoSplat, style scoring and voice

On the Windows PC with an RTX 4070 12 GB and uv 0.13.12, moved `python/sharp`, `python/triposplat`, `python/style` and `python/voice` from `>=3.14,<3.15` to `>=3.15,<3.16`, installed managed Python 3.15.2, and regenerated their locks. On Windows the locks keep torch 2.14.1+cu132 and torchvision 0.29.1+cu132; the Mac's side goes to torch 2.15.0 and torchvision 0.29.2. The first install failed building pyyaml 6.0.3 from source, as it has no CPython 3.15 wheels, so pyyaml was upgraded to 6.0.4 in those four locks; a scan of the locks found no other package without a wheel for 3.15 on the Mac or Windows. heads stays on 3.14 (mflux 0.24.0's Linux pin on mlx 0.32.2) and LiTo on 3.13 ([uv-upgrades.md](../uv-upgrades.md#python-versions)).

The cp315 torch 2.14.1+cu132 wheel was a 2.0 GB download. With weights already cached, SHARP made one 1,179,648-splat scene from `docs/bench/backends/seed7-mac.webp` (12.7 s load, 10.0 s make), TripoSplat made one 524,288-splat figure from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (15.1 s load, 31.7 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (12.0 s load, 0.4 s embed), all on 3.15.2; the `.ply` files were byte-for-byte the same size as under 3.14. Voice and the Mac's side of the other three are still to be checked on the Mac.

## 2026-12-02 — uv 0.13.12

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.10 to 0.13.12 with `uv self update`, skipping 0.13.11 (bug fixes, and lockfile changes for preview features only). 0.13.12 rebuilds the managed CPython builds with OpenSSL 3.5.10, so `uv python upgrade 3.14` and `3.13` reinstalled 3.14.10 and 3.13.18 in place; no older patches were left to remove.

All six checked-in Python script lockfiles (now including `python/heads/make.py`) passed `uv lock --script … --check` with uv 0.13.12, and no lockfile or script changed. `--help` passed for SHARP, TripoSplat and style scoring; heads needs MLX, so it's checked on the Mac.

With dependencies and weights already cached, SHARP made one 1,179,648-splat scene from `docs/bench/backends/seed7-mac.webp` (14.4 s load, 10.5 s make), TripoSplat made one 524,288-splat figure from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (26.6 s load, 32.3 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (11.4 s load, 0.6 s embed). These are smoke runs, not a full test of the scripts or their download paths.

## 2026-11-25 — uv 0.13.10

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.9 to 0.13.10 with `uv self update`. The release fixes a security advisory (GHSA-vjvj-3m3f-fgmm) and rebuilds the managed CPython builds at the same patch versions, so `uv python upgrade 3.14` and `3.13` reinstalled 3.14.10 (now OpenSSL 3.5.9) and 3.13.18 in place; no older patches were left to remove.

The release tightens how `uv.lock` is checked: dependency requirements have to match the locked versions, and a missing package entry is reported. All five checked-in Python script lockfiles passed `uv lock --script … --check` with uv 0.13.10, and no lockfile or script changed. `--help` passed for SHARP, TripoSplat and style scoring.

With dependencies and weights already cached, SHARP made one 1,179,648-splat scene from `docs/bench/backends/seed7-mac.webp` (13.7 s load, 10.6 s make), TripoSplat made one 524,288-splat figure from `docs/bench/reference-portraits/2026-10-06/blink-6.jpg` (16.0 s load, 31.8 s make), and the style embedder returned CSD and CLIP vectors for that scene and one caption (12.0 s load, 0.6 s embed). `deno task test` (634 server, 475 web) and `deno task check` passed. These are smoke runs, not a full test of the scripts or their download paths.

## 2026-11-17 — uv 0.13.9

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.7 to 0.13.9 with `uv self update`, by way of 0.13.8 earlier the same day (0.13.7 had been installed without an entry here). Under 0.13.8, `uv python upgrade 3.14` reinstalled 3.14.10 as its rebuilt managed build (pip 26.3, zlib 1.4, Expat 2.10.0), and the leftover 3.14.8 patch was removed after checking that no `pyvenv.cfg` under the user folder or uv's folder pointed at it. 0.13.9 changes no managed Python builds, and `uv python upgrade 3.14` found 3.14.10 already the latest; 3.13.18 stays.

The release's lockfile changes (factoring repeated marker conditions, and `--locked` accepting equivalent platform markers) were the ones to watch: all five checked-in Python script lockfiles passed `uv lock --script … --check` with uv 0.13.9, and no lockfile or script changed. `--help` passed for SHARP, TripoSplat and style scoring.

With dependencies and weights already cached, SHARP made one 1,179,648-splat scene from `docs/bench/backends/seed7-mac.webp` (16.4 s load, 10.4 s make), TripoSplat made one 524,288-splat figure from `docs/bench/reference-portraits/blink-6.jpg` (15.3 s load, 31.8 s make), and the style embedder returned 768-dimensional CSD and CLIP vectors for that scene and one caption (11.7 s load, 0.7 s embed). These are smoke runs, not a full test of the scripts or their download paths.

## 2026-10-27 — uv 0.13.6

On the Windows PC with an RTX 4070 12 GB, updated uv from 0.13.4 to 0.13.6, then upgraded managed Python 3.14 from 3.14.8 to 3.14.10.

All five checked-in Python script lockfiles passed `uv lock --script … --check` with uv 0.13.6.

With dependencies and weights already cached, the style embedder made one image's pair of 768-dimensional embeddings and one 768-dimensional text embedding in 14.5 s (13.6 s load, 0.9 s embed). SHARP made one 1,179,648-splat scene in 23.4 s (13.6 s load, 9.8 s make), and TripoSplat made one 524,288-splat figure in 47.6 s (16.0 s load, 31.6 s make), all from public benchmark images. These are smoke runs, not a full test of the optional scripts or their download paths.
