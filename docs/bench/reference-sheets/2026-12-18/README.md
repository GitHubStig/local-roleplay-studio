# Which side a head faces (2026-12-18)

The face pass takes the view of a sheet nearest a head's turn, mirrored for a head facing right, so it needs to know which side each head faces. The head finder's answer was often the wrong side. What was decided is in [research](../../../research/people-in-pictures.md#which-side-a-head-faces-2026-12-18); this page keeps the numbers.

The showcase tavern Session's 25 renders by Qwen-Image 2.1 Turbo, MOSS-Image and Krea 2 + LoRA: 49 heads of Kael and Elara, 42 clearly turned to a side by eye, labelled before any answer was read. Another Session's 12 renders, one person each, as a check. Asked of Qwen-Image 2.1's Qwen3-VL on the Windows PC's ComfyUI 0.49.2, sent from the Mac, unless it says the Mac. Greedy, one run each.

| How the side is decided | Right |
|---|---|
| `facing` as it was asked | 23 of 42 |
| The same, left and right defined by the picture's edges | 17 of 42 |
| The nose (asked as a point) against the middle of the head's box | 21 of 42 |
| The nose against the ear that shows most, asked in place of `facing` | 38 of 42; mirrored copies 40 of 42; the other Session 12 of 12 |
| **The nose against the ear, asked beside `facing`** (`prompts/heads/side.md`) | **41 of 42**; the other Session **12 of 12**; the Mac's mflux **10 of 12**, where `facing` alone got 3 |

- The nose against the ear was picked after the first 33 heads' answers were in; the mirrored copies and the other Session are its check.
- In place of `facing`, the turn got worse: it called 3 heads from the front and 5 of 8 profiles three-quarter. Beside it, the turn is as it was.
- Added to the finder's one question, the two points loosened its boxes: 8 of 42 overlapped the old box by less than 0.7 on the PC, and one more was a whole body on the Mac. So it's a second question, in the same load, and only the side is taken from it.

`sides.ts` runs the app's finder over labelled heads and counts the sides it gets right; its header says how. The labels name a real Session's files, so they aren't kept here.
