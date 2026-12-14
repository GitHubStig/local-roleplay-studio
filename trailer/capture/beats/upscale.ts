/**
 * Act 3, an Upscale (docs/research/trailer-making.md, stage 2): the Kestrel's Frame 5, a close-up of Ruth
 * made for it (a gritty film still, which SeedVR2 sharpens well, where it muddies a painting).
 * `upscale`: Upscale pressed on the picture and the wait as a timelapse (SeedVR2 on the PC's
 * ComfyUI); then the picture opened, zoomed in on her eyes with the wheel, panned down to her mouth,
 * and Upscaled switched off and on, the soft original against the upscale, as a player looks.
 *
 * On a clone of 9c95, kept (its id in the note) for the owner to judge the upscale; delete it after.
 * `--clean` fades the viewer's buttons but the Upscaled switch, its caption, header and size.
 */
import type { Page } from 'playwright-core'
import { idle } from '../mainStory.ts'
import { clear, clickAndMark, declutter, openApp, pace, pause, record } from '../record.ts'

const KESTREL = '20261204-135450-9c95'
/** Frame 5, Ruth's close-up, as the app counts them. */
const FRAME = 4
const PICTURE = { width: 1216, height: 832 }
/** Her eyes, then her mouth, in the picture's own pixels. */
const EYES = [705, 212]
const MOUTH = [680, 345]

const KEEP_ALL = {
  imageModels: [], upscales: false, edits: false, beforeFaces: false, chosenOnly: false,
  calls: false, threeD: [], sound: [], clips: {},
}

/** Where a point of the picture is on the screen, in the viewer. */
async function onScreen(page: Page, [x, y]: number[]): Promise<[number, number]> {
  const box = (await page.locator('[data-image-viewer][open] [data-frame-picture]').first().boundingBox())!
  return [box.x + (x / PICTURE.width) * box.width, box.y + (y / PICTURE.height) * box.height]
}

/** Zoomed in on her eyes with the wheel, to about 400% (800% was too close, 2026-12-08). */
async function zoomIn(page: Page): Promise<void> {
  await page.mouse.move(...(await onScreen(page, EYES)))
  for (let i = 0; i < 15; i++) {
    await page.mouse.wheel(0, -60)
    await pause(page, 40)
  }
}

export default async function upscale(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const app = await openApp('/', opts)
  const { page } = app
  const original = await (await page.request.get(`/api/sessions/${KESTREL}`)).json()
  const clone: string = (await (await page.request.post(`/api/sessions/${KESTREL}/clone`, { data: { leftOut: KEEP_ALL } })).json()).id
  try {
    await page.request.patch(`/api/sessions/${clone}`, { data: { title: original.title } })
    if (opts.clean) {
      await declutter(page, [], [], [
        '[data-delete-upscale]', '[data-image-side] [data-edit]',
        '[data-viewer-caption]', '[data-viewer-label]', '[data-viewer-controls]', '[data-image-viewer] [data-size]',
      ])
    }
    await page.goto(`/storyboards/${clone}`)
    await page.locator(`[data-tile="${FRAME}"]`).click()
    await page.locator('[data-picture-image]').first().waitFor()
    await clear(page)
    await pause(page, 1000)

    const made = await record(page, `upscale${suffix}`, async () => {
      await pause(page, 1200)
      await page.locator('[data-picture-image]').first().hover()
      await pause(page, 400)
      await clickAndMark(page, '[data-upscale-button]', 'Upscale')
      await clear(page)
      // SeedVR2 as a timelapse, four frames a second, to the upscale.
      pace(250)
      await pause(page, 1500)
      await idle(page, clone)
      pace(0)
      await pause(page, 1500)
      // Looked at closely, as a player does.
      await clickAndMark(page, '[data-picture-image]', 'the picture')
      await page.locator('[data-image-viewer][open] [data-toggle-upscale]').first().waitFor()
      await clear(page)
      await pause(page, 1200)
      await zoomIn(page)
      await pause(page, 1500)
      // Down to her mouth, dragged as a hand would.
      const [ex, ey] = await onScreen(page, EYES)
      const [mx, my] = await onScreen(page, MOUTH)
      await page.mouse.move(640, 360)
      await page.mouse.down()
      await page.mouse.move(640 - (mx - ex), 360 - (my - ey), { steps: 40 })
      await page.mouse.up()
      await pause(page, 1500)
      // The soft original, then the upscale again, each looked at as close: switching resets the
      // zoom, so it's zoomed in again on her eyes (the first take compared them whole).
      for (const what of ['Without the upscale', 'Upscaled']) {
        await clickAndMark(page, '[data-image-viewer][open] [data-toggle-upscale]', what)
        await pause(page, 700)
        await zoomIn(page)
        await pause(page, 2200)
      }
      await pause(page, 800)
    })
    return { ...made, note: `the clone kept: ${clone}` }
  } finally {
    await app.close()
  }
}
