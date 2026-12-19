# Ideogram 4.6 on the Mac, beside the PC (2026-12-19)

The Mac (M5 Pro, 48 GB, mflux 0.25.0) and the PC (RTX 4070, ComfyUI), through the app's own commands, one job at a time, Ollama unloaded. What came of it is in [image-models.md](../../research/image-models.md#ideogram-46-on-the-mac-2026-12-19). Pictures, logs and `results.jsonl` go to `out/`, which isn't committed.

- `run.ts`: renders. The bench tavern's three scenes, or a list of prompts of your own (`PROMPTS`); the nine Scenarios' prompts came from Sessions, so they aren't here. `bf16` and `q8` download Ideogram's own weights (35 GB, gated), since removed from the Mac; `q8-hf` is OsaurusAI's 8-bit copy, the one the app uses.
- `edits.ts`: four edits (a sign's words, a coat's colour unpainted and painted, a face from a sheet's view). Its pictures and masks go in `out/edits/` first: a render of the sign, Kael at the window with the face's mask and the sheet's view (from [mflux-0.25](../mflux-0.25/README.md)'s `setup`), and a mask drawn around the coat.
- `sheet.py`, `sheet-styles.py`, `sheet-edits.py`: the labelled comparison sheets, a row per scene and a column per setting.
