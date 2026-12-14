/**
 * Act 3's features after Compare, each a beat of its own, in full with its lead-up (`featureBeat`,
 * the owner, 2026-12-09), in the plan's order (stage 7): a Chain, the Camera menu and what it makes,
 * Compare across eleven models and the style scores, the Session manager and an export, Settings,
 * light and dark, play anyone, the music. Each plays its take at its pace, but for waits and slow
 * scrolls, sped up: act 3 is trimmed later by speeding more of a beat up (its pieces).
 */
import { clipMake, clipsGrid } from './Clips.tsx'
import { featureBeat } from './Feature.tsx'

/** A take played whole: its length (its `.json`), less a moment at its end. */
const whole = (id: string, take: string, seconds: number) => featureBeat({ id, take }, seconds - 0.2)

export const chain = whole('Act3-Chain', 'feature-chain-dark', 31.525)
/**
 * The Camera menu, From behind, Send, and the edit made (FLUX.3 Klein Edit, ~95 s on the Mac, at
 * 40×: played from a file of its own, made by `capture/speedup.ts`), then Compare edits, zoomed in on
 * the old man, his head and the towel, where the versions differ, every version following (a pinch,
 * taken slowly, half a step a screenshot, 105.8–117.7 s, at 6×).
 */
export const camera = featureBeat({
  id: 'Act3-Camera',
  // Taken again (2026-12-12), opening on the Original, the pointer marked on the old man's head
  // through the zoom. The owner's cuts: the first second gone, From behind to Send at 2×, the edit
  // (8.3–107.3 s) at 99×, a second (from a file of its own); the zoom 111.0–122.8 s at 6×.
  take: 'feature-camera-dark',
  pieces: [
    { from: 1.0, to: 5.1 },
    { from: 5.1, to: 7.5, rate: 2 },
    { from: 7.5, to: 8.3 },
    { from: 8.3, to: 107.3, rate: 99 },
    { from: 107.3, to: 111.0 },
    { from: 111.0, to: 122.8, rate: 6 },
    { from: 122.8, to: 125.6 },
  ],
}, 0)
/**
 * Compare's eleven models panned across and the scores scrolled: taken slowly, a few pixels a
 * screenshot, and sped up here, as a quick scroll at ~10 screenshots a second jumped (the owner,
 * 2026-12-09: janky). In dark (2026-12-11): the pan (4.9–70.6 s) at 13.2×, the scroll (74.8–98.5 s)
 * at 7×, each as long on screen as in the light take.
 */
export const models = featureBeat({
  id: 'Act3-Models',
  take: 'feature-compare-dark',
  pieces: [
    { from: 0, to: 4.9 },
    { from: 4.9, to: 70.6, rate: 13.2 },
    { from: 70.6, to: 74.8 },
    { from: 74.8, to: 98.5, rate: 7 },
    { from: 98.5, to: 99.6 },
  ],
}, 0)
/** The Session manager, the tavern with its clips, What to keep's parts opened, Export ticked. Out of act 3
 * (the owner, 2026-12-10: a still for the README instead), kept for that. */
export const sessions = whole('Act3-Sessions', 'feature-sessions', 18.535)
/** Settings, out of act 3 (the owner, 2026-12-10: to trim it; a still for the README instead), kept for that. */
export const settings = whole('Act3-Settings', 'feature-settings', 14.809)
export const playRed = whole('Act3-PlayRed', 'feature-play-red-dark', 8.003)
export const playFenris = whole('Act3-PlayFenris', 'feature-play-fenris-dark', 8.011)
export const playGuest = whole('Act3-PlayGuest', 'feature-play-guest-dark', 7.911)
export const playDuchess = whole('Act3-PlayDuchess', 'feature-play-duchess-dark', 8.142)
/**
 * A Storyboard's grid filling in: from Home into the Kestrel, Render all, All Frames, its eight
 * renders (Krea 2 on the PC, ~143 s) at 30×, from a file of its own.
 */
export const storyboard = featureBeat({
  id: 'Act3-Storyboard',
  // In dark (2026-12-11), Krea 2 on the Mac's mflux (the PC busy): the eight renders ~761 s
  // (8.7–770.1 s) at 160×, 4.8 s on screen as before.
  take: 'feature-storyboard-dark',
  pieces: [{ from: 0, to: 8.7 }, { from: 8.7, to: 770.1, rate: 160 }, { from: 770.1, to: 772.9 }],
}, 0)
/**
 * The Night Market as a Storyboard into the Camera edit (the owner, 2026-12-12): its eight Frames
 * rendered (Krea 2 on the PC, ~142 s, at 30×, from a file of its own), its last Frame, the rooftop
 * pair, picked in All Frames (`feature-storyboard-night`); then cut on that click to the Camera beat
 * on it (`feature-camera-night`): From behind, Send, the edit (8.3–101.4 s) in a second at 93×, and
 * Compare edits zoomed on Kenji's head, the pointer a magnifier. The pair leads on to the montage's
 * orbit. In light.
 */
export const storyboardNight = featureBeat({
  id: 'Act3-StoryboardNight',
  take: 'feature-storyboard-night',
  // At 1280, as act 3's other takes (2026-12-12); cut just after Frame 8's tile is clicked
  // (156.68 s), before the page shows its Beat's words. Taken again 2026-12-14: the waiting tiles show
  // as much of their Image Prompts as fits, and Home's scroll to the Session is taken slowly (66
  // screenshots, against 5 in a smooth scroll) and played at 8×, about 1 s.
  pieces: [
    // (the owner, 2026-12-14) from a second in, as Home stood still till then; the renders sped up
    // from just after All Frames is pressed (13.42 s), at 38×, 3.7 s against 4.7.
    { from: 1.0, to: 1.43 },
    { from: 1.43, to: 8.9, rate: 8 },
    { from: 8.9, to: 13.5 },
    { from: 13.5, to: 155, rate: 38 },
    { from: 155, to: 156.83 },
  ],
}, 0)
export const cameraNight = featureBeat({
  id: 'Act3-CameraNight',
  take: 'feature-camera-night',
  pieces: [
    { from: 1.0, to: 5.1 },
    { from: 5.1, to: 7.5, rate: 2 },
    { from: 7.5, to: 8.3 },
    { from: 8.3, to: 101.4, rate: 93 },
    { from: 101.4, to: 105.0 },
    { from: 105.0, to: 116.9, rate: 6 },
    { from: 116.9, to: 119.9 },
  ],
}, 0)
/**
 * Looks and Cast: from Home, the tavern's Scenario, Start's menu with Reference sheets on, Start; the
 * wait for the page and the Cast and Look written at 4×, the five sheets (~210 s on the PC) at 40× from
 * a file of their own, and the scroll down the People at 10×, cut with the last sheet, the Nightjar's, in view (274 s).
 */
export const sheets = featureBeat({
  id: 'Act3-Sheets',
  // In dark (2026-12-11), the sheets on the Mac (the PC busy), so new People: the wait and the Cast
  // written (8.1–26.1 s) at 4×, the five sheets (~505 s) at 96×, 5.3 s on screen as before, and the
  // scroll down the People at 10× for as long as before (25.7 s of it).
  take: 'feature-sheets-dark',
  pieces: [
    { from: 0, to: 8.1 },
    { from: 8.1, to: 26.1, rate: 4 },
    { from: 26.1, to: 31.3 },
    { from: 31.3, to: 536.6, rate: 96 },
    { from: 536.6, to: 538.6 },
    { from: 538.6, to: 564.3, rate: 10 },
    { from: 564.3, to: 565.3 },
  ],
}, 0)
/**
 * The tavern brought into the present (`capture/beats/modern.ts`): Frame 3 picked, then four masked
 * edits by Qwen-Image 2.1 Edit on the PC, each painted, told and sent, its wait (~25 s) at 12×;
 * then Compare edits, the three edit models' modern taverns beside the original.
 */
export const modern = featureBeat({
  id: 'Act3-Modern',
  // In dark (2026-12-11), the edits on the Mac's mflux (the PC busy): each ~95 s at 46×, 2.1 s on
  // screen as before.
  take: 'modern-dark',
  pieces: [
    { from: 0, to: 9.7 },
    { from: 9.7, to: 105.1, rate: 46 },
    { from: 105.1, to: 122.6 },
    { from: 122.6, to: 217.9, rate: 46 },
    { from: 217.9, to: 232.1 },
    { from: 232.1, to: 325.3, rate: 46 },
    { from: 325.3, to: 342.7 },
    { from: 342.7, to: 436, rate: 46 },
    { from: 436, to: 437.7 },
  ],
}, 0)
export const modernCompare = featureBeat({ id: 'Act3-ModernCompare', take: 'modern-compare-dark' }, 6.52 - 0.2)
/**
 * An Upscale: from Home into the Kestrel, Frame 5, Upscale (SeedVR2; on the PC ~12 s, at 8×); the
 * picture opened and pinched in on Ruth's eyes, dragged to her mouth, Upscaled off and on, pinched
 * in after each: the pinches (~13 s each, taken slowly) at 6×, the drag at 2×.
 */
export const upscale = featureBeat({
  id: 'Act3-Upscale',
  // In dark (2026-12-11), SeedVR2 on the Mac (the PC busy): the Upscale ~96 s (8.5–104.1 s) at 63×,
  // 1.5 s on screen as before; the rest as the light take, 83.5 s later.
  take: 'feature-upscale-dark',
  pieces: [
    { from: 0, to: 8.5 },
    { from: 8.5, to: 104.1, rate: 63 },
    { from: 104.1, to: 107.5 },
    { from: 107.5, to: 120.2, rate: 6 },
    { from: 120.2, to: 121.7 },
    { from: 121.7, to: 125.3, rate: 2 },
    { from: 125.3, to: 128.0 },
    { from: 128.0, to: 140.7, rate: 6 },
    { from: 140.7, to: 144.0 },
    { from: 144.0, to: 156.9, rate: 6 },
    { from: 156.9, to: 159.7 },
  ],
}, 0)
/**
 * SHARP (`capture/beats/sharp.ts`, the Mac, dark, 2026-12-11): the scene, TripoSplat's figure and LiTo
 * made off camera beforehand (the owner: shorter), so a Frame picked, the 3D menu opened with its
 * three View rows, View SHARP pressed, and the scene turned by hand, ±25° and back (~21 s, taken
 * slowly) at 4×. The sea cave (Frame 9) and the tunnel (Frame 8), for the cut to choose.
 */
export const sharpCave = featureBeat({
  id: 'Act3-SharpCave',
  take: 'sharp-cave-dark',
  pieces: [
    { from: 0.6, to: 8.1 },
    { from: 8.1, to: 29.7, rate: 4 },
    { from: 29.7, to: 31.3 },
  ],
}, 0)
export const sharpTunnel = featureBeat({
  id: 'Act3-SharpTunnel',
  take: 'sharp-tunnel-dark',
  pieces: [
    { from: 0.6, to: 8.1 },
    { from: 8.1, to: 29.4, rate: 4 },
    { from: 29.4, to: 31.0 },
  ],
}, 0)
/**
 * The Music on, its Cues pressed, each heard as the app plays it, crossfaded. The Cues of Frames 4, 5
 * and 9 (the 2nd to 4th) at 2× (the owner, 2026-12-10: skip through them; faster, their 3 s
 * crossfades blur together); Frame 13's, the mellow end, at its own pace to the Score.
 */
export const music = featureBeat({
  id: 'Act3-Music',
  take: 'feature-music',
  music: true,
  pieces: [{ from: 0, to: 8.6 }, { from: 8.6, to: 19.4, rate: 2 }, { from: 19.4, to: 26.75 }],
}, 0)

export const FEATURES = [
  storyboardNight, cameraNight,
  playRed, playFenris, playGuest, playDuchess, sheets, modern, modernCompare, upscale,
  sharpCave, sharpTunnel, clipMake, clipsGrid,
]

/** The Kestrel's Storyboard and the pair's own Camera beat, replaced in act 3 by the Night Market's (2026-12-12)): to compare. */
export const REPLACED = [storyboard, camera]

/** Put aside for the second, extended trailer (the owner, 2026-12-11), not in act 3. */
export const EXTENDED = [chain, models, music]
