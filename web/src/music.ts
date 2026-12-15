import type { SessionSettings, Settings } from './api'

/** Music's Behaviour, each a sentence the music's Text Model calls are given. */
export const MUSIC_BEHAVIOURS = [
  { id: 'steady', label: 'Steady', about: 'few changes, kept low and in the background' },
  { id: 'story', label: 'Follows the story', about: 'changes as the story turns' },
  { id: 'cinematic', label: 'Cinematic', about: 'changes readily, and comes forward' },
] as const

/** A Session's music settings, as its Music tab edits them. */
export interface MusicSettings {
  behaviour: Settings['musicBehaviour']
  taste: string
}

/** A Session's own music settings. */
export const musicSettingsOf = (session: SessionSettings): MusicSettings => ({
  behaviour: session.musicBehaviour,
  taste: session.musicTaste,
})

/**
 * The credit a music model's licence asks for wherever its music plays, by `CueTrack.model`: ACE
 * Music V1 Flash's asks for "ACE Music" linked to its site, legible and always visible there.
 */
export const MUSIC_CREDITS: Record<string, { text: string; href: string }> = {
  'ACE Music V1 Flash': { text: 'ACE Music', href: 'https://acemusic.ai' },
}

/** The credits a Roleplay's tracks call for, each once. */
export const musicCredits = (models: string[]) =>
  [...new Set(models)].flatMap((model) => MUSIC_CREDITS[model] ?? [])
