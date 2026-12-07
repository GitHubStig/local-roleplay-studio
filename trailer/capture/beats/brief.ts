/**
 * Act 1's first beat: a close-up of Your own brief on Home, the caret blinking while someone
 * thinks, then the Brief typed in, with a slip put right. Stops before Open: Expanding is the next
 * beat's. Recorded close, so it's sharp; the composition tilts it, softens it and speeds it as it
 * needs.
 */
import { closeUp, openApp, pause, record, typeLikeAPerson } from '../record.ts'

/**
 * What's typed: the owner's to change. Naming the barkeep gave Expand two People in 3 runs of 3;
 * without, one in a run of 3 (2026-12-07).
 */
export const BRIEF =
  'a smugglers tavern on a stormy night. i need the barkeep to get me a boat across before dawn'

export default async function brief(opts: { dark?: boolean }) {
  const app = await openApp('/', opts)
  try {
    await closeUp(app.page, '[data-own-brief]', 0.75)
    await app.page.locator('[data-brief]').click()
    return await record(app.page, `brief${opts.dark ? '-dark' : ''}`, async () => {
      await pause(app.page, 3000)
      await typeLikeAPerson(app.page, BRIEF, { slips: { 13: 'ts' }, seed: 1 })
      await pause(app.page, 1500)
    })
  } finally {
    await app.close()
  }
}
