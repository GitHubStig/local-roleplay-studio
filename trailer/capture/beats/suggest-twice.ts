/**
 * Act 2's Suggest pressed twice (the owner, 2026-12-09: a player may not like what Suggest writes,
 * and pressing it again writes another), a variant beside the one press. Each press of Suggest is
 * seeded afresh (`server/text/seeded.ts`: the same call again gets a new seed), and the first press
 * on a clone writes 0b66's Message, which the story goes on from. So here Suggest is pressed once off
 * camera, and the box emptied again, so the first press on camera writes another Message; then it's
 * pressed again, and the edit carries on from that second press with the one-press take
 * (`suggest-clean`), which writes 0b66's: the same page at Frame 2, both wide (3840 across) and clean.
 * On a clone of 0b66 taken back to Frame 2.
 */
import { cloneMain, mainStory } from '../mainStory.ts'
import { cleanRoleplay } from '../clean.ts'
import { clear, clickAndMark, openApp, pause, record } from '../record.ts'

/** Frame 2, as the app counts them, where Suggest is pressed. */
const FRAME = 1

export default async function suggestTwice(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const app = await openApp('/', { ...opts, scale: 3 })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, FRAME, { speech: false })
    if (opts.clean) await cleanRoleplay(page)
    await page.goto(`/roleplay/${clone}`)
    await page.locator(`[data-tile="${FRAME}"]`).click()
    await page.locator(`[data-exchange="${FRAME}"][aria-current="true"]`).waitFor()
    const box = page.locator('[data-floating-box] textarea')
    const written = async () => {
      await page.locator('[data-suggesting]').waitFor()
      await page.locator('[data-suggesting]').waitFor({ state: 'detached', timeout: 120_000 })
    }

    // Off camera: the first press, 0b66's Message, then the box emptied again.
    await page.locator('[data-suggest]').click()
    await written()
    const first = await box.inputValue()
    await box.fill('')
    await box.focus()
    await clear(page)
    await pause(page, 1200)

    let second = ''
    const made = await record(page, `suggest-twice${suffix}`, async () => {
      await pause(page, 2500)
      await clickAndMark(page, '[data-suggest]', 'Suggest')
      await clear(page)
      await written()
      second = await box.inputValue()
      await pause(page, 3000)
      await clickAndMark(page, '[data-suggest]', 'Suggest again')
      await clear(page)
      await written()
      await pause(page, 1500)
    }, { width: 3840 })
    const third = await box.inputValue()
    return [{
      ...made,
      note: `off camera: ${first === main.frames[2].message ? "0b66's" : `not 0b66's: ${first}`}; on camera: "${second}", then "${third}"`,
    }]
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
