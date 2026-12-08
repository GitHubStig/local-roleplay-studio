/**
 * "The story" and "The People", after Expanding: the tavern's Scenario page as stills, not video,
 * as nothing on it moves; the edit's camera slides over them (down the story to the Opening and
 * Place, across the People, ending on Elara's chip, where `who` flips it), with Kael as the player, as the page is before the flip. At device scale 4, 5120 px wide, so a push in of
 * 2–3× stays sharp, and each column whole, though it scrolls on the page: the story, the People
 * (every Person), and the bar with Start Roleplay, plus the whole page as it first shows.
 */
import { BRIEF } from './brief.ts'
import { landOnTheTavern } from './expand.ts'
import { kaelPlays, SCENARIO_CLUTTER } from './who.ts'
import { declutter, openApp, still, tallEnough } from '../record.ts'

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
    // As the page is before `who` flips Elara to "you play".
    await kaelPlays(page)
    await page.mouse.move(0, 0)
    const made = [await still(page, `story-page${suffix}`)]
    made.push(await still(page, `story-bar${suffix}`, '[data-start-bar]'))
    await tallEnough(page, [STORY, PEOPLE])
    made.push(await still(page, `story-story${suffix}`, STORY))
    made.push(await still(page, `story-people${suffix}`, PEOPLE))
    return made.map((file) => ({ file, framesASecond: 0 }))
  } finally {
    await app.close()
  }
}
