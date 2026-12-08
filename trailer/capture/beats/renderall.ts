/**
 * Act 3's first beat, on the main story at Frame 6 (`render-all`): the Session's settings opened,
 * close; Krea 2 (on the Mac's mflux) picked and "6 Frames to render with Krea 2 · Render all"
 * clicked, then MOSS-Image (on the PC's ComfyUI) the same; the Queue opened from the rail, its long
 * list across two machines, the renders recorded as a timelapse to their end (`pace`: about ten
 * minutes, for the edit to speed up); Dismiss pressed, the list clearing at once. Then, a capture
 * of its own (`compare`): All Frames' Compare, its three columns of the same Frames by the three
 * models, scrolled down slowly.
 *
 * The Queue shows the clone's jobs only, answered in this browser as Home's list is: it shows every
 * Session's, and its Dismiss cancels every finished job it lists, which in the first take cleared
 * the machine's whole list of finished jobs (2026-12-08). Compare orders its columns by the model
 * that finished a picture first, so MOSS-Image (~25 s a Frame) came before Krea 2 (~100 s): off
 * camera, Krea 2's column is moved second with the app's own handle, its prompts hidden so the three
 * fit, and the Session switched back to Qwen-Image 2.1 Turbo, its own ("this Session's").
 *
 * Real renders: a clone of 0b66 taken back to Frame 6, without its Krea 2 and MOSS-Image pictures,
 * renders them again with 0b66's prompts and seed, so Frames 2, 4 and 5 should come out as 0b66's
 * (its note says whether they did; MOSS-Image's did, Krea 2's on mflux came out the same pictures
 * but not byte for byte, 2026-12-08). Heavy: Krea 2 needs ~34 GB on the Mac at ~100 s a Frame, so the
 * Text Model is unloaded first (ask the owner before a real run).
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { cloneMain, coldTextModel, idle, type Main, MAIN, mainStory, pictureFile, renderAgain } from '../mainStory.ts'
import { clear, clickAndMark, closeUp, mark, openApp, pace, pause, record, SCALE, wide } from '../record.ts'

/** The main story's latest Frame here: Frame 6, as act 2 left it. */
const LAST = 5
/** The models Render all is pressed for, in order, as the picker's values (backend/model). */
const MODELS = [
  { value: 'mflux/krea-2-lora', id: 'krea-2-lora', label: 'Krea 2' },
  { value: 'comfyui/moss-image', id: 'moss-image', label: 'MOSS-Image' },
]

/** What the Queue answers (`shared/jobs.ts`), as far as the filter needs it. */
interface Queue {
  sessions: { id: string }[]
  jobs: { sessionId: string }[]
  text: { session?: string }[]
}

const hashOf = (file: string) => createHash('md5').update(readFileSync(file)).digest('hex')

export default async function renderAll(opts: { dark?: boolean; rehearse?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  let clone: string | undefined
  // Render replies on, as act 2's browser had it, so the settings panel shows the same switches.
  const app = await openApp('/', {
    ...opts,
    store: { 'roleplay-render-replies': '1' },
    // The Queue as the clone's alone (and so is what its Dismiss can reach).
    routes: async (context) => {
      await context.route((url) => url.pathname === '/api/queue', async (route) => {
        if (route.request().method() !== 'GET') return route.fallback()
        const queue: Queue = await (await route.fetch()).json()
        await route.fulfill({
          json: {
            ...queue,
            sessions: queue.sessions.filter((x) => x.id === clone),
            jobs: queue.jobs.filter((j) => j.sessionId === clone),
            text: queue.text.filter((t) => t.session === clone),
          },
        })
      })
    },
  })
  const { page } = app
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, LAST, { speech: true, leaveOutModels: MODELS.map((m) => m.id) })
    // Frame 6's picture without its "Without the face pass" label, as the voice beat shows it.
    if (!opts.rehearse) await renderAgain(page, clone, LAST)
    // Room on the Mac for Krea 2: the Text Model isn't needed while it renders.
    await coldTextModel(main.settings.textModel)
    await page.goto(`/roleplay/${clone}`)
    await page.locator(`[data-exchange="${LAST}"]`).waitFor()
    await page.locator(`[data-tile="${LAST}"]`).click()
    await page.locator(`[data-exchange="${LAST}"][aria-current="true"]`).waitFor()
    await clear(page)
    await pause(page, 1000)

    const made = await record(page, `render-all${suffix}`, async () => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-session-settings-button]', 'This Roleplay')
      const panel = '[data-session-settings] [data-pop-panel]'
      await page.locator(panel).waitFor()
      await clear(page)
      await closeUp(page, panel, 0.5)
      for (const model of MODELS) {
        await pause(page, 1200)
        // A native select: Chromium draws its list outside the page, so the choice changes and the
        // edit's pointer clicks it.
        const picker = page.locator('[data-image-model]')
        const box = (await picker.boundingBox())!
        mark('click', model.label, [Math.round((box.x + box.width / 2) * SCALE), Math.round((box.y + box.height / 2) * SCALE)])
        await picker.selectOption(model.value)
        await page.locator('[data-image-model-to-render]', { hasText: model.label }).waitFor()
        await pause(page, 1500)
        if (!opts.rehearse) {
          await clickAndMark(page, '[data-image-model-render-all]', `Render all with ${model.label}`)
          await clear(page)
          await page.locator('[data-image-model-to-render]').waitFor({ state: 'detached' })
        }
        await pause(page, 1000)
      }
      await wide(page)
      await page.keyboard.press('Escape')
      await page.locator(panel).waitFor({ state: 'detached' })
      await pause(page, 1200)
      await clickAndMark(page, '[data-nav-queue]', 'Queue')
      await clear(page)
      await page.locator('[data-queue-panel]').waitFor()
      await pause(page, 3000)
      if (!opts.rehearse) {
        // The renders as a timelapse, two frames a second, to their end.
        pace(500)
        await idle(page, clone!)
        pace(0)
        await pause(page, 2000)
        await clickAndMark(page, '[data-queue-dismiss]', 'Dismiss')
        await clear(page)
        await pause(page, 2000)
      }
      await clickAndMark(page, '[data-nav-queue]', 'Queue')
      await clear(page)
      await page.locator('[data-queue-panel]').waitFor({ state: 'detached' })
      await pause(page, 1500)
    })

    // Off camera: the Session back on its own model, Compare open with Krea 2's column second and
    // the prompts hidden.
    await page.request.put(`/api/sessions/${clone}/image-model`, {
      data: { imageModel: 'qwen-image-2.1-turbo', imageBackend: 'comfyui' },
    })
    await page.reload()
    await page.locator(`[data-exchange="${LAST}"]`).waitFor()
    await page.locator('[data-all-frames-button]').click()
    await page.locator('[data-all-frames] [data-mode="compare"]').click()
    // Every model's column, not just the first: read early, Krea 2's wasn't there to move yet.
    await page.locator('[data-model-column]').nth(opts.rehearse ? 0 : MODELS.length).waitFor()
    const columns = async () => (await page.locator('[data-model-column]').allInnerTexts()).map((t) => t.trim())
    for (let i = 0; i < (opts.rehearse ? 0 : 3); i++) {
      const now = await columns()
      const krea = now.findIndex((t) => t.includes('Krea 2'))
      if (krea < 0) throw new Error(`No Krea 2 column in Compare: ${now.join(', ')}`)
      if (krea <= 1) break
      await page.locator('[data-model-column]').nth(krea).locator('[data-move-column]').focus()
      await page.keyboard.press('ArrowLeft')
      await pause(page, 300)
    }
    const toggle = page.locator('[data-toggle-prompts]')
    if ((await toggle.innerText()).includes('Hide')) await toggle.click()
    await page.locator('body').click({ position: { x: 1, y: 1 } }).catch(() => {})
    await clear(page)
    await pause(page, 1500)
    const order = (await columns()).join(', ')
    const compared = await record(page, `compare${suffix}`, async () => {
      await pause(page, 3000)
      // Down the rows slowly, for the edit to take what it needs.
      for (let i = 0; i < 60; i++) {
        await page.mouse.move(700, 400)
        await page.mouse.wheel(0, 12)
        await pause(page, 100)
      }
      await clear(page)
      await pause(page, 2000)
    })

    // Which of the renders are 0b66's own: Frames 2, 4 and 5 have pictures by both models there.
    const s: Main = await (await page.request.get(`/api/sessions/${clone}`)).json()
    const same: string[] = []
    for (const { id, label } of MODELS) {
      for (const f of main.frames.slice(0, LAST + 1)) {
        const theirs = f.pictures.find((p) => p.imageModel === id)
        const mine = s.frames[f.index]?.pictures.find((p) => p.imageModel === id)
        if (theirs && mine) {
          const match = hashOf(pictureFile(clone, mine.file)) === hashOf(pictureFile(MAIN, theirs.file))
          same.push(`${label} Frame ${f.index + 1} ${match ? 'is' : "isn't"} 0b66's`)
        }
      }
    }
    return [{ ...made, note: same.join(', ') || 'nothing rendered' }, { ...compared, note: `the columns: ${order}` }]
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
