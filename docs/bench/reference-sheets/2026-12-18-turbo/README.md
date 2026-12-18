# The face pass by Qwen-Image 2.1 Turbo Edit (2026-12-18)

On 2026-11-22 the Turbo's face edit took the portrait's face but lost Elara's tears once in two ([research](../../../research/people-in-pictures.md)). That was from noise, with a portrait. Tried again with what the pass has had since: one view of a sheet, the head's box softened, and a start part-way from the render.

The app's own face pass (`twoPasses`), on the showcase tavern Session's renders: Frame 4 (fear), Frame 8 (Kael's smile), Frame 10 (Elara shouting) by Qwen-Image 2.1 Turbo, and Frame 1 by Krea 2 + LoRA (an older Kael), Kael and Elara in each. The Windows PC's ComfyUI 0.49.2 (RTX 4070), sent from the Mac; and the Mac's mflux 0.24.0 (M5 Pro, 48 GB, 8-bit). By eye, beside Qwen-Image 2.1 Edit ("full") on the same heads and seeds.

## Where it starts

The Turbo has 8 fixed steps. ComfyUI's workflow ignored the pass's strength, so it started from noise; mflux leaves out the first step at 0.96. Steps left out, the PC, median of 8 faces:

| | Full, 0.96 | Turbo, none | **Turbo, 1** | Turbo, 2 | Turbo, 3 |
|---|---|---|---|---|---|
| A face | 31.6 s | 26.9 s | **25.3 s** | 23.9 s | 22.2 s |
| Expression and turn | kept on 8 | kept on 8 | **kept on 8** | kept on 8 | kept on 8 |
| The sheet's face | yes | as full | **as full** | a little less | a little less |

- **With one step left out it's as good as full**, at a second seed too (the PC). Where full left a face as rendered (Krea's Kael, seed 10), so did the Turbo: the seed decides, not the model.
- **Tears kept**: two renders made for it (Elara crying), 4 of 4 on the PC and 2 of 2 on the Mac.
- **On the Mac it's half the time**: 53.7–54.5 s a face against 102.7–105.3 s. Through the app, a Frame of two took 2 min 49 s, its edits 63 and 67 s, against about 4 min.
- **A thing**: the Lantern of Vael, held and alone, took its sheet's shape and etching on 4 of 4, no face in its glass; its glow dimmed on most, as full's did.
- **The head finder reads the Turbo's own copy on mflux**: its Qwen3-VL is the same files as full's, and gave the same boxes and sides on 4 of 4 heads, so a Mac needs only the one download.

## A face already its sheet's

After an edit made from a picture whose faces are in use, the pass is lighter (`faces.again`; 0.9 for full), to keep what earlier edits added. Two faced pictures of Kael, each given a cap and then a cut, the pass told only the cut; the PC, two seeds each:

| | Full, 0.9 | Turbo, 1 or 2 steps left out | Turbo, 3 | Turbo, 4 | **Turbo, 5** |
|---|---|---|---|---|---|
| The cut kept | 4 of 4 | 4 of 4 | 4 of 4 | 4 of 4 | **4 of 4** |
| The earlier cap kept | 2 of 4 | 2 of 4 | 3 of 4 | 4 of 4 | **4 of 4** |

- **Five steps left out** (strength 0.375) also held the fear best, where four softened it at one seed.
- **After a camera move** (a low angle of Frames 4 and 1, both people, two seeds), every setting kept both faces. But the moves themselves had kept them, so how well five steps left out mends a face a move has changed isn't known.
