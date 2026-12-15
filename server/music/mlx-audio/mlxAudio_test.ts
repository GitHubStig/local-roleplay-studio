import { assertEquals, assertRejects, assertStringIncludes } from '@std/assert'
import { join } from '@std/path'
import { withTempDir } from '../../testing.ts'
import { mlxAudioMusicGenerator } from './mlxAudio.ts'

/** A plan as mlx-audio returns it, its thinking tags and all. */
const PLAN = `<think>
bpm: 73
caption: An emotive instrumental piece led by an expressive cello that
  opens with a solitary melody.
duration: 60
keyscale: C major
timesignature: 2
</think>`
const REQUEST = {
  brief: '- a lone fiddle, slow and weary',
  voices: false,
  seconds: 60,
  seed: 7,
  name: 'music-1',
}

/** Stands in for the script: writes what it was asked as the track, and answers with `plan`. */
const script = (plan: string) => [
  'deno',
  'eval',
  `const args = Deno.args
  console.error('Downloading ACE Music V1 Flash'); console.error('Downloaded')
  console.error('Progress 25/1500.'); console.error('Progress 1476/1500.')
  await Deno.writeTextFile(args.at(-1).slice('--out='.length), JSON.stringify(args.slice(0, -1)))
  console.log(${JSON.stringify(JSON.stringify({ plan, seconds: 59.84 }))})`,
  '--',
]

Deno.test('A track made on this machine says what Flash planned and its real length', () =>
  withTempDir(async (dir) => {
    const steps: number[][] = []
    const downloads: boolean[] = []
    const made = await mlxAudioMusicGenerator({ command: script(PLAN) }).makeMusic(
      { ...REQUEST, dir },
      new AbortController().signal,
      (step, total) => steps.push([step, total]),
      (d) => downloads.push(d),
    )
    assertEquals(made, {
      file: 'music-1.flac',
      model: 'ACE Music V1 Flash',
      seconds: 59.84,
      bpm: 73,
      key: 'C major',
      planned:
        'An emotive instrumental piece led by an expressive cello that opens with a solitary melody.',
    })
    assertEquals(steps, [[25, 1500], [1476, 1500]])
    assertEquals(downloads, [true, false])
    assertEquals(JSON.parse(await Deno.readTextFile(join(dir, made.file))), [
      '--brief=- a lone fiddle, slow and weary',
      '--lyrics=',
      '--seconds=60',
      '--seed=7',
    ])
  }))

Deno.test('A track whose plan has no tempo fails, and leaves no file behind', () =>
  withTempDir(async (dir) => {
    const err = await assertRejects(() =>
      mlxAudioMusicGenerator({ command: script('<think>\ncaption: a song\n</think>') }).makeMusic(
        { ...REQUEST, dir },
        new AbortController().signal,
      )
    )
    assertStringIncludes((err as Error).message, 'no tempo')
    assertEquals([...Deno.readDirSync(dir)], [])
  }))
