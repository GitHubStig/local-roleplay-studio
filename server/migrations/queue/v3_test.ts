import { assertEquals } from '@std/assert'
import type { V2 } from './v2.ts'
import { v3 } from './v3.ts'

const job = {
  frameIndex: 0,
  status: 'done',
  createdAt: '2026-12-15T00:00:00.000Z',
  machine: 'here',
} as const

Deno.test('v3 drops steer jobs, and leaves the others as they were', () => {
  const music = { ...job, id: 'a', kind: 'music' } as const
  const doc: V2 = {
    sessions: [
      { sessionId: 's1', jobs: [music, { ...job, id: 'b', kind: 'steer' }] },
      { sessionId: 's2', jobs: [{ ...job, id: 'c', kind: 'steer', status: 'queued' }] },
    ],
  }
  assertEquals(v3(doc), {
    sessions: [{ sessionId: 's1', jobs: [music] }, { sessionId: 's2', jobs: [] }],
  })
})
