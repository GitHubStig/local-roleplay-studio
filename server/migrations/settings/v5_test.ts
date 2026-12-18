import { assertEquals } from '@std/assert'
import type { V4 } from './v4.ts'
import { v5 } from './v5.ts'

Deno.test('v5 names no Machine, and leaves the rest of Settings as they were', () => {
  const rest = { textModel: 'gemma', music: true, musicTaste: 'Orchestral.' }
  assertEquals(v5(rest as unknown as V4) as unknown, { ...rest, machineNames: {} })
})
