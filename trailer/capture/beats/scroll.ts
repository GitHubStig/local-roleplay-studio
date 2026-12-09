/**
 * Act 2, from Suggest (Frame 2) on to the voice (Frame 6), as stills for the edit to scroll (the
 * owner, 2026-12-09: the story moving on between them, rather than a cut or a dissolve between two
 * Frames): the Roleplay page with Frame 6 picked, each Frame's picture from 2 to 6 and the strip of
 * Frames with each picked, and the whole
 * transcript, for the edit to scroll down it as a player would, each picture taking its turn beside
 * it as the page picks the exchange being read. At device scale 4, 5120 wide, so the camera can push
 * in to the voice beat's framing and stay sharp; on a clone of 0b66 taken back to Frame 6, as the
 * voice beat's is, with its spoken lines (the speaker icons). `--clean`, as the takes either side.
 *
 * The transcript is taken a window's height at a time, scrolled by the script (which doesn't pick a
 * Frame, as a player's scrolling does), and joined: a window made tall enough to show it whole would
 * make the picture bigger, and move the transcript beside it. `scroll.json` says where each part is,
 * in the stills' pixels.
 */
import { spawnSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright-core'
import { cloneMain, mainStory } from '../mainStory.ts'
import { CAPTURES, clear, openApp, pause, still } from '../record.ts'
import { cleanRoleplay } from '../clean.ts'

/** Frame 6, as the app counts them, where the voice beat is; Frame 2, where Suggest is. */
const LAST = 5
const FIRST = 1
const SCALE = 4

type Box = { x: number; y: number; width: number; height: number }
const scaled = (b: Box) => ({ left: b.x * SCALE, top: b.y * SCALE, right: (b.x + b.width) * SCALE, bottom: (b.y + b.height) * SCALE })

async function pick(page: Page, index: number) {
  await page.locator(`[data-tile="${index}"]`).click()
  await page.locator(`[data-exchange="${index}"][aria-current="true"]`).waitFor()
  await page.locator('[data-frame-picture]').evaluate((img: HTMLImageElement) => img.decode())
  await clear(page)
  await pause(page, 600)
}

/**
 * The whole transcript, a window's height at a time, then joined: scrolled by the script, which
 * doesn't pick a Frame, as a player's scrolling does.
 */
async function wholeTranscript(page: Page, name: string): Promise<string> {
  const list = page.locator('[data-transcript]')
  const { height, total } = await list.evaluate((el) => ({ height: el.clientHeight, total: el.scrollHeight }))
  const parts: string[] = []
  for (let top = 0, n = 0; top < total; top += height, n++) {
    await list.evaluate((el, t) => (el.scrollTop = t), top)
    await pause(page, 300)
    const shownFrom = await list.evaluate((el) => el.scrollTop)
    const file = await still(page, `scroll-part-${n}`, '[data-transcript]')
    // The last part is scrolled no further than the end: what's new in it is its bottom only.
    parts.push(`${file}|${(top - shownFrom) * SCALE}|${Math.min(height, total - top) * SCALE}`)
  }
  const joined = join(CAPTURES, `${name}.png`)
  const inputs = parts.flatMap((p) => ['-i', p.split('|')[0]])
  const crops = parts.map((p, i) => {
    const [, from, rows] = p.split('|')
    return `[${i}:v]crop=iw:${rows}:0:${from}[p${i}]`
  })
  const filter = `${crops.join(';')};${parts.map((_, i) => `[p${i}]`).join('')}vstack=inputs=${parts.length}`
  const ff = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', filter, joined], { stdio: 'inherit' })
  for (const p of parts) rmSync(p.split('|')[0])
  if (ff.status !== 0) throw new Error(`scroll: joining ${name} failed`)
  return joined
}

export default async function scroll(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const app = await openApp('/', { ...opts, scale: SCALE })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, LAST, { speech: true })
    if (opts.clean) await cleanRoleplay(page)
    await page.goto(`/roleplay/${clone}`)
    await page.locator(`[data-exchange="${LAST}"] [data-reply]`).waitFor()
    const made: string[] = []

    // Each Frame's picture where the page shows it, and the strip of Frames with it picked, as the
    // strip shows in the scroll, its picked tile following the page (the owner, 2026-12-09).
    const pictures: Record<number, ReturnType<typeof scaled>> = {}
    let strip: ReturnType<typeof scaled> | undefined
    for (let i = FIRST; i <= LAST; i++) {
      await pick(page, i)
      made.push(await still(page, `scroll-picture-${i + 1}${suffix}`, '[data-picture]'))
      pictures[i + 1] = scaled((await page.locator('[data-picture]').boundingBox())!)
      made.push(await still(page, `scroll-strip-${i + 1}${suffix}`, '[data-strip]'))
      strip = scaled((await page.locator('[data-strip]').boundingBox())!)
    }
    // The page with Frame 6 picked, the transcript at its end, as the voice beat begins.
    await pick(page, LAST)
    const list = page.locator('[data-transcript]')
    await list.evaluate((el) => (el.scrollTop = el.scrollHeight))
    await pause(page, 400)
    made.push(await still(page, `scroll-page${suffix}`))
    const transcript = scaled((await list.boundingBox())!)
    const { total, end } = await list.evaluate((el) => ({ total: el.scrollHeight, end: el.scrollTop }))
    const exchanges = await list.evaluate((el) => {
      const top = el.getBoundingClientRect().top - el.scrollTop
      return [...el.querySelectorAll<HTMLElement>('[data-exchange]')].map((e) => {
        const b = e.getBoundingClientRect()
        return { index: Number(e.dataset.exchange), top: b.top - top, bottom: b.bottom - top }
      })
    })
    // The whole transcript with each Frame picked, as its card is lit while it is (the owner,
    // 2026-12-09: Frame 2's card lit in Suggest's take, unlit in a still with Frame 6 picked).
    for (let i = FIRST; i <= LAST; i++) {
      await pick(page, i)
      made.push(await wholeTranscript(page, `scroll-transcript-${i + 1}${suffix}`))
    }

    writeFileSync(
      join(CAPTURES, `scroll${suffix}.json`),
      JSON.stringify(
        {
          scale: SCALE,
          pictures,
          strip,
          transcript,
          contentHeight: total * SCALE,
          endScroll: end * SCALE,
          exchanges: exchanges.map((e) => ({ index: e.index, top: e.top * SCALE, bottom: e.bottom * SCALE })),
        },
        null,
        1,
      ) + '\n',
    )
    return made.map((file) => ({ file, framesASecond: 0 }))
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
