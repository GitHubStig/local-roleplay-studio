/**
 * Act 1, who you play: on the tavern's Scenario page, Kael's chip flipping from "the Text Model
 * plays" to "you play", close, with Elara made the Character off screen (the page needs one). The
 * chip is a native select, whose list Chromium draws outside the page, so no list shows: the chip
 * changes, and the edit's pointer clicks it (the click is marked). His face and a Frame with Kael in
 * the player's seat come from Session a24f (the tavern played as Kael), not from here.
 */
import { BRIEF } from './brief.ts'
import { landOnTheTavern } from './expand.ts'
import { closeUp, mark, openApp, pause, record, SCALE } from '../record.ts'

export default async function who(opts: { dark?: boolean }) {
  const app = await openApp(`/scenario?brief=${encodeURIComponent(BRIEF)}`, {
    ...opts,
    routes: (context) => landOnTheTavern(context, 0),
  })
  const { page } = app
  try {
    const kael = page.locator('[data-role="kael"]')
    await kael.waitFor()
    await page.mouse.move(0, 0)
    await closeUp(page, '[data-role="kael"]', { scale: 2.4, left: 0.3 })
    return await record(page, `who${opts.dark ? '-dark' : ''}`, async () => {
      await pause(page, 1500)
      const box = (await kael.boundingBox())!
      mark('click', 'you play', [Math.round((box.x + box.width / 2) * SCALE), Math.round((box.y + box.height / 2) * SCALE)])
      await kael.selectOption('player')
      await page.locator('[data-role="elara"]').selectOption('character')
      await pause(page, 2000)
    })
  } finally {
    await app.close()
  }
}
