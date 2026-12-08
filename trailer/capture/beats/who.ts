/**
 * Act 1, who you play: on the tavern's Scenario page, Elara's chip flipping from "the Text Model
 * plays" to "you play", close, as the main story (0b66) is played as her, so the beat agrees with
 * Start Roleplay and act 2 (the owner, 2026-12-08: flipping Kael read as a contradiction, and his
 * Frames after it as the story begun). Kael is made the player off screen first, so there's a flip
 * to show, and made the Character again with it (the page needs one). The chip is a native select,
 * whose list Chromium draws outside the page, so no list shows: the chip changes, and the edit's
 * pointer clicks it (the click is marked). Playing Kael is for act 3's play-anyone run.
 */
import { BRIEF } from './brief.ts'
import { landOnTheTavern } from './expand.ts'
import type { Page } from 'playwright-core'
import { closeUp, declutter, mark, openApp, pause, record, SCALE } from '../record.ts'

/**
 * The Scenario page's Save menu, out of the clean takes of the page (the owner, 2026-12-08): a
 * player's tool, not what the beat shows.
 */
export const SCENARIO_CLUTTER = ['[data-save-menu-button]']

/**
 * Makes Kael the player and Elara the Character, as `who` sets up off screen before flipping her
 * back, so every shot before the flip (the story's stills too) shows the page as it is then.
 */
export async function kaelPlays(page: Page): Promise<void> {
  await page.locator('[data-role="kael"]').selectOption('player')
  await page.locator('[data-role="elara"]').selectOption('character')
}

export default async function who(opts: { dark?: boolean; clean?: boolean }) {
  const app = await openApp(`/scenario?brief=${encodeURIComponent(BRIEF)}`, {
    ...opts,
    routes: (context) => landOnTheTavern(context, 0),
  })
  const { page } = app
  try {
    const kael = page.locator('[data-role="kael"]')
    const elara = page.locator('[data-role="elara"]')
    await kael.waitFor()
    if (opts.clean) await declutter(page, SCENARIO_CLUTTER)
    await kaelPlays(page)
    // Her row near the top of the People column (which scrolls on its own), as Kael's sits when
    // the page opens, so the header and Start Roleplay stay in the shot.
    await elara.evaluate((el) => {
      el.scrollIntoView({ block: 'start' })
      let box = el.parentElement
      while (box && getComputedStyle(box).overflowY !== 'auto' && getComputedStyle(box).overflowY !== 'scroll') box = box.parentElement
      if (box) box.scrollTop -= 80
    })
    await page.mouse.move(0, 0)
    await closeUp(page, '[data-role="elara"]', { scale: 2.4, left: 0.3 })
    return await record(page, `who${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`, async () => {
      await pause(page, 1500)
      const box = (await elara.boundingBox())!
      mark('click', 'you play', [Math.round((box.x + box.width / 2) * SCALE), Math.round((box.y + box.height / 2) * SCALE)])
      await elara.selectOption('player')
      await kael.selectOption('character')
      await pause(page, 2000)
    })
  } finally {
    await app.close()
  }
}
