import { assertEquals, assertRejects, assertStringIncludes } from '@std/assert'
import { join } from '@std/path'
import { fakeComfyUI } from '../../comfyui/testing.ts'
import { withTempDir } from '../../testing.ts'
import { comfyuiMusicGenerator } from './comfyui.ts'
import { musicBackends } from '../musicGenerator.ts'

const FILES = { checkpoints: ['ace_music_v1_flash_int8_convrot.safetensors'] }
const TRACK = { filename: 'ComfyUI_temp_00001_.flac', bytes: new Uint8Array([102, 76, 97, 67]) }
/** The plan Flash writes, as its node reports it. */
const PLAN = `bpm: 62
caption: An emotive instrumental duet between a nylon-string classical guitar and
  an expressive cello.
duration: 60
keyscale: A minor
language: unknown
timesignature: 2`
const TEXT = [{ node: 'plan', text: PLAN }, { node: 'length', text: '54.56' }]
const REQUEST = {
  brief: 'A wary, tired folk piece for a rain-soaked tavern: a lone fiddle, a low cello beneath.',
  voices: false,
  seconds: 60,
  seed: 7,
  name: 'cue-1',
}
type Nodes = Record<string, { inputs: Record<string, unknown> }>

Deno.test('A track is made from its brief, says what Flash planned, and no copy stays with ComfyUI', () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ files: FILES, audio: TRACK, text: TEXT })
    try {
      const steps: number[] = []
      const made = await comfyuiMusicGenerator({ address: comfy.url }).makeMusic(
        { ...REQUEST, dir },
        new AbortController().signal,
        (step) => steps.push(step),
      )
      assertEquals(made, {
        file: 'cue-1.flac',
        model: 'ACE Music V1 Flash',
        seconds: 54.56,
        bpm: 62,
        key: 'A minor',
        planned:
          'An emotive instrumental duet between a nylon-string classical guitar and an expressive cello.',
      })
      assertEquals(await Deno.readFile(join(dir, made.file)), TRACK.bytes)
      const { abc, text, sample, ckpt } = comfy.queued[0] as Nodes
      for (const node of [abc, text]) {
        assertEquals(
          [node.inputs.caption, node.inputs.lyrics, node.inputs.duration, node.inputs.seed],
          [REQUEST.brief, '', 60, 7],
        )
      }
      assertEquals(sample.inputs.seed, 7)
      assertEquals(ckpt.inputs.ckpt_name, 'ace_music_v1_flash_int8_convrot.safetensors')
      assertEquals(
        comfy.uploads.map((u) => [u.name, u.type, u.bytes]),
        [[TRACK.filename, 'temp', 0]],
      )
      assertEquals(comfy.posted.some((p) => p.path === '/free'), true)
    } finally {
      await comfy.close()
    }
  }))

Deno.test('A brief with voices gives Flash a choir to sing, wordless', () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ files: FILES, audio: TRACK, text: TEXT })
    try {
      await comfyuiMusicGenerator({ address: comfy.url }).makeMusic(
        { ...REQUEST, voices: true, dir },
        new AbortController().signal,
      )
      const { text } = comfy.queued[0] as Nodes
      assertStringIncludes(String(text.inputs.lyrics), '[Choir - soft, wordless]\nOoh')
    } finally {
      await comfy.close()
    }
  }))

Deno.test('A track whose plan says no tempo fails, rather than saying a wrong one', () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({
      files: FILES,
      audio: TRACK,
      text: [{ node: 'plan', text: 'caption: a song' }, { node: 'length', text: '60' }],
    })
    try {
      const err = await assertRejects(() =>
        comfyuiMusicGenerator({ address: comfy.url }).makeMusic(
          { ...REQUEST, dir },
          new AbortController().signal,
        )
      )
      assertStringIncludes((err as Error).message, 'no tempo')
      assertEquals(comfy.uploads.map((u) => u.bytes), [0])
    } finally {
      await comfy.close()
    }
  }))

Deno.test("Flash's missing checkpoint is named before anything is queued", () =>
  withTempDir(async (dir) => {
    const comfy = fakeComfyUI({ files: { checkpoints: [] } })
    try {
      const err = await assertRejects(() =>
        comfyuiMusicGenerator({ address: comfy.url }).makeMusic(
          { ...REQUEST, dir },
          new AbortController().signal,
        )
      )
      assertStringIncludes((err as Error).message, 'ace_music_v1_flash')
      assertEquals(comfy.queued.length, 0)
    } finally {
      await comfy.close()
    }
  }))

Deno.test('Music needs a ComfyUI: with none, it says where to add one', async () => {
  const music = musicBackends({
    comfyui: () => {
      throw new Error('not reached')
    },
    backend: () => Promise.resolve(undefined),
  })
  const err = await assertRejects(() =>
    music.makeMusic({ ...REQUEST, dir: '' }, new AbortController().signal)
  )
  assertStringIncludes((err as Error).message, 'on the Machines tab')
})
