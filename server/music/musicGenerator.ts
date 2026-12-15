import type { Backend } from '../../shared/backends.ts'
import type { ComfyTraces } from '../../shared/comfyui.ts'

/** What a music model is given to make a Cue's track: the cue writer's brief, and set values. */
export interface MusicRequest {
  /** What the music should be, in plain words (`CueValues.brief`). */
  brief: string
  /** Whether it has voices (a wordless choir), as the brief says. */
  voices: boolean
  /** The longest it may be; a model may end it a little sooner. */
  seconds: number
  seed: number
  /** Directory to write the track into. */
  dir: string
  /** File name without extension; the generator picks the extension. */
  name: string
}

/** A track made, and what the music model made of the brief. */
export interface MadeMusic {
  /** Its file name inside the request's `dir`. */
  file: string
  /** The music model, by name. */
  model: string
  /** Its real length. */
  seconds: number
  /** The tempo and key it chose. */
  bpm: number
  key: string
  /** Its own plan's caption, if it wrote one. */
  planned?: string
}

/** Reports the model's progress, as a render does. */
export type OnProgress = (step: number, total: number) => void

/** Makes music: an adapter per backend, in a folder of its own. */
export interface MusicGenerator {
  /** Makes the track. */
  makeMusic(req: MusicRequest, signal: AbortSignal, onProgress?: OnProgress): Promise<MadeMusic>
  /**
   * Picks up a track a server restart cut off (`left`, what it left on its ComfyUI): waits for its
   * prompt if it's still running, saves the track into `dir` as `name` and returns it; none if
   * there's none to pick up. Either way, cleans up what was left.
   */
  pickUp?(
    left: ComfyTraces,
    dir: string,
    name: string,
    signal: AbortSignal,
  ): Promise<MadeMusic | undefined>
}

/**
 * Makes music on the ComfyUI Settings send it to now (`backendOf`'s `music`: the one they name, or
 * else the one pictures go to, if they go to one, else the first listed).
 */
export function musicBackends(backends: {
  /** A ComfyUI at `address` ('' for its usual one here). */
  comfyui: (address: string) => MusicGenerator
  /** The Backend music goes to now; none when no Backend can make it. */
  backend: () => Promise<Backend | undefined>
}): MusicGenerator {
  return {
    async makeMusic(req, signal, onProgress) {
      const backend = await backends.backend()
      if (backend?.kind !== 'comfyui') {
        throw new Error('No Backend can make music: add a ComfyUI in Settings, on the Machines tab')
      }
      return backends.comfyui(backend.address).makeMusic(req, signal, onProgress)
    },
    // On the ComfyUI it was made on, whatever Settings say now.
    pickUp(left, dir, name, signal) {
      const base = left.prompts.at(-1)?.base
      return base
        ? backends.comfyui(base).pickUp!(left, dir, name, signal)
        : Promise.resolve(undefined)
    },
  }
}
