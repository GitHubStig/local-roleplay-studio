/**
 * Act 3, Looks and Cast: the reference sheets being made (`sheets`). A tavern Roleplay started
 * from its Scenario with sheets on (seed 2, as the main story's), on the tavern's Image Model
 * (Qwen-Image 2.1 Turbo on the PC's ComfyUI); its page opened, the Cast and the Look written, and
 * each Person's sheet arriving in Look & Cast, recorded as a timelapse to the last. The face pass's
 * Frame is dropped (the owner, 2026-12-07), so this shows the sheets alone.
 *
 * The sheets feature is off in Settings here, which refuses a Session asking for them: it's
 * switched on through the API for the run and put back after (AGENTS.md). The Session is deleted.
 */
import { idle } from '../mainStory.ts'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { CAPTURES, clear, closeUp, declutter, openApp, pace, pause, record, tallEnough, wide } from '../record.ts'

const SCENARIO = 'the-rain-soaked-tavern'

export default async function sheets(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const app = await openApp('/', opts)
  const { page } = app
  let id: string | undefined
  let putBack: unknown
  try {
    const settings = await (await page.request.get('/api/settings')).json()
    if (!settings.features.sheets) {
      putBack = structuredClone(settings)
      const on = await page.request.put('/api/settings', { data: { ...settings, features: { ...settings.features, sheets: true } } })
      if (!on.ok()) throw new Error(`Settings: ${on.status()} ${await on.text()}`)
    }
    const made = await page.request.post('/api/sessions', {
      data: { kind: 'roleplay', scenarioId: SCENARIO, seed: 2, sheets: true },
    })
    if (!made.ok()) throw new Error(`New Session: ${made.status()} ${await made.text()}`)
    id = (await made.json()).id
    await page.request.put(`/api/sessions/${id}/image-model`, {
      data: { imageModel: 'qwen-image-2.1-turbo', imageBackend: 'comfyui' },
    })
    // What only sets them up (the owner, 2026-12-08): the sheets switch with its sentence ("The same
    // faces from Frame to Frame…"), each Person's tick, and "· reference sheet" after each name.
    if (opts.clean) {
      // And each sheet's Redo and Change…, a Person's Remove and the fold carets.
      // The tick and the caret taken out of the line, not just hidden, so each name starts at the
      // left, in line with its identity below (hidden, they left it indented; the owner, 2026-12-08);
      // and Redo and Change…'s row, so the gap under a sheet is the gap under a name.
      await declutter(page, [
        '[data-subject] > summary > span.min-w-0.truncate.text-muted',
        '[data-subject] > summary > button[aria-label^="Remove"]',
      ], ['[data-look-sheets]', '[data-sheet-tick]', '[data-subject] .fold-caret', '[data-sheet] > div:has(> [data-sheet-redo])'])
    }
    // Opened before recording: a page loading gives no screenshots.
    await page.goto(`/roleplay/${id}`)
    await page.locator('[data-open-cast]').waitFor()
    await clear(page)
    const result = await record(page, `sheets${suffix}`, async () => {
      await pause(page, 2000)
      // The Cast, the Look and the sheets as a timelapse, four frames a second, to the last.
      pace(250)
      for (let i = 0; i < 600; i++) {
        const s = await (await page.request.get(`/api/sessions/${id}`)).json()
        if (s.cast && s.look) break
        await pause(page, 1000)
      }
      // The drawer opens on the Cast's fields; the sheets are under the Look, below them: scrolled to,
      // and framed close from the top (the first take never showed them).
      await page.locator('[data-look-subjects]').waitFor()
      // From the first Person, not the switch above them, which the clean take takes out (nor their
      // list, laid out as `display: contents`, with no box of its own to frame).
      const first = page.locator('[data-look-subjects] [data-subject]').first()
      await first.evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await pause(page, 500)
      await closeUp(page, '[data-look-subjects] [data-subject]', { scale: 2, left: 0.2, top: 0.04 })
      await pause(page, 3000)
      await idle(page, id!)
      pace(0)
      await pause(page, 2000)
      // Down through all five, now made: the close-up holds one at a time.
      await page.locator('[data-look-subjects]').evaluate(async (el) => {
        let box: HTMLElement | null = el.parentElement
        while (box && box.scrollHeight <= box.clientHeight) box = box.parentElement
        if (!box) return
        for (let i = 0; i < 150; i++) {
          box.scrollTop += 12
          await new Promise((done) => setTimeout(done, 40))
        }
      })
      await pause(page, 2000)
    })
    // All five sheets in one tall still, for the edit's camera to move down.
    await wide(page)
    // The drawer's own scrolling box made tall enough to hold them all, and the still cropped to the
    // five People, from the first's name to the last's sheet (the first try was one window's worth).
    await tallEnough(page, ['div.overflow-y-auto:has(> [data-drawer-panel])'])
    const people = page.locator('[data-look-subjects] [data-subject]')
    const first = (await people.first().boundingBox())!
    const last = (await people.last().boundingBox())!
    mkdirSync(CAPTURES, { recursive: true })
    await page.screenshot({
      path: join(CAPTURES, `sheets${suffix}.png`),
      clip: { x: first.x, y: first.y, width: first.width, height: last.y + last.height - first.y },
      animations: 'disabled',
    })
    return result
  } finally {
    if (id) await page.request.delete(`/api/sessions/${id}`).catch(() => {})
    if (putBack) {
      // Settings as they were, read again so the version the PUT checks is the latest.
      const now = await (await page.request.get('/api/settings')).json()
      await page.request.put('/api/settings', { data: { ...now, features: { ...now.features, sheets: false } } })
    }
    await app.close()
  }
}
