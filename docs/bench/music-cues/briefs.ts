/**
 * The cue writer's briefs for ACE Music V1 Flash (see README.md): does each reply end, and does a
 * brief describe the music itself? From the Music Director's saved stories and readings
 * (docs/bench/music-director, its `stories/` and `results/`, gitignored), as run.ts did for
 * ACE-Step's captions. Each call goes straight to the Text Model, so a retry can't hide a failure.
 * briefs.py then has Flash plan each one, and counts.
 *
 *   deno run -A docs/bench/music-cues/briefs.ts <label> [another cue.md]
 *
 * Writes `out/<label>.jsonl`: every change in the Director's runs at seeds 1-4, each at two seeds.
 */
import { join } from 'node:path'
import { cleanCue, cueMessages, cueSchema, CUE_SECONDS, behaviourOf } from '../../../server/roleplay/music/director.ts'
import { chatRoleplayModel } from '../../../server/roleplay/model.ts'
import type { Cue, RoleplaySession } from '../../../shared/roleplay.ts'
import { textBackend } from '../../../server/text/backend.ts'
import { seededChat } from '../../../server/text/seeded.ts'

const HERE = new URL('.', import.meta.url).pathname
const DIRECTOR = join(HERE, '../music-director')
const MODEL = Deno.env.get('MODEL') ?? 'gemma-4-26b-heretic:nvfp4'
interface Direct {
  name: string
  frames: { index: number; decision: string; entry: 'gentle' | 'sharp'; reading: string; line: string }[]
}
const readJson = async <T>(path: string) => JSON.parse(await Deno.readTextFile(path)) as T

const [label, prompt] = Deno.args
const other = prompt && (await Deno.readTextFile(prompt)).replace(/^<!--[\s\S]*?-->/, '').trim()
await Deno.mkdir(join(HERE, 'out'), { recursive: true })
const file = join(HERE, 'out', `${label}.jsonl`)
await Deno.writeTextFile(file, '')
let calls = 0, failed = 0
const took: number[] = []
for (const run of [1, 2, 3, 4]) {
  for (const story of await readJson<Direct[]>(join(DIRECTOR, 'results', `base-${run}.json`))) {
    const session = { ...await readJson<RoleplaySession>(join(DIRECTOR, 'stories', `${story.name}-${run}.json`)), cues: [] as Cue[] }
    for (const seed of [run, run + 4]) {
      const chat = seededChat(textBackend({ backend: 'ollama', baseUrl: '' }, () => Promise.resolve('')).chat(MODEL, false), { session: `${story.name}-${run}`, seed })
      const model = chatRoleplayModel(chat)
      let previous: Cue | undefined
      for (const frame of story.frames.filter((f) => f.decision === 'transition')) {
        calls++
        const start = performance.now()
        try {
          const messages = await cueMessages(session, frame.index, previous, { ...frame, decision: 'transition' })
          if (other) messages[0] = { ...messages[0], content: other.replaceAll('{{seconds}}', String(CUE_SECONDS)).replaceAll('{{behaviour}}', await behaviourOf(session)) }
          const { values } = await model.writeCue(messages, cueSchema, AbortSignal.timeout(180_000))
          const cue = cleanCue(values)
          took.push((performance.now() - start) / 1000)
          previous = { id: `cue-${frame.index}`, start: frame.index, values: cue, entry: frame.entry, reading: frame.reading, line: frame.line }
          const names = [session.cast?.character.name, session.cast?.persona.name].flatMap((n) => n?.split(' ') ?? []).filter((n) => n.length > 2 && cue.brief.includes(n))
          await Deno.writeTextFile(file, JSON.stringify({ story: story.name, run, seed, frame: frame.index, entry: frame.entry, names, reading: frame.reading, ...cue }) + '\n', { append: true })
        } catch (err) {
          failed++
          console.log(`${story.name}-${run} seed ${seed} F${frame.index} FAILED: ${(err as Error).message.slice(0, 300)}`)
        }
      }
    }
  }
}
took.sort((a, b) => a - b)
console.log(`${label}: ${calls} calls, ${failed} failed; median ${took[took.length >> 1]?.toFixed(1)} s, longest ${took.at(-1)?.toFixed(1)} s`)
