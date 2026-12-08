/**
 * Act 2's last beats, on the main story at Frame 6, Kael's "Careful with the grip, mistress…": his
 * Thoughts, then his voice, the first sound besides typing; then the music switched on in the page.
 *
 *   voice       the Thoughts heard whispered (Listen beside them), then the line
 *   voice-line  the Thoughts read only, then the line
 *   music       the page's Music switch flipped on, close, its Cue playing
 *
 * Chromium records no sound: each Listen and the switch are marked (`<name>.json`), for the edit to
 * lay the Frame's own clips under them from 0b66's folder (its note names them; the line cut at
 * ~7.3 s, after "Now stay quiet.", the owner, 2026-12-07). A clone of 0b66 taken back to Frame 6,
 * with its spoken lines, so the strip and the transcript are the main story's.
 */
import type { Page } from 'playwright-core'
import { cloneMain, mainStory, renderAgain } from '../mainStory.ts'
import { clear, clickAndMark, closeUp, mark, openApp, pause, record, wide } from '../record.ts'

/** Kael's "Careful with the grip, mistress…": Frame 6, as the app counts them. */
const FRAME = 5

/** Clicks a Listen, marks when its clip (`file`) starts playing, and waits for it to end. */
async function listen(page: Page, selector: string, what: string, file: string): Promise<void> {
  const button = page.locator(selector).first()
  await clickAndMark(page, selector, what)
  await clear(page)
  await button.and(page.locator('[aria-label="Stop"]')).waitFor({ timeout: 30_000 })
  mark('plays', file)
  await button.and(page.locator('[aria-label="Listen"]')).waitFor({ timeout: 60_000 })
}

export default async function voice(opts: { dark?: boolean; rehearse?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  const app = await openApp('/', opts)
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    const frame = main.frames[FRAME]
    clone = await cloneMain(page, main, FRAME, { speech: true })
    // Its picture without its "Without the face pass" label.
    if (!opts.rehearse) await renderAgain(page, clone, FRAME)
    await page.goto(`/roleplay/${clone}`)
    const reply = `[data-exchange="${FRAME}"] [data-reply]`
    await page.locator(reply).waitFor()
    // The clone opens on the Frame 0b66 was left on (the opening), whose picture and music the
    // page would show: Frame 6 picked in the strip, off camera, as a player would.
    await page.locator(`[data-tile="${FRAME}"]`).click()
    await page.locator(`[data-exchange="${FRAME}"][aria-current="true"]`).waitFor()
    await clear(page)
    await pause(page, 1500)

    const made = []
    for (const [name, thought] of [['voice', true], ['voice-line', false]] as const) {
      await closeUp(page, reply, 0.85)
      await pause(page, 800)
      made.push({
        ...await record(page, `${name}${suffix}`, async () => {
          await pause(page, 2500)
          if (thought) {
            await listen(page, `${reply} [data-listen-thought]`, 'Listen to the Thoughts', frame.thoughtSpeech!.file)
            await pause(page, 900)
          }
          await listen(page, `${reply} [data-listen]`, 'Listen', frame.speech!.file)
          await pause(page, 1500)
        }),
        note: `the clips: ${thought ? `${frame.thoughtSpeech?.file}, then ` : ''}${frame.speech?.file}`,
      })
    }

    await wide(page)
    await closeUp(page, '[data-music-player]', { scale: 3 })
    await pause(page, 800)
    let file: string | null = null
    const music = await record(page, `music${suffix}`, async () => {
      await pause(page, 2000)
      await clickAndMark(page, '[data-music-toggle]', 'Music on')
      await clear(page)
      await page.locator('[data-music-toggle][aria-pressed="true"]').waitFor()
      file = await page.locator('[data-music-toggle]').getAttribute('data-music-file')
      await pause(page, 5000)
    })
    made.push({ ...music, note: `the Cue playing: ${file}` })
    return made
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
