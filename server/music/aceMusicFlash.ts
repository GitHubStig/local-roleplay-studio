/**
 * ACE Music V1 Flash (TimeDomain, the ACE Music v1 Flash Community License), what any backend that
 * runs it shares: what it's given for a brief, and what's read from the plan it writes. Its own
 * language model turns the brief into a plan (a caption of its own, a tempo, key and metre), then a
 * score, then the music (docs/bench/music-models/README.md, "ACE Music V1 Flash").
 */
import { parse } from '@std/yaml'

export const ACE_MUSIC_FLASH = 'ACE Music V1 Flash'

/**
 * The lyrics for a brief: none for an instrumental, which it reads as one, or a choir's wordless
 * lines, as the bench's Heaven gave it, where it heard a choir.
 */
export const flashLyrics = (voices: boolean) =>
  voices ? '[Choir - soft, wordless]\nOoh... aah...\nOoh... aah...' : ''

/** What its plan chose: the tempo, the key and its caption. Throws if it can't be read. */
export function readPlan(plan: string): { bpm: number; key: string; planned?: string } {
  const p = parse(plan.replace(/^<think>|<\/think>$/g, '').trim()) as Record<string, unknown>
  const bpm = Number(p?.bpm)
  if (!Number.isFinite(bpm) || bpm <= 0) {
    throw new Error(`The music model's plan has no tempo: ${plan}`)
  }
  return {
    bpm: Math.round(bpm),
    key: typeof p.keyscale === 'string' ? p.keyscale : '',
    ...(typeof p.caption === 'string' && p.caption.trim() ? { planned: p.caption.trim() } : {}),
  }
}
