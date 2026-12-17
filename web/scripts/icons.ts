/**
 * Writes every icon file from the two the icon is drawn in, so a change to either reaches them all:
 *
 *   deno task icons
 *
 * The icon is `docs/retrospectives/app-icon/icon.svg` (the two at a sunset in a monitor, the masks on
 * its frame), and `icon-tab.svg` beside it is the icon at 32 and 16 px (the masks on a dusk tile). From
 * them:
 *
 * - `web/public/icon.svg`, the browser tab's icon: `icon-tab.svg` as it is.
 * - `apple-touch-icon.png`, the home screen's, in `web/public/` and beside the icon: the icon square
 *   (its tile's rounded corners taken off, as the phone rounds it), 180 × 180.
 * - The trailer's end (`trailer/src/beats/EndIcon.tsx`), in `trailer/assets/end/` (in git, but for
 *   `art-wide.png`, which the trailer doesn't read): the icon split in layers, `art.svg` (the screen's picture alone), `monitor.svg`
 *   (the monitor, its screen cut out and no tile, so no edge shows on the page) and `masks.svg` (the
 *   masks alone, which drop onto it); and `art-wide.png`, the screen's picture widened to 16:9 by
 *   running its bands on to the sides, 3584 × 2048, the last frame its morph clip was made to end on
 *   (`trailer/assets/orbits/idle/hired-to-icon.mp4`, from a copy of it). That clip has to be made
 *   again if the screen's picture changes.
 *
 * Splitting reads the icon's top-level parts by what they are (the tile, the monitor's group, the
 * screen's clipped group, its outline, the button, the masks' groups), so it holds while the drawing
 * keeps that shape. Renders in Playwright's Chromium, as `shot.ts` does.
 */
import { chromium } from 'playwright-core'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ICONS = join(ROOT, 'docs', 'retrospectives', 'app-icon')
const PUBLIC = join(ROOT, 'web', 'public')
const END = join(ROOT, 'trailer', 'assets', 'end')
/**
 * The icon's screen, in the drawing's own 64 units (before any move on the tile), and the 16:9 shape
 * it's widened to for the clip.
 */
const SCREEN = { x: 8, y: 11, width: 48, height: 30 }
const WIDE = { width: 3584, height: 2048 }

/** The element starting at `from` in `svg`, whole: its own tag to its matching close. */
function elementAt(svg: string, from: number): string {
  const name = /^<([a-zA-Z]+)/.exec(svg.slice(from))![1]
  const open = svg.indexOf('>', from)
  if (svg[open - 1] === '/') return svg.slice(from, open + 1)
  let depth = 1
  const tags = new RegExp(`<(/?)${name}\\b[^>]*?(/?)>`, 'g')
  tags.lastIndex = open + 1
  for (let m = tags.exec(svg); m; m = tags.exec(svg)) {
    if (m[2]) continue
    depth += m[1] ? -1 : 1
    if (depth === 0) return svg.slice(from, m.index + m[0].length)
  }
  throw new Error(`No end to <${name}> at ${from}`)
}

/** The icon's defs, and the parts drawn after them, in order. */
function parts(svg: string) {
  const defsAt = svg.indexOf('<defs>')
  const defs = elementAt(svg, defsAt)
  /** The elements inside `outer` from `at` to its end, `close`. */
  const within = (outer: string, at: number, close: string) => {
    const found: string[] = []
    for (;;) {
      at = outer.indexOf('<', at)
      if (outer.startsWith(close, at)) return found
      const element = elementAt(outer, at)
      found.push(element)
      at += element.length
    }
  }
  let children = within(svg, defsAt + defs.length, '</svg>')
  // The drawing may sit in one group that moves it on the tile (2026-12-11: 3 units down, as it sat
  // high): its parts are read inside it, and each layer is moved the same way.
  let move = ''
  const group = children.find((e) => /^<g transform="translate\([^)]*\)">/.test(e))
  if (children.length === 2 && group) {
    move = /^<g (transform="[^"]*")>/.exec(group)![1]
    children = [
      children.find((e) => e !== group)!,
      ...within(group, group.indexOf('>') + 1, '</g>'),
    ]
  }
  const one = (what: string, test: (e: string) => boolean) => {
    const found = children.filter(test)
    if (found.length !== 1) {
      throw new Error(`Expected one ${what} in the icon, found ${found.length}`)
    }
    return found[0]
  }
  return {
    defs,
    /** Wraps a layer's drawing in the move the icon's drawing has, if any. */
    moved: (body: string) => (move ? `<g ${move}>${body}</g>` : body),
    tile: one('tile', (e) => e.startsWith('<rect') && e.includes('url(#tile)')),
    monitor: one('monitor', (e) => e.startsWith('<g stroke=')),
    screen: one('screen', (e) => e.startsWith('<g clip-path="url(#screen)"')),
    outline: one('screen outline', (e) => e.startsWith('<rect') && e.includes('fill="none"')),
    button: one('button', (e) => e.startsWith('<circle')),
    masks: children.filter((e) => e.startsWith('<g transform=')),
  }
}

const svgOf = (body: string, viewBox = '0 0 64 64', size = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size}>${body}</svg>`

/** The screen's picture run on past its sides to 16:9: the sky and bands carried out flat. */
function widened(defs: string, screen: string) {
  const width = SCREEN.height * (WIDE.width / WIDE.height)
  const left = SCREEN.x - (width - SCREEN.width) / 2, right = left + width
  const r = (n: number) => +n.toFixed(3)
  const wideScreen = `x="${r(left)}" y="${SCREEN.y}" width="${r(width)}" height="${SCREEN.height}"`
  const bands = screen
    .replace(
      `x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.width}" height="${SCREEN.height}"`,
      wideScreen,
    )
    .replaceAll(`M${SCREEN.x} 41V`, `M${r(left)} 41V`)
    // Each band's last point (after a line or a curve) at the screen's right edge, carried on flat.
    .replace(/([ L])56 ([\d.]+)V41z/g, `$156 $2L${r(right)} $2V41z`)
  const wideDefs = defs.replace(
    /<clipPath id="screen">.*?<\/clipPath>/s,
    `<clipPath id="screen"><rect ${wideScreen}/></clipPath>`,
  )
  return svgOf(
    wideDefs + bands,
    `${r(left)} ${SCREEN.y} ${r(width)} ${SCREEN.height}`,
    ` width="${WIDE.width}" height="${WIDE.height}"`,
  )
}

async function render(svg: string, width: number, height: number, out: string) {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${width}px;height:${height}px}</style>${svg}`,
  )
  await page.screenshot({ path: out, omitBackground: true })
  await page.close()
}

const icon = await Deno.readTextFile(join(ICONS, 'icon.svg'))
const tab = await Deno.readTextFile(join(ICONS, 'icon-tab.svg'))
const p = parts(icon)

await Deno.writeTextFile(join(PUBLIC, 'icon.svg'), tab)

await Deno.mkdir(END, { recursive: true })
const hole =
  `<mask id="hole"><rect width="64" height="64" fill="#fff"/><rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.width}" height="${SCREEN.height}" rx=".8" fill="#000"/></mask>`
const defsWithHole = p.defs.replace('</defs>', `${hole}</defs>`)
await Deno.writeTextFile(join(END, 'art.svg'), svgOf(p.defs + p.moved(p.screen)))
await Deno.writeTextFile(
  join(END, 'monitor.svg'),
  svgOf(defsWithHole + p.moved(`<g mask="url(#hole)">${p.monitor}</g>` + p.outline + p.button)),
)
await Deno.writeTextFile(join(END, 'masks.svg'), svgOf(p.defs + p.moved(p.masks.join(''))))

const browser = await chromium.launch()
try {
  const square = icon.replace(p.tile, p.tile.replace(/ rx="[\d.]+"/, ''))
  await render(square, 180, 180, join(PUBLIC, 'apple-touch-icon.png'))
  await Deno.copyFile(join(PUBLIC, 'apple-touch-icon.png'), join(ICONS, 'apple-touch-icon.png'))
  await render(widened(p.defs, p.screen), WIDE.width, WIDE.height, join(END, 'art-wide.png'))
} finally {
  await browser.close()
}
console.log(
  "Wrote web/public/icon.svg and apple-touch-icon.png, the icon's apple-touch-icon.png, and trailer/assets/end/",
)
