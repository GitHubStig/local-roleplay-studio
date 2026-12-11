/** The trailer's frame: 2560×1440 (YouTube's 1440p), as the captures are, at 60 fps as they are. */
export const WIDTH = 2560
export const HEIGHT = 1440
export const FPS = 60

/** The app's page colour in light (sampled from the captures), behind whatever a shot leaves bare. */
export const PAGE = '#f4eedd'
/** And in dark (`--color-charcoal`), as act 3 is from its opening switch on (the owner, 2026-12-11). */
export const PAGE_DARK = '#151312'

/** Seconds to frames, rounded. */
export const frames = (seconds: number) => Math.round(seconds * FPS)
