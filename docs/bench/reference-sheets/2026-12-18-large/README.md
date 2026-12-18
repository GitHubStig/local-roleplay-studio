# A large thing painted in small (2026-12-18)

The showcase tavern's Nightjar, a boat with a reference sheet as a thing, came out of the face pass as a miniature ship beside the real hull ([research](../../../research/people-in-pictures.md#still-open), 2026-12-04). The finder was the suspect; it wasn't the cause. The Windows PC's ComfyUI 0.49.2, sent from the Mac; the app's own finder and face pass, by eye.

**The finder is right**: asked again on seven renders of Frames 8 to 10 (three Image Models), it boxed the whole boat on each, up to the whole picture. A thing-only wording gave the same boxes.

**The edit paints the sheet's whole ship into a picture of part of one.** What decides it, by Qwen-Image 2.1 Turbo Edit unless it says otherwise, two seeds a picture:

| The thing | Cut off by the picture's edge | Share of the picture | The pass |
|---|---|---|---|
| The boat they stand at or sail in (Frames 8 and 10, one seed, the Turbo and the full model) | yes | 58%, 100% | **a miniature ship added, 4 of 4** |
| The boat whole, at a distance (2 renders) | no | 12–15% | repainted in its place, 4 of 4 |
| The boat whole, filling much of the picture (2 renders) | no | 52–57% | in its place, 4 of 4; its hull turned pale on 2 |
| A lantern whole, close to (2 renders) | no | 25–29% | in its place, 4 of 4; its glow dimmed on 3 |
| A lantern cut in half by the edge (2 crops) | yes | 16–18% | no second lantern on 4 of 4: repainted on 3, one of them smaller, and hardly changed on 1 |

So neither being large nor being cut off is enough, but both together are. **Built**: a thing cut off by the picture's edge (its box within 1% of it) and filling a quarter of the picture or more is left as it was, and its job says so (`largeAndCutOff`, `FacesStep.cutOff`). Every one of the seven renders' boats is (33–100%). A person never is.

**Through the app** on the Mac's mflux, whose finder boxed the boat as the PC's did: Frames 8 and 10 had Kael's and Elara's faces repainted and the boat left alone.

Not known: where between 18% and 33% the line falls, as nothing in between was tried.
