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
 *
 * `--clean` (2026-12-09): wide (5120 across, device scale 4) and clean, as act 2's takes, opening on
 * the page as act 2 ends it (Frame 6, the transcript at its end, the Music on) so the edit's camera
 * pushes in on the settings rather than the recording. Hidden: the clean list (`clean.ts`); the
 * Text Model's row, the steps and the line under each switch; the Queue's "Full page" and its footer
 * (finished jobs, Dismiss, Cancel all), Dismiss not pressed (2026-12-09; the take of that day pressed
 * it, and the edit covers the footer); in Compare, the chip row with Export,
 * the column handles, "· this Session's", "Prompts ›" and the stars. "Krea 2 + LoRA" reads "Krea 2",
 * and the machines in the Queue's rows "This Mac" and "The PC" (the takes of 2026-12-09 say "This
 * machine": taken before the owner named it). The rail's badge shows, counting the renders up
 * (the clean list hides it): the rail comes into the trailer here, with the Queue (the owner,
 * 2026-12-09: each part of the page shown as its feature comes in, and kept).
 *
 * `RENDERALL_SETTINGS=1` with `--clean` (2026-12-09): the settings alone (`render-all-settings-clean`),
 * their switches (Render replies, Speak replies, Score as you play, Faces after each render) taken
 * out too, as the trailer hasn't come to them (the owner), for the edit to cut from to the full
 * take's Queue. Render all is pressed for real (the line under the picker goes as the jobs queue),
 * and the jobs cancelled at once: Krea 2's as soon as it's pressed, MOSS-Image's once the panel has
 * closed (cancelled while it's open, its line would come back on camera). No Compare.
 *
 * `RENDERALL_THEME=1` with `--clean` (2026-12-11): act 3's opening instead (`theme-switch-clean`), the
 * trailer turning dark (the owner: one screen, the theme switched, every take after it dark): the same
 * page as act 2 ends it, light, and the rail's theme button pressed to Dark. Nothing rendered but
 * Frame 6 again, as for the other takes; the Text Model left loaded.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { cloneMain, coldTextModel, idle, type Main, MAIN, mainStory, pictureFile, renderAgain } from '../mainStory.ts'
import { cleanRoleplay } from '../clean.ts'
import { clear, clickAndMark, closeUp, declutter, frameScale, mark, openApp, pace, pause, record, renameText, wide } from '../record.ts'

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

/** What the clean take hides in the Session's settings and the Queue, besides the clean list. */
const SETTINGS = [
  '[data-session-settings] [data-pop-panel] label:has([data-text-model])',
  '[data-image-steps]',
  '[data-session-settings] [data-pop-panel] span.flex-col > span.text-sm',
]
/** The settings' switches, for the settings-only take: the trailer hasn't come to them yet. */
const SWITCHES = '[data-session-settings] [data-pop-panel] div.flex.flex-col.gap-3.border-t'
/** The Queue's "Full page", and its footer whole: Dismiss is pointless in the video (the owner, 2026-12-09). */
const QUEUE = ['[data-full-queue]', '[data-queue-panel] footer']
/** And in Compare: hidden, then taken out so the rest closes up. */
const COMPARE = ['[data-toggle-prompts]', '[data-star]', '[data-thumbnail]']
const COMPARE_OUT = ['[data-model-chips]', '[data-move-column]', '[data-model-column] span.font-normal.text-muted']

export default async function renderAll(opts: { dark?: boolean; rehearse?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  const wideTake = opts.clean ? { width: 5120 } : {}
  const settingsOnly = opts.clean && process.env.RENDERALL_SETTINGS === '1'
  const themeOnly = opts.clean && process.env.RENDERALL_THEME === '1'
  let clone: string | undefined
  // Render replies on, as act 2's browser had it, so the settings panel shows the same switches.
  const app = await openApp('/', {
    ...opts,
    ...(opts.clean && { scale: 4 }),
    store: { 'roleplay-render-replies': '1', ...(themeOnly && { theme: 'light' }) },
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
    if (!themeOnly) await coldTextModel(main.settings.textModel)
    if (opts.clean) {
      await cleanRoleplay(page)
      await declutter(page, QUEUE, settingsOnly ? [...SETTINGS, SWITCHES] : SETTINGS)
      // The rail's count back, over the clean list's hiding it (a later rule of the same weight).
      await page.context().addInitScript(() => {
        const add = () => {
          const style = document.createElement('style')
          style.textContent = '[data-queue-count] { visibility: visible !important; }'
          document.head.append(style)
        }
        if (document.head) add()
        else document.addEventListener('DOMContentLoaded', add)
      })
      const machines: { key: string }[] = (await (await page.request.get('/api/queue')).json()).machines
      await renameText(page, [
        { from: 'Krea 2 + LoRA', to: 'Krea 2' },
        // The server's machine as the Mac it is (the owner, 2026-12-09), beside "The PC".
        { from: 'This machine', to: 'This Mac' },
        ...machines.filter((m) => m.key !== 'here').map((m) => ({ from: m.key, to: 'The PC' })),
      ])
    }
    await page.goto(`/roleplay/${clone}`)
    await page.locator(`[data-exchange="${LAST}"]`).waitFor()
    await page.locator(`[data-tile="${LAST}"]`).click()
    await page.locator(`[data-exchange="${LAST}"][aria-current="true"]`).waitFor()
    await clear(page)
    await pause(page, 1000)
    if (opts.clean) {
      // The page as act 2 ends it: the transcript at its end, and the Music on (its Cue isn't
      // recorded; the edit's music carries on).
      await page.locator('[data-transcript]').evaluate((el) => (el.scrollTop = el.scrollHeight))
      await page.locator('[data-music-toggle]').click()
      await page.locator('[data-music-toggle][aria-pressed="true"]').waitFor()
      await clear(page)
      await pause(page, 1000)
    }

    if (themeOnly) {
      return [await record(page, 'theme-switch-clean', async () => {
        await pause(page, 1500)
        await clickAndMark(page, '[data-theme-button]', 'Dark')
        await clear(page)
        await pause(page, 2500)
      }, wideTake)]
    }
    const made = await record(page, `render-all${settingsOnly ? '-settings' : ''}${suffix}`, async () => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-session-settings-button]', 'This Roleplay')
      const panel = '[data-session-settings] [data-pop-panel]'
      await page.locator(panel).waitFor()
      await clear(page)
      if (!opts.clean) await closeUp(page, panel, 0.5)
      for (const model of MODELS) {
        await pause(page, 1200)
        // A native select: Chromium draws its list outside the page, so the choice changes and the
        // edit's pointer clicks it.
        const picker = page.locator('[data-image-model]')
        const box = (await picker.boundingBox())!
        const s = frameScale(page)
        mark('click', model.label, [Math.round((box.x + box.width / 2) * s), Math.round((box.y + box.height / 2) * s)])
        await picker.selectOption(model.value)
        await page.locator('[data-image-model-to-render]', { hasText: model.label }).waitFor()
        await pause(page, 1500)
        if (!opts.rehearse) {
          await clickAndMark(page, '[data-image-model-render-all]', `Render all with ${model.label}`)
          await clear(page)
          await page.locator('[data-image-model-to-render]').waitFor({ state: 'detached' })
          // Krea 2's jobs gone before the Mac loads it; MOSS-Image's after the panel closes.
          if (settingsOnly && model.id !== MODELS.at(-1)!.id) await page.request.delete(`/api/sessions/${clone}/jobs`)
        }
        await pause(page, 1000)
      }
      await wide(page)
      await page.keyboard.press('Escape')
      await page.locator(panel).waitFor({ state: 'detached' })
      if (settingsOnly) {
        await page.request.delete(`/api/sessions/${clone}/jobs`)
        await pause(page, 1500)
        return
      }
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
        if (!opts.clean) {
          await clickAndMark(page, '[data-queue-dismiss]', 'Dismiss')
          await clear(page)
          await pause(page, 2000)
        }
      }
      // Closed by its ✕ (the owner, 2026-12-09); the take of that day clicked the rail.
      await clickAndMark(page, '[data-queue-panel] header button[aria-label="Close"]', 'Queue')
      await clear(page)
      await page.locator('[data-queue-panel]').waitFor({ state: 'detached' })
      await pause(page, 1500)
    }, wideTake)
    if (settingsOnly) return [made]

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
    // After the toggle's click: hidden, it can't be clicked.
    if (opts.clean) await declutter(page, COMPARE, COMPARE_OUT)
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
    }, wideTake)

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
