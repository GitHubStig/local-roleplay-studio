import { assertEquals } from '@std/assert'
import type { V6 } from './v6.ts'
import { v7 } from './v7.ts'

const settings = {
  textModel: 'gemma',
  thinking: false,
  imageModel: 'qwen',
  steps: 8,
  musicBehaviour: 'story',
  musicTaste: '',
} as const
const base = {
  id: 's1',
  title: 'A storm at sea.',
  brief: 'A storm at sea.',
  scenarioId: null,
  seed: 1,
  createdAt: '2026-12-05T00:00:00.000Z',
}

Deno.test('v7 keeps the face pass after each render wherever a Session has sheets', () => {
  const roleplay = (sheets: boolean) =>
    ({
      ...base,
      kind: 'roleplay',
      settings: { ...settings, sheets },
      cast: null,
      look: null,
      sheets: [],
      frames: [],
    }) as unknown as V6
  assertEquals(v7(roleplay(true)).settings.autoFaces, true)
  assertEquals(v7(roleplay(false)).settings.autoFaces, false)
  const chain = { ...base, kind: 'chain', settings: { ...settings, sheets: false }, frames: [] }
  assertEquals(v7(chain as V6).settings, { ...settings, sheets: false, autoFaces: false })
})
