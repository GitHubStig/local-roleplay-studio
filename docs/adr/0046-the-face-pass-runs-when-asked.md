---
status: accepted
---

# The face pass runs when asked, unless a Session gives each picture one

[ADR 0045](0045-faces-are-repainted-from-a-reference-sheet.md) repainted every face after every render and edit in a Session with reference sheets, with **Without the face pass** to take a Frame's back. In play the renders were often the better pictures. The showcase tavern Session (2026-12-04, the PC's ComfyUI, Qwen-Image 2.1 Turbo, 13 Frames) was kept without the pass on all 13: it gave Kael his sheet's beard and dull eyes, smoothed Elara's expression, and painted the Nightjar in small beside the real hull. The 36 showcase renders the next day, made without sheets, held every face on Qwen-Image 2.1 Turbo and Krea 2 ([people-in-pictures.md](../research/people-in-pictures.md#still-open)). Each pass costs about a minute a Frame on the PC, spent even where it's then undone. Whether a face has drifted is for the player to see, Frame by Frame (the owner, 2026-12-05).

- **A `faces` job gives one picture its pass when asked**: **Faces from sheets**, under Re-render's caret in the picture's toolbar and in the picture's menu, in a Session with sheets. It works on the version the Frame shows, as that version's own pass would have: a render's every face, told the Frame's expression; an edit's, only the faces its painted area touches, told to keep what the edit changed. It's kept beside the version as before, so the Faces chip still swaps the two. Not again on a version that has had its pass. Work on the picture (an upscale, an edit, a clip) waits for it.
- **Each picture's pass as it's made is a Session's switch** (`autoFaces`), in its settings beside its models: off for a new Session, on any time. Unlike the sheets, which are settled before the story begins, it changes only what's made next. A Session from before (`session.json` v7) keeps the pass it had, on wherever it has sheets.
- **No "faces on all".** Render all's caret could offer the pass on every Frame; it doesn't (the owner, 2026-12-05), as the point is to pick the Frames that need it, and the switch covers a player who wants every one.

Considered: leaving the pass after each render and relying on Without the face pass (every Frame pays for a pass most don't keep); a setting in Settings for every Session (a Session's own switch can be changed mid-story, and Settings already decide whether it has sheets at all).
