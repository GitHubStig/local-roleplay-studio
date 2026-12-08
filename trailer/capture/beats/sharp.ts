/**
 * Act 3, SHARP, tilted to show its depth (docs/showcase-plans.md, stage 7): a Frame of the main story
 * made into a 2.5D scene by Apple's SHARP on the Mac, from the picture's 3D menu (the wait as a
 * timelapse), then opened and turned slowly with the mouse, left and back. Two Frames, for the cut
 * to choose: the sea cave (Frame 9, the plan's, the Nightjar and the waves at the cave's mouth) and
 * the tunnel before it (Frame 8, receding far behind them, where the depth shows most).
 *
 * On a clone of 0b66, deleted after (SHARP is quick to make again). `--clean` fades the scene
 * viewer's header and its how-to.
 */
import type { Page } from 'playwright-core'
import { idle, mainStory } from '../mainStory.ts'
import { clear, clickAndMark, declutter, openApp, pace, pause, record } from '../record.ts'

const SCENES = [
  { name: 'sharp-cave', frame: 8 },
  { name: 'sharp-tunnel', frame: 7 },
]

const KEEP_ALL = {
  imageModels: [], upscales: false, edits: false, beforeFaces: false, chosenOnly: false,
  calls: false, threeD: [], sound: [], clips: {},
}

/** Opens the picture's 3D menu and presses `what` in it. */
async function threeD(page: Page, what: string, label: string): Promise<void> {
  await page.locator('[data-picture-image]').first().hover()
  await pause(page, 300)
  await clickAndMark(page, '[data-3d-menu-button]', '3D')
  await clickAndMark(page, what, label)
}

/** Turns the scene with the mouse: slowly left, back past the middle, and home. */
async function turn(page: Page): Promise<void> {
  const [cx, cy] = [640, 360]
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  // About ±25°, what SHARP is made for: it turns ~0.44° a pixel dragged, and 220 px each way went
  // round to 96°, where the scene is mostly black (2026-12-08).
  await page.mouse.move(cx - 60, cy - 8, { steps: 80 })
  await page.mouse.move(cx + 60, cy + 6, { steps: 160 })
  await page.mouse.move(cx, cy, { steps: 80 })
  await page.mouse.up()
}

export default async function sharp(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  // The Mac's GPU for the scene's WebGL: in software a screenshot of it took over a minute, with
  // Metal 80 ms (2026-12-08).
  const app = await openApp('/', { ...opts, gpu: true })
  const { page } = app
  const main = await mainStory(page)
  const clone: string = (await (await page.request.post(`/api/sessions/${main.id}/clone`, { data: { leftOut: KEEP_ALL } })).json()).id
  try {
    await page.request.patch(`/api/sessions/${clone}`, { data: { title: main.title } })
    // The viewer's header (turned how far, the turn buttons, Close) and its how-to; and the page's
    // picture labels ("Without the face pass") before the scene opens.
    if (opts.clean) {
      await declutter(page, [], [], [
        '[data-scene-viewer] [data-viewer-controls]', '[data-scene-viewer] p.text-white\\/60',
        '[data-picture-label]', '[data-open-prompt]', '[data-faces-chip]', '[data-picture-toolbar]',
      ])
    }
    await page.goto(`/roleplay/${clone}`)
    const made = []
    for (const { name, frame } of SCENES) {
      await page.locator(`[data-tile="${frame}"]`).click()
      await page.locator(`[data-exchange="${frame}"][aria-current="true"]`).waitFor()
      await clear(page)
      await pause(page, 1000)
      made.push(
        await record(page, `${name}${suffix}`, async () => {
          await pause(page, 1000)
          await threeD(page, '[data-scene-button]', 'Make a scene')
          await clear(page)
          // SHARP as a timelapse, four frames a second, to the scene.
          pace(250)
          await pause(page, 1500)
          await idle(page, clone)
          pace(0)
          await pause(page, 1000)
          await threeD(page, '[data-view-scene]', 'Scene')
          await page.locator('[data-scene-viewer][open]').waitFor()
          await clear(page)
          await pause(page, 2500)
          await turn(page)
          await pause(page, 1500)
          await page.keyboard.press('Escape')
          await pause(page, 600)
        }),
      )
    }
    return made
  } finally {
    await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
