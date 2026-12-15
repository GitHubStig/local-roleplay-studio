/**
 * Does the player's Music taste reach the music model (see README.md)? For the first change in five of
 * the Music Director's saved stories (as in briefs.ts), the Score and the Cue are written with each
 * taste, by the app's own calls: `start`, set before the Score is written; `later`, only the Cue, as
 * when it's added to a Roleplay that has a Score. taste.py then has Flash plan each one.
 *
 *   deno run -A docs/bench/music-cues/taste.ts
 */
import { join } from 'node:path'
import { cleanCue, cueMessages, cueSchema } from '../../../server/roleplay/music/director.ts'
import { scoreMessages } from '../../../server/roleplay/music/score.ts'
import { chatRoleplayModel } from '../../../server/roleplay/model.ts'
import type { Scenario } from '../../../shared/scenario.ts'
import type { Cue, RoleplaySession } from '../../../shared/roleplay.ts'
import { textBackend } from '../../../server/text/backend.ts'
import { seededChat } from '../../../server/text/seeded.ts'

const HERE = new URL('.', import.meta.url).pathname
const DIRECTOR = join(HERE, '../music-director')
const TASTES = ['', 'only piano, no strings', 'orchestral, no electronic instruments, ambience over melody', 'synthwave, electronic', 'no drums or percussion']
interface Direct {
  name: string
  frames: { index: number; decision: string; entry: 'gentle' | 'sharp'; reading: string; line: string }[]
}
const readJson = async <T>(path: string) => JSON.parse(await Deno.readTextFile(path)) as T
/** Where the story starts, as these Sessions from November keep it. */
const openingOf = (s: RoleplaySession) => {
  const was = s as unknown as { brief: string | null; scenario?: { brief?: string; opening?: string; description?: string } }
  return was.brief ?? was.scenario?.opening ?? was.scenario?.brief ?? was.scenario?.description ?? ''
}
const file = join(HERE, 'out', 'taste.jsonl')
await Deno.writeTextFile(file, '')
for (const story of await readJson<Direct[]>(join(DIRECTOR, 'results', 'base-1.json'))) {
  const saved = await readJson<RoleplaySession>(join(DIRECTOR, 'stories', `${story.name}-1.json`))
  const frame = story.frames.find((f) => f.decision === 'transition')!
  for (const taste of TASTES) {
    for (const when of taste ? ['start', 'later'] : ['start']) {
      const chat = seededChat(textBackend({ backend: 'ollama', baseUrl: '' }, () => Promise.resolve('')).chat('gemma-4-26b-heretic:nvfp4', false), { session: story.name, seed: 1 })
      const model = chatRoleplayModel(chat)
      const signal = AbortSignal.timeout(300_000)
      let session = { ...saved, cues: [] as Cue[], settings: { ...saved.settings, musicTaste: taste } }
      if (when === 'start') {
        const { score } = await model.writeScore(await scoreMessages(session, { opening: openingOf(saved), music: '' } as Scenario, taste), signal)
        session = { ...session, score }
      }
      const cue = cleanCue((await model.writeCue(await cueMessages(session, frame.index, undefined, { ...frame, decision: 'transition' }), cueSchema, signal)).values)
      await Deno.writeTextFile(file, JSON.stringify({ story: story.name, taste, when, score: session.score, ...cue }) + '\n', { append: true })
    }
  }
}
