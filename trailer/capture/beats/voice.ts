/**
 * Act 2's last beats, on the main story at Frame 6, Kael's "Careful with the grip, mistress…": his
 * Thought whispered, then his line, the first sound besides typing; then the music switched on.
 *
 *   voice   close on his Reply: the Thought's Listen pressed, and after "Stronger than she looks.
 *           This one." the line's Listen, which stops the Thought (the page has one player), as a
 *           player would; the line plays on past "Now stay quiet.", where the edit ends it
 *   music   the page's Music switch flipped on, close, at Frame 3, so it plays the first Cue
 *
 * Chromium records no sound: each Listen's click, and when its clip started playing (`plays`), are
 * marked (`<name>.json`), for the edit to lay the Frame's own clips there from 0b66's folder and
 * draw the pointer on the clicks. The speaker icons are the page's own, lit while their clip plays,
 * so they agree with the sound. The edit also cuts the Thought's 1.3 s pause between "looks." and
 * "This one." (the close-up doesn't change over it). The sound decided (the owner, 2026-12-08):
 * the Thought to "This one.", then the line to "Now stay quiet."; the whole Thought made the beat
 * too long. A clone of 0b66 taken back to Frame 6, with its spoken lines, so the strip and the
 * transcript are the main story's.
 */
import type { Page } from 'playwright-core'
import { cloneMain, mainStory, renderAgain } from '../mainStory.ts'
import { clear, clickAndMark, closeUp, mark, openApp, pause, record, wide } from '../record.ts'
import { cleanRoleplay } from '../clean.ts'

/** Kael's "Careful with the grip, mistress…": Frame 6, as the app counts them. */
const FRAME = 5
/**
 * Where the Music switch is flipped: Frame 3, the last under the first Cue (its fiddle and cello,
 * the owner's pick, 2026-12-08), as Frame 6's is another (driving, with a squeezebox).
 */
const MUSIC_FRAME = 2

/**
 * Where Kael's Thought (`thought-5-7c66376b.mp3`) is cut: after "This one.", by Whisper's word
 * times (2026-12-08): "Stronger than she looks." 0–1.54 s, "This one." 3.00–3.92 s.
 */
const THOUGHT_ENDS = 3.95
/** From the Thought's end to the line's first word, with the pause cut. */
const BETWEEN = 0.6

/**
 * Clicks a Listen and marks when its clip (`file`) starts playing; returns when that was, by the
 * clock.
 */
async function listen(page: Page, selector: string, what: string, file: string): Promise<number> {
  const button = page.locator(selector).first()
  await clickAndMark(page, selector, what)
  await button.and(page.locator('[aria-label="Stop"]')).waitFor({ timeout: 30_000 })
  mark('plays', file)
  return Date.now()
}

export default async function voice(opts: { dark?: boolean; rehearse?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}${opts.rehearse ? '-rehearsal' : ''}`
  // A clean take is wide, at device scale 4 and 5120 across, as the scroll's stills are (`scroll.ts`),
  // so the edit scrolls down to Frame 6 over the stills and cuts into it on the same page (the owner,
  // 2026-12-09); the camera frames the Reply, sharp. Only the voice: the music take is the earlier.
  const app = await openApp('/', { ...opts, ...(opts.clean && { scale: 4 }) })
  const { page } = app
  let clone: string | undefined
  try {
    const main = await mainStory(page)
    const frame = main.frames[FRAME]
    clone = await cloneMain(page, main, FRAME, { speech: true })
    // Its picture without its "Without the face pass" label (a clean take hides the label instead).
    if (opts.clean) await cleanRoleplay(page)
    else if (!opts.rehearse) await renderAgain(page, clone, FRAME)
    await page.goto(`/roleplay/${clone}`)
    const reply = `[data-exchange="${FRAME}"] [data-reply]`
    await page.locator(reply).waitFor()
    // The clone opens on the Frame 0b66 was left on (the opening), whose picture and music the
    // page would show: Frame 6 picked in the strip, off camera, as a player would.
    await page.locator(`[data-tile="${FRAME}"]`).click()
    await page.locator(`[data-exchange="${FRAME}"][aria-current="true"]`).waitFor()
    await clear(page)
    await pause(page, 1500)

    const made = []
    if (opts.clean) {
      // The transcript at its end, as the scroll's stills leave it.
      await page.locator('[data-transcript]').evaluate((el) => (el.scrollTop = el.scrollHeight))
      await pause(page, 800)
    } else {
      await closeUp(page, reply, 0.85)
      await pause(page, 800)
    }
    const thought = `${reply} [data-listen-thought]`
    const line = `${reply} [data-listen]`
    made.push({
      ...await record(page, `voice${suffix}`, async () => {
        await pause(page, 2500)
        const started = await listen(page, thought, 'Listen to the Thought', frame.thoughtSpeech!.file)
        // The line's Listen pressed so its first word comes BETWEEN after "This one.", less the
        // pointer's hover before the click and the moment a clip takes to start after it (0.35 s
        // in all, 2026-12-08).
        await pause(page, Math.max(0, (THOUGHT_ENDS + BETWEEN - 0.35) * 1000 - (Date.now() - started)))
        await listen(page, line, 'Listen', frame.speech!.file)
        await page.locator(thought).and(page.locator('[aria-label="Listen"]')).waitFor()
        await page.locator(line).and(page.locator('[aria-label="Listen"]')).waitFor({ timeout: 60_000 })
        await pause(page, 1500)
      }, opts.clean ? { width: 5120 } : {}),
      note: `the clips: ${frame.thoughtSpeech?.file} (to ${THOUGHT_ENDS} s), then ${frame.speech?.file}`,
    })

    if (opts.clean) return made
    await wide(page)
    await page.locator(`[data-tile="${MUSIC_FRAME}"]`).click()
    await page.locator(`[data-exchange="${MUSIC_FRAME}"][aria-current="true"]`).waitFor()
    await clear(page)
    await closeUp(page, '[data-music-player]', { scale: 3 })
    await pause(page, 800)
    let file: string | null = null
    const music = await record(page, `music${suffix}`, async () => {
      await pause(page, 2000)
      await clickAndMark(page, '[data-music-toggle]', 'Music on')
      await clear(page)
      await page.locator('[data-music-toggle][aria-pressed="true"]').waitFor()
      file = await page.locator('[data-music-toggle]').getAttribute('data-music-file')
      await pause(page, 5000)
    })
    made.push({ ...music, note: `the Cue playing: ${file}` })
    return made
  } finally {
    if (clone) await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    await app.close()
  }
}
