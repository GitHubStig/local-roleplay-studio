/**
 * Act 3, the tavern brought into the present (docs/research/trailer-making.md, stage 2): on Frame 3 of the
 * main story, Kael and Elara at the bar, four masked edits in turn, each sillier, each told a few
 * open words: a watch on Kael's wrist, a modern raincoat for Elara's cloak, a takeaway cup for the
 * tin one, a neon sign on the shelves. `modern`: the four by Qwen-Image 2.1 Edit, each a mask
 * painted, the words typed, Send, and the picture changing (the waits as a timelapse); then, off
 * camera, the same four by FLUX.3 Klein Edit and FIBO 2.0 Edit Turbo, each model's edits a line of
 * its own; and `modern-compare`, Compare edits, the three models' modern taverns side by side.
 *
 * On a clone of 0b66 taken back to Frame 3, its render without the face pass (whose pass dulled
 * Kael's eyes), and no face pass after an edit (the raincoat's repainted Elara, rehearsed
 * 2026-12-04). Edits run on the Mac in Settings; pointed at the PC's ComfyUI through the API for
 * the run, and back after. `--rehearse` paints and types each without sending, to check the masks;
 * `--clean` hides or fades the viewer's and Compare's clutter. The clone is kept, its id in the
 * note, for an edit to be redone: delete it once the takes are kept.
 *
 * `MODERN_ON=mflux` (2026-12-11, the PC busy): the edits on the Mac instead, the three models on
 * mflux (Qwen-Image 2.1 Edit ~3 min an edit there, against ~24 s on the PC). Frame 3's render still
 * goes to the PC's ComfyUI, the tavern's own choice copied to the clone (a few seconds there).
 */
import type { Page } from 'playwright-core'
import { cloneMain, idle, mainStory, renderAgain } from '../mainStory.ts'
import { clear, clickAndMark, declutter, frameScale, mark, openApp, pace, pause, record, still, typeLikeAPerson } from '../record.ts'

/** Frame 3, as the app counts them. */
const FRAME = 2

/** Each edit: where it's painted, in the picture's own pixels (1216×832), and what it's told. */
const EDITS = [
  { what: 'a watch', told: 'a watch on his wrist', brush: 50, areas: [[548, 618, 652, 692]] },
  {
    what: 'a raincoat',
    told: 'Replace her cloak with a bright yellow modern raincoat',
    brush: 110,
    // The hood behind her head, the cloak above the bar (its edge down her left side too), and below
    // it on the right: her face and the bar left out.
    areas: [[855, 262, 1090, 400], [740, 380, 1216, 685], [698, 430, 760, 685], [995, 685, 1216, 832]],
  },
  { what: 'a takeaway cup', told: 'Replace the tin cup with a paper takeaway coffee cup', brush: 45, areas: [[0, 660, 66, 806]] },
  // The whole shelf unit, told to replace what's there: a narrow strip told only "a neon sign" was
  // left as it was by two of the three models (2026-12-08).
  {
    what: 'a neon sign',
    told: 'Replace the bottles on the shelves with a glowing neon sign',
    brush: 70,
    areas: [[0, 60, 150, 360]],
  },
]

/** The three edit models, each its own line of edits, the first on camera. */
const ON = process.env.MODERN_ON === 'mflux' ? 'mflux' : 'comfyui'
/** Where the run's edits go, as Settings' `runOn` names it. */
const RUN_ON = ON === 'mflux' ? 'here' : 'comfyui'
const LABEL = ON === 'mflux' ? 'mflux' : 'ComfyUI'
const MODELS = ['Qwen-Image 2.1 Edit', 'FLUX.3 Klein Edit', 'FIBO 2.0 Edit Turbo'].map((m) => `${m} · ${LABEL}`)
const PICTURE = { width: 1216, height: 832 }

/** Paints `areas` (in the picture's pixels) with the brush at `size`: a zigzag over each. */
async function paint(page: Page, areas: number[][], size: number): Promise<void> {
  await page.locator('[data-brush-size]').evaluate((el: HTMLInputElement, size) => {
    el.value = String(size)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, size)
  const layer = (await page.locator('[data-paint-layer]').boundingBox())!
  const at = (x: number, y: number) =>
    [layer.x + (x / PICTURE.width) * layer.width, layer.y + (y / PICTURE.height) * layer.height] as const
  for (const [x0, y0, x1, y1] of areas) {
    const inset = size / 2
    // Rows spaced evenly from the top edge to the bottom one, overlapping: a single row across the
    // hood left a band of the cloak unpainted (rehearsed, 2026-12-08).
    const top = Math.min(y0 + inset, (y0 + y1) / 2)
    const bottom = Math.max(y1 - inset, (y0 + y1) / 2)
    const count = Math.max(1, Math.ceil((bottom - top) / (size * 0.6)) + 1)
    const rows = Array.from({ length: count }, (_, r) => (count === 1 ? top : top + ((bottom - top) * r) / (count - 1)))
    const left = Math.min(x0 + inset, (x0 + x1) / 2)
    const right = Math.max(x1 - inset, (x0 + x1) / 2)
    // Each turn of the zigzag marked where it is (`move`), for the edit's pointer to follow the brush
    // without pressing (2026-12-09: the stroke was marked at 0, 0, a corner).
    const s = frameScale(page)
    const moved = (x: number, y: number, what: string) => mark('move', what, [Math.round(x * s), Math.round(y * s)])
    const start = at(left, rows[0])
    await page.mouse.move(...start)
    moved(...start, 'paint')
    await page.mouse.down()
    for (let r = 0; r < rows.length; r++) {
      const [fromX, toX] = r % 2 ? [right, left] : [left, right]
      await page.mouse.move(...at(fromX, rows[r]), { steps: 4 })
      moved(...at(fromX, rows[r]), 'paint')
      await page.mouse.move(...at(toX, rows[r]), { steps: 14 })
      moved(...at(toX, rows[r]), 'paint')
    }
    await page.mouse.up()
  }
}

/** One edit by `model`, from its own newest version: Edit, the mask painted, the words, Send. */
async function edit(
  page: Page,
  model: string,
  e: (typeof EDITS)[number],
  opts: { send: boolean; seed: number; still?: string },
) {
  // The viewer's own Edit once it's open (after the first edit it stays), else the page's.
  if (await page.locator('[data-image-viewer][open] [data-edit]').first().isVisible()) {
    await clickAndMark(page, '[data-image-viewer][open] [data-edit]', 'Edit')
  } else {
    await page.locator('[data-picture-image]').first().hover()
    await pause(page, 300)
    await clickAndMark(page, '[data-edit-button]', 'Edit')
  }
  await page.locator('[data-edit-model]').selectOption({ label: model })
  await page.locator('[data-paint-layer]').waitFor()
  await pause(page, 600)
  await paint(page, e.areas, e.brush)
  await pause(page, 400)
  await page.locator('[data-edit-instruction]').click()
  await typeLikeAPerson(page, e.told, { seed: opts.seed, cps: 9 })
  await pause(page, 500)
  if (!opts.send) {
    // A rehearsal: the mask and words kept as a still, then nothing sent.
    if (opts.still) await still(page, opts.still)
    await page.keyboard.press('Escape')
    await pause(page, 600)
    return
  }
  await clickAndMark(page, '[data-send-edit]', 'Send')
  await clear(page)
}

/**
 * The clean take's: see-through, as the beat still clicks them, the viewer's column of versions and
 * its buttons, its caption and header, and the paint tools but the box; hidden, Compare edits' own
 * (painted areas, the how-to, Pick, Picked, "Edit 4", each edit's words).
 */
const FADE = [
  '[data-image-side]', '[data-viewer-caption]', '[data-viewer-label]', '[data-viewer-controls]',
  'label:has([data-edit-model])', '[data-edit-source]', '[data-camera-move]', '[data-paint-tools] [role="group"]',
  'label:has([data-brush-size])', 'label:has([data-brush-size]) ~ button',
]
const HIDE = ['label:has([data-show-areas])', 'label:has([data-show-areas]) + span', '[data-size]']
/**
 * Taken out, not hidden: Compare edits' captions but each model's name, which hidden kept their
 * room, so a version told in two lines had its picture drawn smaller (2026-12-09, as in the Camera
 * take); and the paint tools' how-to.
 */
const OUT = [
  '[data-paint-tools] > p', '[data-told]', '[data-pick-edit]', '[data-picked]',
  '[data-edit-compare] figcaption span.text-white\\/60',
]
/** Wide, as act 3's feature takes, for the edit's camera to pan and push in. */
const WIDE = { scale: 3, width: 3840 }

export default async function modern(opts: { dark?: boolean; rehearse?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  const app = await openApp('/', { ...opts, scale: WIDE.scale })
  const { page } = app
  let clone: string | undefined
  let editsBefore: string | undefined
  try {
    const main = await mainStory(page)
    clone = await cloneMain(page, main, FRAME, { speech: true })
    if (!opts.rehearse) {
      await renderAgain(page, clone, FRAME)
      const settings = await (await page.request.get('/api/settings')).json()
      editsBefore = settings.runOn.edits
      const put = await page.request.put('/api/settings', { data: { ...settings, runOn: { ...settings.runOn, edits: RUN_ON } } })
      if (!put.ok()) throw new Error(`Settings: ${put.status()} ${await put.text()}`)
    }
    if (opts.clean) await declutter(page, HIDE, OUT, FADE)
    await page.goto(`/roleplay/${clone}`)
    await page.locator('[data-tile]').first().waitFor()
    await clear(page)
    await pause(page, 1000)

    const made = []
    for (const [m, model] of MODELS.entries()) {
      const run = async () => {
        await pause(page, 1000)
        if (m === 0) {
          // The lead-up: Frame 3, Kael and Elara at the bar, picked in the strip.
          await clickAndMark(page, `[data-tile="${FRAME}"]`, 'Frame 3')
          await page.locator(`[data-exchange="${FRAME}"][aria-current="true"]`).waitFor()
          await clear(page)
          await pause(page, 1500)
        }
        for (const [i, e] of EDITS.entries()) {
          await edit(page, model, e, { send: !opts.rehearse, seed: 10 + i, still: `modern-mask-${i + 1}${suffix}` })
          if (!opts.rehearse) {
            // The edit as a timelapse, four frames a second, to its picture: marked for the edit.
            await pause(page, 800)
            mark('moment', `edit ${i + 1}`)
            pace(250)
            await pause(page, 700)
            await idle(page, clone!)
            pace(0)
            mark('moment', `edited ${i + 1}`)
            await pause(page, 1800)
          }
        }
      }
      if (m === 0) made.push(await record(page, `modern${suffix}`, run, { width: WIDE.width }))
      else if (!opts.rehearse) await run()
    }

    if (!opts.rehearse) {
      made.push(
        await record(page, `modern-compare${suffix}`, async () => {
          await pause(page, 1200)
          await clickAndMark(page, '[data-compare-edits]', 'Compare edits')
          await clear(page)
          await pause(page, 5000)
        }, { width: WIDE.width }),
      )
    }
    // Kept until the owner has looked, so one edit can be redone without all twelve again.
    const kept = clone
    clone = undefined
    return made.map((m) => ({ ...m, note: `the clone kept: ${kept}` }))
  } finally {
    if (editsBefore) {
      const now = await (await page.request.get('/api/settings')).json()
      await page.request.put('/api/settings', { data: { ...now, runOn: { ...now.runOn, edits: editsBefore } } })
    }
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
