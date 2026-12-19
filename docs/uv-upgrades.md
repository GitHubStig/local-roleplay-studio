# Updating uv and the Python tools

This is the routine for updating uv on the Windows PC and Apple Silicon Mac, and for checking the Python scripts that uv runs. Updating uv itself, updating its managed Python interpreters, widening a script's supported Python range, and upgrading script dependencies are separate changes; do not combine them by default.

## What is pinned

Each script has inline PEP 723 metadata at its top and a committed lockfile beside it. The inline metadata pins the accepted Python minor range and declares direct dependencies; the lockfile pins the resolved package versions, hashes, and platform-specific alternatives that `uv run` installs. The uv executable itself is installed per machine and is not pinned in this repository.

| Script | Python range | Where it runs | Platform-specific dependency |
|---|---|---|---|
| `python/voice/serve.py` | `>=3.15,<3.16` | Apple Silicon Mac | MLX audio stack; Mac only |
| `python/music/make.py` | `>=3.15,<3.16` | Apple Silicon Mac | MLX audio stack; Mac only |
| `python/heads/make.py` | `>=3.14,<3.15` | Apple Silicon Mac | mflux (MLX); Mac only; on 3.14 until mflux can resolve on 3.15 (see below) |
| `python/sharp/make.py` | `>=3.15,<3.16` | Mac and Windows PC | PyTorch from PyPI on the Mac; PyTorch and torchvision from the `cu132` index on Windows |
| `python/triposplat/make.py` | `>=3.15,<3.16` | Mac and Windows PC | PyTorch from PyPI on the Mac; PyTorch and torchvision from the `cu132` index on Windows |
| `python/style/make.py` | `>=3.15,<3.16` | Mac and Windows PC | PyTorch from PyPI on the Mac; PyTorch and torchvision from the `cu132` index on Windows |
| `python/lito/make.py` | `>=3.13,<3.14` | Apple Silicon Mac | `mlx-spatial`, pinned to a Git commit and currently restricted upstream to Python 3.13 |

The trailer's own scripts (`python/scroll-still/`, `python/trailer-music/` and `python/trailer-orbits/`, Mac only) have locks too, so the lock loops below check ten, but they aren't part of the app and the script checks leave them out. Don't run `--help` on `trailer-music` or `trailer-orbits`: they don't have it, and run with it as an argument (`trailer-orbits` writes a file named `--help` and downloads its model; 2026-12-15).

The direct Git dependencies are pinned to specific commits in the scripts' metadata; for example, SHARP pins `apple/ml-sharp` and LiTo pins `appautomaton/mlx-spatial`. The CUDA index URL is pinned to `cu132`. These are intentional dependency choices, not uv-version pins. A uv-only update should not change any of them or regenerate lockfiles unless the new uv reports a concrete lockfile compatibility issue.

`uv python upgrade 3.15` installs the latest managed 3.15 patch release; it does not move scripts to another minor version or change their package locks. Widening a script's Python range or upgrading its packages is separate work: edit the inline metadata or dependency declaration, regenerate that script's lockfile, inspect the lock diff, and test that script on every machine where it runs. Use `uv lock --script <script> --upgrade-package <name>` or `--upgrade` only when intentionally upgrading package versions.

## Routine uv release upgrade

1. Read the uv release notes and check whether the release changes managed Python builds, script metadata, lockfile formats, index resolution, or platform handling relevant to these scripts.
2. Update uv on each machine using the same installation method already used there. For the standalone installer, `uv self update <version>` installs a selected version; if uv came from a package manager, upgrade it with that package manager instead.
3. Check `uv --version`. If the release updates a managed Python patch or fixes an interpreter security issue, use `uv python upgrade 3.15` and `3.14` on both machines (3.14 for heads on the Mac, and the `mflux` and bench tools); keep Python 3.13 available for LiTo on the Mac. This only updates the interpreter within that minor version.
4. Run `uv lock --script <script> --check` for every script with a lock on both machines. This checks the committed resolution against the current script metadata and platform; it does not run the scripts or prove that a model works.
5. Run the import/CLI checks below for every script supported on that machine. Then run one real smoke job per supported backend, using public benchmark images and temporary output paths when weights are already cached.
6. Inspect `git diff` for every lockfile. A uv-only update should normally leave the script metadata and lockfiles unchanged. If uv requires lockfile changes, review them and rerun the affected smoke tests; do not hide them by reverting lockfiles.
7. Once the checks pass, remove the managed Python patches the upgrade left behind. `uv python upgrade` keeps the older patches (on the Mac on 2026-11-04 there were four: 3.14.4, 3.14.9, 3.13.13 and 3.12.13), and `uv python list --only-installed` lists them beside the new ones. uv's tools and environments use the minor-version link (`cpython-3.14-…`), which moves to the newest patch, so the old ones can go: `uv python uninstall 3.14.9 3.14.4` (the patch versions in that list, not the newest). First check that no environment someone made by hand points straight at an old patch's folder (`home =` in its `pyvenv.cfg`). Interpreters that uv lists but didn't install (python.org, Homebrew, mise, the system's) aren't uv's to remove. Before removing one of those by hand, look for venvs built on it the same way, as they stop starting once it's gone: when mise's Pythons went from the Mac on 2026-11-04, the `hf` CLI (`~/.hf-cli/venv`, from Hugging Face's installer) broke. Rebuild such a venv on uv's minor-version link (`~/.local/share/uv/python/cpython-3.14-…/bin/python3.14 -m venv …`) rather than on `python3`, which can resolve to the system's 3.9 in a non-interactive shell; for `hf`, keep the venv's `.hf_installer_marker` so `hf update` still works.

On the Windows PC, Comfy Desktop installs ComfyUI's venv through its own bundled uv (0.12.9 on 2026-12-02) into the same cache (`%LOCALAPPDATA%\uv\cache`), hardlinking packages from it. `uv cache prune` from a newer uv treats the older uv's index as stale and removes it along with every package it pointed to, as well as every cached script environment: on 2026-12-02 it took 22 GB, including the torch build ComfyUI's venv was linked to. The venv kept its own copy of those files, but ComfyUI's next install has to download them again. To clear old packages there, delete only the `archive-v0` folders that no file outside them is linked to, and don't prune.

On the Mac, Comfy Desktop's uv 0.12.9 shares `~/.cache/uv` the same way, so don't prune there either. uv installs there as APFS clones, not hardlinks, so `du` and link counts don't show what a deletion frees; a file's clone family and private size do (`getattrlist`'s `ATTR_CMNEXT_CLONEID` and `ATTR_CMNEXT_PRIVATESIZE`). On 2026-12-02, deleting the cached environments no script uses now, the cache folders older uv releases left behind, and the archives that nothing current or ComfyUI's venv was installed from freed 14 GB ([Mac log](./research/uv-upgrade-log-mac.md)).

Record each machine's uv version, managed Python versions, lock-check result, and any smoke jobs in its rolling log: [Mac](./research/uv-upgrade-log-mac.md) and [Windows](./research/uv-upgrade-log-windows.md). Put the new entry at the top (newest first), with the date and machine.

## Commands on each machine

On Windows PowerShell, check the version and update a standalone installation:

```powershell
uv --version
uv self update <version>
uv --version
uv python list --only-installed
```

Check every lock on Windows:

```powershell
$failed = $false
Get-ChildItem -Path python -Recurse -Filter *.py.lock | ForEach-Object {
  $script = $_.FullName -replace '\.lock$', ''
  uv lock --script $script --check
  if ($LASTEXITCODE -ne 0) { $failed = $true }
}
if ($failed) { throw 'One or more Python script locks need attention' }
```

On the Mac, use the same `uv --version` and `uv python list --only-installed` checks. For a standalone installation, update it with `uv self update <version>`; if installed with Homebrew, use `brew upgrade uv` instead. Check every lock from the repository root:

```sh
set -eu
for lock in python/*/*.py.lock; do
  uv lock --script "${lock%.lock}" --check
done
```

## Script checks

First run `uv run --script <script> --help` for each supported script. This checks that uv can select the declared interpreter, install from the lock, and import the script's dependencies; it does not download model weights or exercise inference.

| Machine | Import/CLI checks | Real smoke jobs |
|---|---|---|
| Windows PC | `python/sharp/make.py`, `python/triposplat/make.py`, and `python/style/make.py` | Run SHARP with a public benchmark scene image, TripoSplat with a public benchmark person image, and style scoring with one benchmark image and one caption. Confirm each writes its expected output; the style result should contain CSD and CLIP vectors. |
| Apple Silicon Mac | The seven scripts in the table above, including voice, music, heads and LiTo | Run SHARP, TripoSplat, style scoring, and LiTo with public benchmark inputs; test voice design and speech through the service. Confirm the outputs are readable and non-empty. |

The script CLIs show their required arguments with `--help`; SHARP, TripoSplat, and LiTo take `--image <input> --out <temporary-output.ply>`, while style scoring takes `--in <request.json> --out <result.json>`. The style request shape is `{"images":["<benchmark-image>"],"texts":["<caption>"]}`. Voice is a long-running service; its `--help` check is not a voice-generation test.

On Windows, set the three input paths to a public scene image, a single-person image, and a style request JSON with the shape above, then run:

```powershell
uv run --script python/sharp/make.py --image $scene --out "$env:TEMP\uv-sharp.ply"
uv run --script python/triposplat/make.py --image $person --out "$env:TEMP\uv-triposplat.ply"
uv run --script python/style/make.py --in $styleRequest --out "$env:TEMP\uv-style.json"
```

On the Mac, use equivalent input paths and temporary output paths; run the same three scripts, plus LiTo:

```sh
uv run --script python/sharp/make.py --image "$scene" --out "$TMPDIR/uv-sharp.ply"
uv run --script python/triposplat/make.py --image "$person" --out "$TMPDIR/uv-triposplat.ply"
uv run --script python/style/make.py --in "$style_request" --out "$TMPDIR/uv-style.json"
uv run --script python/lito/make.py --image "$person" --out "$TMPDIR/uv-lito.ply"
```

Test voice generation through the app's voice service with its models already cached; `uv run --script python/voice/serve.py --help` only checks the CLI and imports. `--download` only fetches weights and is not an inference test.

Use the public images under `docs/bench/`, not pictures or prompts from a real Session. Put generated `.ply` files and style JSON outside the repository and clean up those exact outputs when the tests finish. First runs can download model weights and large PyTorch wheels; check what is already cached and ask before starting large downloads or memory-heavy inference. On the Windows PC, run GPU jobs one at a time; SHARP can use nearly all 12 GB of VRAM. Voice, LiTo, and their model runs are Mac-only.

If script metadata, Python ranges, package versions, or application code changed, run the relevant app tests too (`deno task test` and `deno task check`). A routine uv executable upgrade with unchanged scripts and passing smoke checks does not by itself require a dependency upgrade.

## Python versions

SHARP, TripoSplat, style scoring and voice moved to Python 3.15 on 2026-12-02. Their locks were regenerated for the new range: on the Mac that takes torch 2.15.0 and torchvision 0.29.2 (the first with CPython 3.15 wheels there), while Windows keeps torch 2.14.1 and torchvision 0.29.1 from the `cu132` index, which already had them. pyyaml went from 6.0.3 to 6.0.4, the first with CPython 3.15 wheels; 6.0.3 failed to build from source on Windows. In the voice lock, sentencepiece went to 0.2.3 and miniaudio to 1.73, the first versions with CPython 3.15 wheels, and voice passed its design and speech checks on 3.15.2 on the Mac ([Mac log](./research/uv-upgrade-log-mac.md)); the PC doesn't run voice. To check a lock for packages without wheels for a new Python, list each registry package whose wheels include none for `cp315` (or `abi3`, `py3`) on that platform, rather than trusting that it installed on another machine. Two scripts stay behind:

- **heads** stays on 3.14. mflux 0.25.0 still requires `mlx[cuda13]==0.32.2` on Linux, which has no CPython 3.15 wheels, and uv rejects the lock for that even with mflux marked as Mac-only (script metadata can't set `tool.uv.environments`). On the Mac, mflux takes mlx 0.32.5, which has them. Move heads once an mflux release drops that pin.
- **LiTo** stays on 3.13. `mlx-spatial` declares `requires-python = ">=3.13,<3.14"`, both at the pinned commit and upstream, whose latest commit is the pinned one (2026-09-13).

## References

- [uv installation and upgrades](https://docs.astral.sh/uv/getting-started/installation/)
- [uv-managed Python versions](https://docs.astral.sh/uv/concepts/python-versions/)
- [Python 3.15 porting guide](https://docs.python.org/3.15/whatsnew/3.15.html#porting-to-python-3-15)
