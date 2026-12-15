/**
 * A Roleplay's Cast, Reply and music types. Shared by the server and the web app: types and plain
 * values only.
 */
import type { Picture } from './pictures.ts'
import type { FrameImage, Look, SessionBase, Sheet, Written } from './session.ts'
import type { Delivery } from './voice.ts'

/** Who the Text Model plays. */
export interface Character {
  name: string
  /** The Character's age in years. */
  age: number
  appearance: string
  personality: string
  /** How they speak: vocabulary, rhythm, habits. */
  voice: string
  background: string
  /** What they want in this scene, and what drives them; keeps them acting, not just reacting. */
  goal: string
}

/** Who the player plays, so the Character knows who they're dealing with. */
export interface Persona {
  name: string
  /** Who they are to the Character. */
  role: string
  appearance: string
}

/** Where and when the scene starts; the conversation carries it from there. */
export interface Setting {
  place: string
  time: string
  weather: string
}

/** Everything a Roleplay is set up with, written once when it starts; editable later. */
export interface Cast {
  character: Character
  persona: Persona
  setting: Setting
  /**
   * What holds whatever anyone does: the Scenario's, copied as the Cast is first written (ADR 0032),
   * then the player's to edit, before or after the scene begins.
   */
  truths: string[]
  /**
   * The story's other People, a line each (name, then what the Scenario says of them): copied as
   * the Cast is first written (ADR 0032), then the player's to edit. They may act and speak briefly
   * in the Character's `actions`. None in a story of two.
   */
  others: string[]
}

/** The Character's reply to one message, in the order the model writes it. */
export interface Reply {
  /** A brief first-person thought; "" if none. */
  internal: string
  /** What the Character physically does, as sensory prose. */
  actions: string
  /** What the Character says aloud; "" if silent. */
  dialogue: string
}

/** A Cue's music: what the music model made from its brief. */
export interface CueTrack {
  /** File name inside the Session directory. */
  file: string
  /** The music model that made it, by name. */
  model: string
  /** How long it plays before it loops, as made: a model may end a little short of what was asked. */
  seconds: number
  /** The tempo and key it's in, as the music model chose them, or as it was given them. */
  bpm: number
  key: string
  /**
   * What the music model planned from the brief, in its own words (its caption), when it writes a
   * plan of its own.
   */
  planned?: string
  seed: number
  /** Seconds it waited for other heavy work (only if it had to) and took. */
  timings: { queued?: number; music: number }
}

/**
 * A Roleplay's musical identity, as a film's score keeps one sound while its moods change: what
 * every Cue is made in, as the cue writer reads it.
 */
export interface Score {
  /** A short phrase: "dark folk", "late-romantic orchestral". */
  genre: string
  /** The instruments its Cues are drawn from; voices aren't among them (the Cue's Vocals say). */
  palette: string[]
  /** One or two sentences: how the music feels throughout. */
  atmosphere: string
}

/** What the Music Director decides at a Frame (docs/design.md). */
export const DECISIONS = ['continue', 'transition', 'silence'] as const

export type Decision = (typeof DECISIONS)[number]

/** How a change comes in: a crossfade, or a cut. Ignored when the music continues. */
export const ENTRIES = ['gentle', 'sharp'] as const

export type Entry = (typeof ENTRIES)[number]

/** The Music Director's reading of a Frame, and what it decided. */
export interface FrameMusic {
  /** The Cue this Frame plays under (`Cue.id`). */
  cue: string
  /** How the ground between the people stands now, and how it has moved since the Cue began. */
  reading: string
  decision: Decision
  entry: Entry
  /** The line that caused a change, quoted; '' when the music continues. */
  line: string
  /** Its direction (and the cue writer's, on a change). */
  written: Written
  /**
   * Directed by Score the Roleplay, with hindsight (`hindsight.ts`), rather than as it was played;
   * its seconds are then the cue writer's alone, as the pass reads many Frames at once.
   */
  hindsight?: true
  /**
   * A stinger: a short accent placed here with hindsight, over the music playing, which goes on.
   * Recorded for now; played once there's music (docs/design.md, stage 4).
   */
  stinger?: { reading: string; line: string }
}

export const ENERGIES = ['calm', 'restrained', 'building', 'intense'] as const

export const DENSITIES = ['sparse', 'layered', 'full'] as const

export const TEMPOS = ['slow', 'moderate', 'fast'] as const

/** Whether a Cue has voices: a soft, wordless choir, or none. */
export const CUE_VOCALS = ['none', 'choir'] as const

/** What the cue writer picks for a Cue, within the Score. */
export interface CueValues {
  /** Short phrases: the feeling and its texture. */
  mood: string
  energy: (typeof ENERGIES)[number]
  density: (typeof DENSITIES)[number]
  /** In words: the music model picks the beats per minute. */
  tempo: (typeof TEMPOS)[number]
  /** Mostly the Score's palette's, as the brief names them. */
  instruments: string[]
  vocals: (typeof CUE_VOCALS)[number]
  /**
   * What the music should be, as you'd tell a composer, in plain words naming no music model: the
   * feeling, the instruments and how it moves. The music model makes its own plan from it.
   */
  brief: string
}

/**
 * A stretch of music over several Frames, from the Frame where it began until the next Cue: the
 * Score plus its values, or silence. Kept with the reading and the line that started it.
 */
export interface Cue {
  id: string
  /** The Frame it began on. */
  start: number
  /** Its music; none for a silence. */
  values?: CueValues
  /** How it came in. */
  entry: Entry
  /** The Director's reading at the Frame it began on, and the line that caused it ('' if none). */
  reading: string
  line: string
  /** What the player asked of it in the Music tab, which the cue writer put first (`steerCue`). */
  steer?: string
  /** Its music, once made (`makeCueTrack`). */
  track?: CueTrack
}

/** A Frame's dialogue spoken in the Character's voice. */
export interface Speech {
  /** WAV file inside the Session directory. */
  file: string
  /** The voice it was spoken in: the reference clip, as `RoleplayVoice.ref`. */
  ref: string
  /** Seconds it waited for a render and took to speak. */
  timings: { queued?: number; audio: number }
  /** How it was directed: absent if directing failed and it was spoken as written. */
  delivery?: Delivery
  /**
   * Why directing failed, when it did and the line was spoken as written: shown beside Listen, so
   * the player can speak it again (a Text Model that crashed, say, may load the next time).
   */
  undirected?: string
}

/**
 * One exchange: the player's message and the Character's reply. The Opening Frame (index 0) has
 * no message: the Character speaks first.
 */
export interface RoleplayFrame {
  index: number
  message: string | null
  reply: Reply
  /**
   * What happened instead, when the judge found the Message broke one of the Truths (`judge.ts`);
   * the Character was told it with the Message.
   */
  outcome?: string
  /** Its Reply. */
  written: Written
  /** Its image, once the Art Agent has pictured it; none until then. */
  image?: RoleplayImage
  /** One per Image Model it was rendered with (`pictures.ts`); none until rendered. */
  pictures: Picture[]
  /** The Character's line, spoken; out of date when its voice isn't the Roleplay's voice now. */
  speech?: Speech
  /** The Character's thought (`internal`), spoken in the same voice; out of date likewise. */
  thoughtSpeech?: Speech
  /** How the music was directed at this Frame, once it has been (`director.ts`). */
  music?: FrameMusic
  createdAt: string
}

/** A Roleplay Frame's image: a Storyboard Frame's, with who it shows, chosen as it's pictured. */
export interface RoleplayImage extends FrameImage {
  /**
   * Who the picture shows, by their names in the Look, the most prominent first; none for a
   * picture of the place alone.
   */
  shown: string[]
}

/**
 * The Character's voice: a description in words, written from the Cast and editable, and the
 * reference clip designed from it, which every line is spoken by cloning.
 */
export interface RoleplayVoice {
  description: string
  /** WAV file inside the Session directory; absent until designed, or after the description changes. */
  ref?: string
  /** The model that wrote the description, until it's edited by hand. */
  model?: string
  /**
   * How many takes have been designed: the next is seeded with the Session's seed plus this, so a
   * fixed seed gives the same first voice for a description, and each new take a different one.
   */
  takes?: number
}

/** A conversation with a Character, one Frame per exchange. */
export interface RoleplaySession extends SessionBase {
  kind: 'roleplay'
  /** Null until the Roleplay is set up. */
  cast: Cast | null
  /**
   * Each Subject's identity and the art style, shared by every picture (ADR 0012): written from the
   * Cast while the player reviews it (the `look` job, ADR 0044), and joined by anyone the story
   * brings into a picture. Null until written.
   */
  look: Look | null
  /** Its Look, when the Art Agent wrote it. */
  lookWritten?: Written
  /**
   * The Cast's start (names, the Character's age and looks, the Persona, the Setting) was edited
   * after the Look was written, so the Look may not fit it: the player is asked whether to write it
   * again. Cleared when the Look is written or saved.
   */
  lookBehindCast: boolean
  /** A reference sheet per Subject of its Look, when it has sheets (`settings.sheets`); else none. */
  sheets: Sheet[]
  /** The Character's voice; written the first time a line is spoken. */
  voice?: RoleplayVoice
  /**
   * The music's identity, shared by every Cue (docs/design.md): written from the Cast, the
   * Brief, the Scenario's Music and the Music taste when asked for, or the first time the music is
   * directed; editable. Absent until then, and while Music is off.
   */
  score?: Score
  /** Its Score, when the Text Model wrote it. */
  scoreWritten?: Written
  /** The music's Cues, in the order of the Frames they began on (`director.ts`). */
  cues: Cue[]
  /** For debugging: the last time the whole Roleplay was scored with hindsight (`hindsight.ts`). */
  hindsight?: {
    chunks: number
    /** How each chunk heard the course between them, written before its turns. */
    courses: string[]
    written: Written
  }
  frames: RoleplayFrame[]
}
