/**
 * Act 3, SHARP, tilted to show its depth (docs/research/trailer-making.md, stage 7): a Frame of the main story
 * made into a 2.5D scene by Apple's SHARP on the Mac, from the picture's 3D menu (the wait as a
 * timelapse), then opened and turned slowly with the mouse, left and back. Two Frames, for the cut
 * to choose: the sea cave (Frame 9, the plan's, the Nightjar and the waves at the cave's mouth) and
 * the tunnel before it (Frame 8, receding far behind them, where the depth shows most).
 *
 * On a clone of 0b66, deleted after (SHARP is quick to make again). `--clean` fades the scene
 * viewer's header and its how-to.
 *
 * Made beforehand (the owner, 2026-12-11: shorter): the Frame's SHARP scene, TripoSplat figure and
 * LiTo are made off camera, all on the Mac, so the take is only the Frame picked, the 3D menu opened
 * with its three View rows read, View SHARP pressed and the scene turned. The takes of 2026-12-09
 * made the scene on camera, a timelapse.
 */
import type { Page } from 'playwright-core'
import { idle, mainStory } from '../mainStory.ts'
import { clear, clickAndMark, declutter, frameScale, mark, openApp, pause, record } from '../record.ts'

const SCENES = [
  { name: 'sharp-cave', frame: 8 },
  { name: 'sharp-tunnel', frame: 7 },
]

/** What's made of each Frame off camera, all on the Mac: the menu then reads a View row for each. */
const MADE: ('scene' | 'figure' | 'lito')[] = ['scene', 'figure', 'lito']

const KEEP_ALL = {
  imageModels: [], upscales: false, edits: false, beforeFaces: false, chosenOnly: false,
  calls: false, threeD: [], sound: [], clips: {},
}

/** Opens the picture's 3D menu and presses `what` in it. */
async function threeD(page: Page, what: string, label: string, read = 1100): Promise<void> {
  await page.locator('[data-picture-image]').first().hover()
  await pause(page, 300)
  await clickAndMark(page, '[data-3d-menu-button]', '3D')
  // The menu read before it's picked from: open 0.2 s, it blinked (2026-12-09).
  await pause(page, read)
  await clickAndMark(page, what, label)
}

/** Turns the scene with the mouse: slowly left, back past the middle, and home. */
async function turn(page: Page): Promise<void> {
  const [cx, cy] = [640, 360]
  const s = frameScale(page)
  // Each leg's end marked (`move`), for the edit's pointer to follow the hand; the whole drag slowly,
  // a pixel or so a step, marked (`moment`) for the edit to speed up (2026-12-09).
  const moved = (x: number, y: number) => mark('move', 'turn', [Math.round(x * s), Math.round(y * s)])
  const leg = async (fromX: number, fromY: number, toX: number, toY: number, steps: number) => {
    for (let i = 1; i <= steps; i++) {
      await page.mouse.move(fromX + ((toX - fromX) * i) / steps, fromY + ((toY - fromY) * i) / steps)
      await pause(page, 50)
    }
    moved(toX, toY)
  }
  await page.mouse.move(cx, cy)
  moved(cx, cy)
  mark('moment', 'turn')
  await page.mouse.down()
  // About ±25°, what SHARP is made for: it turns ~0.44° a pixel dragged, and 220 px each way went
  // round to 96°, where the scene is mostly black (2026-12-08).
  await leg(cx, cy, cx - 60, cy - 8, 80)
  await leg(cx - 60, cy - 8, cx + 60, cy + 6, 160)
  await leg(cx + 60, cy + 6, cx, cy, 80)
  await page.mouse.up()
  mark('moment', 'turned')
}

/** Wide, as act 3's feature takes, for the edit's camera to pan and push in. */
const WIDE = { scale: 3, width: 3840 }

export default async function sharp(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  // The Mac's GPU for the scene's WebGL: in software a screenshot of it took over a minute, with
  // Metal 80 ms (2026-12-08).
  const app = await openApp('/', { ...opts, gpu: true, scale: WIDE.scale })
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
        // The picture's toolbar kept: its 3D menu is clicked on camera (faded, it was clicked unseen,
        // the owner, 2026-12-09).
        '[data-picture-label]', '[data-open-prompt]', '[data-faces-chip]',
      ])
    }
    await page.goto(`/roleplay/${clone}`)
    // Off camera: each Frame's three made, one job after another, to their end.
    for (const { frame } of SCENES) {
      for (const kind of MADE) await page.request.post(`/api/sessions/${clone}/jobs`, { data: { kind, frameIndex: frame } })
    }
    await pause(page, 1000)
    await idle(page, clone)
    const made = []
    for (const { name, frame } of SCENES) {
      // From the latest Frame, the Frame picked on camera.
      await page.locator(`[data-tile="${main.frames.length - 1}"]`).click()
      await page.locator('[data-picture-image]').first().waitFor()
      await clear(page)
      await pause(page, 1000)
      made.push(
        await record(page, `${name}${suffix}`, async () => {
          await pause(page, 1200)
          await clickAndMark(page, `[data-tile="${frame}"]`, `Frame ${frame + 1}`)
          await page.locator(`[data-exchange="${frame}"][aria-current="true"]`).waitFor()
          await clear(page)
          await pause(page, 1500)
          // The menu held a little longer, for its three View rows to be read.
          await threeD(page, '[data-view-scene]', 'View SHARP', 1800)
          await page.locator('[data-scene-viewer][open]').waitFor()
          await clear(page)
          await pause(page, 2500)
          await turn(page)
          await pause(page, 1500)
          await page.keyboard.press('Escape')
          await pause(page, 600)
        }, { width: WIDE.width }),
      )
    }
    return made
  } finally {
    await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
