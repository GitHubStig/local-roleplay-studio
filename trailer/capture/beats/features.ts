/**
 * Act 3's features, each in full with its lead-up on camera: the page it starts from, the pointer's
 * clicks to get there, and the feature itself, at a person's pace (the owner, 2026-12-09: show each
 * one and the lead-up to it, with pans, the pointer and clicks, and trim later by speeding segments
 * up, rather than stretching flashes cut too short). Wide, 3840 across (device scale 3), so the
 * edit's camera can pan and push in; no close-ups in the recording, which the camera makes instead.
 * Render-free, from Sessions as they are (a clone where the page edits).
 *
 *   feature-chain     Home, Night Market opened (a Chain), its Frames stepped through, each with
 *                     its Action and What changed; the Prompt drawer, the Image Prompt's changes
 *                     between Frames; Edit, and " Snow begins to fall." typed (not saved)
 *   feature-camera    the horizon pair's Storyboard (a clone), its picture's Edit, the Camera menu
 *                     opened, From behind picked, Send, the edit made; then Compare edits: facing
 *                     us, then turned round (one render, FLUX.3 Klein Edit on the Mac)
 *   feature-compare   the landscape Chain, All Frames, Compare: its 11 Image Models panned across;
 *                     then Scores, scrolled
 *   feature-music     the tavern, the Music switched on, its drawer opened, its five Cues pressed in
 *                     turn (each Cue's file and change marked, for the edit to lay the sound),
 *                     down to its Score
 *   feature-sessions  Home, the rail's Session manager, the tavern with its clips, What to keep's
 *                     parts opened, the call logs unticked, Export ticked
 *   feature-settings  Home, the rail's Settings, its sections stepped through
 *   feature-theme…    light to dark and back by the rail's theme button, on Home, a Chain, a Roleplay,
 *                     a Storyboard, Settings and the Session manager (`-chain`, `-roleplay`…)
 *   feature-play-…    play anyone: from Home into Red's, Fenris's, the Guest's, Duchess's story,
 *                     to a Frame of its own side
 *
 * `--clean` hides each one's clutter (`declutter`), what a viewer would stop to read or wonder about
 * (the owner, 2026-12-08), with what acts 1 and 2 hide on a Session's page, and names things as
 * render-all's takes do ("Krea 2", "This Mac", "The PC"). The Session manager's folder bar is hidden
 * in both, as it shows the machine's own path and its count of every Session.
 * `FEATURES=chain,music npm run capture -- features` records only those.
 *
 * Earlier (2026-12-08 and 09) these were `flashes.ts`: a few seconds of each, set up off camera and
 * framed close in the recording, at 2560, for flashes under a second; cut that short they were far
 * too fast (the owner, 2026-12-09).
 */
import { type Page, request } from 'playwright-core'
import { HOME_SESSIONS } from '../showcase.ts'
import { BASE, clear, clickAndMark, declutter, mark, openApp, pace, pause, pickFromMenu, record, renameText, typeLikeAPerson } from '../record.ts'
import { idle } from '../mainStory.ts'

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
/** The recording's width: wide, for the edit's camera to pan and push in. */
const WIDE = { scale: 3, width: 3840 }

interface Feature {
  name: string
  /** Where it opens; `:id` is the clone's, with `clone`. */
  path: string
  /** A Session cloned first (renamed back to its title, deleted after), for a feature that edits;
   * Home lists the clone in its place. */
  clone?: string
  /** Values put in this browser's localStorage first. */
  store?: Record<string, string>
  /** A Session put on Home beside another (`[session, after]`), where the showcase's list hasn't it. */
  onHome?: [string, string]
  /** Hidden in both takes. */
  always?: string[]
  /** Hidden in the clean take. */
  clutter: string[]
  /** Taken out of the layout in the clean take, so what's around closes up. */
  collapse?: string[]
  /** Off camera, once the page is open: only what a player would have done before (nothing seen). */
  setUp?: (page: Page) => Promise<void>
  /** On camera: the lead-up and the feature. `id` is the clone's, or the Session's. */
  act: (page: Page, id: string) => Promise<void>
}

/** A Session's card on Home, clicked, and its page waited for. */
async function openFromHome(page: Page, id: string, ready: string): Promise<void> {
  await pause(page, 1500)
  // Scrolled to smoothly, as a person would: Playwright brings what it clicks into view at once,
  // and a card further down Home jumped the page just before the click (the owner, 2026-12-09).
  const card = `[data-session] a[href$="/${id}"]`
  await page.locator(card).first().evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  await pause(page, 1300)
  await clickAndMark(page, card, 'the Session')
  await page.locator(ready).first().waitFor()
  await clear(page)
  await pause(page, 1500)
}

/** What the picture shows on every page: its label ("Frame 5 of 5"), its Prompt button, and
 * "Edited" on one with an edit picked. */
const PICTURE = ['[data-picture-label]', '[data-open-prompt]', '[data-edited]']
/**
 * Hidden in every clean take, as acts 1 and 2 hide them (`clean.ts`, 2026-12-09): a spoken line's
 * delivery ("· with a sigh"), the rail's count of jobs, the face pass's chip; and taken out, the kind
 * by a Session's title ("Roleplay", "Chain"), so the title alone shows.
 */
const SESSION_PAGE = ['[data-delivery]', '[data-queue-count]', '[data-faces-chip]']
const SESSION_PAGE_OUT = ['[data-session-bar] > div:first-child > span:first-child']
/** All Frames' own: the models' chips (the columns say it again), Export, the columns' handles. */
const ALL_FRAMES = ['[data-model-chips]', '[data-all-frames] [data-export]', '[data-move-column]', '[data-toggle-prompts]']

/**
 * Play anyone (stage 7): from Home into a Roleplay of the same story from another side, to a Frame of
 * it, its Message box naming who you play ("What Fenris says or does…"). Frames picked from each
 * Session's pictures, the player's character in them (2026-12-08; cheap to change).
 */
/** The tavern with its clips, kept for the owner (2026-12-08): every part to keep. */
const CLIPS_TAVERN = '20261208-082631-62bc'
/** The Big Bad Wolf as Red, on Home. */
const RED = '20261205-011148-c935'

/**
 * Settings' clean take: the sentence under each setting and each section's line about itself; and
 * the rows that say where work runs, with a machine's address and a status line ("cuda:0 NVIDIA
 * GeForce…").
 */
const SETTINGS_OUT = [
  '[data-setting-row] > span:first-child > span.text-sm',
  'label:has(> input[role="switch"]) > span:first-child > span.text-sm',
  '[data-settings-status] p.text-sm',
  '[data-setting-row]:has([data-comfy-status])',
  // Machines (2026-12-09, the owner): each one's name and where it runs ("on The PC"), its
  // order's arrows; its address, how-to, status and Remove out, and the buttons to add one.
  '[data-tab-panel="machines"] p.text-sm', '[data-backend] > :not(:first-child)', '[data-remove-backend]',
  '[data-add-backend]',
  // Advanced: the switches; the seed's paragraph out, and Limits, whose On and Off say what
  // they'd block, more than a trailer wants said.
  '[data-tab-panel="advanced"] fieldset > span.text-sm', '[data-limits]',
]
/** The Session manager's: its folder bar (the machine's path, its count of every Session) in both
 * takes; its sizes, sorting and Import in the clean one. */
const SESSIONS_ALWAYS = ['[data-sessions-folder-control]', '[data-folder-total]']
const SESSIONS_CLUTTER = ['[data-session-row] [data-session-size]', 'label:has([data-sort])', '[data-import]']
/** And its disk bar, taken out (`[data-session-size]` in the pane). */
const SESSIONS_OUT = ['[data-session-pane] [data-session-size]']

/** The Hired Hand as Clara, a Roleplay on Home; the Last of the Black Kestrel, a Storyboard. */
const HIRED_HAND = '20261205-005850-be23'
const KESTREL = '20261204-135450-9c95'

/** Light to dark and back by the rail's theme button, on the page at `path`. */
function themeOn(name: string, path: string, clutter: string[], more: Partial<Feature> = {}): Feature {
  return {
    name,
    path,
    // Light to start: a fresh browser is on System, whose first step is Light, which looks the same.
    store: { theme: 'light' },
    clutter,
    ...more,
    act: async (page) => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-theme-button]', 'Dark')
      await clear(page)
      await pause(page, 2000)
      await clickAndMark(page, '[data-theme-button]', 'Light')
      await clear(page)
      await pause(page, 1500)
    },
  }
}

function playAs(who: string, session: string, frame: number): Feature {
  return {
    name: `feature-play-${who}`,
    path: '/',
    // Fenris's story isn't on Home's showcase list: put beside Red's for its take.
    onHome: HOME_SESSIONS.includes(session) ? undefined : [session, RED],
    // The box's line kept, as it names who you play; its buttons hidden.
    clutter: [...PICTURE, '[data-floating-box] button'],
    act: async (page) => {
      await openFromHome(page, session, '[data-tile]')
      await clickAndMark(page, `[data-tile="${frame - 1}"]`, `Frame ${frame}`)
      await page.locator(`[data-exchange="${frame - 1}"][aria-current="true"]`).waitFor()
      await clear(page)
      await pause(page, 2500)
    },
  }
}

const FEATURES: Feature[] = [
  {
    name: 'feature-chain',
    path: '/',
    clone: NIGHT_MARKET,
    // Stepping back through older Frames, the page says it's viewing one: its chip and the box's
    // undo; the prompt drawer's how-to, timings and its "show removed" switch.
    // The Prompt button kept: it's clicked on camera.
    clutter: ['[data-picture-label]', '[data-edited]', '[data-see-changes]', '[data-viewing]'],
    collapse: [
      // The drawer's how-to line, not its header: Edit is clicked on camera.
      '[data-prompt-panel] > .mb-1 > p', '[data-timings]', '[data-prompt-panel] div:has(> label > [data-show-removed])',
      '[data-prompt-editor] > p.text-xs',
    ],
    act: async (page, id) => {
      await openFromHome(page, id, '[data-tile]')
      // Its Frames from the first, each with its Action and What changed.
      for (let i = 0; i < 5; i++) {
        await clickAndMark(page, `[data-tile="${i}"]`, `Frame ${i + 1}`)
        await clear(page)
        await pause(page, i === 0 ? 1500 : 1800)
      }
      // The Image Prompt, and how it changed from the Frame before, Frame 2 to 5.
      await clickAndMark(page, '[data-tile="1"]', 'Frame 2')
      await clear(page)
      await pause(page, 900)
      await clickAndMark(page, '[data-open-prompt]', 'Prompt')
      await page.locator('[data-prompt]').waitFor()
      await clear(page)
      await pause(page, 1800)
      for (let i = 2; i < 5; i++) {
        await clickAndMark(page, `[data-tile="${i}"]`, `Frame ${i + 1}`)
        await clear(page)
        await pause(page, 2000)
      }
      // Edited by hand: a few words typed onto its end (not saved).
      await clickAndMark(page, '[data-edit-prompt]', 'Edit')
      const box = page.locator('[data-prompt-editor] textarea')
      await box.waitFor()
      await pause(page, 900)
      await box.focus()
      await box.evaluate((el: HTMLTextAreaElement) => {
        el.selectionStart = el.selectionEnd = el.value.length
        el.scrollTop = el.scrollHeight
      })
      await typeLikeAPerson(page, ' Snow begins to fall.', { seed: 4 })
      await pause(page, 1800)
    },
  },
  {
    // The Camera menu, and what it makes: the picture's Edit, the menu opened (drawn, as headless
    // Chromium draws a select's list outside the page), From behind picked, its move written into
    // the box, Send (the owner, 2026-12-09); the edit made, a timelapse; then Compare edits, the
    // original facing us beside the edit models' turned-round versions. On a clone, as it edits.
    // FLUX.3 Klein Edit (the Mac's mflux) hasn't edited the picture, so it starts from the Original.
    name: 'feature-camera',
    path: '/storyboards/:id',
    clone: PAIR,
    clutter: [
      '[data-viewer-label]', '[data-edit-source]', 'label:has([data-edit-model])',
      '[data-paint-tools] [role="group"]', 'label:has([data-brush-size])', 'label:has([data-brush-size]) ~ button',
      // In Compare edits: the header's painted-areas switch and its how-to, and a picture's size,
      // shown where the pointer is.
      'label:has([data-show-areas])', 'label:has([data-show-areas]) + span', '[data-size]',
    ],
    // Each version's instruction, Pick, Picked and "As rendered" or "Edit 1" taken out, each
    // model's name kept: hidden, they kept their room, and a version told in two lines had its
    // picture drawn smaller (the owner, 2026-12-09: Qwen-Image 2.1 Edit's).
    collapse: [
      '[data-paint-tools] > p', '[data-told]', '[data-pick-edit]', '[data-picked]',
      '[data-edit-compare] figcaption span.text-white\\/60',
    ],
    act: async (page, id) => {
      await pause(page, 1500)
      await page.locator('[data-picture-image]').first().hover()
      await pause(page, 500)
      await clickAndMark(page, '[data-edit-button]', 'Edit')
      // Its picker hidden in the clean take, so picked as the app's own change event would.
      await page.locator('[data-edit-model]').evaluate((el: HTMLSelectElement, label) => {
        el.value = [...el.options].find((o) => o.label === label)!.value
        el.dispatchEvent(new Event('change'))
      }, 'FLUX.3 Klein Edit · mflux')
      await page.locator('[data-edit-source]', { hasText: 'Original' }).waitFor({ state: 'attached' })
      await clear(page)
      await pause(page, 1500)
      await pickFromMenu(page, '[data-camera-move]', 'From behind', 'Camera: From behind')
      await clear(page)
      await pause(page, 2000)
      await clickAndMark(page, '[data-send-edit]', 'Send')
      await clear(page)
      // The edit made, as a timelapse: two frames a second to its end.
      await pause(page, 1500)
      pace(500)
      await idle(page, id)
      pace(0)
      await clear(page)
      await pause(page, 2500)
      await clickAndMark(page, '[data-compare-edits]', 'Compare edits')
      await clear(page)
      await pause(page, 2500)
      // Zoomed in, every version following: slowly, for the edit to speed up (`moment`
      // marks), as scrolls are taken. By a trackpad's pinch (the wheel with Ctrl held), which zooms
      // smoothly: a small wheel step without it reads as a trackpad's scroll, which pans (2026-12-09).
      const last = page.locator('[data-edit-compare] figure img').last()
      const box = (await last.boundingBox())!
      // On the old man, where the versions differ, his head and the towel over his shoulder both
      // in (the owner, 2026-12-09), not the middle: the point under the pointer stays put as it
      // zooms, about 2.5×.
      await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.22)
      mark('moment', 'zoom')
      // Half a step a wheel event, as the four pictures let Chromium take only ~7.6 screenshots a
      // second: at -2, each screenshot zoomed ~3% further and the zoom played in jumps (2026-12-09).
      await page.keyboard.down('Control')
      for (let i = 0; i < 92; i++) {
        await page.mouse.wheel(0, -1)
        await pause(page, 100)
      }
      await page.keyboard.up('Control')
      mark('moment', 'zoomed')
      await clear(page)
      await pause(page, 3000)
    },
  },
  {
    // Compare: the landscape Chain's 11 Image Models, panned across; then its style scores.
    name: 'feature-compare',
    path: `/sessions/${LANDSCAPE}`,
    // Every model's column shown, the prompts folded: as this browser last left them.
    store: { [`compare-hidden:${LANDSCAPE}`]: '[]', 'all-frames-mode': 'frames' },
    clutter: [...ALL_FRAMES, '[data-style-scores-view] p', '[data-style-base]', ...PICTURE],
    act: async (page) => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-all-frames-button]', 'All Frames')
      await clear(page)
      await pause(page, 1200)
      await clickAndMark(page, '[data-all-frames] [data-mode="compare"]', 'Compare')
      await page.locator('[data-model-column]').nth(5).waitFor()
      const toggle = page.locator('[data-toggle-prompts]')
      if ((await toggle.innerText()).includes('Hide')) await toggle.dispatchEvent('click')
      await clear(page)
      await pause(page, 1500)
      // Across the columns, slowly, and sped up in the edit: at ~10 screenshots a second a quick
      // scroll jumps from one to the next (the owner, 2026-12-09: janky), so it's taken a few
      // pixels a screenshot, its start and end marked for the edit to speed up.
      await page.mouse.move(800, 450)
      mark('moment', 'pan')
      for (let i = 0; i < 540; i++) {
        await page.mouse.wheel(4, 0)
        await pause(page, 100)
      }
      mark('moment', 'panned')
      await clear(page)
      await pause(page, 1200)
      await clickAndMark(page, '[data-all-frames] [data-mode="scores"]', 'Scores')
      await clear(page)
      await pause(page, 2500)
      await page.mouse.move(800, 450)
      mark('moment', 'scroll')
      for (let i = 0; i < 200; i++) {
        await page.mouse.wheel(0, 3)
        await pause(page, 100)
      }
      mark('moment', 'scrolled')
      await clear(page)
      await pause(page, 1200)
    },
  },
  {
    // The music changing with the story: the tavern's Music opened, its five Cues pressed in turn,
    // each with its mood and instruments; then down to its Score, the instruments chosen for the
    // whole story. On a clone, as the drawer can direct and steer.
    name: 'feature-music',
    path: '/roleplay/:id',
    clone: TAVERN,
    // The box to steer a Cue, and the Score's Avoid and tempo.
    clutter: ['[data-floating-box]'],
    collapse: [...MUSIC, '[data-cue-steer]', '[data-keep-steer]', '[data-score-avoid]', '[data-score-tempo]'],
    act: async (page, id) => {
      // Each Cue's change, gentle or sharp, as its first Frame's music says.
      const session: { frames: { music?: { entry?: string } }[] } = await (await page.request.get(`/api/sessions/${id}`)).json()
      const plays = async () => {
        await page.waitForFunction(() => document.querySelector('[data-music-toggle]')?.getAttribute('data-music-file'))
        const file = await page.locator('[data-music-toggle]').getAttribute('data-music-file')
        const at = Number(await page.locator('[data-exchange][aria-current="true"]').getAttribute('data-exchange'))
        mark('moment', `plays ${file} ${session.frames[at]?.music?.entry ?? 'gentle'}`)
      }
      await pause(page, 1500)
      // The music on first, as the app plays it (Chromium records no sound: each Cue's file and
      // its change are marked, for the edit to lay them as the app crossfades them).
      await clickAndMark(page, '[data-music-toggle]', 'Music on')
      await page.locator('[data-music-toggle][aria-pressed="true"]').waitFor()
      await plays()
      await clear(page)
      await pause(page, 1500)
      await clickAndMark(page, '[data-open-music]', 'Music')
      const cues = page.locator('[data-cue-strip] [data-cue]')
      await cues.first().waitFor()
      await clear(page)
      await pause(page, 1500)
      for (let i = 0; i < (await cues.count()); i++) {
        await clickAndMark(page, `[data-cue-strip] [data-cue] >> nth=${i}`, `Cue ${i + 1}`)
        await pause(page, 300)
        await plays()
        await clear(page)
        await pause(page, 3000)
      }
      // Down the drawer to the Score.
      const score = page.locator('[data-score]')
      await score.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      await pause(page, 3500)
    },
  },
  {
    // The Session manager from the rail, on the tavern with its clips (`62bc`, kept for the owner):
    // three Image Models' pictures, voices, music and the four kinds of clip, so What to keep has
    // every part to tick; each part opened, its ticks shown, the call logs unticked, and Export
    // ticked clicked (the owner, 2026-12-09). Export only writes a file (a download here); Remove,
    // the one that deletes, isn't touched.
    name: 'feature-sessions',
    path: '/',
    onHome: [CLIPS_TAVERN, '20261206-093417-c2c0'],
    always: SESSIONS_ALWAYS,
    clutter: SESSIONS_CLUTTER,
    collapse: SESSIONS_OUT,
    act: async (page) => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-nav-sessions]', 'Sessions')
      await page.locator('[data-session-row]').first().waitFor()
      await clear(page)
      await pause(page, 1500)
      await clickAndMark(page, '[data-session-row]:has-text("The Rain-Soaked Tavern")', 'the tavern')
      await page.locator('[data-keep-ticks]').waitFor()
      await clear(page)
      await pause(page, 1500)
      await page.locator('[data-export]').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      await pause(page, 1500)
      for (const part of ['pictures', 'clips', '3d', 'sound', 'calls']) {
        const row = page.locator(`[data-keep-row="${part}"] summary`)
        if (!(await row.count())) continue
        await clickAndMark(page, `[data-keep-row="${part}"] summary`, part)
        await clear(page)
        await pause(page, 1500)
      }
      await clickAndMark(page, '[data-keep-calls]', 'Call logs')
      await clear(page)
      await pause(page, 1500)
      await clickAndMark(page, '[data-export-start]', 'Export ticked')
      await clear(page)
      await page.locator('[data-exporting]').waitFor({ state: 'detached', timeout: 600_000 })
      await pause(page, 2500)
    },
  },
  {
    name: 'feature-settings',
    path: '/',
    clutter: [],
    collapse: SETTINGS_OUT,
    act: async (page) => {
      await pause(page, 1500)
      await clickAndMark(page, '[data-nav-settings]', 'Settings')
      await page.locator('a[href="/settings/images"]').waitFor()
      await clear(page)
      await pause(page, 1200)
      for (const tab of ['images', 'voice', 'music', 'clips', '3d', 'machines', 'appearance', 'advanced']) {
        await clickAndMark(page, `a[href="/settings/${tab}"]`, tab)
        await clear(page)
        await pause(page, 1200)
      }
    },
  },
  // Light to dark and back, by the rail's own theme button, on each kind of screen (the owner,
  // 2026-12-09: one each, to cut some in the edit): Home, a Chain, a Roleplay, a Storyboard,
  // Settings, the Session manager.
  themeOn('feature-theme', '/', []),
  themeOn('feature-theme-chain', `/sessions/${NIGHT_MARKET}`, PICTURE),
  themeOn('feature-theme-roleplay', `/roleplay/${HIRED_HAND}`, [...PICTURE, '[data-floating-box] button']),
  // The Storyboard's Beat kept beside the picture; who it shows and its seven sentences out.
  themeOn('feature-theme-storyboard', `/storyboards/${KESTREL}`, [...PICTURE, '[data-floating-box] button'], {
    collapse: ['[data-frame-editor]', '[data-storyboard-side] > :not(:first-child)'],
  }),
  themeOn('feature-theme-settings', '/settings/images', [], { collapse: SETTINGS_OUT }),
  themeOn('feature-theme-sessions', '/sessions', SESSIONS_CLUTTER, { always: SESSIONS_ALWAYS, collapse: SESSIONS_OUT }),
  playAs('red', RED, 4),
  playAs('fenris', '20261201-091630-7983', 5),
  playAs('guest', '20261205-011236-be47', 5),
  playAs('duchess', '20261205-005928-c736', 4),
]

/** A clone that keeps everything. */
const KEEP_ALL = {
  imageModels: [], upscales: false, edits: false, beforeFaces: false, chosenOnly: false,
  calls: false, threeD: [], sound: [], clips: {},
}

export default async function features(opts: { dark?: boolean; clean?: boolean }) {
  const only = process.env.FEATURES?.split(',').map((f) => `feature-${f.trim()}`)
  const made = []
  for (const feature of FEATURES.filter((f) => !only || only.includes(f.name))) {
    // The clone made first, so Home can list it in the original's place.
    // Through Playwright's requests, as the other scripts make theirs: Node's own fetch crashed
    // reading the answer to the tavern's clone (an assertion in undici, 2026-12-09).
    let clone: string | undefined
    if (feature.clone) {
      const api = await request.newContext({ baseURL: BASE })
      const original = await (await api.get(`/api/sessions/${feature.clone}`)).json()
      clone = (await (await api.post(`/api/sessions/${feature.clone}/clone`, { data: { leftOut: KEEP_ALL } })).json()).id
      await api.patch(`/api/sessions/${clone}`, { data: { title: original.title } })
      await api.dispose()
    }
    const sessions = HOME_SESSIONS.flatMap((s) => {
      const here = s === feature.clone ? clone! : s
      return feature.onHome?.[1] === s ? [here, feature.onHome[0]] : [here]
    })
    const app = await openApp(feature.path.replace(':id', clone ?? ''), { ...opts, scale: WIDE.scale, store: feature.store, sessions })
    const { page } = app
    try {
      await page.waitForLoadState('networkidle')
      await feature.setUp?.(page)
      await declutter(
        page,
        [...(feature.always ?? []), ...(opts.clean ? [...feature.clutter, ...SESSION_PAGE] : [])],
        opts.clean ? [...(feature.collapse ?? []), ...SESSION_PAGE_OUT] : [],
      )
      if (opts.clean) {
        const machines: { key: string }[] = (await (await page.request.get('/api/queue')).json()).machines
        await renameText(page, [
          { from: 'Krea 2 + LoRA', to: 'Krea 2' },
          { from: 'This machine', to: 'This Mac' },
          { from: 'this machine', to: 'this Mac' },
          ...machines.filter((m) => m.key !== 'here').map((m) => ({ from: m.key, to: 'The PC' })),
        ])
      }
      await clear(page)
      await pause(page, 1200)
      const name = `${feature.name}${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
      made.push(await record(page, name, () => feature.act(page, clone ?? feature.clone ?? ''), { width: WIDE.width }))
    } finally {
      if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
      await app.close()
    }
  }
  return made
}
