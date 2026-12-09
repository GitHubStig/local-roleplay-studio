/**
 * Records the running app for the trailer: opens it in a headless Chromium, and turns what a beat
 * does into an MP4 in `trailer/assets/captures/`.
 *
 * At 2560×1440: a 1280×720 window at a Retina screen's scale 2, laid out and drawn as a Mac shows
 * it, recorded by taking screenshots one after another (about 20 a second at this size), each held
 * until the next, written at a steady 60 fps by ffmpeg (needed on the PATH). Tried first, and
 * dropped (2026-12-07): Playwright's own video, 2560×1440 but VP8 at under 2 Mbps, too soft; and
 * Chromium's screencast, which sends CSS pixels whatever the scale, so a window of 2560×1440 with
 * the page zoomed 2× by CSS, up to 60 frames a second, but the zoom doubled the app's full-height
 * layout (100dvh), and the Roleplay page scrolled out of the window.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type Browser, type BrowserContext, type CDPSession, chromium, type Page } from 'playwright-core'
import { HOME_SESSIONS } from './showcase.ts'

/** Where captures go: gitignored, as they're large and made again from the app. */
export const CAPTURES = new URL('../assets/captures/', import.meta.url).pathname

/**
 * How long each step took and by which model ("Text 3.7 s by gemma-4-26b… · Image 17.7 s by Krea 2
 * + LoRA · ComfyUI"), wherever the app says it: out of every clean take (the owner, 2026-12-08:
 * welcome when watching speed, not in the trailer).
 */
export const TIMINGS = [
  '[data-timings]', '[data-reply-timings]', '[data-picture-timings]', '[data-render-timings]',
  '[data-direct-timings]', '[data-score-timings]', '[data-cue-track-timings]',
]

/** The app, as `deno task dev` serves it. */
export const BASE = `http://127.0.0.1:${process.env.WEB_PORT ?? 5180}`

/** The window's size in CSS pixels, and the device scale that draws it at 2560×1440. */
const LAYOUT = { width: 1280, height: 720 }
export const SCALE = 2
/** A video's width in pixels, whatever the window's: 2560 (a smaller window is drawn denser). */
const VIDEO_WIDTH = LAYOUT.width * SCALE

/** The width of the video being recorded, if not VIDEO_WIDTH (`record`'s `width`). */
let recordingWidth: number | undefined

/**
 * Frame pixels a CSS pixel, in this page's window: 2 at 1280 wide, more in a smaller one, or in a
 * recording made wider (`record`'s `width`).
 */
export const frameScale = (page: Page) => (recordingWidth ?? VIDEO_WIDTH) / page.viewportSize()!.width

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
    /** Device pixels a CSS pixel: SCALE (2) unless a still wants more (4: 5120 wide). */
    scale?: number
    /** Requests answered in this browser (a faked Expand), set up before the page opens. */
    routes?: (context: BrowserContext) => Promise<void>
    /** The window in CSS pixels, if not 1280×720 (a phone's, 390×844). */
    viewport?: { width: number; height: number }
    /** A phone's touch screen, which can't hover (what hovering shows is always there). */
    touch?: boolean
    /**
     * The Mac's GPU (Metal) for WebGL, as the 3D viewers draw: in software, a screenshot of one took
     * seconds (2026-12-08).
     */
    gpu?: boolean
    /** A clean take: the timings taken out wherever they show (`TIMINGS`). */
    clean?: boolean
  } = {},
): Promise<Opened> {
  const browser = await chromium.launch(
    opts.gpu ? { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader=false'] } : {},
  )
  const context = await browser.newContext({
    baseURL: BASE,
    viewport: opts.viewport ?? LAYOUT,
    deviceScaleFactor: opts.scale ?? SCALE,
    ...(opts.touch && { hasTouch: true, isMobile: true }),
    colorScheme: opts.dark ? 'dark' : 'light',
  })
  await context.addInitScript((store) => {
    for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v)
  }, opts.store ?? {})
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
  if (opts.clean) {
    await context.addInitScript((css) => {
      const add = () => {
        const style = document.createElement('style')
        style.textContent = css
        document.head.append(style)
      }
      if (document.head) add()
      else document.addEventListener('DOMContentLoaded', add)
    }, `${TIMINGS.join(',\n')} { display: none !important; }`)
  }
  const page = await context.newPage()
  page.on('pageerror', (err) => console.error(`page error: ${err.message}`))
  await page.goto(BASE + path)
  await page.waitForLoadState('networkidle')
  return { browser, page, close: () => browser.close() }
}

/**
 * A moment the edit puts a sound on: a key, a backspace, a click, or a clip the page starts playing
 * (a Listen's line), which can come a moment after its click; or a moment the edit times a piece by
 * (`moment`: a slow scroll's start and end, to speed up).
 */
export interface Mark {
  /** Seconds from the video's first frame. */
  t: number
  kind: 'key' | 'backspace' | 'click' | 'plays' | 'moment' | 'move'
  /** The key typed, or what was clicked. */
  what?: string
  /** Where a click landed, in the frame's pixels, for the edit to draw a pointer there. */
  at?: [number, number]
}

/** The gap between frames of the recording running now: 0, as fast as Chromium gives them. */
let gapMs = 0

/**
 * Slows the recording running now to a frame every `ms` (0: back to as fast as it can), as a
 * timelapse of a long wait the edit speeds up: about 20 frames a second at 2560×1440 for ten minutes
 * of renders would be some 12,000 frames, 3 GB on disk.
 */
export function pace(ms: number): void {
  gapMs = ms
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
  // Playwright's own hover and click, which wait for it to be there and clickable: a press at
  // worked-out coordinates missed Begin on the Roleplay page (2026-12-07).
  await target.hover()
  await pause(page, 150)
  const box = await target.boundingBox()
  if (!box) throw new Error(`Nothing to click at ${selector}`)
  const s = frameScale(page)
  mark('click', what, [Math.round((box.x + box.width / 2) * s), Math.round((box.y + box.height / 2) * s)])
  await target.click()
}

/**
 * Records `page` while `act` runs, and writes `<name>.mp4` to the captures, with `<name>.json`
 * beside it: its length and the marks made while it ran (`mark`), each key, backspace and click,
 * for the edit to put a sound on at any speed. Returns the video's path and how many frames it
 * took, a second.
 */
export async function record(
  page: Page,
  name: string,
  act: () => Promise<void>,
  /**
   * The video's width, if not 2560: 3840 for a take the edit's camera moves over and pushes in on,
   * which would go soft past about 1.2× on a 2560 one (the page opened at `scale` 3 to match).
   */
  { width }: { width?: number } = {},
): Promise<{ file: string; framesASecond: number }> {
  recordingWidth = width
  const cdp: CDPSession = await page.context().newCDPSession(page)
  // Each frame written as it's taken, keeping only its time: held in memory, a few minutes at
  // 2560×1440 ran Node out of memory (2026-12-07).
  const dir = mkdtempSync(join(tmpdir(), `capture-${name}-`))
  const frames: number[] = []
  // The window as it is (a smaller one for a bigger layout, as the Storyboard's grid), at 2560 wide.
  const clip = { x: 0, y: 0, ...page.viewportSize()!, scale: frameScale(page) }
  let acting = true
  const taking = (async () => {
    while (acting) {
      const shot = await cdp
        .send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true, clip })
        .catch(() => undefined)
      // None while the page loads: a moment before the next try, as trying again at once starved the
      // beat being recorded of its timers, and a run hung for ten minutes with no frames (2026-12-08).
      if (!shot) {
        await new Promise((done) => setTimeout(done, 50))
        continue
      }
      writeFileSync(join(dir, frameFile(frames.length)), Buffer.from(shot.data, 'base64'))
      frames.push(Date.now() / 1000)
      if (gapMs) await new Promise((done) => setTimeout(done, gapMs))
    }
  })()
  gapMs = 0
  const started = Date.now() / 1000
  const marks: NonNullable<typeof marking> = []
  marking = marks
  try {
    await act()
  } catch (err) {
    acting = false
    await taking
    rmSync(dir, { recursive: true, force: true })
    throw err
  } finally {
    marking = undefined
    gapMs = 0
    recordingWidth = undefined
  }
  acting = false
  await taking
  const ended = Date.now() / 1000
  await cdp.detach()
  if (frames.length === 0) throw new Error(`${name}: no frames came`)

  // Each frame held until the next; the last until the act ended.
  let list = ''
  frames.forEach((t, i) => {
    const next = frames[i + 1] ?? Math.max(ended, t + 1 / 60)
    list += `file '${frameFile(i)}'\nduration ${(next - t).toFixed(4)}\n`
  })
  // ffmpeg's concat takes no duration from the last entry, so the last frame is listed again.
  list += `file '${frameFile(frames.length - 1)}'\n`
  writeFileSync(join(dir, 'list.txt'), list)
  mkdirSync(CAPTURES, { recursive: true })
  const file = join(CAPTURES, `${name}.mp4`)
  const ff = spawnSync('ffmpeg', [
    '-v', 'error', '-y', '-f', 'concat', '-i', join(dir, 'list.txt'),
    '-fps_mode', 'cfr', '-r', '60', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', file,
  ], { stdio: 'inherit' })
  rmSync(dir, { recursive: true, force: true })
  if (ff.status !== 0) throw new Error(`${name}: ffmpeg failed`)
  // A frame's time and a mark's are both the wall clock, so a mark's time in the video is its time
  // less the first frame's.
  const first = frames[0]
  const timing = {
    seconds: Number((Math.max(ended, frames.at(-1)!) - first).toFixed(3)),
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
 * start that far across the frame rather than centring it, and `top` its top that far down (for
 * an element taller than the frame, whose middle would be off it). In the page's own pixels, as the
 * device scale draws them (`openApp`). `glideMs` moves there from the close-up shown now, eased, as
 * a camera pans in the recording itself (and waits for it), rather than cutting.
 */
export async function closeUp(
  page: Page,
  selector: string,
  how: number | { fill?: number; scale?: number; left?: number; top?: number } = 0.7,
  glideMs = 0,
): Promise<void> {
  const { fill = 0.7, scale, left, top } = typeof how === 'number' ? { fill: how } : how
  if (!glideMs) await wide(page)
  await page.locator(selector).first().evaluate(
    (el, { fill, scale, left, top, glideMs }) => {
      // Measured as the page lays it out, without the close-up shown now (put back before a frame is
      // drawn, so a glide starts from it).
      const now = document.body.style.transform
      document.body.style.transition = 'none'
      document.body.style.transform = ''
      const r = el.getBoundingClientRect()
      document.body.style.transform = now
      void document.body.offsetWidth
      const s = scale ?? (innerWidth * fill) / r.width
      const [cx, cy] = [r.x + r.width / 2, r.y + r.height / 2]
      const x = left === undefined ? innerWidth / 2 - s * cx : innerWidth * left - s * r.x
      const tx = x
      const ty = top === undefined ? innerHeight / 2 - s * cy : innerHeight * top - s * r.y
      // Past the page's edge, the colour behind the element rather than white: the first of its
      // ancestors that has one (not its own: a chip or a box is lighter than the page).
      let behind = 'transparent'
      for (let e = el.parentElement; e && behind === 'transparent'; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor
        if (c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)') behind = c
      }
      document.documentElement.style.background = behind
      document.body.style.transformOrigin = '0 0'
      if (glideMs) document.body.style.transition = `transform ${glideMs}ms cubic-bezier(0.65, 0, 0.35, 1)`
      document.body.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`
    },
    { fill, scale, left, top, glideMs },
  )
  if (glideMs) await page.waitForTimeout(glideMs + 100)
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
  // The element's place on the page, not the element itself: Playwright waits for an element to be
  // still before its screenshot, and the Look & Cast drawer's never was (timed out twice, 2026-12-08).
  if (selector) {
    const box = await page.locator(selector).first().boundingBox()
    if (!box) throw new Error(`Nothing to take a still of at ${selector}`)
    await page.screenshot({ path: file, clip: box, animations: 'disabled' })
  }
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
    await page.setViewportSize({ width, height: Math.ceil(height + short + 20) })
    await pause(page, 300)
  }
}

/**
 * Moves the pointer out of the way, to the window's bottom right corner: on the page's background
 * there, wide or close, where the top left can be over a picture once a close-up scales the page,
 * which showed its toolbar (2026-12-07).
 */
export async function clear(page: Page): Promise<void> {
  const { width, height } = page.viewportSize()!
  await page.mouse.move(width - 1, height - 1)
}

/**
 * Hides what's at `selectors` in this browser, for a clean take (the owner, 2026-12-08: "Clean, not
 * literal": what a viewer would stop to read or wonder about breaks the immersion). Hidden, not
 * removed, so nothing moves, but for `collapse`; kept across the page's own navigation and a reload.
 */
export async function declutter(page: Page, selectors: string[], collapse: string[] = [], fade: string[] = []): Promise<void> {
  if (!selectors.length && !collapse.length && !fade.length) return
  // `collapse`: taken out of the layout, so what's around closes up (a block whose gap would show).
  // `fade`: see-through but there, for what the beat still clicks (a hidden button can't be).
  const css = [
    selectors.length ? `${selectors.join(',\n')} { visibility: hidden !important; }` : '',
    collapse.length ? `${collapse.join(',\n')} { display: none !important; }` : '',
    fade.length ? `${fade.join(',\n')} { opacity: 0 !important; }` : '',
  ].join('\n')
  await page.context().addInitScript((css) => {
    const add = () => {
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
    }
    if (document.head) add()
    else document.addEventListener('DOMContentLoaded', add)
  }, css)
  await page.addStyleTag({ content: css })
}

/**
 * Puts `text` in place of what each element matching a selector says, in this browser only, as the
 * app changes it: a mock, for a line that says more than a viewer needs (the owner, 2026-12-08:
 * "Rendering…" rather than the Image Model, the backend and the steps). Set up before the page
 * opens, or on the page open now.
 */
export async function sayInstead(page: Page, lines: { selector: string; text: string }[]): Promise<void> {
  const watch = (lines: { selector: string; text: string }[]) => {
    const apply = () => {
      for (const { selector, text } of lines) {
        for (const el of document.querySelectorAll(selector)) if (el.textContent !== text) el.textContent = text
      }
    }
    const start = () => {
      apply()
      new MutationObserver(apply).observe(document.body, { childList: true, subtree: true, characterData: true })
    }
    if (document.body) start()
    else document.addEventListener('DOMContentLoaded', start)
  }
  await page.context().addInitScript(watch, lines)
  await page.evaluate(watch, lines)
}

/**
 * Puts `to` in place of `from` wherever a piece of text has it, in this browser only, as the app
 * changes it: for words inside a line that says more (the app's "Krea 2 + LoRA" as "Krea 2", the
 * plan's name; the PC's address in the Queue), where `sayInstead` would replace the whole line and
 * what's inside it. Set up before the page opens, or on the page open now.
 */
export async function renameText(page: Page, names: { from: string; to: string }[]): Promise<void> {
  const watch = (names: { from: string; to: string }[]) => {
    const apply = () => {
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        let text = n.nodeValue ?? ''
        for (const { from, to } of names) text = text.split(from).join(to)
        if (text !== n.nodeValue) n.nodeValue = text
      }
    }
    const start = () => {
      apply()
      new MutationObserver(apply).observe(document.body, { childList: true, subtree: true, characterData: true })
    }
    if (document.body) start()
    else document.addEventListener('DOMContentLoaded', start)
  }
  await page.context().addInitScript(watch, names)
  await page.evaluate(watch, names)
}

/** A frame's file in a capture's working folder. */
const frameFile = (i: number) => `f${String(i).padStart(6, '0')}.jpg`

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

/**
 * Picks `label` from a native select as a person would, its menu shown: headless Chromium draws a
 * select's list outside the page, so none shows in a recording (the owner, 2026-12-09: the Camera
 * menu clicked and nothing opened). A menu drawn like a Mac's (its groups' names in grey, the row
 * under the pointer lit) is laid over the page below the select, the pointer's clicks marked on the
 * select and on the row, then the choice made as the app's own change event would, and the menu gone.
 */
export async function pickFromMenu(page: Page, selector: string, label: string, what = label): Promise<void> {
  const select = page.locator(selector).first()
  const box = (await select.boundingBox())!
  const s = frameScale(page)
  mark('click', `${what}: open`, [Math.round((box.x + box.width / 2) * s), Math.round((box.y + box.height / 2) * s)])
  const row = await select.evaluate((el: HTMLSelectElement, { label }) => {
    const menu = document.createElement('div')
    menu.dataset.drawnMenu = ''
    const r = el.getBoundingClientRect()
    Object.assign(menu.style, {
      position: 'fixed', left: `${r.left}px`, zIndex: '2147483647', minWidth: `${Math.max(r.width, 180)}px`,
      padding: '5px', borderRadius: '8px', background: 'rgba(246, 246, 246, 0.97)', color: '#1d1d1f',
      font: '13px -apple-system, system-ui, sans-serif', boxShadow: '0 8px 28px rgba(0,0,0,0.28), 0 0 0 0.5px rgba(0,0,0,0.18)',
    })
    let target: HTMLElement | undefined
    const add = (text: string, header: boolean) => {
      const item = document.createElement('div')
      item.textContent = text
      Object.assign(item.style, {
        padding: header ? '4px 10px 2px' : '2px 10px 2px 20px', borderRadius: '4px', lineHeight: '18px',
        color: header ? 'rgba(0,0,0,0.45)' : '', fontWeight: header ? '600' : '', fontSize: header ? '11px' : '',
      })
      menu.append(item)
      if (!header && text === label) target = item
    }
    for (const child of el.children) {
      if (child instanceof HTMLOptGroupElement) {
        add(child.label, true)
        for (const o of child.children) add((o as HTMLOptionElement).label, false)
      } else if ((child as HTMLOptionElement).value) add((child as HTMLOptionElement).label, false)
    }
    // In the select's dialog, if it's in one: a dialog is drawn above the page, over the body's own.
    ;(el.closest('dialog') ?? document.body).append(menu)
    // Below the select, or above it where the window hasn't the room.
    const h = menu.getBoundingClientRect().height
    menu.style.top = `${r.bottom + 4 + h <= innerHeight ? r.bottom + 4 : Math.max(4, r.top - 4 - h)}px`
    const t = target!.getBoundingClientRect()
    return { x: t.left + 40, y: t.top + t.height / 2, id: [...menu.children].indexOf(target!) }
  }, { label })
  await pause(page, 900)
  // The row under the pointer lit, as it arrives.
  await page.evaluate((i) => {
    const item = document.querySelector<HTMLElement>(`[data-drawn-menu] > :nth-child(${i + 1})`)!
    Object.assign(item.style, { background: '#0a64d8', color: '#fff' })
  }, row.id)
  await pause(page, 250)
  mark('click', what, [Math.round(row.x * s), Math.round(row.y * s)])
  await pause(page, 120)
  await select.evaluate((el: HTMLSelectElement, label) => {
    el.value = [...el.options].find((o) => o.label === label)!.value
    el.dispatchEvent(new Event('change'))
    document.querySelector('[data-drawn-menu]')?.remove()
  }, label)
}
