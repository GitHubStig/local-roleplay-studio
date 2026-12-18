/**
 * Renders one frame of a composition as a PNG in `assets/stills/`, for a beat that holds another
 * beat's frame (the join from Compare into the run of stories holds Compare's last, 2026-12-14): a still
 * rather than a `<Freeze>` of the beat, which would bring its sound along. Made again whenever the
 * beat it's taken from changes.
 *
 *   node capture/still.ts <composition> <frame | last> <name>     e.g. Still-Act3-Compare last compare-end
 */
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'

const [id, which, name] = process.argv.slice(2)
if (!id || !which || !name) {
  console.error('node capture/still.ts <composition> <frame | last> <name>')
  process.exit(1)
}
const root = fileURLToPath(new URL('..', import.meta.url))
// The bundle copies all of `assets/` (4.4 GB) into the temp folder: removed however the run ends
// (13 left there in a day, 57 GB, 2026-12-14).
const serveUrl = await bundle({ entryPoint: join(root, 'src/index.ts'), publicDir: join(root, 'assets') })
try {
  const browser = await openBrowser('chrome', { chromiumOptions: { gl: 'angle' } })
  const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser })
  const frame = which === 'last' ? composition.durationInFrames - 1 : Number(which)
  const output = join(root, 'assets/stills', `${name}.png`)
  await renderStill({ serveUrl, composition, frame, output, imageFormat: 'png', puppeteerInstance: browser, chromiumOptions: { gl: 'angle' } })
  await browser.close({ silent: true })
  console.log(output)
} finally {
  rmSync(serveUrl, { recursive: true, force: true })
}
