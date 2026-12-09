/**
 * Act 2's last beat: the page's Music switch flipped on, so a Cue plays out of the act.
 *
 *   clean   wide, 5120 across (device scale 4), at Frame 6 with the transcript at its end: the page
 *           as the voice beat's clean take leaves it, so the edit's camera rises from Kael's line to
 *           the header's switch without a cut (the owner, 2026-12-09). The header whole: with
 *           Look & Cast and the Image Model's button hidden it looked emptied, as if something were
 *           kept back (the owner); the header given an icon on Look & Cast and dividers between its
 *           groups for it, in the app
 *   else    the earlier take: close on the switch at Frame 3, the last under the first Cue
 *
 * Chromium records no sound: the click is marked, and when the switch shows on (`plays`, with the
 * Cue's file), for the edit to lay a Cue there. The app turns a Cue on with a 1 s fade from its
 * start (`TURN_ON_FADE`). Nothing on screen names the Cue, so the edit can lay Frame 6's own
 * (aa77b6bf, driving, a squeezebox) or the first (d8fd89e9, fiddle and cello, the owner's pick):
 * both are cut, to compare (the owner, 2026-12-09).
 */
import { cloneMain, mainStory } from '../mainStory.ts'
import { clear, clickAndMark, closeUp, mark, openApp, pause, record } from '../record.ts'
import { cleanRoleplay } from '../clean.ts'

/** Kael's "Careful with the grip, mistress…": Frame 6, as the app counts them; the voice beat's. */
const FRAME = 5
/** The earlier take's: Frame 3, the last under the first Cue. */
const MUSIC_FRAME = 2

export default async function music(opts: { dark?: boolean; rehearse?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  const app = await openApp('/', { ...opts, ...(opts.clean && { scale: 4 }) })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, FRAME, { speech: true })
    if (opts.clean) await cleanRoleplay(page)
    await page.goto(`/roleplay/${clone}`)
    await page.locator(`[data-exchange="${FRAME}"] [data-reply]`).waitFor()
    const at = opts.clean ? FRAME : MUSIC_FRAME
    await page.locator(`[data-tile="${at}"]`).click()
    await page.locator(`[data-exchange="${at}"][aria-current="true"]`).waitFor()
    await clear(page)
    await pause(page, 1500)
    if (opts.clean) {
      // The transcript at its end, as the scroll's stills and the voice take leave it.
      await page.locator('[data-transcript]').evaluate((el) => (el.scrollTop = el.scrollHeight))
    } else {
      await closeUp(page, '[data-music-player]', { scale: 3 })
    }
    await pause(page, 800)
    let file: string | null = null
    const made = await record(page, `music${suffix}`, async () => {
      await pause(page, 2000)
      await clickAndMark(page, '[data-music-toggle]', 'Music on')
      await page.locator('[data-music-toggle][aria-pressed="true"]').waitFor()
      file = await page.locator('[data-music-toggle]').getAttribute('data-music-file')
      mark('plays', file ?? undefined)
      await clear(page)
      await pause(page, 5000)
    }, opts.clean ? { width: 5120 } : {})
    return [{ ...made, note: `the Cue playing: ${file}` }]
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
