/**
 * Act 2's first beats, on the main story just begun: Elara's first Message typed and sent, Kael's
 * Reply arriving and its picture forming (`message`); then a pause, and Suggest writing her next
 * Message in the box (`suggest`).
 *
 * Both are the app's own, live, and come out as 0b66's: on a clone of 0b66 taken back to its
 * opening, from a cold Text Model, the Reply, its Image Prompt and Suggest's Message are 0b66's
 * word for word, and the picture renders as 0b66's byte for byte (`mainStory.ts`), so act 3 shows
 * the same Frames. Each recording says in its note whether it did. Kael's voice isn't heard yet
 * (Speak replies off), nor the music: the voice beat is the first sound besides typing. `--clean`
 * hides what a viewer would stop on (`clean.ts`): the box's ⋯ and undo, the picture's label, and
 * the rest. Both wide, 3840 across, as the edit's camera moves from act 1's framing down to the box
 * and back up to the Reply (the owner, 2026-12-09), rather than close-ups recorded as such.
 */
import type { Page } from 'playwright-core'
import { cloneMain, coldTextModel, idle, type Main, mainStory, renderAgain, sameAsMain } from '../mainStory.ts'
import { cleanRoleplay } from '../clean.ts'
import { clear, clickAndMark, mark, openApp, pause, record, typeLikeAPerson } from '../record.ts'

/** Both takes wide, 3840 across, for the edit's camera to move over. */
const WIDE = { width: 3840 }

/** Waits until the clone has `count` Frames, the Reply written, and its picture's jobs are done. */
async function replied(page: Page, id: string, count: number): Promise<void> {
  for (let i = 0; i < 600; i++) {
    const s: Main = await (await page.request.get(`/api/sessions/${id}`)).json()
    if (s.frames.length >= count) break
    await pause(page, 500)
  }
  await pause(page, 1500)
  await idle(page, id)
}

export default async function message(opts: { dark?: boolean; rehearse?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  // Render replies on, as the picture forming is the beat; a rehearsal only writes its Image Prompt.
  // At device scale 3, recorded 3840 wide: the edit's camera goes from act 1's framing down to the box
  // and back, pushing in on a wide take (the owner, 2026-12-09), which a 2560 one would blur.
  const app = await openApp('/', { ...opts, scale: 3, store: { 'roleplay-render-replies': opts.rehearse ? '0' : '1' } })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    const sent = main.frames[1].message!
    const suggested = main.frames[2].message!
    clone = await cloneMain(page, main, 0, { speech: false })
    // The opening's picture without its "Without the face pass" label, as act 1 left it.
    if (!opts.rehearse) await renderAgain(page, clone, 0)
    if (opts.clean) await cleanRoleplay(page)
    await page.goto(`/roleplay/${clone}`)
    await page.locator('[data-open-cast]').waitFor()
    const box = page.locator('[data-floating-box] textarea')
    await box.focus()
    await clear(page)
    await coldTextModel(main.settings.textModel)
    await pause(page, 800)

    const typed = await record(page, `message${suffix}`, async () => {
      await pause(page, 1500)
      // One slip, "acrs" put right to "across".
      await typeLikeAPerson(page, sent, { seed: 2, slips: { [sent.indexOf('across') + 3]: 's' } })
      await pause(page, 700)
      mark('key', 'Enter')
      await page.keyboard.press('Enter')
      await replied(page, clone!, 2)
      await pause(page, 2500)
    }, WIDE)
    const two = await sameAsMain(page, main, clone, 1)

    // A pause, then Suggest, from a cold Text Model again: the Image Prompt was written since.
    await coldTextModel(main.settings.textModel)
    await pause(page, 800)
    const suggesting = await record(page, `suggest${suffix}`, async () => {
      await pause(page, 2500)
      await clickAndMark(page, '[data-suggest]', 'Suggest')
      await clear(page)
      await page.locator('[data-suggesting]').waitFor()
      await page.locator('[data-suggesting]').waitFor({ state: 'detached', timeout: 120_000 })
      await pause(page, 3000)
    }, WIDE)
    const draft = await box.inputValue()

    const replyNote = `the Reply ${two.reply ? 'is' : "isn't"} 0b66's, the picture ${
      two.picture === undefined ? 'not rendered' : two.picture ? "is 0b66's" : "isn't 0b66's"
    }`
    const suggestNote = `the Message ${draft === suggested ? 'is' : "isn't"} 0b66's${draft === suggested ? '' : `: ${draft}`}`
    return [{ ...typed, note: replyNote }, { ...suggesting, note: suggestNote }]
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
