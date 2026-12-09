/**
 * Remotion's settings for the trailer (docs/showcase-plans.md, stage 5): the captures, stills and
 * sounds are served from `assets/` (gitignored), and frames are drawn as JPEG, which is quicker
 * than PNG and needs no transparency here. Chrome draws with the GPU (ANGLE), not the default left
 * to Chrome in Remotion 4 (ANGLE is 5.0's default): the same 8 s of act 2 rendered in 25 s against
 * 126–131 s, the frames the same but for how letters' edges are smoothed (mean difference 1.3 of
 * 255), memory back to normal after (2026-12-09, the Mac; docs/showcase-plans.md).
 */
import { Config } from '@remotion/cli/config'

Config.setEntryPoint('./src/index.ts')
Config.setPublicDir('./assets')
Config.setVideoImageFormat('jpeg')
Config.setJpegQuality(95)
Config.setChromiumOpenGlRenderer('angle')
