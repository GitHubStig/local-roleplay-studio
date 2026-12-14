/**
 * Act 3, the four kinds of clip (docs/research/trailer-making.md, stage 7): from the storm, Frame 11 of the
 * main story, all MiniMax H3 at Large on the PC's ComfyUI, their prompts written by the Text Model
 * as a player's would be. `clip-menu`: the picture's Clip panel, close, its kinds pressed in turn and
 * the video model switched through its three (LTX 2.5, Wan 2.2, MiniMax H3); `clip-make`: Play out
 * written and made on camera, the wait as a timelapse, then the clip playing; off camera, Lead In,
 * Idle Loop and Into Next (into Frame 12, the calm after it). Each clip's file is copied beside the
 * captures as `clip-<kind>.mp4`, for the edit's 2×2 grid.
 *
 * Settings make H3's clips Small unless told otherwise: Large is set through the API for the run
 * and put back after. On a clone of 0b66, kept for the owner (its id in the note); `CLIPS_CLONE=<id>`
 * picks up one an earlier run left part made, and makes only the kinds it hasn't.
 */
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from 'playwright-core'
import { cloneMain, idle, mainStory, pictureFile } from '../mainStory.ts'
import { CAPTURES, clear, clickAndMark, closeUp, declutter, mark, openApp, pace, pause, record, wide } from '../record.ts'

/** The storm, Frame 11, as the app counts them. */
const FRAME = 10
const MODEL = 'minimax-h3'
const SECONDS = 5
/** The kinds made off camera, after Play out on camera. */
const OFF_CAMERA = ['lead-in', 'idle-loop', 'into-next'] as const

/** The Clip panel, framed close. */
const PANEL = '[data-drawer-panel="clip"]'

/** Opens the picture's Clip panel. */
async function openClips(page: Page): Promise<void> {
  if (await page.locator(`${PANEL} [data-make-clip]`).isVisible()) return
  await page.locator('[data-picture-image]').first().hover()
  await pause(page, 300)
  await clickAndMark(page, '[data-clip-menu-button]', 'Clip')
  await page.locator(`${PANEL} [data-make-clip]`).waitFor()
}

/** Sets up a kind: chosen, MiniMax H3 at its length, its prompt written by the Text Model. */
async function writePrompt(page: Page, kind: string, marked: boolean): Promise<void> {
  const press = (selector: string, what: string) =>
    marked ? clickAndMark(page, selector, what) : page.locator(selector).first().click()
  await press(`${PANEL} [data-clip-kind="${kind}"]`, kind)
  await page.locator(`${PANEL} [data-clip-model]`).selectOption(MODEL)
  await page.locator(`${PANEL} [data-clip-seconds]`).selectOption(String(SECONDS))
  await press(`${PANEL} [data-write-clip-prompt]`, 'Write prompt')
  await page.waitForFunction((panel) => {
    const box = document.querySelector(`${panel} [data-clip-prompt]`) as HTMLTextAreaElement | null
    return !!box && box.value.trim().length > 20 && !box.classList.contains('render-sweep')
  }, PANEL, { timeout: 180_000 })
}

export default async function clips(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const app = await openApp('/', opts)
  const { page } = app
  let sizesBefore: unknown
  let clone: string | undefined
  try {
    const settings = await (await page.request.get('/api/settings')).json()
    sizesBefore = settings.videoSizes ?? null
    const put = await page.request.put('/api/settings', {
      data: { ...settings, videoSizes: { ...(settings.videoSizes ?? {}), [MODEL]: 'large' } },
    })
    if (!put.ok()) throw new Error(`Settings: ${put.status()} ${await put.text()}`)

    // A clone of an earlier run picked up (`CLIPS_CLONE`), its clips kept, or a new one.
    clone = process.env.CLIPS_CLONE
    if (!clone) {
      const main = await mainStory(page)
      clone = await cloneMain(page, main, main.frames.length - 1, { speech: true })
    }
    const madeKinds = async (): Promise<string[]> => {
      const s = await (await page.request.get(`/api/sessions/${clone}`)).json()
      const p = s.frames[FRAME].pictures.find((x: { imageModel: string }) => x.imageModel === s.settings.imageModel)
      return ((p.clips ?? []) as { kind: string; model: string }[]).filter((c) => c.model === MODEL).map((c) => c.kind)
    }
    // The picture's labels; and the Clip panel's how-tos (each kind's line, Into Next's warning), the
    // list of clips made ("MiniMax H3 (turbo) · 5 s · no dialogue"), and the prompt with its Change box
    // (a kind made keeps its prompt there, a paragraph).
    if (opts.clean) {
      await declutter(page, ['[data-picture-label]', '[data-open-prompt]', '[data-faces-chip]'], [
        `${PANEL} [role="radiogroup"] + p.text-xs`, `${PANEL} [data-into-next-warning]`, `${PANEL} [data-clips]`,
        `${PANEL} [data-clips-making]`, `${PANEL} [data-clip-prompt]`, `${PANEL} [data-clip-change]`,
      ])
      await page.addStyleTag({ content: `${PANEL} [data-clip-prompt]::placeholder { color: transparent; }` })
    }
    await page.goto(`/roleplay/${clone}`)
    await page.locator(`[data-tile="${FRAME}"]`).click()
    await page.locator(`[data-exchange="${FRAME}"][aria-current="true"]`).waitFor()
    await clear(page)
    await pause(page, 1000)

    const made = []
    // The Clip panel: its kinds, and its three video models.
    made.push(
      await record(page, `clip-menu${suffix}`, async () => {
        await pause(page, 800)
        await openClips(page)
        await clear(page)
        await closeUp(page, PANEL, { scale: 1.8, left: 0.25, top: 0.06 })
        await pause(page, 1000)
        for (const kind of ['lead-in', 'play-out', 'idle-loop', 'into-next']) {
          await page.locator(`${PANEL} [data-clip-kind="${kind}"]`).dispatchEvent('click')
          mark('click', kind)
          await pause(page, 1100)
        }
        const models = await page.locator(`${PANEL} [data-clip-model] option`).evaluateAll((os) =>
          os.map((o) => (o as HTMLOptionElement).value)
        )
        for (const m of [...models.filter((m) => m !== MODEL), MODEL]) {
          mark('click', m)
          await page.locator(`${PANEL} [data-clip-model]`).selectOption(m)
          await pause(page, 1100)
        }
        await pause(page, 600)
      }),
    )

    // The first kind not made yet, made on camera (Play out, in a new clone), seen whole: the first
    // take kept the menu's close-up, so the clip never showed playing on the picture (2026-12-08).
    await wide(page)
    const already = await madeKinds()
    // `CLIPS_REDO=<kind>` makes a kind again on camera (Redo clip; the one it replaces stays in the
    // Session's folder, unused).
    const onCamera = process.env.CLIPS_REDO ?? ['play-out', ...OFF_CAMERA].find((k) => !already.includes(k))
    if (onCamera) made.push(
      await record(page, `clip-make${suffix}`, async () => {
        await pause(page, 800)
        await openClips(page)
        await clear(page)
        await writePrompt(page, onCamera, true)
        await pause(page, 1500)
        await clickAndMark(page, `${PANEL} [data-make-clip]`, 'Make clip')
        await clear(page)
        // H3 at Large as a timelapse, two frames a second, to the clip.
        pace(500)
        await pause(page, 2000)
        await idle(page, clone!)
        pace(0)
        await pause(page, 1500)
        // Its own Play, in its kind's row: the picture has others by now.
        await clickAndMark(page, `${PANEL} [data-clip="${onCamera}"] [data-play-clip]`, 'Play')
        await clear(page)
        await pause(page, SECONDS * 1000 + 1500)
      }),
    )

    // Any other kind not made yet, off camera.
    for (const kind of OFF_CAMERA) {
      if ((await madeKinds()).includes(kind)) continue
      await openClips(page)
      await writePrompt(page, kind, false)
      await page.locator(`${PANEL} [data-make-clip]`).click()
      await pause(page, 2000)
      await idle(page, clone)
    }

    // Each clip's file beside the captures, for the grid.
    const s = await (await page.request.get(`/api/sessions/${clone}`)).json()
    const picture = s.frames[FRAME].pictures.find((p: { imageModel: string }) => p.imageModel === s.settings.imageModel)
    const files: string[] = []
    for (const clip of (picture.clips ?? []) as { kind: string; model: string; file: string }[]) {
      if (clip.model !== MODEL) continue
      copyFileSync(pictureFile(clone, clip.file), join(CAPTURES, `clip-${clip.kind}.mp4`))
      files.push(clip.kind)
    }
    return made.map((m) => ({ ...m, note: `clips copied: ${files.join(', ') || 'none'}; the clone kept: ${clone}` }))
  } finally {
    const now = await (await page.request.get('/api/settings')).json()
    const sizes = { ...(now.videoSizes ?? {}) }
    if (sizesBefore && (sizesBefore as Record<string, string>)[MODEL]) sizes[MODEL] = (sizesBefore as Record<string, string>)[MODEL]
    else delete sizes[MODEL]
    await page.request.put('/api/settings', { data: { ...now, videoSizes: sizes } })
    await app.close()
  }
}
