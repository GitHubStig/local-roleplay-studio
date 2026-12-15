import type { SessionSettings } from './api'

/** A Session's music settings, as its Music tab edits them. */
export interface MusicSettings {
  taste: string
}

/** A Session's own music settings. */
export const musicSettingsOf = (session: SessionSettings): MusicSettings => ({
  taste: session.musicTaste,
})
