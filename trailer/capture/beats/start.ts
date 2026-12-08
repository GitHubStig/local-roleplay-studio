/**
 * Act 1's last beat: Start Roleplay clicked on the tavern's Scenario page (`start-click`), then
 * Kael's opening Frame with its picture forming beside it (`start-picture`).
 *
 * The opening is the main story's own (Session 0b66), as act 2 goes on in 0b66 and its strip
 * shows 0b66's Frame 1: a clone of 0b66 taken back by the app's Undo to its opening Frame alone,
 * its picture rendered again while recording (Re-render pressed in the page; queued through the
 * API, the page didn't know of the job and showed no picture forming), which forms from a blur as any render does and,
 * with the same Image Prompt, seed and Image Model, comes out as 0b66's, byte for byte (checked).
 * A live Begin couldn't be: on a restarted clone, the Reply came out as 0b66's in 3 runs of 10 and
 * the picture in 1, run back to back (the owner picked this over faking the stream, 2026-12-07);
 * the cause, found later, was Ollama's prompt cache: from a cold Text Model they repeat
 * (`mainStory.ts`). So the Reply is already there as the picture forms;
 * the edit can bring its parts in one by one, as the app shows them. The clone and the click's
 * own Session are deleted after.
 */
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { BRIEF } from './brief.ts'
import { landOnTheTavern } from './expand.ts'
import { cloneMain, idle, mainStory, pictureFile, renderAgain, sameAsMain } from '../mainStory.ts'
import { CAPTURES, clickAndMark, closeUp, openApp, pause, record } from '../record.ts'

export default async function start(opts: { dark?: boolean }) {
  const suffix = opts.dark ? '-dark' : ''
  const made = []

  // The click, on the Scenario page; the Session it makes isn't kept.
  let clicked: string | undefined
  const scenario = await openApp(`/scenario?brief=${encodeURIComponent(BRIEF)}`, {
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
  try {
    const { page } = scenario
    await page.locator('[data-start]').waitFor()
    await page.mouse.move(0, 0)
    await closeUp(page, '[data-start-bar]', { scale: 2.2, left: 0.25 })
    made.push(
      await record(page, `start-click${suffix}`, async () => {
        await pause(page, 1200)
        await clickAndMark(page, '[data-start]', 'Start Roleplay')
        await page.mouse.move(0, 0)
        await pause(page, 1500)
      }),
    )
    if (clicked) {
      await idle(page, clicked).catch(() => {})
      await page.request.delete(`/api/sessions/${clicked}`)
    }
  } finally {
    await scenario.close()
  }

  // The opening Frame, on a clone of the main story undone back to it, its picture rendered again.
  const app = await openApp('/', opts)
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, 0, { speech: false })
    await renderAgain(page, clone, 0)
    await page.goto(`/roleplay/${clone}`)
    await page.locator('[data-open-cast]').waitFor()
    await page.mouse.move(0, 0)
    await pause(page, 1500)
    made.push(
      await record(page, `start-picture${suffix}`, async () => {
        await pause(page, 600)
        // The app's own Re-render, as a player presses it (and the page then follows the job): its
        // toolbar shows with the pointer over the picture.
        await page.locator('[data-picture-image]').first().hover()
        await pause(page, 400)
        await clickAndMark(page, '[data-render-button]', 'Re-render')
        await page.mouse.move(0, 0)
        await pause(page, 1500)
        await idle(page, clone!)
        await pause(page, 2500)
      }),
    )
    const { picture: same } = await sameAsMain(page, main, clone, 0)
    const s = await (await page.request.get(`/api/sessions/${clone}`)).json()
    const mine = s.frames[0].pictures.find((p: { imageModel: string }) => p.imageModel === s.settings.imageModel)
    copyFileSync(pictureFile(clone, mine.file), join(CAPTURES, `start-picture${suffix}.png`))
    const note = `the picture ${same ? 'is' : "isn't"} 0b66's, ${s.frames.length} Frame`
    return made.map((m) => ({ ...m, note }))
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
