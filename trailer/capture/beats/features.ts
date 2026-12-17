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
 *   feature-storyboard  from Home into the Kestrel (a clone without its Krea 2 pictures), Render all,
 *                     All Frames, the grid filling in as its renders arrive (the PC's ComfyUI)
 *   feature-sheets    Home, the tavern's Scenario, Start's menu with Reference sheets on, Start; the
 *                     Cast and the Look written and each Person's sheet arriving in Look & Cast
 *                     (the PC's ComfyUI), then down through all five
 *   feature-upscale   from Home into the Kestrel, Frame 5, Upscale (SeedVR2, the PC), then the picture
 *                     opened, pinched in on Ruth's eyes, down to her mouth, Upscaled off and on
 *   feature-clip-make the tavern with its clips (a clone, MiniMax H3's left out), Frame 11 picked,
 *                     the Clip panel, Play out, MiniMax H3 from the model's menu, the prompt
 *                     written and the clip made (MiniMax H3 at Large, the PC), then played in the
 *                     opened picture; the clone kept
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
import { BASE, clear, clickAndMark, declutter, frameScale, mark, openApp, pace, pause, pickFromMenu, record, renameText, typeLikeAPerson } from '../record.ts'
import { idle } from '../mainStory.ts'

const NIGHT_MARKET = '20261204-134931-a799'
const LANDSCAPE = '20261014-055900-affe'
/** A horizon pair (Night Market), drawn facing us and turned round by a Camera move, From behind. */
const PAIR = '20261206-100046-9ff5'
/** The Night Market as eight Frames, the last the pair on the rooftop (`capture/nightMarketStoryboard.ts`, 2026-12-12). */
const NIGHT_STORYBOARD = '20261212-070439-dbe4'
/** The main story, the tavern as Elara: its Score and five Cues. */
const TAVERN = '20261204-120425-0b66'
/** The Music drawer's own clutter: counts, timings, the hindsight run, the Reply quoted again, the
 * reading of it, and the buttons to direct again or make a new take. */
const MUSIC = [
  '[data-cue-counts]', '[data-hindsight]', '[data-direct]', '[data-line]', '[data-reading]',
  '[data-cue-track]', '[data-timings-button]', '[data-cue-take]',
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
  /** The window in CSS pixels, if not 1280×720: drawn denser, so the take is still 3840 across. */
  viewport?: { width: number; height: number }
  /** What the clone leaves out, besides nothing (`KEEP_ALL`): an Image Model's pictures, to render again. */
  leftOut?: Partial<typeof KEEP_ALL>
  /** A Session put on Home beside another (`[session, after]`), where the showcase's list hasn't it. */
  onHome?: [string, string]
  /** On Home in this Session's place (its clone, where it has one). */
  inPlaceOf?: string
  /** Hidden in both takes. */
  always?: string[]
  /** Hidden in the clean take. */
  clutter: string[]
  /** Taken out of the layout in the clean take, so what's around closes up. */
  collapse?: string[]
  /** See-through in the clean take, for what it still clicks (a hidden control can't be). */
  fade?: string[]
  /** Words put in place of others in the clean take, besides render-all's names. */
  rename?: { from: string; to: string }[]
  /** CSS added in the clean take. */
  css?: string
  /** The clone kept after the take, for what it made (its id logged). */
  keepClone?: boolean
  /** Off camera, once the page is open: only what a player would have done before (nothing seen). */
  /** Before the take, with the page open: `id` is the clone's (or the Session's). */
  setUp?: (page: Page, id: string) => Promise<void>
  /** On camera: the lead-up and the feature. `id` is the clone's, or the Session's. */
  act: (page: Page, id: string) => Promise<void>
  /** After the take, whatever happened: Settings put back, a Session it started deleted. */
  tearDown?: (page: Page) => Promise<void>
}

/** A Session's card on Home, clicked, and its page waited for. */
async function openFromHome(page: Page, id: string, ready: string): Promise<void> {
  await pause(page, 1500)
  // Scrolled to smoothly, as a person would: Playwright brings what it clicks into view at once,
  // and a card further down Home jumped the page just before the click (the owner, 2026-12-09).
  // Slowly, a few pixels a screenshot, and sped up in the edit (the owner, 2026-12-14: Home's smooth
  // scroll came out as a jump, ~5 screenshots in 0.35 s at 3840), its start and end marked.
  const card = `[data-session] a[href$="/${id}"]`
  const offCentre = () =>
    page.locator(card).first().evaluate((el) => {
      const r = el.getBoundingClientRect()
      return r.top + r.height / 2 - innerHeight / 2
    })
  // Scrolled by the page, not the wheel: a mouse over the list lit the card under it ("Manage"), where
  // the pointer drawn in the edit wasn't.
  const scrollBy = (dy: number) =>
    page.locator(card).first().evaluate((el, dy) => {
      let box: HTMLElement | null = el.parentElement
      while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
      ;(box ?? document.scrollingElement!).scrollBy(0, dy)
    }, dy)
  let off = await offCentre()
  if (Math.abs(off) > 8) {
    mark('moment', 'scroll')
    for (let last = Infinity; Math.abs(off) > 4 && Math.abs(off) < last; ) {
      last = Math.abs(off)
      await scrollBy(Math.sign(off) * Math.min(4, Math.abs(off)))
      await pause(page, 100)
      off = await offCentre()
    }
    mark('moment', 'scrolled')
  }
  await pause(page, 1000)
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

/** The tavern's Scenario, on Home's list. */
const TAVERN_SCENARIO = 'the-rain-soaked-tavern'
/** The Hired Hand as Clara, a Roleplay on Home; the Last of the Black Kestrel, a Storyboard. */
const HIRED_HAND = '20261205-005850-be23'
const KESTREL = '20261204-135450-9c95'

/**
 * Looks and Cast: reference sheets made as a story starts. From Home, the tavern's Scenario, Start's
 * menu with Reference sheets on, Start Roleplay; the Cast and the Look written, Look & Cast scrolled
 * to the People, and each one's sheet arriving (a timelapse, marked for the edit to speed up); then
 * down through all five, slowly (marked too). Sheets are off in this machine's Settings, which
 * refuses a Session asking for them: on through the API for the take, and put back after. A Session
 * started from the page takes a random seed, so its People and sheets differ from 12-08's (seed 2).
 * The Session is deleted after. The Look's pictures render on the tavern's Image Model, on the PC.
 */
function sheetsFeature(): Feature {
  let putBack = false
  let made: string | undefined
  return {
    name: 'feature-sheets',
    path: '/',
    // What only sets them up (the owner, 2026-12-08): each Person's tick, "· reference sheet", each
    // sheet's Redo and Change…, a Person's Remove and the fold carets; and the switch's sentence.
    clutter: [
      '[data-subject] > summary > span.min-w-0.truncate.text-muted',
      '[data-subject] > summary > button[aria-label^="Remove"]',
    ],
    collapse: [
      '[data-sheet-tick]', '[data-subject] .fold-caret', '[data-sheet] > div:has(> [data-sheet-redo])',
      '[data-start-sheets] > span:first-child > span.text-sm',
    ],
    setUp: async (page) => {
      const settings = await (await page.request.get('/api/settings')).json()
      if (settings.features.sheets) return
      const on = await page.request.put('/api/settings', { data: { ...settings, features: { ...settings.features, sheets: true } } })
      if (!on.ok()) throw new Error(`Settings: ${on.status()} ${await on.text()}`)
      putBack = true
      await page.reload()
      await page.waitForLoadState('networkidle')
    },
    act: async (page) => {
      await pause(page, 1500)
      const scenario = `[data-scenario="${TAVERN_SCENARIO}"]`
      await page.locator(scenario).first().evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      await pause(page, 1000)
      await clickAndMark(page, scenario, 'the tavern')
      await page.locator('[data-start-options]').waitFor()
      await clear(page)
      await pause(page, 2000)
      await clickAndMark(page, '[data-start-options]', "Start's options")
      await page.locator('[data-start-sheets]').waitFor()
      await clear(page)
      await pause(page, 2000)
      await clickAndMark(page, '[data-start]', 'Start Roleplay')
      await page.waitForURL(/\/roleplay\//)
      made = page.url().split('/').pop()
      await page.locator('[data-open-cast]').waitFor()
      await clear(page)
      await pause(page, 1500)
      // The Cast and the Look written, then the sheets, as a timelapse.
      mark('moment', 'writing')
      pace(250)
      for (let i = 0; i < 600; i++) {
        const s = await (await page.request.get(`/api/sessions/${made}`)).json()
        if (s.cast && s.look) break
        await pause(page, 1000)
      }
      pace(0)
      mark('moment', 'written')
      await page.locator('[data-look-subjects] [data-subject]').first().waitFor()
      await pause(page, 1000)
      await page.locator('[data-look-subjects] [data-subject]').first()
        .evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      await pause(page, 2000)
      mark('moment', 'sheets')
      pace(250)
      await idle(page, made!)
      pace(0)
      mark('moment', 'made')
      await pause(page, 2000)
      // Down through all five, slowly, for the edit to speed up.
      mark('moment', 'scroll')
      await page.locator('[data-look-subjects]').evaluate(async (el) => {
        let box: HTMLElement | null = el.parentElement
        while (box && box.scrollHeight <= box.clientHeight) box = box.parentElement
        if (!box) return
        for (let i = 0; i < 600; i++) {
          box.scrollTop += 3
          await new Promise((done) => setTimeout(done, 100))
        }
      })
      mark('moment', 'scrolled')
      await pause(page, 2000)
    },
    tearDown: async (page) => {
      if (made) await page.request.delete(`/api/sessions/${made}`)
      if (putBack) {
        // Read again, so the version the PUT checks is the latest.
        const now = await (await page.request.get('/api/settings')).json()
        await page.request.put('/api/settings', { data: { ...now, features: { ...now.features, sheets: false } } })
      }
    },
  }
}

/** Ruth's eyes and mouth in Frame 5's picture, in its own pixels (1216×832). */
const RUTH = { eyes: [705, 212], mouth: [680, 345] }

/** Where a point of a picture (in its own pixels, 1216×832) is on the screen. */
async function onPicture(page: Page, selector: string, [x, y]: number[]): Promise<[number, number]> {
  const box = (await page.locator(selector).first().boundingBox())!
  return [box.x + (x / 1216) * box.width, box.y + (y / 832) * box.height]
}

/**
 * Pinches in on a point of a picture, as a trackpad does (the wheel with Ctrl held), slowly, a little
 * a step, marked (`moment`) for the edit to speed up: whole wheel notches zoom 1.25× at a jump.
 */
async function pinch(page: Page, selector: string, point: number[], what: string, steps = 110): Promise<void> {
  const [x, y] = await onPicture(page, selector, point)
  const s = frameScale(page)
  await page.mouse.move(x, y)
  mark('move', `pinch ${what}`, [Math.round(x * s), Math.round(y * s)])
  mark('moment', `pinch ${what}`)
  await page.keyboard.down('Control')
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, -2)
    await pause(page, 100)
  }
  await page.keyboard.up('Control')
  mark('moment', `pinched ${what}`)
}

/** The storm, Frame 11 as the app counts them, where the four kinds of clip were made (2026-12-08). */
const CLIP_FRAME = 10
const CLIP_MODEL = 'minimax-h3'
/** The Clip panel. */
const CLIP_PANEL = '[data-drawer-panel="clip"]'

/**
 * A clip made (stage 7), on a clone of the tavern with its clips (`62bc`), MiniMax H3's left out so the
 * panel starts fresh. From the page on its latest Frame: Frame 11 picked on camera (the storm), the
 * picture's Clip button, Play out (or `CLIP_KIND`) pressed, the video model's menu opened once (drawn:
 * its list is the point, not clicking through it) and MiniMax H3 picked, Write prompt (the Text Model,
 * its wait marked), Make clip (MiniMax H3 at Large on the PC, ~3½ minutes, a timelapse marked for the
 * edit), then the picture opened and the clip played in its viewer, large (the owner, 2026-12-10: not
 * the four kinds clicked through, nor the three models; and played big, not on the small picture).
 * Large is set through the API for the take and put back after; the clone is kept (its id logged).
 */
function clipFeature(): Feature {
  const kind = process.env.CLIP_KIND ?? 'play-out'
  let sizesBefore: Record<string, string> | undefined
  return {
    // `CLIP_TAKE=…` names a take of its own (the owner, 2026-12-14: the short trailer's bridge into the
    // montage, in light), so the kept takes aren't written over.
    name: process.env.CLIP_TAKE ?? 'feature-clip-make',
    path: '/roleplay/:id',
    clone: CLIPS_TAVERN,
    leftOut: { clips: { [CLIP_MODEL]: ['lead-in', 'idle-loop', 'play-out', 'into-next'] } },
    keepClone: true,
    clutter: [
      ...PICTURE, `${CLIP_PANEL} [data-clip-by] > span`,
      // The bridge as the run of stories shows the page (2026-12-14): no rail or Message box.
      ...(process.env.CLIP_TAKE === 'feature-clip-bridge' ? ['[data-rail]', '[data-floating-box]'] : []),
    ],
    // Each kind's how-to and Into Next's warning; the prompt's Change box, a clip's Change it and
    // Compare, as they only fix one.
    collapse: [
      `${CLIP_PANEL} [data-frame-clips] > p.text-xs.text-muted`, `${CLIP_PANEL} [data-into-next-warning]`,
      `${CLIP_PANEL} [data-clip-change]`, `${CLIP_PANEL} [data-clip-wrong]`, `${CLIP_PANEL} [data-compare-clips]`,
    ],
    // The opened picture's own words (its label, Open full size and Close, Edit), faded as the Upscale
    // take fades them; its Play out stays, as it's clicked.
    fade: [
      '[data-viewer-caption]', '[data-viewer-label]', '[data-viewer-controls]', '[data-image-side] [data-edit]',
      // The bridge's clean take (the owner, 2026-12-14): of the picture's toolbar only Clip, and of the
      // panel only the kinds and Make clip: the model, length and speech, the written prompt and
      // Write prompt faded (still clicked, so not hidden).
      ...(process.env.CLIP_TAKE === 'feature-clip-bridge'
        ? [
          '[data-picture-toolbar] button:not([data-clip-menu-button])', '[data-picture-toolbar] .w-px',
          `${CLIP_PANEL} label:has([data-clip-model])`, `${CLIP_PANEL} label:has([data-clip-seconds])`,
          `${CLIP_PANEL} label:has([data-clip-speech])`, `${CLIP_PANEL} [data-clip-prompt]`,
          `${CLIP_PANEL} [data-write-clip-prompt]`,
          // Make clip too (the owner, 2026-12-14): its press is cut, and disabled it still showed.
          `${CLIP_PANEL} [data-make-clip]`,
        ]
        : []),
    ],
    // The empty prompt's how-to; and the clip's own "Play out · 5 s" over it as it plays.
    css: `${CLIP_PANEL} [data-clip-prompt]::placeholder { color: transparent; } [data-clip-overlay] > span { visibility: hidden; }`,
    // The models by their names alone, as the plan has them, without "(turbo)" or the size.
    rename: [
      { from: 'MiniMax H3 (turbo)', to: 'MiniMax H3' }, { from: 'Wan 2.2 14B', to: 'Wan 2.2' },
      { from: ' · Large', to: '' }, { from: ' · Small', to: '' },
    ],
    setUp: async (page) => {
      const settings = await (await page.request.get('/api/settings')).json()
      sizesBefore = settings.videoSizes
      const put = await page.request.put('/api/settings', {
        data: { ...settings, videoSizes: { ...settings.videoSizes, [CLIP_MODEL]: 'large' } },
      })
      if (!put.ok()) throw new Error(`Settings: ${put.status()} ${await put.text()}`)
      await page.reload()
      await page.waitForLoadState('networkidle')
    },
    act: async (page, id) => {
      await pause(page, 1500)
      await clickAndMark(page, `[data-tile="${CLIP_FRAME}"]`, `Frame ${CLIP_FRAME + 1}`)
      await page.locator(`[data-exchange="${CLIP_FRAME}"][aria-current="true"]`).waitFor()
      await clear(page)
      await pause(page, 1500)
      await page.locator('[data-picture-image]').first().hover()
      await pause(page, 500)
      await clickAndMark(page, '[data-clip-menu-button]', 'Clip')
      await page.locator(`${CLIP_PANEL} [data-make-clip]`).waitFor()
      await clear(page)
      await pause(page, 1500)
      await clickAndMark(page, `${CLIP_PANEL} [data-clip-kind="${kind}"]`, kind)
      await pause(page, 1300)
      // The video model's menu, once: its list seen, MiniMax H3 picked.
      const select = `${CLIP_PANEL} [data-clip-model]`
      const h3 = await page.locator(`${select} option[value="${CLIP_MODEL}"]`).evaluate((o) => (o as HTMLOptionElement).label)
      await pickFromMenu(page, select, h3)
      await pause(page, 1300)
      // 5 s, if the model's length stepped it down.
      if (await page.locator(`${CLIP_PANEL} [data-clip-seconds]`).inputValue() !== '5') {
        await pickFromMenu(page, `${CLIP_PANEL} [data-clip-seconds]`, '5 s')
        await pause(page, 1000)
      }
      await clickAndMark(page, `${CLIP_PANEL} [data-write-clip-prompt]`, 'Write prompt')
      mark('moment', 'writing')
      await page.waitForFunction((panel) => {
        const box = document.querySelector(`${panel} [data-clip-prompt]`) as HTMLTextAreaElement | null
        return !!box && box.value.trim().length > 20 && !box.classList.contains('render-sweep')
      }, CLIP_PANEL, { timeout: 180_000 })
      mark('moment', 'written')
      await clear(page)
      await pause(page, 2500)
      await clickAndMark(page, `${CLIP_PANEL} [data-make-clip]`, 'Make clip')
      await clear(page)
      await pause(page, 1000)
      // MiniMax H3 as a timelapse, four frames a second, to the clip: marked for the edit.
      mark('moment', 'making')
      pace(250)
      await pause(page, 1000)
      await idle(page, id)
      pace(0)
      mark('moment', 'made')
      await pause(page, 1500)
      // The picture opened, and the clip played in its viewer, large.
      await clickAndMark(page, '[data-picture-image]', 'the picture')
      const viewer = '[data-image-viewer][open]'
      await page.locator(`${viewer} [data-play-clip="${kind}"] >> visible=true`).waitFor()
      await clear(page)
      await pause(page, 1500)
      await clickAndMark(page, `${viewer} [data-play-clip="${kind}"] >> visible=true`, 'Play')
      await clear(page)
      await pause(page, 5000 + 2000)
    },
    tearDown: async (page) => {
      const now = await (await page.request.get('/api/settings')).json()
      const sizes = { ...now.videoSizes }
      if (sizesBefore?.[CLIP_MODEL]) sizes[CLIP_MODEL] = sizesBefore[CLIP_MODEL]
      else delete sizes[CLIP_MODEL]
      await page.request.put('/api/settings', { data: { ...now, videoSizes: sizes } })
    },
  }
}

/**
 * The Camera beat on a Storyboard's Frame (`frame`, counted from 0): the pair's one-Frame Storyboard
 * (`feature-camera`), or the Night Market Storyboard's last Frame, the same pair (`feature-camera-night`,
 * the owner, 2026-12-12: the Storyboard filling in, then its last Frame edited).
 */
function cameraOn(name: string, clone: string, frame: number): Feature {
  return {
    // The Camera menu, and what it makes: the picture's Edit, the menu opened (drawn, as headless
    // Chromium draws a select's list outside the page), From behind picked, its move written into
    // the box, Send (the owner, 2026-12-09); the edit made, a timelapse; then Compare edits, the
    // original facing us beside the edit models' turned-round versions. On a clone, as it edits.
    // FLUX.3 Klein Edit (the Mac's mflux) hasn't edited the picture, so it starts from the Original.
    name,
    path: '/storyboards/:id',
    clone,
    clutter: [
      // Clean, not literal (the owner, 2026-12-11): the Storyboard page it starts from without its
      // Beat, Shows and sentences, or the picture's labels; in the viewer, the versions and the edit's
      // own rows (Cancel, Redo, Delete, Same edit with…), Compare edits alone left to press, and the
      // caption under the picture ("Editing · step 9 of 16" and the instruction): the sweep round the
      // picture says it's being edited.
      ...PICTURE, '[data-storyboard-side]', '[data-frame-editor]',
      '[data-versions] [role="group"]', '[data-cancel-edit]', '[data-redo-edit]', '[data-delete-edit]',
      '[data-same-edit]', '[data-viewer-caption]',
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
    // The pair's picture on its Original (the owner, 2026-12-12: the take opened on an edit, the
    // back view the beat goes on to make).
    setUp: async (page, id) => {
      const picked = await page.request.put(`/api/sessions/${id}/pictures/${frame}/picked`, { data: { picked: 0 } })
      if (!picked.ok()) throw new Error(`Picked: ${picked.status()} ${await picked.text()}`)
      await page.reload()
      await page.waitForLoadState('networkidle')
      // On the Frame, picked in the strip, as the take before it left the page (`feature-storyboard-night`).
      if (frame > 0) {
        await page.locator(`[data-tile="${frame}"]`).click()
        await page.locator(`[data-tile="${frame}"][aria-current="true"]`).waitFor()
        await page.waitForLoadState('networkidle')
      }
    },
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
      await pause(page, 1000)
      // Zoomed in, every version following: slowly, for the edit to speed up (`moment`
      // marks), as scrolls are taken. By a trackpad's pinch (the wheel with Ctrl held), which zooms
      // smoothly: a small wheel step without it reads as a trackpad's scroll, which pans (2026-12-09).
      const last = page.locator('[data-edit-compare] figure img').last()
      const box = (await last.boundingBox())!
      // On the old man, where the versions differ, his head and the towel over his shoulder both
      // in (the owner, 2026-12-09), not the middle: the point under the pointer stays put as it
      // zooms, about 2.5×.
      // The pointer to his head, marked (`move`, "zoom") for the edit's pointer to go there and hold
      // through the zoom, drawn as a magnifier (the owner, 2026-12-12: it faded away).
      const [hx, hy] = [box.x + box.width * 0.3, box.y + box.height * 0.22]
      const s = frameScale(page)
      await page.mouse.move(hx, hy, { steps: 12 })
      mark('move', 'zoom', [Math.round(hx * s), Math.round(hy * s)])
      await pause(page, 400)
      mark('moment', 'zoom')
      // Half a step a wheel event, as the four pictures let Chromium take only ~7.6 screenshots a
      // second: at -2, each screenshot zoomed ~3% further and the zoom played in jumps (2026-12-09).
      await page.keyboard.down('Control')
      for (let i = 0; i < 92; i++) {
        await page.mouse.wheel(0, -1)
        await pause(page, 100)
      }
      await page.keyboard.up('Control')
      mark('move', 'zoomed', [Math.round(hx * s), Math.round(hy * s)])
      mark('moment', 'zoomed')
      await clear(page)
      await pause(page, 3000)
    },
   }
}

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

/**
 * A story flipped through (the owner, 2026-12-14: the short trailer's run of stories before the
 * montage): its Roleplay page opened at a Frame, then a few of its Frames in story order, ending on
 * the one its montage clip is made from, each held long enough for a clean screenshot and marked
 * (`moment`, "Frame N"), so the edit cuts from one to the next with no pointer. In light. A Session
 * whose Krea 2 pictures aren't the ones it shows is cloned and switched to Krea 2 first.
 */
/** What act 2's page doesn't show, beside its stage and strip: the rail and the Message box. */
const ACT_2_PAGE = ['[data-rail]', '[data-floating-box]']

function storyPages(name: string, session: string, frames: number[], krea = false): Feature {
  return {
    name: `feature-story-${name}`,
    path: krea ? '/roleplay/:id' : `/roleplay/${session}`,
    clone: krea ? session : undefined,
    store: { theme: 'light' },
    // The rail and the Message box hidden (not taken out, so nothing moves), as act 2's page shows
    // neither: the run is joined to act 2's last frame by a push into the picture (2026-12-14).
    clutter: [...PICTURE, ...ACT_2_PAGE],
    setUp: async (page, id) => {
      if (!krea) return
      await page.request.put(`/api/sessions/${id}/image-model`, { data: { imageModel: 'krea-2-lora', imageBackend: 'comfyui' } })
      await page.reload()
      await page.waitForLoadState('networkidle')
    },
    // The Reply column scrolls to each Frame smoothly by itself, which a take's 8–10 screenshots a
    // second show in jumps (the owner, 2026-12-14), so each Frame is held once the column has stopped,
    // and the text cuts with the picture. (Its scroll done slowly by the take and sped up in the edit
    // was tried, and dropped: "bad".)
    act: async (page) => {
      const columnTop = () => page.locator('[data-transcript]').evaluate((el) => el.scrollTop)
      for (const frame of frames) {
        await page.locator(`[data-tile="${frame - 1}"]`).click()
        await page.locator(`[data-exchange="${frame - 1}"][aria-current="true"]`).waitFor()
        await page.locator('[data-picture-image]').first().evaluate((img) => (img as HTMLImageElement).decode?.())
        await clear(page)
        // Until the column has stood still for 0.3 s.
        for (let last = -1, still = 0; still < 3; ) {
          await pause(page, 100)
          const top = await columnTop()
          still = top === last ? still + 1 : 0
          last = top
        }
        mark('moment', `Frame ${frame}`)
        await pause(page, 1200)
      }
    },
  }
}

/** The run of stories, the first five (2026-12-14), for a draft. */
const STORIES: Feature[] = [
  storyPages('wolf', '20261201-091630-7983', [1, 3, 5], true),
  storyPages('night-market', '20261203-124444-e0c3', [1, 2, 3]),
  storyPages('area-51', '20261204-084706-1da9', [1, 2, 4, 5]),
  storyPages('hired-hand', '20261205-005850-be23', [1, 3, 6]),
  storyPages('rain', '20261205-011328-60fb', [1, 3, 4]),
  // The rest (the owner, 2026-12-14), each ending on its montage clip's Frame, or where the clip is
  // from a one-Frame Storyboard, the nearest Roleplay Frame with the same people (the audit).
  storyPages('camp', '20261202-090433-cb91', [2, 10, 12]),
  storyPages('buffet', '20261203-075220-710d', [1]),
  storyPages('wizard', '20261204-035208-728d', [1, 2]),
  storyPages('lighthouse', '20261205-011426-af49', [1, 3, 5]),
  storyPages('inside-job', '20261204-082248-6b69', [2, 5, 7]),
  storyPages('heaven', '20261203-082215-adf4', [1, 2, 3]),
  storyPages('tranquility', '20261203-131818-9634', [1, 3, 6]),
  storyPages('hollow-god', '20261214-023845-cea8', [2, 3, 6]),
  storyPages('last-train', '20261201-100943-9147', [1, 4, 9]),
  // The tavern last, ending on the Frame its clip is made from on camera (`feature-clip-bridge`), from
  // Frame 9, as both have the boat (the owner, 2026-12-16; Frame 1 before).
  storyPages('tavern', CLIPS_TAVERN, [9, 11]),
  // And its Frame 5 first of all, on from Compare's Frame 4 (the owner, 2026-12-16): Krea 2's, as the
  // join pushes in on, since Qwen-Image 2.1 Turbo's, which the page shows, has another Kael.
  storyPages('tavern-5', CLIPS_TAVERN, [5], true),
]

const FEATURES: Feature[] = [
  ...STORIES,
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
      '[data-prompt-panel] > [data-prompt-heading] > p', '[data-timings-button]', '[data-prompt-panel] div:has(> label > [data-show-removed])',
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
  cameraOn('feature-camera', PAIR, 0),
  cameraOn('feature-camera-night', NIGHT_STORYBOARD, 7),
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
    // whole story. On a clone, as the drawer can direct.
    name: 'feature-music',
    path: '/roleplay/:id',
    clone: TAVERN,
    clutter: ['[data-floating-box]'],
    collapse: MUSIC,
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
  {
    // A Storyboard's grid of Frames filling in: from Home into the Kestrel, its eight Frames written,
    // its Krea 2 pictures left out of the clone; Render all from its bar, All Frames opened, and the
    // renders (Krea 2 on the PC's ComfyUI, 9c95's prompts and seed) as a timelapse to the last,
    // marked for the edit to speed up. Frames 6 and 7 show a masked edit in 9c95 (the "R.K." painted
    // off the harpoons), which a fresh render hasn't.
    name: 'feature-storyboard',
    path: '/',
    clone: KESTREL,
    leftOut: { imageModels: ['krea-2-lora'] },
    store: { 'all-frames-mode': 'frames' },
    // A smaller window, drawn denser: All Frames lays out fewer, bigger tiles, so the eight fill the
    // frame (at 1280 wide, six across in its top third).
    viewport: { width: 960, height: 540 },
    // Each tile's label under it, the count, the search and Home's star; the Beat's words on a tile
    // not yet rendered kept, as it turns into its picture. On the page before, who the Frame shows
    // and its seven sentences.
    clutter: [...PICTURE, '[data-frame-count]', 'label:has([data-search])', '[data-sheet-tile] > span.line-clamp-1', '[data-sheet-star]'],
    collapse: ['[data-frame-editor]', '[data-storyboard-side] > :not(:first-child)'],
    act: async (page, id) => {
      // The Kestrel renders on the PC's ComfyUI (its own choice, copied to the clone);
      // `KESTREL_BACKEND=mflux` renders it on the Mac instead, when the PC is busy (2026-12-11).
      const on = process.env.KESTREL_BACKEND
      if (on) await page.request.put(`/api/sessions/${id}/image-model`, { data: { imageModel: 'krea-2-lora', imageBackend: on } })
      await openFromHome(page, id, '[data-render-all]')
      await clickAndMark(page, '[data-render-all]', 'Render all')
      await clear(page)
      await pause(page, 1200)
      await clickAndMark(page, '[data-all-frames-button]', 'All Frames')
      await page.locator('[data-all-frames]').waitFor()
      await clear(page)
      await pause(page, 1500)
      mark('moment', 'renders')
      pace(250)
      await idle(page, id)
      pace(0)
      mark('moment', 'rendered')
      await pause(page, 3000)
    },
  },
  {
    // The Night Market as a Storyboard (the owner, 2026-12-12), in place of the Kestrel: from Home
    // into its eight Frames, Render all, All Frames, the renders (Krea 2 on the PC) as a timelapse,
    // then its last Frame picked, the rooftop pair, which `feature-camera-night` goes on to edit. In
    // light, as acts 1 and 2. Its Krea 2 pictures left out of the clone, so they're rendered on camera.
    name: 'feature-storyboard-night',
    path: '/',
    clone: NIGHT_STORYBOARD,
    inPlaceOf: KESTREL,
    leftOut: { imageModels: ['krea-2-lora'] },
    store: { 'all-frames-mode': 'frames' },
    // The 1280 window of act 3's other takes (the owner, 2026-12-12: at 960 the page looked zoomed in
    // beside them), All Frames laid out four across so the eight fill the frame, as at 960.
    css: '[data-sheet] { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }',
    clutter: [...PICTURE, '[data-frame-count]', 'label:has([data-search])', '[data-sheet-tile] > span.line-clamp-1', '[data-sheet-star]'],
    collapse: ['[data-frame-editor]', '[data-storyboard-side] > :not(:first-child)'],
    act: async (page, id) => {
      await openFromHome(page, id, '[data-render-all]')
      await clickAndMark(page, '[data-render-all]', 'Render all')
      await clear(page)
      await pause(page, 1200)
      await clickAndMark(page, '[data-all-frames-button]', 'All Frames')
      await page.locator('[data-all-frames]').waitFor()
      await clear(page)
      await pause(page, 1500)
      mark('moment', 'renders')
      pace(250)
      await idle(page, id)
      pace(0)
      mark('moment', 'rendered')
      await pause(page, 1500)
      await clickAndMark(page, '[data-sheet-tile="7"]', 'Frame 8')
      await clear(page)
      await pause(page, 1500)
    },
  },
  sheetsFeature(),
  {
    // An Upscale (SeedVR2 on the PC): from Home into the Kestrel, Frame 5 (Ruth's close-up, a gritty
    // film still, which SeedVR2 sharpens well), Upscale pressed, the wait a timelapse; the picture
    // opened, pinched in on her eyes, dragged down to her mouth, and Upscaled switched off and on,
    // pinched in again after each (switching resets the zoom): the soft original (1216×832) against
    // the upscale (2992×2048). Pinches and the drag taken slowly and marked, for the edit to speed up.
    name: 'feature-upscale',
    path: '/',
    clone: KESTREL,
    clutter: [...PICTURE],
    // On the page, who the Frame shows and its seven sentences, as in the Storyboard's takes.
    collapse: ['[data-frame-editor]', '[data-storyboard-side] > :not(:first-child)'],
    // The viewer's buttons faded, as they're still clicked: but the Upscaled switch.
    fade: [
      '[data-delete-upscale]', '[data-image-side] [data-edit]', '[data-viewer-caption]', '[data-viewer-label]',
      '[data-viewer-controls]', '[data-image-viewer] [data-size]',
    ],
    act: async (page, id) => {
      await openFromHome(page, id, '[data-tile]')
      await clickAndMark(page, '[data-tile="4"]', 'Frame 5')
      await page.locator('[data-picture-image]').first().waitFor()
      await clear(page)
      await pause(page, 1500)
      await page.locator('[data-picture-image]').first().hover()
      await pause(page, 500)
      await clickAndMark(page, '[data-upscale-button]', 'Upscale')
      await clear(page)
      await pause(page, 1000)
      mark('moment', 'upscaling')
      pace(250)
      await idle(page, id)
      pace(0)
      mark('moment', 'upscaled')
      await pause(page, 1500)
      await clickAndMark(page, '[data-picture-image]', 'the picture')
      await page.locator('[data-image-viewer][open] [data-toggle-upscale]').first().waitFor()
      await clear(page)
      await pause(page, 1500)
      await pinch(page, '[data-image-viewer][open] [data-frame-picture]', RUTH.eyes, 'eyes')
      await pause(page, 1500)
      // Down to her mouth, dragged as a hand would, slowly.
      const [ex, ey] = await onPicture(page, '[data-image-viewer][open] [data-frame-picture]', RUTH.eyes)
      const [mx, my] = await onPicture(page, '[data-image-viewer][open] [data-frame-picture]', RUTH.mouth)
      const s = frameScale(page)
      await page.mouse.move(640, 360)
      mark('move', 'drag', [Math.round(640 * s), Math.round(360 * s)])
      mark('moment', 'drag')
      await page.mouse.down()
      await page.mouse.move(640 - (mx - ex), 360 - (my - ey), { steps: 120 })
      await page.mouse.up()
      mark('move', 'dragged', [Math.round((640 - (mx - ex)) * s), Math.round((360 - (my - ey)) * s)])
      mark('moment', 'dragged')
      await pause(page, 1500)
      for (const what of ['Without the upscale', 'Upscaled']) {
        await clickAndMark(page, '[data-image-viewer][open] [data-toggle-upscale]', what)
        await pause(page, 900)
        await pinch(page, '[data-image-viewer][open] [data-frame-picture]', RUTH.eyes, what)
        await pause(page, 2200)
      }
      await pause(page, 800)
    },
  },
  clipFeature(),
  playAs('red', RED, 4),
  playAs('fenris', '20261201-091630-7983', 5),
  playAs('guest', '20261205-011236-be47', 5),
  playAs('duchess', '20261205-005928-c736', 4),
]

/** A clone that keeps everything. */
const KEEP_ALL = {
  imageModels: [] as string[], upscales: false, edits: false, beforeFaces: false, chosenOnly: false,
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
      clone = (await (await api.post(`/api/sessions/${feature.clone}/clone`, { data: { leftOut: { ...KEEP_ALL, ...feature.leftOut } } })).json()).id
      await api.patch(`/api/sessions/${clone}`, { data: { title: original.title } })
      await api.dispose()
    }
    const sessions = HOME_SESSIONS.flatMap((s) => {
      const here = s === feature.clone ? clone! : s
      if (s === feature.inPlaceOf) return [clone ?? feature.clone!]
      return feature.onHome?.[1] === s ? [here, feature.onHome[0]] : [here]
    })
    const viewport = feature.viewport ?? { width: 1280, height: 720 }
    const app = await openApp(feature.path.replace(':id', clone ?? ''), {
      ...opts, viewport, scale: WIDE.width / viewport.width, store: feature.store, sessions,
    })
    const { page } = app
    try {
      await page.waitForLoadState('networkidle')
      await feature.setUp?.(page, clone ?? feature.clone ?? '')
      await declutter(
        page,
        [...(feature.always ?? []), ...(opts.clean ? [...feature.clutter, ...SESSION_PAGE] : [])],
        opts.clean ? [...(feature.collapse ?? []), ...SESSION_PAGE_OUT] : [],
        opts.clean ? feature.fade ?? [] : [],
      )
      if (opts.clean && feature.css) await page.addStyleTag({ content: feature.css })
      if (opts.clean) {
        const machines: { key: string }[] = (await (await page.request.get('/api/queue')).json()).machines
        await renameText(page, [
          { from: 'Krea 2 + LoRA', to: 'Krea 2' },
          { from: 'This machine', to: 'This Mac' },
          { from: 'this machine', to: 'this Mac' },
          ...machines.filter((m) => m.key !== 'here').map((m) => ({ from: m.key, to: 'The PC' })),
          ...(feature.rename ?? []),
        ])
      }
      await clear(page)
      await pause(page, 1200)
      const name = `${feature.name}${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
      made.push(await record(page, name, () => feature.act(page, clone ?? feature.clone ?? ''), { width: WIDE.width }))
    } finally {
      await feature.tearDown?.(page).catch((err) => console.error(`${feature.name}: tear-down: ${err}`))
      if (clone && feature.keepClone) console.log(`${feature.name}: the clone kept: ${clone}`)
      else if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
      await app.close()
    }
  }
  return made
}
