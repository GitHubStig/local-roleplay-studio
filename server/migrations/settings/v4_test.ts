import { assertEquals } from '@std/assert'
import type { V3 } from './v3.ts'
import { v4 } from './v4.ts'

Deno.test('v4 drops the music Behaviour, and leaves the rest of Settings as they were', () => {
  const rest = { textModel: 'gemma', music: true, musicTaste: 'Orchestral.' }
  const settings = { ...rest, musicBehaviour: 'cinematic' } as unknown as V3
  assertEquals(v4(settings) as unknown, rest)
})
