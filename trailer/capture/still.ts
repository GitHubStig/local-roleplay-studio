/**
 * Renders one frame of a composition as a PNG in `assets/stills/`, for a beat that holds another
 * beat's frame (the join from Compare into the run of stories holds Compare's last, 2026-12-14): a still
 * rather than a `<Freeze>` of the beat, which would bring its sound along. Made again whenever the
 * beat it's taken from changes.
 *
 *   node capture/still.ts <composition> <frame | last> <name>     e.g. Raw-Act3-Compare last compare-end
 */
import { join } from 'node:path'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'

const [id, which, name] = process.argv.slice(2)
if (!id || !which || !name) {
  console.error('node capture/still.ts <composition> <frame | last> <name>')
  process.exit(1)
}
const root = new URL('..', import.meta.url).pathname
const serveUrl = await bundle({ entryPoint: join(root, 'src/index.ts'), publicDir: join(root, 'assets') })
const browser = await openBrowser('chrome', { chromiumOptions: { gl: 'angle' } })
const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser })
const frame = which === 'last' ? composition.durationInFrames - 1 : Number(which)
const output = join(root, 'assets/stills', `${name}.png`)
await renderStill({ serveUrl, composition, frame, output, imageFormat: 'png', puppeteerInstance: browser, chromiumOptions: { gl: 'angle' } })
await browser.close({ silent: true })
console.log(output)
