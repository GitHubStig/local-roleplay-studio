/**
 * Act 1's first beat: Home, the caret blinking in Your own brief while someone thinks, then the
 * Brief typed in, with a slip put right. Stops before Open: Expanding is the next beat's. Twice:
 * the whole of Home, and a close-up of the box recorded as such, so it's sharp; the composition
 * tilts them, blurs all but the box, and speeds them as it needs.
 */
import { closeUp, openApp, pause, record, typeLikeAPerson } from '../record.ts'

/** What's typed: the owner's to change. */
export const BRIEF = 'a smugglers tavern on a stormy night. i need a boat across before dawn'

export default async function brief(opts: { dark?: boolean }) {
  const made = []
  for (const close of [false, true]) {
    const app = await openApp('/', opts)
    try {
      if (close) await closeUp(app.page, '[data-own-brief]', 0.75)
      await app.page.locator('[data-brief]').click()
      const name = `brief${close ? '-close' : ''}${opts.dark ? '-dark' : ''}`
      made.push(
        await record(app.page, name, async () => {
          await pause(app.page, 3000)
          await typeLikeAPerson(app.page, BRIEF, { slips: { 13: 'ts' }, seed: 1 })
          await pause(app.page, 1500)
        }),
      )
    } finally {
      await app.close()
    }
  }
  return made
}
