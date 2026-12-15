import { assertEquals } from '@std/assert'
import type { V7 } from './v7.ts'
import { v8 } from './v8.ts'

const base = {
  id: 's1',
  title: 'A storm at sea.',
  brief: 'A storm at sea.',
  scenarioId: null,
  seed: 1,
  createdAt: '2026-12-15T00:00:00.000Z',
  settings: {},
}
const values = {
  mood: 'wary, hushed',
  energy: 'calm',
  density: 'sparse',
  tempo: 'slow',
  instruments: ['fiddle', 'cello'],
  vocals: 'none',
  shape: 'intimate',
  key: 'A minor',
  caption: 'Intimate acoustic folk, wary. It opens on a lone fiddle.',
  lyrics: '[Intro - lone fiddle, slow]',
}
const track = { file: 'music-cue-1.flac', seconds: 60, bpm: 66, seed: 4, timings: { music: 20 } }
const cue = { id: 'cue-1', start: 0, entry: 'gentle' as const, reading: 'Strangers.', line: '' }

Deno.test('v8 makes a Cue its caption as its brief, and its track ACE-Step 1.5 in its key', () => {
  const roleplay = {
    ...base,
    kind: 'roleplay',
    score: {
      genre: 'dark folk',
      palette: ['fiddle', 'cello'],
      atmosphere: 'Damp and close.',
      tempo: { slowest: 50, fastest: 90 },
      avoid: ['synths'],
    },
    cues: [{ ...cue, values, track, steer: 'more piano' }, { ...cue, id: 'cue-2', start: 3 }],
    frames: [],
  } as unknown as V7
  const after = v8(roleplay)
  if (after.kind !== 'roleplay') throw new Error('Expected a Roleplay')
  assertEquals(after.score, {
    genre: 'dark folk',
    palette: ['fiddle', 'cello'],
    atmosphere: 'Damp and close.',
  })
  assertEquals(after.cues[0].values, {
    mood: 'wary, hushed',
    energy: 'calm',
    density: 'sparse',
    tempo: 'slow',
    instruments: ['fiddle', 'cello'],
    vocals: 'none',
    brief: 'Intimate acoustic folk, wary. It opens on a lone fiddle.',
  })
  assertEquals(after.cues[0].track, { ...track, model: 'ACE-Step 1.5', key: 'A minor' })
  assertEquals(after.cues[1], { ...cue, id: 'cue-2', start: 3 })
  // What the player asked of it goes, as the app no longer takes it.
  assertEquals('steer' in after.cues[0], false)
})

Deno.test('v8 leaves a Roleplay without a Score, and other Sessions, as they were', () => {
  const roleplay = { ...base, kind: 'roleplay', cues: [], frames: [] } as unknown as V7
  assertEquals(v8(roleplay), roleplay as unknown)
  const chain = { ...base, kind: 'chain', frames: [] } as unknown as V7
  assertEquals(v8(chain), chain as unknown)
})

Deno.test("v8 drops a Frame's stinger, and keeps the rest of its music", () => {
  const music = {
    cue: 'cue-1',
    reading: '',
    decision: 'continue',
    entry: 'gentle',
    line: '',
    written: { model: 'gemma', seconds: 0 },
    hindsight: true,
  }
  const stinger = { reading: 'The blade comes out.', line: 'No.' }
  const frames = [{ index: 0 }, { index: 1, music }, { index: 2, music: { ...music, stinger } }]
  const roleplay = { ...base, kind: 'roleplay', cues: [cue], frames } as unknown as V7
  assertEquals(
    v8(roleplay).frames as unknown,
    [{ index: 0 }, { index: 1, music }, { index: 2, music }],
  )
})

Deno.test("v8 drops every Session's music Behaviour, and keeps its other settings", () => {
  const settings = { textModel: 'gemma', musicTaste: 'Strings.', musicBehaviour: 'steady' }
  for (const kind of ['chain', 'storyboard', 'roleplay']) {
    const doc = { ...base, kind, settings, cues: [], frames: [] } as unknown as V7
    assertEquals(v8(doc).settings as unknown, { textModel: 'gemma', musicTaste: 'Strings.' })
  }
})
