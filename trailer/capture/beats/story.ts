/**
 * "The story" and "The People", after Expanding: the tavern's Scenario page as stills, not video,
 * as nothing on it moves; the edit's camera slides over them (down the story to the Opening and
 * Place, across the People, ending on Elara's chip, where the edit's pointer flips it, then up to Start Roleplay), with Kael as the player, as the page is before the flip. At device scale 4, 5120 px wide, so a push in of
 * 2–3× stays sharp, and each column whole, though it scrolls on the page: the story, the People
 * (every Person), and the bar with Start Roleplay, plus the whole page as it first shows; and for
 * the pan up to Start Roleplay, the People after Elara's flip.
 */
import { BRIEF } from './brief.ts'
import { landOnTheTavern } from './expand.ts'
import type { Page } from 'playwright-core'
import { declutter, openApp, still, tallEnough } from '../record.ts'

/**
 * The Scenario page's Save menu, out of the clean takes of the page (the owner, 2026-12-08): a
 * player's tool, not what the beat shows.
 */
export const SCENARIO_CLUTTER = ['[data-save-menu-button]']

/**
 * Makes Kael the player and Elara the Character, so the stills before Elara's flip show the page as
 * it is then (the owner, 2026-12-08: the main story is played as her, so her chip is the one that
 * flips to "you play").
 */
async function kaelPlays(page: Page): Promise<void> {
  await page.locator('[data-role="kael"]').selectOption('player')
  await page.locator('[data-role="elara"]').selectOption('character')
}

const STORY = 'section[aria-label="The story"]'
const PEOPLE = 'section[aria-label="People"]'

export default async function story(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const app = await openApp(`/scenario?brief=${encodeURIComponent(BRIEF)}`, {
    ...opts,
    scale: 4,
    routes: (context) => landOnTheTavern(context, 0),
  })
  const { page } = app
  try {
    await page.locator(PEOPLE).waitFor()
    if (opts.clean) await declutter(page, SCENARIO_CLUTTER)
    // As the page is before Elara's chip flips to "you play".
    await kaelPlays(page)
    await page.mouse.move(0, 0)
    const made = [await still(page, `story-page${suffix}`)]
    made.push(await still(page, `story-bar${suffix}`, '[data-start-bar]'))
    await tallEnough(page, [STORY, PEOPLE])
    made.push(await still(page, `story-story${suffix}`, STORY))
    made.push(await still(page, `story-people${suffix}`, PEOPLE))
    // For the pan from Elara up to Start Roleplay (the owner, 2026-12-09: a camera over stills, not
    // the page's close-up slid in the recording): the People after the flip.
    // (Start Roleplay looks the same hovered, so the page still serves for its click.)
    await page.locator('[data-role="elara"]').selectOption('player')
    await page.locator('[data-role="kael"]').selectOption('character')
    await page.mouse.move(0, 0)
    made.push(await still(page, `story-people-flipped${suffix}`, PEOPLE))
    return made.map((file) => ({ file, framesASecond: 0 }))
  } finally {
    await app.close()
  }
}
