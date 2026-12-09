/**
 * Act 3's features after Compare, each a beat of its own, in full with its lead-up (`featureBeat`,
 * the owner, 2026-12-09), in the plan's order (stage 7): a Chain, the Camera menu and what it makes,
 * Compare across eleven models and the style scores, the Session manager and an export, Settings,
 * light and dark, play anyone, the music. Each plays its take at its pace, but for waits and slow
 * scrolls, sped up: act 3 is trimmed later by speeding more of a beat up (its pieces).
 */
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
/** The Session manager, the tavern with its clips, What to keep's parts opened, Export ticked. */
export const sessions = whole('Act3-Sessions', 'feature-sessions', 18.535)
export const settings = whole('Act3-Settings', 'feature-settings', 14.809)
/** Light and dark on each kind of screen (the owner, 2026-12-09), for some to be cut in the edit. */
export const theme = whole('Act3-Theme', 'feature-theme', 5.508)
export const themeChain = whole('Act3-ThemeChain', 'feature-theme-chain', 5.508)
export const themeRoleplay = whole('Act3-ThemeRoleplay', 'feature-theme-roleplay', 5.52)
export const themeStoryboard = whole('Act3-ThemeStoryboard', 'feature-theme-storyboard', 5.462)
export const themeSettings = whole('Act3-ThemeSettings', 'feature-theme-settings', 5.48)
export const themeSessions = whole('Act3-ThemeSessions', 'feature-theme-sessions', 5.469)
export const playRed = whole('Act3-PlayRed', 'feature-play-red', 7.77)
export const playFenris = whole('Act3-PlayFenris', 'feature-play-fenris', 7.994)
export const playGuest = whole('Act3-PlayGuest', 'feature-play-guest', 7.84)
export const playDuchess = whole('Act3-PlayDuchess', 'feature-play-duchess', 8.097)
/** The Music on, its Cues pressed, each heard as the app plays it, crossfaded. */
export const music = featureBeat({ id: 'Act3-Music', take: 'feature-music', music: true }, 26.95 - 0.2)

export const FEATURES = [
  chain, camera, models, sessions, settings,
  theme, themeChain, themeRoleplay, themeStoryboard, themeSettings, themeSessions,
  playRed, playFenris, playGuest, playDuchess, music,
]
