/**
 * Act 1's last beat: Start Roleplay clicked on the tavern's Scenario page (`start-click`), then the
 * story beginning (`start-picture`): Begin pressed, Kael's opening Reply streaming in, and his
 * picture forming in the empty frame (the owner, 2026-12-08: a Reply already there and a picture
 * only re-forming started the Roleplay too quickly).
 *
 * Live, and the main story's own (Session 0b66), as act 2 goes on in it: a clone of 0b66 taken back
 * to its Cast by the app's Restart, begun from a cold Text Model, writes 0b66's opening Reply word
 * for word (3 runs of 3, 2026-12-08; run back to back, without unloading, it did in 3 of 10, as
 * Ollama reused the run before's prompt: `mainStory.ts`), and the picture renders on the PC's
 * ComfyUI as 0b66's when its Image Prompt is; the note says whether both were. `--clean` hides what
 * says the same news again (`CLUTTER`). The clone and the click's own Session are deleted after.
 */
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { BRIEF } from './brief.ts'
import { landOnTheTavern } from './expand.ts'
import { cloneMain, coldTextModel, idle, type Main, mainStory, pictureFile, sameAsMain } from '../mainStory.ts'
import { CAPTURES, clickAndMark, closeUp, declutter, openApp, pause, record } from '../record.ts'

/**
 * What a clean take hides while the opening is written and pictured (the owner, 2026-12-08): the
 * picture's label and Prompt, its line of work ("Render by Qwen-Image 2.1 Turbo · ComfyUI ·
 * Render…") and progress bar, the sweep round its edge and the strip's tile, "Frame 1 is being
 * written" in the empty frame (its dashed outline stays, for the picture to form in), and "Kael is
 * starting the scene…" by the title.
 */
const CLUTTER = ['span[role="status"].animate-pulse', '[data-picture-label]', '[data-open-prompt]', '[data-frame-jobs-line]', '[data-jobs-line]', '[data-jobs-progress]']
const FADE = ['.render-sweep::after', '.render-sweep::before', '[data-not-pictured] > div']

export default async function start(opts: { dark?: boolean; rehearse?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.rehearse ? '-rehearsal' : ''}`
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

  // The opening, live: a clone of the main story taken back to its Cast (the app's Restart), Begin
  // pressed from a cold Text Model, Kael's Reply streaming in and his picture forming from nothing.
  const app = await openApp('/', { ...opts, store: { 'roleplay-render-replies': opts.rehearse ? '0' : '1' } })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, 0, { speech: false })
    const restarted = await page.request.post(`/api/sessions/${clone}/restart`, { data: {} })
    if (!restarted.ok()) throw new Error(`Restart: ${restarted.status()} ${await restarted.text()}`)
    if (opts.clean) await declutter(page, CLUTTER, [], FADE)
    await page.goto(`/roleplay/${clone}`)
    await page.locator('[data-begin]').waitFor()
    // The Look & Cast drawer opens itself for the Cast's review: closed, as the player would.
    if (await page.locator('[data-drawer-panel="cast"]').isVisible()) await page.keyboard.press('Escape')
    await page.mouse.move(0, 0)
    await coldTextModel(main.settings.textModel)
    await pause(page, 1000)
    made.push(
      await record(page, `start-picture${suffix}`, async () => {
        await pause(page, 1200)
        await clickAndMark(page, '[data-begin]', 'Begin')
        await page.mouse.move(0, 0)
        for (let i = 0; i < 600; i++) {
          const s: Main = await (await page.request.get(`/api/sessions/${clone}`)).json()
          if (s.frames.length >= 1) break
          await pause(page, 500)
        }
        await pause(page, 1500)
        await idle(page, clone!)
        await pause(page, 3000)
      }),
    )
    const { reply, picture } = await sameAsMain(page, main, clone, 0)
    const note = `the Reply ${reply ? 'is' : "isn't"} 0b66's, the picture ${
      picture === undefined ? 'not rendered' : picture ? "is 0b66's" : "isn't 0b66's"
    }`
    const s: Main = await (await page.request.get(`/api/sessions/${clone}`)).json()
    const mine = s.frames[0]?.pictures.find((p) => p.imageModel === s.settings.imageModel)
    if (mine) copyFileSync(pictureFile(clone, mine.file), join(CAPTURES, `start-picture${suffix}.png`))
    return made.map((m) => ({ ...m, note }))
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
