/**
 * Act 1's second beat: the Brief typed (as `brief` left it), Open clicked, and the Scenario page
 * Expanding it: the spinner and the line about the People, close; then the filled page, whole,
 * for a few seconds. One recording for the edit to cut: the spinner and the word are the beat
 * (2–3 s), what follows is there for "The story" and "The People".
 *
 * The Expand is answered in this browser with the tavern example Scenario, so the beat lands on
 * the story the trailer follows (Kael behind the bar, Elara at the door): a real Expand named its
 * own people, with Kael the traveller in four takes of four (2026-12-07, the owner: fake it). The
 * page, its spinner and its words are the app's own. Nothing is saved: the draft is this
 * browser's, gone when it closes.
 */
import { BELOW_THE_BRIEF, BRIEF } from './brief.ts'
import type { BrowserContext } from 'playwright-core'
import { clickAndMark, closeUp, declutter, openApp, pause, record, sayInstead, wide } from '../record.ts'

/** The Scenario the Expand lands on, and how long it seems to take. */
const LANDS_ON = 'the-rain-soaked-tavern'
const EXPANDING_MS = 6000

/** Answers the Scenario page's Expand, in this browser, with the tavern after `ms`. */
export async function landOnTheTavern(context: BrowserContext, ms = EXPANDING_MS): Promise<void> {
  await context.route('**/api/scenarios/expand', async (route) => {
    const scenario = await (await context.request.get(`/api/scenarios/${LANDS_ON}`)).json()
    await new Promise((done) => setTimeout(done, ms))
    await route.fulfill({ json: { scenario, suggestions: [] } })
  })
}

export default async function expand(opts: { dark?: boolean; take?: number; clean?: boolean }) {
  const app = await openApp('/', { ...opts, routes: (context) => landOnTheTavern(context) })
  const { page } = app
  try {
    if (opts.clean) {
      await declutter(page, BELOW_THE_BRIEF)
      // The app's line names the Text Model and what it's doing; the trailer says only this.
      await sayInstead(page, [{ selector: '[data-expand-status] > span.text-muted', text: 'Expanding…' }])
    }
    await page.locator('[data-brief]').fill(BRIEF)
    await closeUp(page, '[data-own-brief]', 0.75)
    const name = `expand${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.take ? `-${opts.take}` : ''}`
    const made = await record(page, name, async () => {
      await pause(page, 1200)
      await clickAndMark(page, '[data-open-brief]', 'Open')
      // Off the page, so nothing on the next shows as hovered.
      await page.mouse.move(0, 0)
      const status = page.locator('[data-expand-status]')
      await status.waitFor()
      await closeUp(page, '[data-expand-status]', { scale: 1.7, left: 0.08 })
      await status.waitFor({ state: 'detached', timeout: 180_000 })
      await wide(page)
      await pause(page, 4000)
    })
    // What this take's Expand made, to pick from: the draft this browser keeps.
    const draft = JSON.parse(await page.evaluate(() => localStorage.getItem('scenario-draft') ?? 'null'))
    const s = draft?.scenario
    return { ...made, note: s ? `${s.title}; ${s.people.map((p: { name: string }) => p.name).join(', ')}` : 'no draft' }
  } finally {
    await app.close()
  }
}
