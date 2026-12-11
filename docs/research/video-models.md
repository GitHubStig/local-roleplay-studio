# Video models

Measurements behind clips ([ADR 0025](../adr/0025-clips-by-kind.md)); what's still to do is in [open-threads.md](../open-threads.md), "Clips". Newest first.

## MiniMax H3's own prompt guide, against the app's clip prompts (2026-12-11)

MiniMax publishes a prompt guide for H3 ([VIDEO_PROMPT_WRITING_GUIDE_base_en.md](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md), read 2026-12-11) that neither the app's clip prompts nor the trailer's orbit prompts follow. What it sets:

- **One format per kind of clip.** From one picture (I2VA), a first line `For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.`; from a first and a last picture (FL2VA, the app's Idle Loop and Into Next), `How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the S.SS-second mark of the target video.`, the length to two decimals; then a blank line and three labelled parts: `integrated_multimodal_description: [Shot 1] …` (the timeline: what's seen, done and said, the camera), `overall_soundscape: …` (1–4 sentences of ambient and action sound) and `non_diegetic_music: …` (or `N/A`).
- **Between two pictures, the path, not the pictures**: "The body should not repeat two static image descriptions; instead, it should supply the motion path that connects them", in the order first-frame state, observable changes, narrowing differences, last-frame state, referring to them ("begins in the position and framing established by Picture 1", "settles into the pose, spacing, and composition established by Picture 2"). One shot, unless cuts are asked for.
- **The style first**, from the picture (`Watercolor`, `2D-animated`, `Cinematic`, `live-action`…), then the opening composition.
- **Camera moves in its own words**, with size and speed only where they matter: Push In / Pull Out, Truck Left / Right, Pan, Tilt, Pedestal, Arc Shot (round the subject), Tracking, Static Shot; "with small / large amplitude", "at slow / fast speed", written into the sentence ("The camera pushes in with small amplitude at slow speed toward…").
- **Speech** marked by speaker IDs (`(S1)`) with the words in `<d>[English] …</d>`, and voiceover with lips closed; on-screen text in quotes.

The app's clip prompts (`server/prompts/video/clip.md`, written from LTX 2.5's guidance and used for every Video Model) are one plain paragraph ending in "Sound: …", with none of this. In the trailer's orbits (2026-12-11, the PC, H3 at Large, 10 s, Last Train's waist-up front to its wide back), the same two pictures went round the man's side at seeds 1–3 from a plain paragraph ("It orbits slowly in one smooth half circle round the young woman in the brown coat's side, pulling back…"), and round hers at seeds 1 and 2 in the guide's format (the alignment line, "[Shot 1] Watercolor, a waist-up shot begins in the framing established by Picture 1. The camera arcs to the left around the two at slow speed, passing the young woman in the brown coat's side so she stays nearest to it while the man moves behind her, and pulls out with large amplitude…", a soundscape, no music). Before that, the direction had never followed the prompt's words, on LTX or H3, only the pair's stance in the front picture. Two seeds each way, on one pair: the rest of the orbits are checking it ([showcase-plans.md](../showcase-plans.md)). Thread: [open-threads.md](../open-threads.md), "Clip prompts in each Video Model's own format".

## MiniMax H3 from a painting to the icon's flat sunset (2026-12-11, Windows PC, driven from the Mac)

For the trailer's end: Hired Hand's wide back view (an oil painting, the first frame) to the icon's own screen art (`docs/retrospectives/app-icon/final/icon.svg`, its screen group alone, widened from 16:10 to the picture's 16:9 by running the mountain bands on and rendered at 3584×2048 in Chromium, the last frame), H3 at Large, 5 s, seed 1, ~200 s, in the guide's format: "Oil painting turning into a flat graphic illustration", the camera pushing in slowly, each part of the painting named with what it becomes (the sky into a plain orange gradient, the far hills into layered flat bands of mountains, the field into a plum band, the sun into a pale flat disc), the two darkening into rim-lit black silhouettes a little further apart, ending "which arrives at the pose, spacing, and composition established by Picture 2".

- **A morph, not a cross-fade.** The painting flattens between ~1 and ~2.5 s (a faint double horizon for a few frames), the silhouettes forming as it does; the rest is the push-in in the flat style. The last frame against the art: SSIM 0.98.
- **He brings his hands to his hips at ~3–4 s, then lowers them.** Again at the same seed with the camp's wording ("their arms hanging loosely at their sides the whole time", which stopped the camp's hands going into pockets): the same gesture, as much. Likely from the last frame: the icon's silhouette of him has gaps between the arms and the waist, the hands near the hips, which H3 has to end on. The owner kept the first take.

## MiniMax H3 Idle Loops in its own prompt format (2026-12-11, Windows PC, driven from the Mac)

The eight horizon pairs' wide back views (the pictures the trailer's orbits end on, `trailer/assets/orbits/close/backs/`, 3584×2048), each as both ends of a 5 s Idle Loop, H3 at Large (1248×704, 124 frames), seed 1, ~190–205 s a clip, through the app's `comfyuiVideoGenerator` from a scratch script. The prompt in the guide's FL2VA format (above): the alignment line with 5.00 s; `[Shot 1] <style>, a wide shot begins in the framing established by Picture 1, the two seen from behind, looking out at the horizon. The camera holds a static shot throughout, its position and lens unchanged. <a verb for each thing that moves> as the two stand still, breathing softly. The motion carries on at an even pace to the end of the shot, which returns to the pose, spacing, and composition established by Picture 2.`; a soundscape of the scene's ambient sound; no music. The guide says nothing of two identical pictures; its own examples have motion "lose momentum and settle" toward the end, which is H3's freeze, so the prompt asks for the opposite. Checked frame by frame through each middle (every fourth frame, 36–84, crops at full size) and on a frame every second:

- **The camera held in all eight**, and the people stayed facing away, in place; SSIM against the picture 0.71–0.96 throughout, back to it at the last frame.
- **No freeze at the end.** Motion per second (the mean difference between one frame and the next) in the last second is near the clip's middle: Night Market 0.40 (middle 0.44), Last Train 1.15 (1.27), Rain 0.21 (0.37), Wolf 0.30 (0.58), the Hollow God 0.14 (0.27), the tavern 0.14 (0.17); Hired Hand eases off over its last 2 s (0.88 → 0.35). The kept plain-prompt H3 loops of 2026-12-06 (the Sessions' clips, from the older back pictures, so only a rough comparison) fall to 0.05–0.12 in their last second: Hired Hand 1.44 → 0.05, the Hollow God 0.88 → 0.06, Rain 2.02 → 0.09, Night Market 0.47 → 0.12.
- **Less movement in the dark scenes**: the camp's mist drifts and her hair lifts early and settles, but the clip is nearly still (0.05 a second); the tavern's cloak and sea barely move. The Hollow God's dress and hair, the Wolf's cloaks and Last Train's snow move the most.
- **It drew what the prompt named and the picture lacked**: Night Market's "laundry sways" put a line of washing on a roof that has none, there from ~2 s and gone by the end.

- **The people stood stock-still** (the owner: the camp, Rain, the tavern and Hired Hand look unnatural, no breathing, no shifting; likely the prompt's "the two stand still"). Made again, seed 2, with "still" gone from the prompt and the people given their own verbs ("the two breathe deeply, their shoulders rising and falling; she shifts her weight from one foot to the other and rubs her arms against the cold, he rolls his shoulders…"): in the camp he puts his hands on his hips and she folds and rubs her arms (motion 0.05 → 0.09–0.15 a second), the tavern's cloak billows and settles (0.13–0.17 → 0.14–0.25), Hired Hand's hair and skirt lift (to 1.57), Rain's coats sway; none freezes at the end. The camp's mist still hardly drifts. Rain's "breathe visibly in the cold" drew one big white cloud of breath hanging between their heads from ~1.5 s: name breathing by the shoulders, not the breath: made again (seed 3) with "the two breathe deeply", no cloud, her hair blowing across and his coat's hem swaying, moving to the end (the owner kept the breath take after all). The camp's mist made again (seed 3: "a bank of mist drifts steadily across the lake from left to right, its wisps curling and rolling over the water and past the end of the dock"): its plumes change shape a little (0.11–0.20 a second against 0.09–0.15), but the bank stays put and the clip slows in its last second (0.07); H3 holds the mist as part of the picture. "Mist streams quickly … rolling and swirling over the water" (seed 4) moved it: a cloud sweeps across in front of the pair from ~1 s to ~3.5 s (1.5–1.7 a second, against 0.1–0.2). Its people, told to "breathe slowly and relax … their arms hanging loosely at their sides the whole time", kept their arms down, where "rubs her arms against the cold" and "rolls his shoulders" had ended with both putting their hands in their pockets.

So the format with an even-pace ending gives loops that move to their last frame, which play round without H3's still patch at the seam; name only what's in the picture. One seed each: re-roll by seed or length.

## A kept montage clip again on Spark, and a turn between two pictures (2026-12-10, Windows PC, driven from the Mac)

Both through the app's `comfyuiVideoGenerator` from a scratch script, into a scratch folder, so the Sessions' clips stayed as they were.

- **The Night Market spill again** (e0c3 F2: MiniMax H3, Large, 6 s, seed 3, the same prompt and picture) on ComfyUI 0.48.0 with Spark-Attn at 20%: **223.8 s against 277.7 s** on 12-07 (−19%), the same size and frame count; SSIM 0.87 against the old file. By eye at full size, the same clip: the same lunge, the pot lifted and set upright on the same beats, the same last frame (her hand to her mouth, his grin). The steam came out thicker, and for ~1.5 s around 4 s it washes over the cook's whole body, so he looks half see-through, a bigger flaw than the old file's see-through pot at the same moment. No better for the remake, only different and faster.
- **A pair turning round, from the front picture to the From behind edit** (the tavern pair 8d37: `frame-0-89e8dec3.png` first, `edit-0-1e02ad07.png` last, both with the sea behind them, so the two turn on the spot rather than the camera orbiting), Large, 5 s, seed 1, the locked-off tripod sentence: **LTX 2.5** (122 s) turned them cleanly in ~2 s, through profile to their backs, then held, faces right until they turn away; **Wan 2.2** (177 s, 16 fps) turned them more slowly but grew a pale stray object, like a rolled cloth, in the man's hand mid-turn. One seed each.
- **The other seven pairs turning, on LTX 2.5** (the same way, 5 s, seed 1; for the four whose back picture is framed wider, "the camera eases slowly back" in place of the tripod sentence): the Hired Hand, the Night Market, the Last Train, the Wolf and the camp turned cleanly; **Rain cross-faded** (a double exposure at ~1.5–2 s, its back picture framed much wider than the front) and **the Hollow God's muddled** (his back from the first frames, the sword between back and front). Where the two pictures disagree in framing, LTX dissolves rather than moves, as with Into Next (2026-11-01).
- **An orbit isn't in those two pictures** (the owner wanted the camera going round them, from low in front to behind, not the pair turning): the front picture and the From behind edit both have the camera on the land side and the sea beyond, so what joins them is the two turning round; told to orbit, LTX 2.5 (234 s) and Wan 2.2 (365 s) turned the people again. A real orbit ends on the other side, with the land behind them.
- **The orbit made backwards, from the back picture alone, and reversed in the edit**: told to orbit from behind them round to a low view in front, MiniMax H3 at Large (5 s, 439 s with the queue shared) made a true orbit: a smooth sweep past her shoulder to a slightly low front view, inventing what's behind them (a stone fort and stairs), the two still the whole time, so it plays backwards unnoticed; the faces in front are H3's own (his close to the picture's, hers not Elara's). LTX 2.5 from the same picture kept the sea in view and walked the people round each other instead.
- **An orbit from two pictures that agree** (the owner's idea, later the same day, ComfyUI 0.48.1): a front picture with the land behind them, made by a background edit of the original front render mirrored (so the two swap sides, as they do from the far side), then a first–last-frame clip to the From behind picture, 5 s at Large, seed 1. With both ends on an orbit, **LTX 2.5 (124–143 s) and Wan 2.2 (178–355 s, the queue shared) both orbit**: a sweep round their side to their backs, the faces held in profile mid-move, the background motion-blurred. LTX from the Ideogram 4.6 Edit front was the steadiest; Wan from the Qwen-Image 2.1 Edit front swapped town for sea before the camera moved. The ends had to agree on the camera, not only on the people: the same pair turned round when both pictures were shot from the same side. The other seven pairs the same way on LTX (Ideogram fronts): all orbited, Rain's too, where the edit had left its river behind them.

## Spark-Attn on the video models (2026-12-10, Windows PC)

ComfyUI 0.48.0 adds Spark-Attn to its Model Sparse Attention node (`BlockSparseAttention`, `spark-attn`): training-free block-sparse attention on Comfy Kitchen's kernel, where each query block keeps a share of the key blocks exactly (`keep_percent`, 20 by default) and sees the rest as a summary, on sequences of 12,288 tokens or more; cross-attention and shorter sequences stay dense, and MiniMax H3 keeps its text and sound conditioning exact ([comfyui-upgrade-log.md](comfyui-upgrade-log.md), 0.48.0). Tried on all three video models, at **20% now the default in each clip workflow** (the owner, the same day), on top of the int8 attention (`ModelAttentionBackend`), as ComfyUI's FastH3 templates stack the two.

ComfyUI 0.48.0 (comfy-kitchen 0.2.43), RTX 4070, each model's workflow as `makeClip` builds it, with a `BlockSparseAttention` node after each int8 attention node (both of Wan's); a Lead In from the Qwen-Image 2.1 tavern still life (832×1216: a pewter mug, bread and a candle), one hand-written prompt (the flame flickers, smoke rises, the camera pushes in, quiet crackling, no speech), seed 42; int8 only and then Spark back to back, from cold, Ollama unloaded, memory by `docs/bench/memory.ts`. One run each. SSIM is the Spark clip against the int8-only one, frame by frame.

| Model | Size, length | Tokens (self-attention) | Whole clip | Sampling | Peak VRAM | Least RAM free | SSIM |
|---|---|---:|---:|---:|---:|---:|---:|
| MiniMax H3 | Small (512×768), 5 s | 15,444 | 102.7 → 99.0 s (20%), 95.6 s (10%) | 78 → 77 s, 71 s | 11.3 GiB | 1.6 GiB | 0.95 (20%), 0.83 (10%) |
| MiniMax H3 | Large (768×1152), 10 s | 64,800 | 495.9 → 336.0 s (−32%) | 455 → 296 s (−35%) | 11.2 GiB | 0.72 → 0.34 GiB | 0.90 |
| Wan 2.2 | Large (800×1168), 5 s | 76,650 | 259.2 → 171.8 s (−34%) | 149 → 89 s (−41%) | 11.7 GiB | 1.63 → 0.94 GiB | 0.95 |
| LTX 2.5 | Large (800×1152), 10 s | 28,800 | 196.9 → 184.0 s (−7%) | 96 → 82 s (−14%) | 11.4 GiB | 1.49 → 1.55 GiB | 0.88 |

- **The longer the sequence, the more it saves**: a third off H3 at 10 s Large and Wan at 5 s Large, where attention is most of a step (H3's step 57 → 37 s, Wan's 48 → 28 s); little on H3 at Small (15k tokens, just past the threshold), where streaming the 20 GB model from RAM, not attention, sets a step's time. LTX's video self-attention is only 28,800 tokens at Large 10 s, its sound's stays dense, and sampling is only half its clip, so 7%.
- **The same clips, a little moved**, by eye at three frames each and in the side-by-side videos (the owner and Claude): no artefacts in any. Wan's two are nearly the same, its smoke rising in the same shape; H3's push in to the same close-up of the candle, its wax drips and flame a little different; LTX's camera drifts on another path and ends with the candle in front of the mug rather than beside it. At 10% (H3 Small) the camera's path and flame moved more (0.83), so 20%. Sound within 1 dB either way, not listened to.
- **Peak VRAM doesn't drop**: Dynamic VRAM fills the card with weights either way, so what Spark saves shows as time; it won't let Wan past 5 s at Large (that ran out in its second sampler on 0.43.2), not tried. **RAM ran tighter** with Spark on H3 and Wan (0.34 and 0.94 GiB free at the least), on the PC's 16 GB; nothing failed.
- **Pictures stay dense**: at ~1 MP they're ~4,000 tokens, under the threshold.
- **Through the app's `makeClip` after the change**, a 5 s clip from each at its default size, from the same picture: H3 at Small 97.3 s, LTX 2.5 at Large (its default) 127.7 s, Wan 2.2 at Small 76.3 s (~90 s before, models.md); each right by eye to its last frame.

Not checked: other pictures, prompts and seeds, the kinds of clip but Lead In, Small on LTX and Wan, 8 s, speech, and the Mac (on ComfyUI 0.48 too, but it makes no clips now).

## MiniMax H3 montage clips, the second batch (2026-12-09, Windows PC)

Eight more for the trailer's montage, for the four stories without one (The Last Train, The Hired Hand, Rain on Fifth Street, The Lighthouse Keeper), Play outs and one Idle Loop at Large, 5 s (~4 min each), prompts by hand as on 12-07, judged by six frames of each:

- **A clip starts from the picture the Frame shows**, its picked version: four of the eight Frames showed an edit, not the render a contact sheet of renders had shown. Three edits were close enough for their prompts; the Last Train's was a close-up of her alone at a rainy window, where the prompt had him waving as the train left, so it was cancelled and ordered again for the picture (the platform's lights sliding past the glass, her blink). Read the picked version before writing a prompt.
- **"Petals" in a run through wheat drew a floating pink heart** at ~2–3 s; leave small decorative words out where a stray shape would read as a sticker.
- **Two people told only to glance at a car turned their backs** to face it after ~2 s, as the astronauts turned to the flare on 12-07.
- **"Sea water sprays in… in thin, fast jets"** through a broken window in ink drew white streaks more like lightning than water.
- Held well: riders galloping up a lane to a barn (the strongest), a heavy man stepping up to a car door and leaning in, an old man and a boy straining at a lighthouse's turning lens, a warm Idle Loop by a stove (steam, firelight, a smile).

## MiniMax H3 montage clips: effect words, contact stills and turning away (2026-12-07, Windows PC)

Seventeen clips for the showcase montage (twelve, then five tries again at 6 s), Play outs and two Idle Loops at Large (1152×768, ~215 s for 5 s, ~285 s for 6 s), from Krea 2 stills in eight Styles, prompts written by hand with a verb for each thing that should move and the locked-off tripod sentence, judged by twelve frames of each and key frames at full size:

- **A strong effect word is drawn as a big effect.** "Explosive" put a spark burst on a punch, like a game's hit effect; "steam bursts up in thick, rolling clouds" filled an anime frame with cartoon puffs for 3 s. "Thin wisps of steam" gave steam that stayed out of the way. So ask for the size of an effect as well as the effect, and leave "explosive" out even as a word for speed ("fast, snappy" kept the speed). Unless the hit effect is wanted: the owner picked the spark-burst punch for the montage, as a comic hit (2026-12-07).
- **A still with the blow already landed can't throw it.** Martha's fist was touching the wolf's snout in the still, so told to punch, H3 had nothing to swing: once a burst stood in for the impact, once the wolf only tipped his head back. As for the sword drill, a move needs its wind-up in the still.
- **People turn toward what they're told to look at, whatever's said about how far.** A flare behind two astronauts turned them round to face it, their helmets going empty as they turned, even when told "only as far as profile" (which held where nothing called them round, 2026-12-06). The first ~3 s, before the turn, was usable.
- **An upright creature told to lunge became a quadruped**: the werewolf melted into a long four-legged wolf as it lunged; "standing upright on two legs, leans in … snarls" kept it upright.
- **Writing in the picture moves**: a camcorder's garbled date stamp changed to new garbled digits every frame; erased by a masked edit first, it was gone.
- **The locked camera held in most**, with gentle push-ins in three; the camcorder Style was the exception, a cut on the first try and a hard zoom onto the alien on the second, which suits found footage.
- **Faces held** in every clip that kept them in view, a real person's likeness included, and the Styles (oil, ink, anime, pulp, film) didn't drift; a steel pot went see-through for about a second as it was lifted.

## MiniMax H3 Idle Loops: verbs, a locked camera, and the seed (2026-12-06, Windows PC)

Thirteen Idle Loops (eight, then five tries again) and a Play out at Large (5–6 s, ~4–5 min each) from Krea 2 stills of two people seen from behind, prompts written by hand, judged by twelve frames of each and key frames at full size:

- **It moves what the prompt gives a verb.** "Rain falls steadily", with nothing for the people to do, moved only the water; a verb for each person and the weather ("rain pours in bright streaks … their hems flapping; he turns up his collar") moved them all.
- **It invents camera moves.** Told "the camera stays still", two of eight pushed in (into foreground heather, down to joined hands) and back out by the end. "A locked-off tripod shot: the camera never moves, no zoom, no push-in, no cut, the framing exactly the same from first frame to last" held it in three of the four clips made with it; the fourth is the next point.
- **The same seed repeats itself.** A clip is seeded with the Session's seed (`server/video/makeClip.ts`), so the joined-hands push-in came back nearly frame for frame under the reworded prompt; at 6 s instead of 5, a different length and so different starting noise, it was gone.
- **People told to stay facing away did**, in all of them; a Play out told to turn them "only as far as profile" did just that.
- **Against Wan 2.2 and LTX 2.5**, the same pictures and prompts, Idle Loops at Large, 5 s; motion measured as the mean difference between one frame and the next (ffmpeg's `tblend` and `signalstats`), and looked at frame by frame:
  - **MiniMax H3** gives the people life (coat hems, hands into pockets, cloaks billowing), but eases in over ~0.6 s and goes nearly still for the last ~1–1.5 s (the tavern's last third), to land on the picture: a still patch of ~2 s at each seam when it loops.
  - **Wan 2.2** (16 fps, ~250 s) moves evenly from first frame to last, so it loops without a still patch, but the people barely move (the Wolf's cloaks hang still where H3's billowed), and the tavern's whole picture brightened and dimmed again, its swell (below) seen at 5 s too.
  - **LTX 2.5** (~117 s) twisted the Rain pair into lurching, bending figures, then froze for ~1.2 s and snapped back: not usable.

  So H3 where the people should move, its lively middle used (a trailer's shot of under a second never reaches the freeze); a loop played on repeat crossfades H3's middle at the seam, rather than taking Wan's stiller people.

## MiniMax H3 sword swings: the trail comes from the picture (2026-12-05, Windows PC)

For the showcase, a barbarian's sword drill as a Play out at Large (1152×768), from a Krea 2 pulp oil painting, four clips (~210–280 s each):

- **From a mid-swing still** (the sword raised in an arc, the man bearded, stocky), 6 s, told to swing, whirl a figure-eight and end in guard: real motion throughout (a downswing, a full turn, an overhead swing, the guard), the face and room held, but the blade left a glowing crescent that hung for several frames, like a game's trail effect. Told again to keep "a solid, plain steel sword … no glowing trail, no light streak" on the same seed (1), the trails grew: naming the effect may draw it.
- **From a still with nothing in motion** (the sword held ready over the shoulder, "everything perfectly still", the blade crisp), 5 s, told to move "fast, explosive … quick, powerful, snappy" and not told about trails: the crescents shrank to a few frames. With the man redrawn leaner as well, no glowing trail at all, only film-like motion blur on the fastest frames, the whole drill and a turn in 5 s.

So for a fast move: start from a still with nothing moving in it, ask for speed rather than against an effect, and a shorter clip packs the move tighter. The owner's reading (2026-12-05): a video model follows its source picture closely.

## Wan 2.2 past 5 s: the Idle Loop swells and snaps back (2026-11-19, Windows PC)

The owner saw the colour change over Wan 2.2 clips longer than about 8 s. Measured: the same picture (`docs/bench/video-ltx/kael.png`), seed 4300, at Small (640²'s pixels), as an Idle Loop (the picture at both ends) and a Play out (at the start only), each at 5, 8 and 10 s (81, 129, 161 frames; Wan 2.2 14B is trained on 81), through the app's `comfyuiVideoGenerator` on ComfyUI 0.46.0. Per frame, ffmpeg's `signalstats`: mean luma, mean saturation, and the mean luma change from the frame before.

| Clip | Time | Peak VRAM | Luma by fifths of the clip | Saturation by fifths | Largest change between frames |
|---|---:|---:|---|---|---:|
| Idle Loop 5 s | 95 s | 11.2 GB | 54, 59, 59, 59, 61 | 10, 11, 11, 11, 11 | 2.1 |
| Idle Loop 8 s | 159 s | 11.6 GB | 54, 57, 63, **75**, 72 | 10, 12, 14, **19**, 16 | **10.9** |
| Idle Loop 10 s | 209 s | 11.8 GB | 59, 64, 59, 53, 66 | 11, 13, 12, 10, 13 | **8.9** |
| Play out 5 s | 92 s | 11.0 GB | 53, 56, 55, 55, 55 | 10, 10, 10, 10, 10 | 3.8 |
| Play out 8 s | 158 s | 11.3 GB | 51, 54, 54, 53, 53 | 9, 10, 10, 10, 10 | 4.0 |
| Play out 10 s | 211 s | 11.8 GB | 50, 52, 52, 51, 52 | 9, 10, 10, 10, 10 | 4.0 |

- **Only the Idle Loop goes wrong past 5 s.** At 8 s it grows warmer, brighter and more saturated through the middle (luma 51 → 78 by frame 104, saturation nearly doubled), then is pulled back toward the picture in the last few frames, with jumps of 8.8 and 10.9 at frames 125 and 128 against under 2.1 anywhere in the 5 s loop: a visible pop. At 10 s it swings both ways (up, down, up) and jumps 7.7 and 8.9 in its last four frames. By eye, frame 100 of the 8 s loop is plainly oranger than the picture; the content (the barman, the letter, the room) holds.
- **Play out holds at every length**: luma within 2–3 of itself throughout, and its frame-to-frame change (2–4, the barman moving) no larger at 10 s than at 5 s.
- **Likely why**: past its trained 81 frames, Wan holds the picture at both ends less well, and the last frames are forced back onto it. A colour and contrast build-up with grey flicker when the first and last frames are the same image is reported for Wan in ComfyUI-WanVideoWrapper's issues; not confirmed here which part is length and which is the loop. This matches the 10 s Idle Loop of 2026-10-31 (above), whose start and end differed, seam 0.74.
- **The whole frame brightens, not the lamps**: in a 4×3 grid of regions, frame 100 of the 8 s loop is 20–30 levels brighter than the picture in every one, the door far from any lamp (25 → 51) as much as the lamp's corner (70 → 88); and it climbs over ~60 frames, too slowly for a lamp's flicker. Play out, with the same lamps, stays flat.
- **Mild by eye**: the owner, watching the clips, found it not too bad; the climb is slow, and this dark, busy picture hides it more than a lighter one would. No change made: Wan's Idle Loop still goes to 10 s at Small, for a future Wan model to fix.
- **ComfyUI's Video Deflicker** (0.46, [#17754](https://github.com/Comfy-Org/ComfyUI/pull/17754)) isn't the fix: it smooths quick flicker between frames, not a slow swell, and the pop back to the picture is what makes the loop meet itself.

## Sol-H3-VAE against H3's own VAE (2026-11-04, Windows PC)

ComfyUI 0.44.0 can load Sol-H3-VAE ([PR #17411](https://github.com/comfy-org/ComfyUI/pull/17411)): a 24-layer decoder distilled from MiniMax H3's video decoder, which decodes a clip whole rather than in tiles and temporal chunks. Comfy-Org's int8 file (`minimax_h3_sol_vae_int8_convrot.safetensors`, 2.0 GB, in [Comfy-Org/MiniMax-H3](https://huggingface.co/Comfy-Org/MiniMax-H3)) was tried against the int8 stock VAE the PC had, on the app's H3 workflow sent straight to ComfyUI from a scratch script. To compare decoders on the same latent, a clip was sampled and decoded with the stock VAE, then the decode alone was run again with each VAE in turn (ComfyUI kept the sampled latent), timed per node from ComfyUI's WebSocket messages; VRAM sampled by `nvidia-smi` every 250 ms, Ollama unloaded. Two clips: an Idle-Loop-like 5 s at Small (864×480, 124 frames) from the bench's painted tavern picture (`docs/bench/video-ltx/kael.png`), and the app's worst case for memory, 10 s at Large (1280×704, 243 frames), from a photographic picture with smooth skin made for it (Z-Image Turbo), as the PR's issue [#17429](https://github.com/comfy-org/ComfyUI/issues/17429) reports faint seams on smooth skin. Seed 4300.

| Clip | Stock decode | Sol decode | Sampling | Peak VRAM, decode only (stock / Sol) | Sol against stock |
|---|---|---|---|---|---|
| 5 s, Small, painted | 8.2–9.1 s (3 runs) | 2.5–2.8 s (3 runs) | 82–87 s | 10.9 / 11.5 GB | PSNR 37.0 dB, SSIM 0.964 |
| 10 s, Large, photographic | 29.9–30.3 s (2 runs) | 9.6 s | 478 s | 8.5 / 10.2 GB | PSNR 43.3 dB, SSIM 0.988 |

- **3× faster to decode**, which is 6 s off a 5 s Small clip (~6%) and 20 s off a 10 s Large one (~4%): sampling is still nearly all of a clip.
- **It fits at the app's largest H3 clip**: decoding whole, Sol took 1.7 GB more than the stock VAE at 10 s Large, and peaked at 10.2 GB of the 12 GB card. A whole clip's peak (11.5 GB, during sampling) was the same with either.
- **It looks the same**: frames side by side, whole and at 2–3× on the face, at three points in each clip, couldn't be told apart; an ×8 difference shows fine texture at edges and in hair, and a little in the brightest highlights (a fire). On the smooth-skinned face, sharpened and contrast-boosted, neither decode showed a grid or seams. The scores are after both went through the MP4 encode; two stock decodes of the same latent were identical frame for frame, so the difference is the decoder's.
- **The file carries the stock encoder**: a clip with Sol as H3's only VAE (encoding the picture and decoding) was frame for frame the clip encoded by the stock VAE and decoded by Sol. So the app loads Sol in the stock VAE's place, with no change to the workflow, and falls back to the stock VAE where Sol isn't installed.
- Not checked: the Mac (H3 doesn't fit there), clips past 10 s (the app makes none), Sol's fp16 file, and sound (Sol decodes video only; H3's audio VAE is unchanged).

## Names in clip prompts (2026-11-01, Windows PC)

A clip prompt should call people by how they look: the video model sees two people in the picture and can't know which is "Kael". The system message says so, but Play out and Into Next are given the Frame's story as already happened, and Into Next the next Frame's too, both naming people, and the names were copied. Measured on the tavern Roleplay's five Frames through the running app, the Text Model gemma-4 12B (heretic, Q4_K_M) on Ollama, one prompt of each kind per Frame, 5 s, no speech: 4 of 19 named someone, all in those two kinds (1 of 5 Play outs, 3 of 4 Into Nexts; none of the Lead Ins or Idle Loops), as on the Mac on 2026-10-29 (3 of 4 Into Nexts, below).

So a sentence now follows each story where it's given (`video/clip-story-done.md`, `video/clip-next.md`): the video model doesn't know the names, so call each person by how they look. The names stay in what the Text Model reads, as the picture's Image Prompt pairs each with a look, which is how it knows who's who. Then: 0 of 18 (Play out and Into Next on every Frame, twice), and the retelling kept the same beats in the same order, the names swapped for descriptions ("the woman in the high-collared dress"). Not tried: whether a named prompt actually makes a worse clip, on any of the video models.

## Into Next between pictures that don't agree: an LTX problem (the owner, 2026-11-01)

A Roleplay's Art Agent writes each Frame's Image Prompt afresh, so two Frames' pictures show the room differently, where a Chain's, edited from the last prompt, agree (below). With LTX 2.5 the owner spent hours on Into Next prompts and clips between a Roleplay's pictures: whatever the prompt, LTX took them for two parts of the same place and walked the people out of the first frame and into the second. Wan 2.2 and MiniMax H3, added since, understand the two pictures as one moment and morph between them better, so Into Next works with them. So pictures that agree aren't needed: the threads for them (making the next picture as an edit of this one, or steering its render by this one's depth map with a ControlNet) were dropped. Seen in play, not measured.

## Clip sizes: how long a clip fits at Large (2026-11-01, Windows PC)

For a size choice per video model (Small ~0.4 MP or Large, the model's trained ~0.9 MP: [ADR 0027](../adr/0027-a-clip-size-per-video-model.md)), the longest clip each makes at Large on the 12 GB card. ComfyUI 0.43.2 with Kitchen attention, through the app's generator at size Large, an Idle Loop of the tavern Roleplay's Frame used in the Kitchen trial below (1216×832), with that model's Idle Loop prompt from it, without speech, ~2.5 GB of RAM free before each run. 10 s first, then 8 s if it failed.

| Model at Large | Size | Length | Result | Time | Peak VRAM | Least RAM free |
|---|---|---|---|---:|---:|---:|
| Wan 2.2 | 720p's pixels | 10 s | out of GPU memory in the second (low-noise) sampler: 14.75 GiB allocated, 3.85 more asked for | 375 s | 11.6 GB | 0.4 GB |
| Wan 2.2 | 720p's pixels | 8 s | out of GPU memory in the second sampler: 11.90 GiB allocated, 3.10 more asked for | 896 s | 11.7 GB | 0.7 GB |
| MiniMax H3 | 1152×768 | 10 s (243 frames) | made | 547 s | 11.3 GB | 0.4 GB |

- **Wan 2.2 at Large stops at 5 s**, which was made before (449 s, 9.5 GB, without Kitchen attention, "Wan 2.2 and MiniMax H3 against LTX 2.5" below); 6 s is untried. Its clip itself needs memory that can't be streamed from disk as the weights are, and at 720p's pixels 8 s is already too much. At Small it makes 10 s (351 s, 9.6 GB, below), though its colour drifts past 5 s.
- **H3 at Large makes 10 s**: the same scene throughout, its ends against the picture 0.670 and 0.678 SSIM and its seam 0.937, as at Small. RAM was the tighter: 0.4 GB free at the least.
- **LTX 2.5 at Large made 10 s before** (252 s, 10.7 GB, below), and the Clip section offers no more than 10 s, so it wasn't run again.
- So the lengths offered: up to 10 s for each model at each size, except Wan 2.2 at Large, up to 5 s.

## Comfy Kitchen int8 attention on the video models (2026-11-01, Windows PC)

Comfy Kitchen's int8 attention (`ModelAttentionBackend`) takes 8–29% off sampling on every ComfyUI Image Model and edit (research/image-models.md, "Comfy Kitchen attention on every ComfyUI Image Model"), and ComfyUI's own FastVideo H3 templates set it, so it was tried on the three video models: 12–19% off a whole clip on LTX 2.5, 24–40% on Wan 2.2 and MiniMax H3, with the same clips, small things moved. Every video workflow now sets it.

ComfyUI 0.43.2 (comfy-kitchen 0.2.40), RTX 4070, each clip's workflow as the app sends it (`makeClip` in `server/video/comfyui/comfyui.ts`) with the node added after each UNet loader (both of Wan's models, high- and low-noise), Ollama unloaded, ~1.6 GB of RAM free on the desktop before the runs. Two sets:

- **A Session's clips, remade**: one Frame of a tavern Roleplay (a Qwen-Image 2.1 Turbo picture, 1216×832) with all four kinds of clip made through the app by each model with PyTorch's attention, each remade with Kitchen's from the clip's own prompt, seed, length and pictures. For each model a PyTorch remake of Lead In gave the stored clip frame for frame, so the clips stored earlier the same day, and their times, serve as PyTorch's. LTX's Idle Loop and Into Next dated from 2026-10-29, before the video generator changed, so they were remade with PyTorch too. LTX at 1152×800, Wan 2.2 at 768×528, H3 at 768×512.
- **An A/B on LTX 2.5**: an Idle Loop of the Qwen-Image 2.1 tavern picture from the Image Model trial (832×1216, so 800×1152, 121 frames), a hand-written prompt (small movements, the camera still, rain and creaking for sound, no one speaks), seed 7, 5 s, twice with each attention, alternating.

| Model | Clip | Length | From cold, Kitchen | From cold, PyTorch | Saved | Sampling, Kitchen / PyTorch | Whole clip, Kitchen ~ PyTorch (SSIM) |
|---|---|---|---:|---:|---:|---:|---:|
| LTX 2.5 | Lead In | 5 s | 118.9 s | 135.1 s (145.2 s stored) | 12% | 47.4 / 61.8 s | 0.98 |
| LTX 2.5 | Play Out, with speech | 5 s | 116.4 s | 136.9 s stored | 15% | 45.8 s / – | 0.93 |
| LTX 2.5 | Idle Loop | 5 s | 117.6 s | 137.2 s | 14% | 46.9 / 64.4 s | 0.99 |
| LTX 2.5 | Into Next | 8 s | 170.3 s | 209.0 s (216.2 s stored) | 19% | 76.8 / 109.4 s | 0.98 |
| LTX 2.5 | A/B Idle Loop, 800×1152 | 5 s | 122.5–132.7 s | 139.8–140.8 s | 5–13% | 49.0–61.8 / 65.1–69.3 s | 0.97 |
| Wan 2.2 | Lead In | 5 s | 89.8 s | 129.3 s (133.9 s stored) | 31% | 48.6 / 77.8 s | 0.92 |
| Wan 2.2 | Play Out | 5 s | 89.4 s | 132.8 s stored | 33% | 48.8 s / – | 0.92 |
| Wan 2.2 | Idle Loop | 5 s | 89.6 s | 129.7 s stored | 31% | 48.3 s / – | 0.97 |
| Wan 2.2 | Into Next | 8 s | 153.2 s | 254.1 s stored | 40% | 86.2 s / – | 0.86 |
| MiniMax H3 | Lead In | 5 s | 96.6 s | 126.6 s (135.6 s stored) | 24% | 56.4 / 82.7 s | 0.97 |
| MiniMax H3 | Play Out, with speech | 5 s | 97.6 s | 135.2 s stored | 28% | 57.8 s / – | 0.97 |
| MiniMax H3 | Idle Loop | 5 s | 103.0 s | 139.0 s stored | 26% | 61.4 s / – | 0.99 |
| MiniMax H3 | Into Next | 8 s | 148.0 s | 232.1 s stored | 36% | 96.1 s / – | 0.96 |

- **12–19% off a whole clip on LTX 2.5, 24–40% on Wan 2.2 and H3**, the most on the 8 s clips, more than for the Image Models, as a clip's attention covers all its frames at once. Against stored times the saving includes some run-to-run spread (the PyTorch remakes came 4–10 s under the stored times), so the Lead In pairs, made back to back, are the surest: 12% on LTX, 31% on Wan, 24% on H3. "Sampling" runs from the first step's progress to the last, which on LTX includes the tiled decode's progress too; it varied more than the totals (49.0 and 61.8 s for two identical LTX clips), likely as weights stream from the SSD with this little RAM, so the totals are the steadier measure.
- **The clips repeat exactly**: each attention gave the same frames and sound every time (the MP4 files differ only in their container), so the differences below are the attention's.
- **The same clips, with small things moved**: the same movement and story in each kind (frames at a quarter, half and three quarters looked at for Play Out and Into Next, middles for the A/B), with a figure's stance, a hand or the small objects on a table a little different. H3 held closest (0.96–0.99; Into Next looked the same but for a turn of a head), then LTX (0.93–0.99, lowest for Play Out, which moves the most); Wan 2.2 moved most (0.86–0.97): in Into Next the camera's path and timing differ a little (a man further to the side a quarter of the way in) and a face's expression changes, with the same people, cut and end, while its Lead In looked nearly the same. None looked worse.
- **The ends land as well**, within 0.02 SSIM of PyTorch's either way. LTX's and H3's within 0.004 (LTX: Lead In's last 0.730 for both, Play Out's first 0.726 for both, Idle Loop's 0.714 and 0.712 against 0.715 and 0.711 with its seam 0.929 for both, Into Next's first 0.729 against 0.731 and last against the next picture 0.683 against 0.682, the A/B's ends 0.638 and 0.635 against 0.636 and 0.634 with its seam 0.894 for both; H3: Idle Loop's seam 0.948 for both). Wan's spread a little more: its Lead In last 0.814 against 0.829 and Into Next's last against the next picture 0.722 against 0.733 a little lower with Kitchen, its Play Out first 0.867 against 0.856, Idle Loop 0.869 and 0.851 against 0.858 and 0.854, and Into Next's first 0.795 against 0.777 a little higher; Idle Loop's seam 0.889 against 0.891.
- **Sound** as loud either way: LTX's Play Out (with speech) mean −21.7 against −22.3 dB, H3's Lead In −23.7 against −23.6 dB and Play Out (with speech) −19.9 against −19.5 dB; not listened to. Wan makes none.
- **One failure, not from the attention**: H3's Kitchen Idle Loop failed once in `MiniMaxH3ImageToVideo`, which encodes the pictures before sampling, with "HostBuffer.read_file_slice failed" (ComfyUI reading part of a weights file as it streams it); retried after freeing ComfyUI, it ran. That node isn't patched; H3 is the heaviest on RAM of the three (14.2–14.7 GB of 15.9, below). Seen once.
- **Peak VRAM** either way: 11.2–11.7 GB for LTX, 10.5–10.6 GB for Wan, 11.2–11.4 GB for H3.

All three workflows now set it, and a Lead In of each made after that by the app's `makeClip` gave the Kitchen remake's frames exactly.

Not checked: 10 s clips, other sizes, pictures and seeds, and the Mac (where LTX and Wan are untried anyway, and H3 doesn't fit).

## Wan 2.2 and MiniMax H3 against LTX 2.5, by length and size (2026-10-31, the Windows PC and the Mac)

LTX 2.5 as the app makes it (above), and the two new ones, both from ComfyUI's own templates, each with its fast LoRA: Wan 2.2 14B image-to-video (fp8, the high- and low-noise models with the lightx2v 4-step LoRAs, 2 + 2 steps, CFG 1, shift 5, 16 fps, no sound) and MiniMax H3 (the pruned int8 fl2va transformer, the nvfp4 Qwen3-VL 32B text encoder, the 8-step turbo LoRA, res_multistep, 24 fps, its own stereo sound). ComfyUI 0.43.2 on both machines. Every clip an Idle Loop (the picture at both ends) of the tavern replay's first picture (1216×832, Boogu Image Turbo), seed 7, one hand-written prompt (small movement, the camera still, rain and the hearth for sound, no one speaks), made by the app's generator (`comfyuiVideoGenerator`) from a scratch script, not through a Session. Memory polled every 3 s: on the PC from ComfyUI's `/system_stats` (VRAM of 11.99 GB, RAM of 15.9 GB), on the Mac from `vm_stat` and `vm.swapusage`. SSIM (ffmpeg, 1 is identical) of the first and last frames against the picture scaled to the clip, and of the last against the first (the loop's seam).

| Model, length, size | Frames | Time | Peak VRAM | Peak RAM | First ~ picture | Last ~ picture | Seam |
|---|---|---|---|---|---|---|---|
| Wan 2.2, 5 s, 768×528 (640²'s pixels) | 81 | 132 s | 8.0 GB | 14.5 GB | 0.87 | 0.85 | 0.92 |
| Wan 2.2, 5 s, 1152×784 (720p's pixels) | 81 | 449 s | 9.5 GB | 14.4 GB | 0.91 | 0.89 | 0.94 |
| Wan 2.2, 10 s, 768×528 | 161 | 351 s | 9.6 GB | 14.5 GB | 0.76 | 0.83 | 0.74 |
| H3, 5 s, 768×512 (0.4 MP) | 124 | 143 s | 10.9 GB | 14.2 GB | 0.72 | 0.72 | 0.96 |
| H3, 5 s, 1152×768 (768p, its trained size) | 124 | 388 s | 11.4 GB | 14.7 GB | 0.71 | 0.72 | 0.96 |
| H3, 10 s, 768×512 | 243 | 299 s | 11.2 GB | 14.1 GB | 0.72 | 0.72 | 0.95 |
| LTX 2.5, 5 s, 1152×800 (its own ~900k pixels) | 121 | 140 s | 11.2 GB | 14.2 GB | 0.76 | 0.76 | 0.94 |
| LTX 2.5, 5 s, 768×512 (0.4 MP) | 121 | 78 s | 11.6 GB | 14.2 GB | 0.74 | 0.73 | 0.92 |
| LTX 2.5, 10 s, 1152×800 | 241 | 252 s | 10.7 GB | 14.0 GB | 0.76 | 0.76 | 0.95 |

- **The fast LoRAs are what make these usable**: the owner's run of Wan's 20-step template (no LoRA, CFG 4) took 984 s for 5 s at 640×640 on the PC; the 4-step one 132 s. Wan's sampling was ~25 s a step at 768×528, H3's ~15 s a step at 768×512; the rest is loading the models (each run loaded them afresh, as the app frees ComfyUI after every job) and decoding.
- **LTX 2.5 is the fastest by far**: at ~900k pixels, 5 s in 140 s against Wan's 449 s and H3's 388 s at about the same size; at 0.4 MP, 78 s against ~140 s for the other two. So for the same time it gives about twice the picture.
- **Size costs more than length, except for LTX.** 2.2× the pixels took 3.4× the time for Wan and 2.7× for H3, but 1.8× for LTX (much of its time is the fixed ~70 s load); twice the length took 2.7× (Wan), 2.1× (H3) and 1.8× (LTX).
- **Memory doesn't limit length or size on the PC**: VRAM 8–11.6 GB and RAM 14.1–14.7 GB at every length and size tried, as ComfyUI streams the weights from the SSD (research/comfyui.md, "Memory and speed"). RAM is the tighter: about 1 GB to spare, so the Text Model and the app's other jobs shouldn't share the PC during a clip (the app already unloads the Text Model on the machine a heavy job runs on, ADR 0013).
- **Wan lands nearest the picture** (0.85–0.91 at 5 s); LTX (0.74–0.76) and H3 (0.71–0.72) come out a little darker and more contrasted throughout, while the pose, the rag, the lamps and the rain hold, so their seams are good (0.92–0.96) but every frame differs from the picture a little. On this busy, dark picture LTX scored lower than the 0.88–0.89 it had on the simpler Z-Image tavern (below), so the scores compare models on one picture, not across pictures. Looked at as frames first, middle and last: all nine show the same barman and come back to the picture; LTX moves most (he lifts the rag and wipes, mid-clip), Wan and H3 barely.
- **Wan drifts past 5 s**: at 10 s (161 frames, beyond the 81 its card shows) the start came out darker and more contrasted than the end and the seam fell to 0.74; the content held. H3 at 10 s held as well as at 5 s (its trained range is 124–362 frames, ~5–15 s, per its template's length tooltip).
- **Sound**: LTX's is very quiet (mean −50 to −52 dB), H3's louder background (mean −37 dB, peaks −18 dB) with the prompt asking for no speech; H3 takes no negative prompt (BasicGuider), so its speech is up to the prompt. Wan makes none: the app hides With speech for it.
- **H3 doesn't run on the 48 GB Mac**: the text encoder (15 GB) stayed loaded while the transformer (20 GB) loaded beside it, every quantized format emulated on MPS, and swap reached 29 GB (ComfyUI's process 84 GB) before the first step; with `--disable-smart-memory --cache-none --fast-disk` on a second ComfyUI, a watchdog stopped it at +4.8 GB of swap as the transformer loaded. Why, and the one way left (two workflows), in research/comfyui.md. Wan wasn't tried on the Mac (its files aren't there); LTX on the Mac is still untried.
- **Which for whom**, on these machines: on the PC, LTX 2.5 stays the default: fastest at every size and length, the most movement, its own sound and speech when wanted, and 10 s held as well as 5 s. Wan 2.2 at 640²'s pixels, up to 5 s, for the clip nearest the picture, silent, at about the same time as LTX at twice the pixels. H3 offers nothing LTX doesn't, more slowly. Larger sizes cost Wan and H3 ~3× the time. On the Mac, none of the three is shown working yet.

## Play out and Into Next, told the story differently (2026-10-29, Mac)

The owner found a Play out's prompt read like an Into Next's and the other way round. The call log showed each was told its own kind; what they were told around it was the cause: a Play out got the next Frame's story as "What happens next, after the picture", and an Into Next got its own Frame's story as "What happens in this part of the story". Tried on the tavern replay (`server/replay/replays/tavern-arrival.yaml`, seed 7, its Image Prompts written by the Art Agent, nothing rendered), Frames 1 to 4, 5 s, no speech, with the Mac's Text Model (Gemma 4 26B heretic, NVFP4, on Ollama, Thinking off), from one copy of the Session so both versions read the same Image Prompts. One prompt per Frame and kind, each version; 2–3 s a prompt.

- **Before, a Play out acted out the next Frame** on 3 of 4: on Frame 2 (shaking off the rain) it took the stool and paid, Frame 3's action; on Frame 4 it served the soup, Frame 5's. That is the way to the next picture, Into Next's job.
- **Before, an Into Next replayed its own Frame first** on 2 of 4 (the polishing on Frame 1, the coin weighed on Frame 3), then moved on, which read like a Play out; on Frame 4 it never reached the next Frame's main action.
- **Changed** (the owner: a Play out "should decide for itself what happens next"): a Play out is no longer told the next Frame at all, only its own story as already happened, and decides what follows (`play-out.md`; `clip-after.md` and `clip-after-none.md` went); an Into Next is told its own story as already happened too (`clip-story-done.md`); and the system message's "no one and nothing it doesn't have" became "the people, the place and the things you're told of", so deciding what happens isn't ruled out.
- **After**: no Play out used the next Frame's action; each carried the moment on with something of its own choosing (a breath, the cloak dripping, a hand going to the pot), quiet ones rather than anything that moves the story. Every Into Next started where the picture is and reached the next Frame's action, with a camera move where the framing changed.
- **Names crept in**: the new Into Next named the people (Kael, Elara) on 3 of 4, the old on 1 of 4, though the system message says the video model doesn't know names: the story it's told as already happened names them. Whether LTX minds wasn't tried (open-threads.md).
- **The Art Agent numbered from 1** at the same time (its story and clothing lists, and "Picture Frame N", as the screens number Frames): the five Frames pictured again showed the same people, each at its own Frame's moment, worded a little differently (a new seed, as the request changed).

## Into Next on a Chain, whose pictures agree (2026-10-29, Windows PC)

The tavern as a Chain (`server/replay/replays/tavern-chain.yaml`, seed 7, Qwen-Image 2.1 Turbo on ComfyUI), whose Frames change the Image Prompt only as far as each Action asks: Frames 1 to 3 are the same room (the bar and its lamp, the window, the stairs), the people in the same places, Frame 2 a little closer. Into Next from Frame 1 (she shuts the door) to Frame 2 (she sets a coin on the bar), its prompt by the Text Model with the camera-move direction, 5 s, no dialogue: no cut (biggest frame-to-frame scene score 0.015, against 0.142–0.173 for the Roleplay's tries); she shuts the door, crosses to the bar and puts the coin down in front of Kael, in the same room throughout, and it ends on Frame 2. Midway the camera swings with her toward the window and Kael is out of frame for a moment. So Into Next is for pictures that agree, as a Chain's do; a Roleplay's, each pictured afresh by the Art Agent, often don't.

## One clip of each kind from those prompts (2026-10-29, Windows PC)

The four prompts below, made into 5 s clips through the app (guides at 1.0, 1152×800 from a 1216×832 picture by Qwen-Image 2.1 Turbo), ~140 s each. Every clip landed on the right picture at the right end (SSIM ~0.71 against its own picture, 0.37–0.50 against the other, both scaled to the picture's size). Looked at as frames 0, 40, 80 and 120:

- **Lead In** works: she shakes out her cloak in the open doorway, steps in, and ends on the picture. The video model added a second figure outside the door that the story doesn't have.
- **Play out** goes wrong: from the picture she turns and walks back out of the door. Its prompt retold the Frame's own action (closing the door behind her), which comes before the picture, so the clip played it from the wrong place. A Play out needs what comes after: the next Frame's story, or what follows from this one, not this one's.
  - *Fixed the same day:* a Play out is now told the Frame's story as what has already happened (the picture shows its end), and given what happens next: the next Frame's story, or on the newest Frame, only the small movement that follows. Its new prompt went forward from the picture (she walks on to the bar, a coin, his answer with the next Frame's line), and so did the clip: she walks on into the room, a coin is on the table, he speaks. The camera moved, though asked to stay still, and the room beyond the frame was made up (with no picture at the end to hold it).
- **Idle Loop** works: small movement, back to the picture, the frames nearly the same.
- **Into Next** cut: she heads for the door, then the clip jumps to Frame 2, whose picture is another room, as on the bench above. Into Next stays for pictures that agree.
  - *Why, and two fixes tried the same day:* Frame 2's picture is another shot (a medium wide of the bar and hearth, against a medium shot of the table and door), the system message kept the camera still, and the prompt put "the bar in the background", where Frame 1 has only the door; so LTX walked her to the door and cut (biggest frame-to-frame scene score, ffmpeg's `scene`: 0.173 at 3.75 s). Two directions for Into Next, each written up by the Text Model and made into a 5 s clip, with the camera allowed to move when the kind of clip calls for it:
    - *A, shared ground*: join the pictures by what they share (the people, where each is, what's in front of them; a table in one and a counter in the other the same surface), small movement in place, the room changing around them. Continuous (0.011): the bar's shelves grow in behind them and the table becomes the counter, a morph more than a move.
    - *B, camera move*: compare the two framings and describe the move between them; what the first picture doesn't show is where the camera turns. Continuous (0.008): the camera pulls back and pans right after her, finds Kael in a booth and her at the bar, and reads as one shot through the room.
    - For comparison, Lead In's biggest jump was 0.025 and Idle Loop's 0.005.
    - The owner found both wanting: the two pictures are meant as one moment at the same counter (she steps up and puts a coin down), so neither a walk through the room nor a morph is right. *C, same shot*: the two pictures are one shot a moment apart, anything different the same thing seen again, no one travels, the camera still. The Text Model wrote just that (one step, the coin, he leans back), but the clip cut at 2.1 s (0.142). A prompt written by hand to the same effect cut too, at 1.9 s (0.135): with the camera held and everyone in place, LTX keeps the first room as long as it can and then cuts to the second. The limit is the two pictures, not the prompt.
    - *D, morph*: no one travels, the camera still, and the place transforms around them from the first picture into the second, said in so many words. At 5 s it cut (0.152 at 3.75 s); at 8 s it was continuous (0.007) and the room did morph, the table into the bar, but the people moved with it: Kael turned away, dropped out of view and came back. A morph needs time, and doesn't hold people still.
    - So Into Next can join two pictures only by a move (B), a morph (A, or D given 8 s), or a cut. A single moment at the same counter needs two pictures that agree, such as the next Frame's picture made as an edit of this one.

## Clip prompts by the Text Model (2026-10-29, Windows PC)

The first version of the prompts (`server/prompts/video/clip*.md` and the kinds' own), with the PC's Text Model (Gemma 4 12B heretic, Q4_K_M, on Ollama, Thinking off), on Frame 1 of a replay of the tavern (`server/replay/replays/tavern-arrival.yaml`): one prompt of each kind, 5 s, Play out with speech, the others without. Read, not yet made into clips.

- All four kept to one paragraph in the present tense, named no one (people are described by clothes and place, as told), kept the camera still or said so, and ended on a "Sound:" line.
- **Idle Loop** kept to small movement (a blink, breathing, a flicker) and brought no one out of place.
- **Into Next** told the next Frame's action (walking to the bar, a coin on the counter), so it used the next picture and story.
- **Play out with speech** quoted the Frame's lines exactly, with who speaks and how. Open: a Play out should go on from the picture, while these lines may already be in the picture's moment; a Frame's own dialogue may suit a Lead In better, and a Play out the next Frame's.
- **Lead In** told the Frame's own action as the lead-up, which is the intent; whether it lands on the picture depends on where in that action the picture was drawn.
- A fault found by the tests, not the model: stripping an introduction ("Here is the prompt:") ran to the line's last colon, so "Sound:" cut the prompt short; it now stops at the first colon (Suggest had the same, fixed too).

## LTX 2.5 on ComfyUI, each kind of clip (2026-10-29, Windows PC)

The RTX 4070 (12 GB), ComfyUI 0.43.1, the files from ComfyUI's LTX 2.5 template: the 22B distilled transformer and the Gemma 4 12B text encoder (both `int8-convrot`), the video and audio VAEs (bf16). One workflow for every kind of clip, built from the template's first–last-frame graph (one pass, 8 steps, CFG 1, no upscale): an `LTXVAddGuide` at frame 0, at frame −1, or both, each at the template's strength 0.7; no prompt enhancer. 1280×704 at 24 fps, seed 7. The two pictures are the tavern scenario's, rendered with Z-Image Turbo at 1280×704 (seed 7, ~12 s each): Kael alone behind the bar, then the traveller arrived.

| Clip | Frames | Time | Peak VRAM |
|---|---|---|---|
| Idle (Kael at both ends), 4 s | 97 | 134 s | 11.5 GB |
| Lead in (arrived at the end), 5 s, with a line of dialogue | 121 | 149 s | 11.7 GB |
| Lead in, 5 s, no dialogue | 121 | 141 s | 11.5 GB |
| Play out (arrived at the start), 5 s | 121 | 135 s | 11.8 GB |
| Into next (Kael → arrived), 5 s | 121 | 138 s | 11.5 GB |
| Into next, 8 s | 193 | 208 s | 11.7 GB |
| Play out, 10 s | 241 | 260 s | 11.8 GB |

- **Time** is about 70 s fixed (loading the models) plus ~19 s per second of clip, so a longer clip costs little more than a short one; each run loaded the models afresh. VRAM sits at the card's limit for every length (ComfyUI offloads what doesn't fit), so length is limited by time and drift, not memory, at least up to 10 s. RAM wasn't measured.
- **A picture at the last frame only works**: Lead in rebuilt the room from its end picture and began with the traveller outside the door's window, Kael's head down. So the four kinds of clip are one workflow, with the guides switched.
- **The ends land near the pictures, not on them**: at strength 0.7 the first and last frames keep the room, the people and the light, but poses shift (in Idle, Kael's eyes went from the viewer to the letter). An Idle loop may jump at the seam; a higher strength at both ends is the next thing to try.
- **The pictures disagree with each other, as the owner predicted**: asked for the traveller "just inside the door", Z-Image put her at the bar, and the room changed between the two pictures (the window, the stairs, the bar). Into next still lands on both ends; how it gets from one room to the other is for watching.
- **10 s Play out held the faces and the room** but the prompt drifted: Kael drank the wine too, which nothing asked for.
- **Judged by the owner** (same day): the clip without dialogue has no voices (the negative prompt adds speech, talking, dialogue, voices). Into next between the two disagreeing pictures doesn't move from one to the other: at 5 s it cuts in the middle, at 8 s it dissolves. So Into next helps only when the pictures agree.
- Not tried: the template's two-pass image-to-video (half size, then the x2 upscaler), the prompt enhancer, lower resolutions, and the Mac.

## How hard to hold the ends (2026-10-29, Windows PC)

The Idle clip above again (Kael at both ends, 4 s, the same seed and prompt) with the guides at 0.85 and 1.0, scored with ffmpeg's SSIM (1 is identical): each end against the picture, the last frame against the first (the loop's seam), and the middle frame (48) against the first, for how much it moves.

| Strength | Time | First ~ picture | Last ~ picture | Seam (last ~ first) | Middle ~ first |
|---|---|---|---|---|---|
| 0.7 (the template's) | 134 s | 0.83 | 0.82 | 0.956 | 0.87 |
| 0.85 | 128 s | 0.88 | 0.86 | 0.962 | 0.86 |
| 1.0 | 118 s | 0.89 | 0.88 | 0.966 | 0.93 |

- Holding harder brings the ends closer to the picture and closes the seam a little, and the clip still moves at 1.0 (Kael looks down at the letter mid-clip, as at 0.7), but less.
- Even at 1.0 the ends aren't the picture (0.89): some of it is the guide's own compression (`LTXVPreprocess`, 18) and the VAE's round trip. So a clip never joins its still, or the next clip, exactly: clips joined one after another won't match exactly at the cuts.
- For comparison, the other clips' ends at 0.7: Play out's first frame 0.79 against its picture, Lead in's last 0.73, Into next's 0.81 and 0.75.
