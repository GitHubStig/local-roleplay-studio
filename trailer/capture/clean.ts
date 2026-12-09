/**
 * What a clean take of a Roleplay page hides (the owner, 2026-12-08: "Clean, not literal": what a
 * viewer would stop to read or wonder about breaks the immersion), shared by act 1's start and act
 * 2's beats, for `declutter` and `sayInstead`.
 */
import type { Page } from 'playwright-core'
import { declutter, sayInstead } from './record.ts'

/**
 * Hidden while a Frame is written and pictured: the picture's label and Prompt, "Kael is starting
 * the scene…" or "Kael is replying…" by the title, the progress line along the picture's top
 * (the owner, 2026-12-09: "Rendering…" by its spinner says enough), and the face pass's chip
 * ("Without the face pass"), a player's tool. The line of work stays, saying
 * only "Rendering…" (the owner, 2026-12-08: with it hidden too nothing showed the picture was being
 * made; the Image Model, the backend and the steps it names are more than a viewer needs).
 */
const PICTURE = ['span[role="status"].animate-pulse', '[data-picture-label]', '[data-open-prompt]', '[data-jobs-progress]', '[data-faces-chip]']
/**
 * Hidden on the rest of the page (2026-12-09, act 2): the rail's count of jobs; the Message box's
 * Cancel while the Reply is written; the words of a Frame not yet pictured on its tile in the
 * strip, as they repeat the Message just sent; and a spoken line's delivery ("· with a sigh") by
 * its speaker, wordy, and absent from the takes without voices beside it.
 */
const PAGE = ['[data-queue-count]', '[data-floating-box] [data-cancel]', '[data-tile] > span.flex', '[data-delivery]']
/**
 * "Frame 2 is being pictured" in the empty frame, and the sweep round it (and round its tile), drawn
 * by the edit instead (`Sweep.tsx`): the app's turns every 1.6 s, and sped up with the waits it raced
 * (the owner, 2026-12-08).
 */
const FADE = ['[data-not-pictured] > div', '.render-sweep::after']
/**
 * Taken out, so what's beside them closes up: the line of work's caret, which opens its list of
 * jobs; the Message box's undo and ⋯ (More) (the owner, 2026-12-08: Suggest is fine, not the ⋯); and
 * "Roleplay" by the title in the header, so the title starts where it did (the owner, 2026-12-09: the
 * title alone is cleaner).
 */
const COLLAPSE = [
  '[data-jobs-line] > [data-icon="chevron-down"]',
  '[data-floating-box] [data-undo]',
  '[data-floating-box] [data-more]',
  '[data-session-bar] > div:first-child > span:first-child',
]
/** The line of work as only "Rendering…" by its spinner. */
const SAYS = [{ selector: '[data-jobs-line] > span.truncate', text: 'Rendering…' }]

/**
 * Makes this browser's Roleplay pages clean, from now on (before the page opens, or on it).
 */
export async function cleanRoleplay(page: Page): Promise<void> {
  await declutter(page, [...PICTURE, ...PAGE], COLLAPSE, FADE)
  await sayInstead(page, SAYS)
}
