/**
 * Act 3's flashes, under a second each in the cut (docs/showcase-plans.md, stage 7): a few seconds of
 * each, for the edit to take its moment from. Render-free, from Sessions as they are.
 *
 *   flash-chain     the Night Market Chain (a799), its five Frames stepped through in the strip
 *   flash-chain-changes  the same, close on its Action and What changed
 *   flash-camera    the Camera menu: From behind picked on a horizon pair's original (not sent)
 *   flash-camera-compare  that pair's versions side by side: facing us, then turned round
 *   flash-prompt-changes  the Chain's Image Prompt between Frames, words added and removed
 *   flash-prompt-edit     its Image Prompt edited by hand (on a clone, not saved)
 *   flash-theme     light to dark and back by the rail's theme button, on Home
 *   flash-theme-chain  the same on the Night Market Chain
 *   flash-music     the tavern's Cues pressed in turn, close on the Music drawer
 *   flash-music-score  its Score's palette, the instruments chosen
 *   flash-play-…    play anyone: Red, Fenris, the Guest, Duchess, each held on a Frame of its own side
 *   flash-compare   the landscape Chain's (affe) Compare, every one of its 11 Image Models shown,
 *                   panned across
 *   flash-scores    the same Session's style scores
 *   flash-sessions  the Session manager, a few Sessions picked in its list
 *   flash-settings  Settings, its sections stepped through
 *
 * `--clean` hides each one's clutter (`declutter`), what a viewer would stop to read or wonder about
 * (the owner, 2026-12-08), for the cut to choose between the takes. The Session manager's folder
 * bar is hidden in both, as it shows the machine's own path and its count of every Session.
 * `FLASHES=chain,scores npm run capture -- flashes` records only those.
 */
import type { Page } from 'playwright-core'
import { clear, clickAndMark, closeUp, declutter, mark, openApp, pause, record, SCALE, typeLikeAPerson } from '../record.ts'

const NIGHT_MARKET = '20261204-134931-a799'
const LANDSCAPE = '20261014-055900-affe'
/** A horizon pair (Night Market), drawn facing us and turned round by a Camera move, From behind. */
const PAIR = '20261206-100046-9ff5'
/** The main story, the tavern as Elara: its Score and five Cues. */
const TAVERN = '20261204-120425-0b66'
/** The Music drawer's own clutter: counts, timings, the hindsight run, the Reply quoted again, the
 * reading of it, and the buttons to direct again or make a new take. */
const MUSIC = [
  '[data-cue-counts]', '[data-hindsight]', '[data-direct]', '[data-line]', '[data-reading]',
  '[data-cue-track-timings]', '[data-direct-timings]', '[data-cue-take]', '[data-score-timings]',
]

/** Opens the picture to edit, starting from its front-facing original: FLUX.3 Klein Edit hasn't
 * edited it, and a model's first edit starts from the Original. Nothing is sent. */
async function editTheOriginal(page: Page): Promise<void> {
  await page.locator('[data-picture-image]').first().hover()
  await pause(page, 300)
  await page.locator('[data-edit-button]').first().click()
  await page.locator('[data-edit-model]').selectOption({ label: 'FLUX.3 Klein Edit · mflux' })
  await page.locator('[data-edit-source]', { hasText: 'Original' }).waitFor()
}

interface Flash {
  name: string
  /** Where it opens; `:id` is the clone's, with `clone`. */
  path: string
  /** A Session cloned first (renamed back to its title, deleted after), for a flash that edits. */
  clone?: string
  /** Values put in this browser's localStorage first. */
  store?: Record<string, string>
  /** Hidden in both takes. */
  always?: string[]
  /** Hidden in the clean take. */
  clutter: string[]
  /** Taken out of the layout in the clean take, so what's around closes up. */
  collapse?: string[]
  /** Off camera, once the page is open. */
  setUp?: (page: Page) => Promise<void>
  act: (page: Page) => Promise<void>
}

/** Opens All Frames on `mode` (frames, compare or scores). */
async function allFrames(page: Page, mode: string): Promise<void> {
  await page.locator('[data-all-frames-button]').click()
  await page.locator(`[data-all-frames] [data-mode="${mode}"]`).click()
}

/** A clone that keeps everything. */
const KEEP_ALL = {
  imageModels: [], upscales: false, edits: false, beforeFaces: false, chosenOnly: false,
  calls: false, threeD: [], sound: [], clips: {},
}

/** Shows Frame `index` of a Chain, the Prompt drawer open on it, and frames the drawer close. */
async function promptOf(page: Page, index: number): Promise<void> {
  await page.locator(`[data-tile="${index}"]`).dispatchEvent('click')
  await closeUp(page, '[data-prompt-panel]', 0.6)
}

/** What the picture shows on every page: its label ("Frame 5 of 5"), its Prompt button, and
 * "Edited" on one with an edit picked. */
const PICTURE = ['[data-picture-label]', '[data-open-prompt]', '[data-edited]']
/** All Frames' own: the models' chips (the columns say it again), Export, the columns' handles. */
const ALL_FRAMES = ['[data-model-chips]', '[data-all-frames] [data-export]', '[data-move-column]', '[data-toggle-prompts]']

/**
 * Play anyone (stage 7): a Roleplay of the same story from another side, held on a Frame of it, its
 * Message box naming who you play ("What Fenris says or does…"). Frames picked from each Session's
 * pictures, the player's character in them (2026-12-08; cheap to change).
 */
function playAs(who: string, session: string, frame: number): Flash {
  return {
    name: `flash-play-${who}`,
    path: `/roleplay/${session}`,
    // The box's line kept, as it names who you play; its buttons hidden.
    clutter: [...PICTURE, '[data-floating-box] button'],
    setUp: async (page) => {
      await page.locator(`[data-tile="${frame - 1}"]`).click()
      await page.locator(`[data-exchange="${frame - 1}"][aria-current="true"]`).waitFor()
    },
    act: (page) => pause(page, 2500),
  }
}

const FLASHES: Flash[] = [
  {
    name: 'flash-chain',
    path: `/sessions/${NIGHT_MARKET}`,
    // Stepping back through older Frames, the page says it's viewing one: its chip and the box.
    clutter: [...PICTURE, 'section:has([data-caption])', '[data-see-changes]', '[data-viewing]', '[data-floating-box]'],
    setUp: async (page) => {
      await page.locator('[data-tile="0"]').click()
    },
    act: async (page) => {
      await pause(page, 1000)
      for (let i = 1; i < 5; i++) {
        await clickAndMark(page, `[data-tile="${i}"]`, `Frame ${i + 1}`)
        await clear(page)
        await pause(page, 1300)
      }
      await pause(page, 600)
    },
  },
  {
    // Close on the Action and What changed, sharp, as the Frames step through: the owner likes how
    // a Chain says what changed per Frame (2026-12-08), for the edit to show it off briefly.
    name: 'flash-chain-changes',
    path: `/sessions/${NIGHT_MARKET}`,
    clutter: [...PICTURE, '[data-see-changes]', '[data-viewing]', '[data-floating-box]'],
    setUp: async (page) => {
      await page.locator('[data-tile="0"]').click()
    },
    act: async (page) => {
      const column = 'div:has(> section > [data-action])'
      await closeUp(page, column, 0.45)
      await pause(page, 1000)
      for (let i = 1; i < 5; i++) {
        // Sent to the tile itself: scaled off the frame by the close-up, it can't be clicked there.
        await page.locator(`[data-tile="${i}"]`).dispatchEvent('click')
        mark('click', `Frame ${i + 1}`)
        await closeUp(page, column, 0.45)
        await pause(page, 1800)
      }
    },
  },
  {
    // The Camera menu: From behind picked, its move written into the box (not sent).
    name: 'flash-camera',
    path: `/storyboards/${PAIR}`,
    clutter: [
      '[data-viewer-label]', '[data-edit-source]', 'label:has([data-edit-model])',
      '[data-paint-tools] [role="group"]', 'label:has([data-brush-size])', 'label:has([data-brush-size]) ~ button',
    ],
    collapse: ['[data-paint-tools] > p'],
    setUp: editTheOriginal,
    act: async (page) => {
      await pause(page, 1200)
      const menu = page.locator('[data-camera-move]')
      const box = (await menu.boundingBox())!
      mark('click', 'Camera…', [Math.round((box.x + box.width / 2) * SCALE), Math.round((box.y + box.height / 2) * SCALE)])
      await menu.selectOption({ label: 'From behind' })
      await pause(page, 2500)
    },
  },
  {
    // The pair's versions side by side: the original facing us, and turned round by two edit models.
    name: 'flash-camera-compare',
    path: `/storyboards/${PAIR}`,
    // Each version's model name kept, its instruction, Pick, Picked and "As rendered" or "Edit 1"
    // hidden, and the header's painted-areas switch and its how-to.
    clutter: [
      '[data-viewer-label]', '[data-told]', '[data-pick-edit]', '[data-picked]',
      '[data-edit-compare] figcaption span.text-white\\/60', 'label:has([data-show-areas])', 'label:has([data-show-areas]) + span',
    ],
    setUp: async (page) => {
      await page.locator('[data-picture-image]').first().click()
      await page.locator('[data-compare-edits]').first().waitFor()
    },
    act: async (page) => {
      await pause(page, 800)
      await clickAndMark(page, '[data-compare-edits]', 'Compare edits')
      await clear(page)
      await pause(page, 3500)
    },
  },
  {
    // The Chain's Image Prompt between Frames: the words added highlighted, the ones removed struck
    // through, Frame 2 to 5. On a clone, as its drawer edits.
    name: 'flash-prompt-changes',
    path: '/sessions/:id',
    clone: NIGHT_MARKET,
    clutter: [],
    collapse: ['[data-prompt-panel] > .mb-1', '[data-timings]', '[data-prompt-panel] div:has(> label > [data-show-removed])'],
    setUp: async (page) => {
      await page.locator('[data-tile="1"]').click()
      await page.locator('[data-open-prompt]').first().click()
      await page.locator('[data-prompt]').waitFor()
    },
    act: async (page) => {
      await promptOf(page, 1)
      await pause(page, 1500)
      for (let i = 2; i < 5; i++) {
        await promptOf(page, i)
        mark('click', `Frame ${i + 1}`)
        await pause(page, 1800)
      }
    },
  },
  {
    // The Image Prompt edited by hand: Edit, and a few words typed onto its end (not saved).
    name: 'flash-prompt-edit',
    path: '/sessions/:id',
    clone: NIGHT_MARKET,
    clutter: [],
    collapse: ['[data-prompt-panel] > .mb-1 > p', '[data-timings]', '[data-prompt-editor] > p.text-xs'],
    setUp: async (page) => {
      await page.locator('[data-open-prompt]').first().click()
      await page.locator('[data-edit-prompt]').waitFor()
    },
    act: async (page) => {
      await closeUp(page, '[data-prompt-panel]', 0.6)
      await pause(page, 1200)
      await page.locator('[data-edit-prompt]').dispatchEvent('click')
      const box = page.locator('[data-prompt-editor] textarea')
      await box.waitFor()
      await closeUp(page, '[data-prompt-panel]', 0.6)
      mark('click', 'Edit')
      await pause(page, 900)
      await box.focus()
      await box.evaluate((el: HTMLTextAreaElement) => {
        el.selectionStart = el.selectionEnd = el.value.length
        el.scrollTop = el.scrollHeight
      })
      await typeLikeAPerson(page, ' Snow begins to fall.', { seed: 4 })
      await pause(page, 1500)
    },
  },
  {
    // Light to dark and back, by the rail's own theme button (Light, Dark, then System: light here).
    name: 'flash-theme',
    path: '/',
    // Light to start: a fresh browser is on System, whose first step is Light, which looks the same.
    store: { theme: 'light' },
    clutter: [],
    act: async (page) => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-theme-button]', 'Dark')
      await clear(page)
      await pause(page, 2000)
      await clickAndMark(page, '[data-theme-button]', 'Light')
      await clear(page)
      await pause(page, 1500)
    },
  },
  {
    name: 'flash-theme-chain',
    path: `/sessions/${NIGHT_MARKET}`,
    store: { theme: 'light' },
    clutter: [...PICTURE],
    act: async (page) => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-theme-button]', 'Dark')
      await clear(page)
      await pause(page, 2000)
      await clickAndMark(page, '[data-theme-button]', 'Light')
      await clear(page)
      await pause(page, 1500)
    },
  },
  {
    // The music changing with the story: the tavern's five Cues pressed in turn, close on the Music
    // drawer, each with its mood and instruments. On a clone, as the drawer can direct and steer.
    name: 'flash-music',
    path: '/roleplay/:id',
    clone: TAVERN,
    // The Reply's text beside the drawer, and the box to steer a Cue.
    clutter: ['[data-transcript]', '[data-floating-box]'],
    collapse: [...MUSIC, '[data-cue-steer]', '[data-keep-steer]'],
    setUp: async (page) => {
      await page.locator('[data-open-music]').click()
      await page.locator('[data-cue-strip] [data-cue]').first().waitFor()
      await page.locator('[data-cue-strip] [data-cue]').first().click()
    },
    act: async (page) => {
      const cues = page.locator('[data-cue-strip] [data-cue]')
      await closeUp(page, '[data-cues]', { scale: 2, left: 0.19, top: 0.06 })
      await pause(page, 1500)
      for (let i = 1; i < (await cues.count()); i++) {
        await cues.nth(i).dispatchEvent('click')
        mark('click', `Cue ${i + 1}`)
        await closeUp(page, '[data-cues]', { scale: 2, left: 0.19, top: 0.06 })
        await pause(page, 1600)
      }
    },
  },
  {
    // The Score's own palette: the instruments chosen for the whole story.
    name: 'flash-music-score',
    path: '/roleplay/:id',
    clone: TAVERN,
    clutter: [],
    collapse: [...MUSIC, '[data-score-avoid]', '[data-score-tempo]'],
    setUp: async (page) => {
      await page.locator('[data-open-music]').click()
      await page.locator('[data-score]').waitFor()
      await page.locator('[data-score]').scrollIntoViewIfNeeded()
    },
    act: async (page) => {
      await closeUp(page, '[data-score]', 0.5)
      await pause(page, 3500)
    },
  },
  playAs('red', '20261205-011148-c935', 4),
  playAs('fenris', '20261201-091630-7983', 5),
  playAs('guest', '20261205-011236-be47', 5),
  playAs('duchess', '20261205-005928-c736', 4),
  {
    name: 'flash-compare',
    path: `/sessions/${LANDSCAPE}`,
    // Every model's column shown: none hidden in this browser.
    store: { [`compare-hidden:${LANDSCAPE}`]: '[]' },
    clutter: ALL_FRAMES,
    setUp: async (page) => {
      await allFrames(page, 'compare')
      await page.locator('[data-model-column]').nth(5).waitFor()
      const toggle = page.locator('[data-toggle-prompts]')
      if ((await toggle.innerText()).includes('Hide')) await toggle.click()
    },
    act: async (page) => {
      await pause(page, 1500)
      // Across the columns, slowly.
      await page.mouse.move(800, 450)
      for (let i = 0; i < 90; i++) {
        await page.mouse.wheel(24, 0)
        await pause(page, 60)
      }
      await clear(page)
      await pause(page, 1200)
    },
  },
  {
    name: 'flash-scores',
    path: `/sessions/${LANDSCAPE}`,
    store: { [`compare-hidden:${LANDSCAPE}`]: '[]' },
    clutter: [...ALL_FRAMES, '[data-style-scores-view] p', '[data-style-base]'],
    setUp: (page) => allFrames(page, 'scores'),
    act: async (page) => {
      await pause(page, 2500)
      await page.mouse.move(800, 450)
      for (let i = 0; i < 40; i++) {
        await page.mouse.wheel(0, 15)
        await pause(page, 60)
      }
      await clear(page)
      await pause(page, 1200)
    },
  },
  {
    name: 'flash-sessions',
    path: '/sessions',
    always: ['[data-sessions-folder-control]', '[data-folder-total]'],
    // The count tiles kept, as they show at a glance what a Session holds; its sizes, its disk bar
    // and What to keep taken out.
    clutter: ['[data-session-row] [data-session-size]', 'label:has([data-sort])', '[data-import]'],
    collapse: ['[data-session-pane] [data-session-size]', '[data-session-pane] [data-export]'],
    act: async (page) => {
      await pause(page, 1200)
      for (const i of [1, 3, 6]) {
        await clickAndMark(page, `[data-session-row] >> nth=${i}`, 'a Session')
        await clear(page)
        await pause(page, 1200)
      }
    },
  },
  {
    name: 'flash-settings',
    path: '/settings/text',
    clutter: [],
    // The sentence under each setting and each section's line about itself; and the rows that say
    // where work runs, with a machine's address and a status line ("cuda:0 NVIDIA GeForce…").
    collapse: [
      '[data-setting-row] > span:first-child > span.text-sm',
      'label:has(> input[role="switch"]) > span:first-child > span.text-sm',
      '[data-settings-status] p.text-sm',
      '[data-setting-row]:has([data-comfy-status])',
    ],
    act: async (page) => {
      await pause(page, 1000)
      for (const tab of ['images', 'voice', 'music', 'clips', '3d', 'appearance']) {
        await clickAndMark(page, `a[href="/settings/${tab}"]`, tab)
        await clear(page)
        await pause(page, 1000)
      }
    },
  },
]

export default async function flashes(opts: { dark?: boolean; clean?: boolean }) {
  const only = process.env.FLASHES?.split(',').map((f) => `flash-${f.trim()}`)
  const made = []
  for (const flash of FLASHES.filter((f) => !only || only.includes(f.name))) {
    const app = await openApp('/', { ...opts, store: flash.store })
    const { page } = app
    let clone: string | undefined
    try {
      if (flash.clone) {
        const original = await (await page.request.get(`/api/sessions/${flash.clone}`)).json()
        clone = (await (await page.request.post(`/api/sessions/${flash.clone}/clone`, { data: { leftOut: KEEP_ALL } })).json()).id
        await page.request.patch(`/api/sessions/${clone}`, { data: { title: original.title } })
      }
      await page.goto(flash.path.replace(':id', clone ?? ''))
      await page.waitForLoadState('networkidle')
      // Set up first: a control hidden can't be pressed (Compare's Hide prompts wasn't).
      await flash.setUp?.(page)
      await declutter(page, [...(flash.always ?? []), ...(opts.clean ? flash.clutter : [])], opts.clean ? flash.collapse : [])
      await clear(page)
      await pause(page, 1200)
      made.push(await record(page, `${flash.name}${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`, () => flash.act(page)))
    } finally {
      if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
      await app.close()
    }
  }
  return made
}
