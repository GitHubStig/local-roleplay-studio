/**
 * The main story, Session 0b66 (the tavern as Elara), as the beats that show it need it: a clone
 * taken back by the app's own Undo to the Frame a beat starts from, so what the page shows, and
 * what the app writes next, is 0b66's own. Every clone is deleted after its beat.
 *
 * What the app writes next comes out as 0b66's only from a cold Text Model (2026-12-07, the Mac):
 * Ollama keeps the prompts it has just read, and a Reply asked after one that shares its start
 * (the same Reply asked a moment before, on another clone) came out differently, in 2 runs of 3; a
 * short unrelated chat first didn't help (4 runs of 4 the same, but not 0b66's). With the model
 * unloaded first, the Reply to Frame 2's Message, its Image Prompt, and Suggest after it came out as
 * 0b66's every time (3 of 3, and 4 of 4), as 0b66 was played with nothing else between its calls.
 * A picture then renders as 0b66's byte for byte, from the same Image Prompt, seed and Image Model
 * (Qwen-Image 2.1 Turbo on the PC's ComfyUI: on another backend it wouldn't be the same picture).
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Page } from 'playwright-core'
import { pause } from './record.ts'

export const MAIN = '20261204-120425-0b66'
/** The app's Sessions, where pictures are compared. */
const SESSIONS = fileURLToPath(new URL('../../sessions/', import.meta.url))
const OLLAMA = process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434'

export interface Picture {
  imageModel: string
  file: string
}
export interface Frame {
  index: number
  message: string | null
  reply: { internal?: string; actions?: string; dialogue?: string }
  pictures: Picture[]
  speech?: { file: string }
  thoughtSpeech?: { file: string }
}
export interface Main {
  id: string
  title: string
  settings: { textModel: string; imageModel: string }
  frames: Frame[]
}

/** The main story as the app has it. */
export async function mainStory(page: Page): Promise<Main> {
  return await (await page.request.get(`/api/sessions/${MAIN}`)).json()
}

/** Waits until none of the Session's jobs is queued or running. */
export async function idle(page: Page, id: string): Promise<void> {
  for (let i = 0; i < 900; i++) {
    const jobs: { status: string }[] = await (await page.request.get(`/api/sessions/${id}/jobs`)).json()
    if (!jobs.some((j) => j.status === 'queued' || j.status === 'running')) return
    await pause(page, 1000)
  }
  throw new Error(`${id} stayed busy`)
}

/**
 * A clone of the main story, titled as it is, with no face pass after a render (0b66's Frames use
 * their renders, the owner, 2026-12-04), taken back by Undo so `last` is its latest Frame. Left out:
 * the face-pass versions, and with `speech: false` the spoken lines too (a story just begun has
 * none; the act 1 beats left them out), and with `leaveOutModels` those Image Models' pictures.
 */
export async function cloneMain(
  page: Page,
  main: Main,
  last: number,
  opts: { speech: boolean; leaveOutModels?: string[] },
): Promise<string> {
  const leftOut = {
    imageModels: opts.leaveOutModels ?? [], upscales: false, edits: false, beforeFaces: true, chosenOnly: false,
    calls: false, threeD: [], sound: opts.speech ? [] : ['speech'], clips: {},
  }
  const clone: string | undefined = (await (await page.request.post(`/api/sessions/${MAIN}/clone`, { data: { leftOut } })).json()).id
  if (!clone) throw new Error('The clone failed')
  try {
    // A clone is titled "… (copy)", which the page shows.
    await page.request.patch(`/api/sessions/${clone}`, { data: { title: main.title } })
    await page.request.put(`/api/sessions/${clone}/auto-faces`, { data: { on: false } })
    const latest = main.frames.length - 1
    if (last < latest) {
      const undone = await page.request.delete(`/api/sessions/${clone}/roleplay/frames/${last + 1}?latest=${latest}`)
      if (!undone.ok()) throw new Error(`Undo: ${undone.status()} ${await undone.text()}`)
    }
    await idle(page, clone)
    return clone
  } catch (err) {
    await page.request.delete(`/api/sessions/${clone}`).catch(() => {})
    throw err
  }
}

/**
 * Renders a Frame again off camera, through the API: 0b66's pictures are its renders, kept beside
 * face-pass versions they don't use, so each shows "Without the face pass" until a render without
 * one replaces it (the same picture, as the prompt, seed and model are). Renders on the Session's
 * Image Model, so the PC's ComfyUI must be free.
 */
export async function renderAgain(page: Page, id: string, frameIndex: number): Promise<void> {
  await page.request.post(`/api/sessions/${id}/jobs`, { data: { kind: 'render', frameIndex } })
  await pause(page, 1000)
  await idle(page, id)
}

/** Unloads the Text Model, so the next call reads its prompt from nothing, as 0b66's did. */
export async function coldTextModel(model: string): Promise<void> {
  await fetch(`${OLLAMA}/api/generate`, { method: 'POST', body: JSON.stringify({ model, keep_alive: 0 }) })
    .then((r) => r.text())
  for (let i = 0; i < 120; i++) {
    const ps: { models: { name: string }[] } = await (await fetch(`${OLLAMA}/api/ps`)).json()
    if (!ps.models.some((m) => m.name === model)) return
    await new Promise((done) => setTimeout(done, 500))
  }
  throw new Error(`${model} stayed loaded`)
}

/** Whether the clone's Frame is the main story's, word for word, and its picture byte for byte. */
export async function sameAsMain(page: Page, main: Main, id: string, index: number): Promise<{ reply: boolean; picture: boolean | undefined }> {
  const s: Main = await (await page.request.get(`/api/sessions/${id}`)).json()
  const mine = s.frames[index]
  const theirs = main.frames[index]
  const reply = JSON.stringify(mine?.reply) === JSON.stringify(theirs.reply)
  const p = mine?.pictures.find((x) => x.imageModel === s.settings.imageModel)
  const q = theirs.pictures.find((x) => x.imageModel === main.settings.imageModel)
  const picture = p && q ? hashOf(join(SESSIONS, id, p.file)) === hashOf(join(SESSIONS, MAIN, q.file)) : undefined
  return { reply, picture }
}

/** Where a Frame's picture is in a Session's folder. */
export function pictureFile(id: string, file: string): string {
  return join(SESSIONS, id, file)
}

const hashOf = (file: string) => createHash('md5').update(readFileSync(file)).digest('hex')
