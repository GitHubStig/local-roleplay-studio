/**
 * Act 2, the voice beat's third way (the owner, 2026-12-08: all three made, to compare in the cut):
 * Speak replies switched on in the Session's settings, then Elara's first Message sent, and Kael's
 * line spoken by itself as his Reply arrives (`speak-replies`), so a viewer sees a line doesn't have
 * to be clicked, Frame after Frame. Speak replies speaks the line only, never the Thought, which is
 * heard only from its Listen.
 *
 * At Frame 2, not Frame 6: a live Reply comes out as 0b66's only at Frame 2 (from a cold Text
 * Model, as the message beat's does). 0b66's later Replies were each written with the one before
 * still in Ollama's cache, and Frames 2–3 beside its sheets' look-overs, which a replay can't
 * repeat: Messages 1–5 sent back to back from cold matched at Frame 2 and parted from Frame 3, twice
 * (2026-12-08). The switch's part can also be cut in before the voice beat at Frame 6.
 *
 * The line is spoken afresh (mlx-audio on the Mac), in the voice 0b66's takes were made in; when it
 * started playing is marked, and its clip is copied beside the capture. Its picture isn't 0b66's: the
 * app writes the line's delivery (a Text Model call) before the Image Prompt, which then comes out
 * otherwise (2 runs of 2, 2026-12-08), so the edit ends the shot before the picture forms (it does,
 * after the line has played).
 */
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright-core'
import { cloneMain, coldTextModel, idle, type Main, mainStory, pictureFile, renderAgain, sameAsMain } from '../mainStory.ts'
import { CAPTURES, clear, clickAndMark, closeUp, mark, openApp, pause, record, typeLikeAPerson, wide } from '../record.ts'

/** Kael's "A boat? In this weather…": Frame 2, as the app counts them. */
const FRAME = 1

/** Waits until the clone has a Frame `index`. */
async function hasFrame(page: Page, id: string, index: number): Promise<void> {
  for (let i = 0; i < 600; i++) {
    const s: Main = await (await page.request.get(`/api/sessions/${id}`)).json()
    if (s.frames.length > index) return
    await pause(page, 500)
  }
  throw new Error(`${id} never wrote Frame ${index + 1}`)
}

export default async function speak(opts: { dark?: boolean; rehearse?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  // Render replies on, as the message beat has it; Speak replies off until it's switched on here.
  const app = await openApp('/', { ...opts, store: { 'roleplay-render-replies': opts.rehearse ? '0' : '1' } })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    const sent = main.frames[FRAME].message!
    // Without the opening's spoken line, as act 1 and the message beat show it (no "with a sigh").
    clone = await cloneMain(page, main, FRAME - 1, { speech: false })
    if (!opts.rehearse) await renderAgain(page, clone, FRAME - 1)
    await page.goto(`/roleplay/${clone}`)
    await page.locator(`[data-exchange="${FRAME - 1}"]`).waitFor()
    await clear(page)
    await coldTextModel(main.settings.textModel)
    await pause(page, 1000)

    const line = `[data-exchange="${FRAME}"] [data-listen]`
    let played = false
    const made = await record(page, `speak-replies${suffix}`, async () => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-session-settings-button]', 'This Roleplay')
      const panel = '[data-session-settings] [data-pop-panel]'
      await page.locator(panel).waitFor()
      await clear(page)
      await closeUp(page, panel, 0.6)
      await pause(page, 1200)
      await clickAndMark(page, '[data-autoplay]', 'Speak replies')
      await clear(page)
      await pause(page, 1500)
      await wide(page)
      await page.keyboard.press('Escape')
      await page.locator(panel).waitFor({ state: 'detached' })
      await closeUp(page, '[data-floating-box]', 0.8)
      await clickAndMark(page, '[data-floating-box] textarea', 'Message box')
      await clear(page)
      await pause(page, 800)
      await typeLikeAPerson(page, sent, { seed: 2, slips: { [sent.indexOf('across') + 3]: 's' } })
      await pause(page, 600)
      mark('key', 'Enter')
      await page.keyboard.press('Enter')
      await wide(page)
      await hasFrame(page, clone!, FRAME)
      // Its line plays by itself once it's spoken.
      await page.locator(line).and(page.locator('[aria-label="Stop"]')).waitFor({ timeout: 180_000 })
      mark('plays', 'the line, spoken by Speak replies')
      played = true
      await page.locator(line).and(page.locator('[aria-label="Listen"]')).waitFor({ timeout: 60_000 })
      await idle(page, clone!)
      await pause(page, 2500)
    })

    const same = await sameAsMain(page, main, clone, FRAME)
    const s = await (await page.request.get(`/api/sessions/${clone}`)).json()
    const speech: string | undefined = s.frames[FRAME].speech?.file
    if (speech) copyFileSync(pictureFile(clone, speech), join(CAPTURES, `speak-replies${suffix}.mp3`))
    const note = `the Reply ${same.reply ? 'is' : "isn't"} 0b66's, the picture ${
      same.picture === undefined ? 'not rendered' : same.picture ? "is 0b66's" : "isn't 0b66's"
    }, the line ${played ? 'played by itself' : "didn't play"} (end the shot before the picture forms: written after the line is spoken, its Image Prompt isn't 0b66's)${speech ? ` (its clip copied as speak-replies${suffix}.mp3)` : ''}`
    return { ...made, note }
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
