import type { ComponentType } from 'react'
import type { VignetteKey } from '../ScreenLook.tsx'

/** A beat of the trailer (the plan's stage 7): how long it runs, and what it draws. */
export interface Beat {
  /** Its name in the studio, as `Act1-Brief`. */
  id: string
  seconds: number
  Component: ComponentType
  /** It plays music of its own (a Cue the app plays), so music laid under the act stops before it. */
  ownMusic?: boolean
  /** Where the vignette leads the eye, in seconds into the beat: centred if left out. */
  vignette?: VignetteKey[]
}
