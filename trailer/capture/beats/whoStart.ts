/**
 * Act 1, who you play and Start Roleplay in one take, a variant of `who` then `start-click` (the
 * owner, 2026-12-08: a pan to Start Roleplay rather than a cut, to compare in the cut): Elara's chip
 * flipped to "you play", close, as `who` does; then the close-up glides, in the recording itself,
 * up to Start Roleplay, framed as `start-click` frames it, and it's clicked. The Session the click
 * makes is deleted after. The edit cuts from it to the story beginning (`start-picture`).
 */
import { BRIEF } from './brief.ts'
import { landOnTheTavern } from './expand.ts'
import { kaelPlays, SCENARIO_CLUTTER } from './who.ts'
import { idle } from '../mainStory.ts'
import { clickAndMark, closeUp, declutter, mark, openApp, pause, record, SCALE } from '../record.ts'

export default async function whoStart(opts: { dark?: boolean; clean?: boolean }) {
  let clicked: string | undefined
  const app = await openApp(`/scenario?brief=${encodeURIComponent(BRIEF)}`, {
    ...opts,
    routes: async (context) => {
      await landOnTheTavern(context, 0)
      await context.route(
        (url) => url.pathname === '/api/sessions',
        async (route) => {
          if (route.request().method() !== 'POST') return route.fallback()
          const response = await route.fetch()
          const json = await response.json()
          clicked = json.id
          await route.fulfill({ response, json })
        },
      )
    },
  })
  const { page } = app
  try {
    const kael = page.locator('[data-role="kael"]')
    const elara = page.locator('[data-role="elara"]')
    await kael.waitFor()
    if (opts.clean) await declutter(page, SCENARIO_CLUTTER)
    await kaelPlays(page)
    // Her row near the top of the People column, as `who` frames it.
    await elara.evaluate((el) => {
      el.scrollIntoView({ block: 'start' })
      let box = el.parentElement
      while (box && getComputedStyle(box).overflowY !== 'auto' && getComputedStyle(box).overflowY !== 'scroll') box = box.parentElement
      if (box) box.scrollTop -= 80
    })
    await page.mouse.move(0, 0)
    await closeUp(page, '[data-role="elara"]', { scale: 2.4, left: 0.3 })
    return await record(page, `whoStart${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`, async () => {
      await pause(page, 1500)
      const box = (await elara.boundingBox())!
      mark('click', 'you play', [Math.round((box.x + box.width / 2) * SCALE), Math.round((box.y + box.height / 2) * SCALE)])
      await elara.selectOption('player')
      await kael.selectOption('character')
      await pause(page, 1200)
      await closeUp(page, '[data-start-bar]', { scale: 2.2, left: 0.25 }, 1400)
      await pause(page, 500)
      await clickAndMark(page, '[data-start]', 'Start Roleplay')
      await page.mouse.move(0, 0)
      await pause(page, 1500)
    })
  } finally {
    if (clicked) {
      await idle(page, clicked).catch(() => {})
      await page.request.delete(`/api/sessions/${clicked}`).catch(() => {})
    }
    await app.close()
  }
}
