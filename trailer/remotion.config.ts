/**
 * Remotion's settings for the trailer (docs/showcase-plans.md, stage 5): the captures, stills and
 * sounds are served from `assets/` (gitignored), and frames are drawn as JPEG, which is quicker
 * than PNG and needs no transparency here.
 */
import { Config } from '@remotion/cli/config'

Config.setEntryPoint('./src/index.ts')
Config.setPublicDir('./assets')
Config.setVideoImageFormat('jpeg')
Config.setJpegQuality(95)
