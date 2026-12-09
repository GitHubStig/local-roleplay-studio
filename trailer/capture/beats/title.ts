/**
 * The Roleplay page's header with only the story's title (the owner, 2026-12-09: the band above the
 * stage looked empty, and the title fills it; "Roleplay" by it and the header's buttons left out, the
 * buttons coming in with the music beat), as a still for the edit to lay over each beat's take from
 * act 1's start to act 2's music: `title-clean.png`, at device scale 4, 5120 across, as the scroll's
 * stills, scaled down for the 2560 and 3840 takes. On a clone of 0b66.
 */
import { cloneMain, mainStory } from '../mainStory.ts'
import { declutter, openApp, pause, still } from '../record.ts'
import { cleanRoleplay } from '../clean.ts'

/** The header's buttons (the music player, Music, Look & Cast, the models), out of this still. */
const BUTTONS = ['[data-session-bar] > div:last-child']

export default async function title(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const app = await openApp('/', { ...opts, scale: 4 })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, 5, { speech: true })
    if (opts.clean) await cleanRoleplay(page)
    await declutter(page, BUTTONS)
    await page.goto(`/roleplay/${clone}`)
    await page.locator('[data-session-title]').waitFor()
    await pause(page, 600)
    const file = await still(page, `title${suffix}`, '[data-session-bar]')
    const box = (await page.locator('[data-session-bar]').boundingBox())!
    console.log('the header at', [box.x, box.y, box.width, box.height].map((v) => v * 4))
    return [{ file, framesASecond: 0 }]
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
