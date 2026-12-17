/**
 * Act 3's features after Compare, each a beat of its own, in full with its lead-up (`featureBeat`,
 * the owner, 2026-12-09), in the plan's order (stage 7): a Chain, the Camera menu and what it makes,
 * Compare across eleven models and the style scores, the Session manager and an export, Settings,
 * light and dark, play anyone, the music. Each plays its take at its pace, but for waits and slow
 * scrolls, sped up: act 3 is trimmed later by speeding more of a beat up (its pieces). All in light
 * (the owner, 2026-12-17: it represents the app better); the dark takes of 2026-12-11 and 12 are gone.
 */
import { clipMake, clipsGrid } from './Clips.tsx'
import { featureBeat } from './Feature.tsx'

/** A take played whole: its length (its `.json`), less a moment at its end. */
const whole = (id: string, take: string, seconds: number) => featureBeat({ id, take }, seconds - 0.2)

export const chain = whole('Act3-Chain', 'feature-chain', 31.537)
/**
 * The Camera menu, From behind, Send, and the edit made (FLUX.3 Klein Edit, ~95 s on the Mac, at
 * 40×: played from a file of its own, made by `capture/speedup.ts`), then Compare edits, zoomed in on
 * the old man, his head and the towel, where the versions differ, every version following (a pinch,
 * taken slowly, half a step a screenshot, 105.8–117.7 s, at 6×).
 */
export const camera = featureBeat({
  id: 'Act3-Camera',
  take: 'feature-camera',
  pieces: [
    { from: 0, to: 8.8 },
    { from: 8.8, to: 101.2, rate: 40 },
    { from: 101.2, to: 105.8 },
    { from: 105.8, to: 117.7, rate: 6 },
    { from: 117.7, to: 120.5 },
  ],
}, 0)
/**
 * Compare's eleven models panned across and the scores scrolled: taken slowly, a few pixels a
 * screenshot, and sped up here, as a quick scroll at ~10 screenshots a second jumped (the owner,
 * 2026-12-09: janky). The pan (4.8–68.2 s) at 12.7×, the scroll (72.3–96.4 s) at 7×.
 */
export const models = featureBeat({
  id: 'Act3-Models',
  take: 'feature-compare',
  pieces: [
    { from: 0, to: 4.8 },
    { from: 4.8, to: 68.2, rate: 12.7 },
    { from: 68.2, to: 72.3 },
    { from: 72.3, to: 96.4, rate: 7 },
    { from: 96.4, to: 97.5 },
  ],
}, 0)
/** The Session manager, the tavern with its clips, What to keep's parts opened, Export ticked. Out of act 3
 * (the owner, 2026-12-10: a still for the README instead), kept for that. */
export const sessions = whole('Act3-Sessions', 'feature-sessions', 18.535)
/** Settings, out of act 3 (the owner, 2026-12-10: to trim it; a still for the README instead), kept for that. */
export const settings = whole('Act3-Settings', 'feature-settings', 14.809)
export const playRed = whole('Act3-PlayRed', 'feature-play-red', 7.77)
export const playFenris = whole('Act3-PlayFenris', 'feature-play-fenris', 7.994)
export const playGuest = whole('Act3-PlayGuest', 'feature-play-guest', 7.84)
export const playDuchess = whole('Act3-PlayDuchess', 'feature-play-duchess', 8.097)
/**
 * A Storyboard's grid filling in: from Home into the Kestrel, Render all, All Frames, its eight
 * renders (Krea 2 on the PC, ~143 s) at 30×, from a file of its own.
 */
export const storyboard = featureBeat({
  id: 'Act3-Storyboard',
  take: 'feature-storyboard',
  pieces: [{ from: 0, to: 8.7 }, { from: 8.7, to: 151.7, rate: 30 }, { from: 151.7, to: 154.5 }],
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
  take: 'feature-sheets',
  pieces: [
    { from: 0, to: 9.6 },
    { from: 9.6, to: 31.4, rate: 4 },
    { from: 31.4, to: 36.1 },
    { from: 36.1, to: 246.4, rate: 40 },
    { from: 246.4, to: 248.4 },
    { from: 248.4, to: 274, rate: 10 },
    { from: 274, to: 275 },
  ],
}, 0)
/**
 * The tavern brought into the present (`capture/beats/modern.ts`): Frame 3 picked, then four masked
 * edits by Qwen-Image 2.1 Edit on the PC, each painted, told and sent, its wait (~25 s) at 12×;
 * then Compare edits, the three edit models' modern taverns beside the original.
 */
export const modern = featureBeat({
  id: 'Act3-Modern',
  take: 'modern',
  pieces: [
    { from: 0, to: 9.8 },
    { from: 9.8, to: 34.6, rate: 12 },
    { from: 34.6, to: 52.6 },
    { from: 52.6, to: 77.4, rate: 12 },
    { from: 77.4, to: 91.6 },
    { from: 91.6, to: 115.5, rate: 12 },
    { from: 115.5, to: 133 },
    { from: 133, to: 156.8, rate: 12 },
    { from: 156.8, to: 158.5 },
  ],
}, 0)
export const modernCompare = featureBeat({ id: 'Act3-ModernCompare', take: 'modern-compare' }, 6.423 - 0.2)
/**
 * An Upscale: from Home into the Kestrel, Frame 5, Upscale (SeedVR2 on the PC, ~12 s) at 8×; the
 * picture opened and pinched in on Ruth's eyes, dragged to her mouth, Upscaled off and on, pinched
 * in after each: the pinches (~13 s each, taken slowly) at 6×, the drag at 2×.
 */
export const upscale = featureBeat({
  id: 'Act3-Upscale',
  take: 'feature-upscale',
  pieces: [
    { from: 0, to: 8.5 },
    { from: 8.5, to: 20.6, rate: 8 },
    { from: 20.6, to: 24 },
    { from: 24, to: 36.8, rate: 6 },
    { from: 36.8, to: 38.3 },
    { from: 38.3, to: 41.9, rate: 2 },
    { from: 41.9, to: 44.6 },
    { from: 44.6, to: 57.5, rate: 6 },
    { from: 57.5, to: 60.9 },
    { from: 60.9, to: 73.8, rate: 6 },
    { from: 73.8, to: 76.6 },
  ],
}, 0)
/**
 * SHARP (`capture/beats/sharp.ts`, the Mac): a Frame picked, Make a scene from the picture's 3D menu
 * (~14 s) at 8×, the scene opened and turned by hand, ±25° and back (~21 s, taken slowly) at 4×. The
 * sea cave (Frame 9) and the tunnel (Frame 8), for the cut to choose.
 */
export const sharpCave = featureBeat({
  id: 'Act3-SharpCave',
  take: 'sharp-cave',
  pieces: [
    { from: 0, to: 5.4 },
    { from: 5.4, to: 17.5, rate: 8 },
    { from: 17.5, to: 23.1 },
    { from: 23.1, to: 44.6, rate: 4 },
    { from: 44.6, to: 46.5 },
  ],
}, 0)
export const sharpTunnel = featureBeat({
  id: 'Act3-SharpTunnel',
  take: 'sharp-tunnel',
  pieces: [
    { from: 0, to: 5.4 },
    { from: 5.4, to: 18.5, rate: 8 },
    { from: 18.5, to: 24 },
    { from: 24, to: 45.4, rate: 4 },
    { from: 45.4, to: 47.4 },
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
