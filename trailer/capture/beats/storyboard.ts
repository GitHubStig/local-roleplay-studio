/**
 * Act 3, a Storyboard: its grid of Frames filling in (`storyboard-grid`). The Kestrel (9c95), its
 * eight Frames written, cloned without their pictures; Render all pressed, then All Frames' grid
 * opened, the renders recorded as a timelapse (`pace`) to the last. Real renders, Krea 2 on the
 * PC's ComfyUI, with 9c95's prompts and seed: its note says which came out as 9c95's. Frames 6 and
 * 7 show a masked edit there (the "R.K." painted off the harpoons), which a fresh render doesn't
 * have: they fill in as first rendered. `--rehearse` doesn't render; `--clean` hides the grid's
 * labels.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { idle, type Main, pictureFile } from '../mainStory.ts'
import { clear, clickAndMark, declutter, openApp, pace, pause, record } from '../record.ts'

const KESTREL = '20261204-135450-9c95'
const MODEL = 'krea-2-lora'

const hashOf = (file: string) => createHash('md5').update(readFileSync(file)).digest('hex')

export default async function storyboard(opts: { dark?: boolean; rehearse?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  // A smaller window, drawn denser to the same 2560×1440: All Frames lays out fewer, bigger tiles,
  // so the eight fill the frame (at 1280 wide, six across in the top third).
  const app = await openApp('/', { ...opts, viewport: { width: 960, height: 540 }, scale: 8 / 3 })
  const { page } = app
  let clone: string | undefined
  try {
    const original: Main = await (await page.request.get(`/api/sessions/${KESTREL}`)).json()
    const leftOut = {
      imageModels: [MODEL], upscales: false, edits: false, beforeFaces: false, chosenOnly: false,
      calls: false, threeD: [], sound: [], clips: {},
    }
    clone = (await (await page.request.post(`/api/sessions/${KESTREL}/clone`, { data: { leftOut } })).json()).id
    if (!clone) throw new Error('The clone failed')
    await page.request.patch(`/api/sessions/${clone}`, { data: { title: original.title } })
    await page.goto(`/storyboards/${clone}`)
    await page.locator('[data-render-all]').first().waitFor()
    // Each tile's label under it, the count, the search and Home's star; the Beat's words on a tile
    // not yet rendered kept, as it turns into its picture.
    if (opts.clean) await declutter(page, ['[data-frame-count]', 'label:has([data-search])', '[data-sheet-tile] > span.line-clamp-1', '[data-sheet-star]'])
    await clear(page)
    await pause(page, 1200)

    const made = await record(page, `storyboard-grid${suffix}`, async () => {
      await pause(page, 1200)
      if (!opts.rehearse) await clickAndMark(page, '[data-render-all]', 'Render all')
      await clear(page)
      await pause(page, 1000)
      await clickAndMark(page, '[data-all-frames-button]', 'All Frames')
      await clear(page)
      await page.locator('[data-all-frames]').waitFor()
      await pause(page, 1500)
      if (!opts.rehearse) {
        // The renders as a timelapse, four frames a second, to the last.
        pace(250)
        await idle(page, clone!)
        pace(0)
      }
      await pause(page, 3000)
    })

    const s: Main = await (await page.request.get(`/api/sessions/${clone}`)).json()
    const same = s.frames.map((f) => {
      const mine = f.pictures.find((p) => p.imageModel === MODEL)
      const theirs = original.frames[f.index].pictures.find((p) => p.imageModel === MODEL)
      if (!mine || !theirs) return 'none'
      return hashOf(pictureFile(clone!, mine.file)) === hashOf(pictureFile(KESTREL, theirs.file)) ? 'same' : 'differs'
    })
    return { ...made, note: `against 9c95's renders: ${same.map((x, i) => `${i + 1} ${x}`).join(', ')}` }
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
