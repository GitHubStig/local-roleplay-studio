/**
 * The kinds of job. What the queue knows of each is in `server/jobKinds.ts`; what each is called,
 * in `web/src/jobs.ts`. Shared by the server and the web app: types and plain values only.
 */

/**
 * `look` writes a Roleplay's Look from its Cast, while the Cast is reviewed (ADR 0044); `sheet`
 * makes a reference sheet of one Subject of a Look (ADR 0045); `picture`
 * writes a Roleplay Frame's Image Prompt and `render` renders it; `upscale` takes a
 * picture to 2048 px; `voice` designs a new take of the Character's voice, `speak` voices one
 * Frame's dialogue, and `speak-thought` its thought; `scene` makes a picture into a 2.5D scene
 * (SHARP); `figure` lifts the person in it out as a 3D figure (TripoSplat), and `lito` does so with
 * Apple's LiTo; `style` embeds the Session's pictures for the Compare dialog's style scores; `edit`
 * repaints a picture as told (ADR 0021), and `faces` gives the picture a Frame shows its face pass
 * when asked (ADR 0046); `direct` directs the music at a Roleplay Frame (the
 * Music Director, docs/design.md), `score-roleplay` scores a whole Roleplay's with
 * hindsight, `music` makes the track of the Cue that begins on a Frame, and `steer` writes that Cue
 * again as the player asked; `export` writes the Compare dialog as a page of its own, in a
 * folder of its own under `exports/` (`server/export/`).
 */
export type JobKind =
  | 'look'
  | 'sheet'
  | 'picture'
  | 'render'
  | 'upscale'
  | 'voice'
  | 'speak'
  | 'speak-thought'
  | 'scene'
  | 'figure'
  | 'lito'
  | 'style'
  | 'edit'
  | 'faces'
  | 'clip'
  | 'direct'
  | 'score-roleplay'
  | 'music'
  | 'steer'
  | 'export'
