/**
 * Records the running app for the trailer: opens it in a headless Chromium, and turns what a beat
 * does into an MP4 in `trailer/assets/captures/`.
 *
 * At 2560×1440, laid out as on a 1280×720 window at a Retina screen's scale 2: a window of
 * 2560×1440 with the page zoomed 2× by CSS. Chromium's screencast sends frames in CSS pixels
 * whatever the device scale, so a scale of 2 gave 1280×720 frames; the zoom gives the full size,
 * laid out and drawn as a Retina screenshot is (compared, 2026-12-07). Playwright's own video is
 * 2560×1440 but VP8 at under 2 Mbps, too soft to fill a screen.
 *
 * The screencast sends a frame each time the page paints, so a frame is held until the next one
 * comes, and ffmpeg (needed on the PATH) writes them at a steady 60 fps.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type Browser, type BrowserContext, type CDPSession, chromium, type Page } from 'playwright-core'
import { HOME_SESSIONS } from './showcase.ts'

/** Where captures go: gitignored, as they're large and made again from the app. */
export const CAPTURES = new URL('../assets/captures/', import.meta.url).pathname

/** The app, as `deno task dev` serves it. */
const BASE = `http://127.0.0.1:${process.env.WEB_PORT ?? 5180}`

/** The window's size in CSS pixels, and the zoom that draws it at 2560×1440. */
const LAYOUT = { width: 1280, height: 720 }
const ZOOM = 2

export interface Opened {
  browser: Browser
  page: Page
  /** Closes the browser. */
  close(): Promise<void>
}

/**
 * Opens the app at `path`, in light or dark, with values put in its localStorage first. Home's
 * list of Sessions is `sessions` (the showcase's, unless told otherwise), taken from the server's
 * own list in that order, so a capture shows them whatever else the machine has; only this browser
 * sees it.
 */
export async function openApp(
  path: string,
  opts: {
    dark?: boolean
    store?: Record<string, string>
    sessions?: string[]
    /** Device pixels a frame pixel: 2 for stills twice as sharp (the screencast ignores it). */
    scale?: number
    /** Requests answered in this browser (a faked Expand), set up before the page opens. */
    routes?: (context: BrowserContext) => Promise<void>
  } = {},
): Promise<Opened> {
  const browser = await chromium.launch()
  const context = await browser.newContext({
    baseURL: BASE,
    viewport: { width: LAYOUT.width * ZOOM, height: LAYOUT.height * ZOOM },
    deviceScaleFactor: opts.scale ?? 1,
    colorScheme: opts.dark ? 'dark' : 'light',
  })
  await context.addInitScript(
    ({ zoom, store }) => {
      // The root element doesn't exist yet when this runs: zoom it as soon as the page has one.
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.zoom = String(zoom)
      })
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v)
    },
    { zoom: ZOOM, store: opts.store ?? {} },
  )
  const shown = opts.sessions ?? HOME_SESSIONS
  await context.route(
    (url) => url.pathname === '/api/sessions',
    async (route) => {
      if (route.request().method() !== 'GET') return route.fallback()
      const all: { id: string }[] = await (await route.fetch()).json()
      const list = shown.map((id) => all.find((s) => s.id === id)).filter((s) => s !== undefined)
      const missing = shown.filter((id) => !all.some((s) => s.id === id))
      if (missing.length) console.error(`Not on this machine, left off Home: ${missing.join(', ')}`)
      await route.fulfill({ json: list })
    },
  )
  await opts.routes?.(context)
  const page = await context.newPage()
  page.on('pageerror', (err) => console.error(`page error: ${err.message}`))
  await page.goto(BASE + path)
  await page.waitForLoadState('networkidle')
  return { browser, page, close: () => browser.close() }
}

/** A moment the edit puts a sound on: a key, a backspace, a click. */
export interface Mark {
  /** Seconds from the video's first frame. */
  t: number
  kind: 'key' | 'backspace' | 'click'
  /** The key typed, or what was clicked. */
  what?: string
  /** Where a click landed, in the frame's pixels, for the edit to draw a pointer there. */
  at?: [number, number]
}

/** The marks of the recording running now, at their wall-clock times. */
let marking: { kind: Mark['kind']; what?: string; where?: [number, number]; when: number }[] | undefined

/** Notes a moment for a sound, in the recording running now (none: nothing). */
export function mark(kind: Mark['kind'], what?: string, where?: [number, number]): void {
  marking?.push({ kind, what, where, when: Date.now() / 1000 })
}

/**
 * Clicks `selector` as a person would, and marks it with where it landed on the frame: a headless
 * browser draws no pointer, so the edit can draw one moving there.
 */
export async function clickAndMark(page: Page, selector: string, what = selector): Promise<void> {
  const target = page.locator(selector).first()
  const box = await target.boundingBox()
  if (!box) throw new Error(`Nothing to click at ${selector}`)
  const where: [number, number] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]
  await page.mouse.move(where[0], where[1], { steps: 8 })
  await pause(page, 120)
  await page.mouse.down()
  mark('click', what, where)
  await pause(page, 90)
  await page.mouse.up()
}

/**
 * Records `page` while `act` runs, and writes `<name>.mp4` to the captures, with `<name>.json`
 * beside it: its length and the marks made while it ran (`mark`), each key, backspace and click,
 * for the edit to put a sound on at any speed. Returns the video's path and how many frames
 * Chromium sent, a second.
 */
export async function record(
  page: Page,
  name: string,
  act: () => Promise<void>,
): Promise<{ file: string; framesASecond: number }> {
  const cdp: CDPSession = await page.context().newCDPSession(page)
  const frames: { t: number; data: string }[] = []
  cdp.on('Page.screencastFrame', (f) => {
    frames.push({ t: f.metadata.timestamp ?? Date.now() / 1000, data: f.data })
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  })
  const size = { maxWidth: LAYOUT.width * ZOOM, maxHeight: LAYOUT.height * ZOOM }
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, everyNthFrame: 1, ...size })
  const started = Date.now() / 1000
  const marks: NonNullable<typeof marking> = []
  marking = marks
  try {
    await act()
  } finally {
    marking = undefined
  }
  const ended = Date.now() / 1000
  await cdp.send('Page.stopScreencast')
  await cdp.detach()
  if (frames.length === 0) throw new Error(`${name}: no frames came`)

  // Each frame held until the next; the last until the act ended.
  const dir = mkdtempSync(join(tmpdir(), `capture-${name}-`))
  let list = ''
  frames.forEach((f, i) => {
    const file = `f${String(i).padStart(5, '0')}.jpg`
    writeFileSync(join(dir, file), Buffer.from(f.data, 'base64'))
    const next = frames[i + 1]?.t ?? Math.max(ended, f.t + 1 / 60)
    list += `file '${file}'\nduration ${(next - f.t).toFixed(4)}\n`
  })
  // ffmpeg's concat takes no duration from the last entry, so the last frame is listed again.
  list += `file 'f${String(frames.length - 1).padStart(5, '0')}.jpg'\n`
  writeFileSync(join(dir, 'list.txt'), list)
  mkdirSync(CAPTURES, { recursive: true })
  const file = join(CAPTURES, `${name}.mp4`)
  const ff = spawnSync('ffmpeg', [
    '-v', 'error', '-y', '-f', 'concat', '-i', join(dir, 'list.txt'),
    '-fps_mode', 'cfr', '-r', '60', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', file,
  ], { stdio: 'inherit' })
  rmSync(dir, { recursive: true, force: true })
  if (ff.status !== 0) throw new Error(`${name}: ffmpeg failed`)
  // The screencast's times and Date.now() are both the wall clock, so a mark's time in the video
  // is its time less the first frame's.
  const first = frames[0].t
  const timing = {
    seconds: Number((Math.max(ended, frames.at(-1)!.t) - first).toFixed(3)),
    marks: marks.map((m): Mark => ({ t: Number((m.when - first).toFixed(3)), kind: m.kind, ...(m.what ? { what: m.what } : {}), ...(m.where ? { at: m.where } : {}) })),
  }
  writeFileSync(join(CAPTURES, `${name}.json`), JSON.stringify(timing, null, 1) + '\n')
  return { file, framesASecond: frames.length / Math.max(ended - started, 0.001) }
}

/**
 * Frames a close-up of `selector` in the recording itself: the page scaled up around it, without
 * laying it out again, so a close shot stays as sharp as the rest (zooming the full frame in the
 * edit would blur it). By `fill`, it spans that much of the frame's width, centred; by `scale`, a
 * fixed enlargement, for a line as wide as the page that can only run off, with `left` putting its
 * start that far across the frame rather than centring it. The page's transform, under the CSS
 * zoom that draws it at 2560×1440 (`openApp`): a CSS pixel of the body is ZOOM device pixels.
 */
export async function closeUp(
  page: Page,
  selector: string,
  how: number | { fill?: number; scale?: number; left?: number } = 0.7,
): Promise<void> {
  const { fill = 0.7, scale, left } = typeof how === 'number' ? { fill: how } : how
  await wide(page)
  await page.locator(selector).first().evaluate(
    (el, { fill, scale, left, zoom }) => {
      const r = el.getBoundingClientRect()
      const s = scale ?? (innerWidth * fill) / r.width
      const [cx, cy] = [r.x + r.width / 2, r.y + r.height / 2]
      const x = left === undefined ? innerWidth / 2 - s * cx : innerWidth * left - s * r.x
      const tx = x / zoom
      const ty = (innerHeight / 2 - s * cy) / zoom
      // Past the page's edge, the colour behind the element rather than white: the first of it or
      // its ancestors that has one.
      let behind = 'transparent'
      for (let e: Element | null = el; e && behind === 'transparent'; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor
        if (c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)') behind = c
      }
      document.documentElement.style.background = behind
      document.body.style.transformOrigin = '0 0'
      document.body.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`
    },
    { fill, scale, left, zoom: ZOOM },
  )
}

/** Back to the whole page from a close-up (`closeUp`), as a page the app moves to keeps it. */
export async function wide(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.body.style.transform = ''
    document.documentElement.style.background = ''
  })
}

/**
 * Saves a still as `<name>.png` in the captures, for a check, a screenshot, or a page the edit's
 * camera moves over: of the page, or of the element at `selector` alone.
 */
export async function still(page: Page, name: string, selector?: string): Promise<string> {
  mkdirSync(CAPTURES, { recursive: true })
  const file = join(CAPTURES, `${name}.png`)
  if (selector) await page.locator(selector).first().screenshot({ path: file })
  else await page.screenshot({ path: file })
  return file
}

/**
 * Makes the window tall enough that each of `selectors`, a part that scrolls by itself, shows all
 * of its content at once, for a still of the whole of it.
 */
export async function tallEnough(page: Page, selectors: string[]): Promise<void> {
  const width = page.viewportSize()!.width
  for (let i = 0; i < 4; i++) {
    const short = await page.evaluate((sels) => {
      let most = 0
      for (const s of sels) {
        const el = document.querySelector(s) as HTMLElement | null
        if (el) most = Math.max(most, el.scrollHeight - el.clientHeight)
      }
      return most
    }, selectors)
    if (short <= 1) return
    const height = page.viewportSize()!.height
    // scrollHeight is in the zoomed page's pixels: a frame pixel is ZOOM of them.
    await page.setViewportSize({ width, height: Math.ceil(height + short * ZOOM + 40) })
    await pause(page, 300)
  }
}

/** Waits `ms`, as a person's pause. */
export const pause = (page: Page, ms: number) => page.waitForTimeout(ms)

/**
 * Types `text` into what has focus as a person does, at about `cps` characters a second on average
 * but never evenly: each key's gap drawn long-tailed (most quick, a few slow), letter pairs the
 * hands know (th, er, in…) in a quick burst, the first letter of a word a beat slower, now and then
 * a pause at a space to think what comes next, a longer one after a comma or a full stop, and a typo
 * put right where `slips` says (at which character: typed wrong, a moment, then backspaced). It all
 * comes from `seed`, so a beat captured again types to the same rhythm.
 */
export async function typeLikeAPerson(
  page: Page,
  text: string,
  opts: { cps?: number; slips?: Record<number, string>; seed?: number } = {},
): Promise<void> {
  const mean = 1000 / (opts.cps ?? 7)
  const random = seeded(opts.seed ?? 1)
  // A gap around `ms`, long-tailed: the log of it normally spread.
  const gap = (ms: number, spread = 0.45) => {
    const normal = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
    return ms * Math.exp(spread * normal - (spread * spread) / 2)
  }
  for (let i = 0; i < text.length; i++) {
    const slip = opts.slips?.[i]
    if (slip) {
      for (const k of slip) {
        await page.keyboard.type(k)
        mark('key', k)
        await pause(page, gap(mean * 0.8))
      }
      await pause(page, gap(450, 0.3))
      for (const _ of slip) {
        await page.keyboard.press('Backspace')
        mark('backspace')
        await pause(page, gap(110, 0.25))
      }
      await pause(page, gap(200, 0.3))
    }
    const c = text[i]
    await page.keyboard.type(c)
    mark('key', c)
    const next = text[i + 1] ?? ''
    let wait = gap(mean)
    if (QUICK_PAIRS.has((c + next).toLowerCase())) wait *= 0.55
    if (c === ' ') {
      wait *= 1.4
      if (random() < 0.12) wait += gap(650, 0.4)
    }
    if (/[,;:]/.test(c)) wait += gap(260, 0.4)
    if (/[.?!]/.test(c)) wait += gap(520, 0.4)
    await pause(page, wait)
  }
}

/** Letter pairs typed in one quick roll of the hands. */
const QUICK_PAIRS = new Set(
  'th he in er an re on at en nd ti es or te of ed is it al ar st to nt ng se ha as ou io le ve co me de hi ri ro ic ne ea ra ce li ch ll be ma si om ur'.split(' '),
)

/** A small seeded random number generator (mulberry32): the same seed, the same numbers. */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
