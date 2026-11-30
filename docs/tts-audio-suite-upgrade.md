# Updating TTS Audio Suite

This is the routine for moving the Windows PC's ComfyUI to another version of [TTS Audio Suite](https://github.com/diodiogod/TTS-Audio-Suite), the custom node pack the app speaks through there ([ADR 0010](adr/0010-voices-from-mlx-audio-or-comfyui.md)). The Mac speaks through mlx-audio instead ([mlx-audio-upgrade.md](./mlx-audio-upgrade.md)), so there's no Mac step. An upgrade downloads no models and changes no voice already saved with a Roleplay.

## What goes where

- **This file** is the repeatable procedure, and what's known about installing on Comfy Desktop.
- **The rolling log** in [research/tts-audio-suite-upgrade-log.md](./research/tts-audio-suite-upgrade-log.md) records each move under a dated version heading: what changed, what went wrong, what was checked.
- [research/comfyui.md](./research/comfyui.md#voices-through-comfyui) holds what the voice backend is built on (why this pack, the Shared Runtime, speed, memory). [setup.md](./setup.md#voices-through-comfyui) tells someone installing from a fresh clone which version to pick: keep it in step with what the PC runs.
- ComfyUI itself is upgraded by [comfyui-upgrade.md](./comfyui-upgrade.md), as a change of its own.

## How it's installed

- **As a registry package**, picked by version, in `ComfyUI\custom_nodes\tts_audio_suite` of the Comfy Desktop install (`%LOCALAPPDATA%\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI`). A registry install has a `.tracking` file (the package's file list, CRLF, no final newline) and no `.git`. The version loaded is in ComfyUI's log at each start (`🚀 TTS Audio Suite v…`), in Comfy Desktop's `ComfyUI-Installs\ComfyUI\logs\comfyui.log` (not `ComfyUI\user\comfyui.log`), and in the folder's `pyproject.toml`.
- **The registry** (`https://api.comfy.org/nodes/tts_audio_suite/versions`) marks each release `Active` (approved), `Pending` (in review) or `Flagged` (by Comfy's policy scanner). The Manager installs the newest approved one by default, and lists approved and pending releases to pick from, but not flagged ones.
- **Two Pythons.** Most of the pack runs in ComfyUI's own (`ComfyUI\.venv`, shared with the image models). Qwen3-TTS, which needs transformers 4, runs as a worker in the pack's **Shared Runtime**, `runtimes\shared_legacy_t4`: a venv that inherits ComfyUI's packages (torch) and adds its own, built at install time. Higgs v3 runs in ComfyUI's own. Building the Shared Runtime needs Windows' long paths on (see [setup.md](./setup.md#voices-through-comfyui)).
- **The Shared Runtime is checked against its recipe word for word.** At each use the pack compares `runtimes\shared_legacy_t4\runtime_metadata.json` with its current profile (`utils/runtimes/profiles.py`); any change to the profile's package list, even one the installed packages already satisfy, makes it refuse with "Shared Runtime is missing or needs repair", and designing a voice fails until the runtime is rebuilt.

## Routine

1. **Pull first, and check nothing is running**: ComfyUI's `/queue` empty and no voice, render or edit job in `queue.json`.
2. **See what's on offer**: the registry's versions and their status (the API above), and which the Manager lists (`cm_cli show-versions tts_audio_suite`, below). Prefer an approved release; a pending one if the installed version has a bug the app hits.
3. **Read every release between the installed version and the new one** in the pack's `CHANGELOG.md`. Most of it is engines the app doesn't use. What matters is anything touching the nodes in `server/voice/comfyui/workflows/` (`Qwen3TTSEngineNode`, `UnifiedVoiceDesignerNode`, `HiggsAudioV3EngineNode`, `CharacterVoicesNode`, `UnifiedTTSTextNode`), text chunking, the Shared Runtime's profile, and `install.py`/`requirements.txt`, which change ComfyUI's own Python. A changelog says code changed, not how: compare the new package with the installed folder (download the registry's zip into an empty folder and diff; don't run anything from it). Check each workflow node's `INPUT_TYPES` for inputs added, removed or made required.
4. **Ask before installing if the release changes ComfyUI's own Python** (a new torch, transformers or NumPy range), as the image models share it.
5. **Save a snapshot and the package list** with ComfyUI running: `cm_cli save-snapshot`, and `ComfyUI\.venv\Scripts\python.exe -m pip freeze` to a file.
6. **Quit Comfy Desktop**, and check no `main.py` is left running: pip can't replace a loaded package on Windows.
7. **Queue the switch**: `cm_cli install tts_audio_suite@<version>`. On an installed pack it prints "[INSTALLED] … [None]" and changes nothing yet: it queues a switch in `user\__manager\startup-scripts\install-scripts.txt`, done at ComfyUI's next start.
8. **Start Comfy Desktop and its ComfyUI instance** (opening the app alone doesn't start ComfyUI). The Manager downloads and unpacks the new zip over the old folder, restarts once, and the log should say the new version. Read the log for the switch's errors and the pack's own warnings.
9. **Put right what the switch left**:
   - **The Shared Runtime**, if the profile changed: rebuild it alone (below), not with a full `install.py`, which reinstalls into ComfyUI's own Python.
   - **Files the old version had and the new one doesn't**: the Manager unpacks over the folder and deletes nothing. Remove only files the new zip lacks and that aren't made at run time (keep `runtimes\`, `models\`, `.cache\`, `utils\audio\.inline_tag_settings_cache.json`); the pack's `.comfyignore` lists what its packages leave out.
   - **`.tracking`**, if it still lists the old version's files: rewrite it from the new zip's list, in the same format, so the next switch cleans up after this one.
10. **Check ComfyUI's own Python didn't move** (`pip freeze` against step 5's), then **run the app**: with voices on in Settings, make a tavern Roleplay (`deno task replay server/replay/replays/tavern-arrival.yaml --no-pictures`), queue a `speak` job for Frame 1 (`POST /api/sessions/<id>/jobs`, `{"kind":"speak","frameIndex":1}`), which designs the voice and speaks the line; check the clips' length and median pitch, listen, then delete the Session and put Settings back.
11. **Record it** in [the log](./research/tts-audio-suite-upgrade-log.md), newest first: versions from and to, how the switch went, what was put right, what was checked and what wasn't. Bring [setup.md](./setup.md#voices-through-comfyui)'s version up to date, and the README's if its minimum moved.

## The Manager's command line

The Manager's CLI runs in ComfyUI's Python from ComfyUI's own folder (it imports `comfy`); it works while ComfyUI listens on the network, which the Manager's dialog refuses to install under. In PowerShell:

```powershell
$root = "$env:LOCALAPPDATA\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI"
Push-Location $root; $env:COMFYUI_PATH = $root
& "$root\.venv\Scripts\python.exe" -m cm_cli show-versions tts_audio_suite
& "$root\.venv\Scripts\python.exe" -m cm_cli save-snapshot
& "$root\.venv\Scripts\python.exe" -m cm_cli install tts_audio_suite@5.11.5
Pop-Location
```

Snapshots go to `user\__manager\snapshots\`, and `cm_cli restore-snapshot <file>` goes back.

## Rebuilding the Shared Runtime alone

The pack's `install.py` ends by preparing the Shared Runtime (`prepare_shared_runtime`), after installing into ComfyUI's own Python. To run only that last step, with ComfyUI's Python (it records it as the runtime's source), from a script outside the pack's folder:

```python
import importlib, importlib.machinery, importlib.util, sys
from pathlib import Path
root = Path(sys.argv[1])  # the pack's folder
name = "_tts_audio_suite_installer_runtimes"
spec = importlib.machinery.ModuleSpec(name, loader=None, is_package=True)
spec.submodule_search_locations = [str(root / "utils" / "runtimes")]
sys.modules[name] = importlib.util.module_from_spec(spec)
installation = importlib.import_module(f"{name}.installation")
profiles = importlib.import_module(f"{name}.profiles")
print(installation.install_runtime(profiles.get_runtime_profile("vibevoice_transformers4_shared")))
```

It moves the old runtime to `shared_legacy_t4.previous`, builds a new one (pip downloads its packages, a few hundred MB, no models), and deletes the old one only if the new one is ready, putting it back otherwise. It installs nothing into ComfyUI's own Python. Pip's resolver may name conflicts in packages the runtime inherits from ComfyUI's (Dots, Fish); the app uses neither.

## Review prompt

> TTS Audio Suite **[new version]** is out (registry status **[Active / Pending]**); the Windows PC runs **[installed version]**. Following `docs/tts-audio-suite-upgrade.md`, read the pack's changelog from the installed version through the new one, and compare the registry's package with the installed folder: the nodes in `server/voice/comfyui/workflows/`, text chunking, the Shared Runtime's profile, and what `install.py` and `requirements.txt` would change in ComfyUI's own Python. Check `docs/research/tts-audio-suite-upgrade-log.md` for what earlier switches ran into. Tell me what matters to the app and what the install would change; don't install anything until I say so.
