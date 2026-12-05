import { assertEquals } from '@std/assert'
import {
  IMAGE_JOBS,
  LATE_JOBS,
  ON_SHOWN_PICTURE,
  RESUMED,
  SESSION_JOBS,
  TEXT_JOBS,
} from './jobKinds.ts'

Deno.test('Each list of job kinds is read from the one table', () => {
  assertEquals([...TEXT_JOBS].sort(), [
    'direct',
    'look',
    'picture',
    'score-roleplay',
    'speak',
    'speak-thought',
    'steer',
    'voice',
  ])
  assertEquals(
    [...IMAGE_JOBS].sort(),
    ['clip', 'edit', 'faces', 'figure', 'lito', 'music', 'render', 'scene', 'sheet', 'upscale'],
  )
  assertEquals([...LATE_JOBS].sort(), ['clip', 'music'])
  assertEquals([...RESUMED].sort(), ['clip', 'music'])
  assertEquals([...SESSION_JOBS].sort(), [
    'export',
    'look',
    'score-roleplay',
    'sheet',
    'style',
    'voice',
  ])
  assertEquals([...ON_SHOWN_PICTURE].sort(), [
    'edit',
    'faces',
    'figure',
    'lito',
    'scene',
    'upscale',
  ])
})
