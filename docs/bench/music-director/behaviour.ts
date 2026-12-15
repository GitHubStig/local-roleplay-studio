/**
 * Does the Behaviour change how often Score the Roleplay changes the music, and how (see README.md)?
 * Its own call, sent for each saved story at each Behaviour over four seeds, and the turns it marks
 * counted. No Cue is written and no music made.
 *
 *   deno run -A docs/bench/music-director/behaviour.ts
 */
import { join } from 'node:path'
import { chunksOf, cleanTurns, hindsightMessages } from '../../../server/roleplay/music/hindsight.ts'
import { chatRoleplayModel } from '../../../server/roleplay/model.ts'
import { MUSIC_BEHAVIOURS } from '../../../shared/settings.ts'
import type { Cue, RoleplaySession } from '../../../shared/roleplay.ts'
import { textBackend } from '../../../server/text/backend.ts'
import { seededChat } from '../../../server/text/seeded.ts'

const HERE = new URL('.', import.meta.url).pathname
const STORIES = ['music-tavern-small-talk', 'music-tavern-lost-daughter', 'music-tavern-hired-killer', 'music-heavens-door', 'music-buffet-of-souls', 'music-tavern-hundred']
const rows: { story: string; behaviour: string; seed: number; frames: number; changes: number; silences: number; sharp: number }[] = []
let failed = 0
for (const story of STORIES) {
  const saved = JSON.parse(await Deno.readTextFile(join(HERE, 'stories', `${story}-1.json`))) as RoleplaySession
  for (const behaviour of MUSIC_BEHAVIOURS) {
    for (const seed of [1, 2, 3, 4]) {
      const session = { ...saved, cues: [] as Cue[], settings: { ...saved.settings, musicBehaviour: behaviour } }
      const chat = seededChat(textBackend({ backend: 'ollama', baseUrl: '' }, () => Promise.resolve('')).chat('gemma-4-26b-heretic:nvfp4', false), { session: story, seed })
      const turns = []
      try {
        for (const chunk of chunksOf(session.frames.length)) {
          const reply = await chatRoleplayModel(chat).scoreStory(await hindsightMessages(session, chunk, undefined), AbortSignal.timeout(300_000))
          turns.push(...cleanTurns(reply.turns, chunk.first, chunk.last, session))
        }
      } catch (err) {
        failed++
        console.log(story, behaviour, seed, 'FAILED', (err as Error).message.slice(0, 200))
        continue
      }
      rows.push({ story, behaviour, seed, frames: session.frames.length, changes: turns.filter((t) => t.decision === 'transition').length, silences: turns.filter((t) => t.decision === 'silence').length, sharp: turns.filter((t) => t.entry === 'sharp').length })
    }
  }
}
await Deno.mkdir(join(HERE, 'results'), { recursive: true })
await Deno.writeTextFile(join(HERE, 'results', 'behaviour.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
const sum = (rs: typeof rows, k: 'changes' | 'silences' | 'sharp') => rs.reduce((n, r) => n + r[k], 0)
console.log(`${rows.length} scorings, ${failed} failed. Changes a scoring (sharp, silences), over four seeds:`)
for (const story of [...STORIES, 'all']) {
  const of = rows.filter((r) => story === 'all' || r.story === story)
  console.log(`${story.replace('music-', '')} (${story === 'all' ? '' : of[0].frames + ' Frames'})`, MUSIC_BEHAVIOURS.map((b) => {
    const rs = of.filter((r) => r.behaviour === b)
    return `${b} ${(sum(rs, 'changes') / rs.length).toFixed(1)} (${sum(rs, 'sharp')}, ${sum(rs, 'silences')})`
  }).join(' | '))
}
