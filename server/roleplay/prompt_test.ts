import { assertEquals, assertMatch, assertStringIncludes, assertThrows } from '@std/assert'
import { setLimitsEnabled } from '../limits.ts'
import { DEFAULT_SETTINGS } from '../settings.ts'
import { briefScenario, personId } from '../scenario.ts'
import { testScenario } from '../testing.ts'
import {
  CastError,
  castMessages,
  castSchema,
  cleanReply,
  openingMessages,
  parseCast,
  parseReplyText,
  replyContent,
  roleplayMessages,
  roleplaySystem,
} from './prompt.ts'
import { replyOf, testCast } from './testing.ts'
import type { RoleplaySession } from '../../shared/roleplay.ts'

const session = (frames: RoleplaySession['frames']): RoleplaySession => ({
  id: 'r1',
  kind: 'roleplay',
  title: 'A test roleplay',
  brief: 'A storm at sea.',
  scenarioId: null,
  settings: { ...DEFAULT_SETTINGS, sheets: false, autoFaces: false },
  seed: 1,
  createdAt: '2026-09-27T00:00:00.000Z',
  cast: testCast,
  look: null,
  lookBehindCast: false,
  sheets: [],
  cues: [],
  frames,
})

const frame = (index: number, message: string | null, dialogue: string) => ({
  index,
  message,
  reply: replyOf(dialogue),
  pictures: [],
  written: { model: 'scripted', seconds: 1 },
  createdAt: '2026-09-27T00:00:00.000Z',
})

Deno.test('roleplaySystem names who plays whom, the Setting, the reply fields and the Limits', async () => {
  // Lines wrap mid-sentence in the prompt file; compare as flowing text.
  const system = (await roleplaySystem(testCast)).replace(/\s+/g, ' ')
  assertStringIncludes(system, 'You are Mira Vance')
  assertStringIncludes(system, 'The player plays Sam Reyes')
  assertStringIncludes(system, 'weather: A gale.')
  assertStringIncludes(system, "Never write Sam Reyes's actions, words or thoughts")
  assertMatch(system, /"internal"[\s\S]*"actions"[\s\S]*"dialogue"/)
  assertEquals(system.includes('Everyone in the story is an adult'), false)
  assertStringIncludes(system, 'No sexual or nude content')
  assertEquals(system.includes('What holds'), false)
  const truths = await roleplaySystem({ ...testCast, truths: ['Mira is the stronger.'] })
  assertStringIncludes(truths, '# What holds')
  assertStringIncludes(truths, '- Mira is the stronger.')
  const others = await roleplaySystem({ ...testCast, others: ['Bram: the stable boy.'] })
  assertStringIncludes(others, '# Others in the story')
  assertStringIncludes(others, '- Bram: the stable boy.')
})

Deno.test('roleplayMessages: the system message, the opening request, then turns, then the new message', async () => {
  const s = session([
    frame(0, null, 'You are late.'),
    frame(1, 'Sorry, captain.', 'Take the wheel.'),
  ])
  const messages = await roleplayMessages(s, 'I take the wheel.')
  // Turns alternate from the start: the Character's opening answers the request that asked for it.
  assertEquals(
    messages.map((m) => m.role),
    ['system', 'user', 'assistant', 'user', 'assistant', 'user'],
  )
  assertEquals(messages.slice(0, 2), await openingMessages(s.cast!))
  assertEquals(messages[3].content, 'Sorry, captain.')
  assertEquals(messages.at(-1)!.content, 'I take the wheel.')
  // Earlier replies go back as the same JSON, fields in writing order.
  assertEquals(
    messages[2].content,
    '{"internal":"","actions":"Mira grips the wheel.","dialogue":"You are late."}',
  )
})

Deno.test('replyContent always writes the fields in order', () => {
  assertEquals(
    Object.keys(JSON.parse(replyContent({ dialogue: 'a', actions: 'b', internal: 'c' }))),
    ['internal', 'actions', 'dialogue'],
  )
})

Deno.test('parseReplyText trims fields and needs actions or dialogue', () => {
  assertEquals(
    parseReplyText('{"internal":" hm ","actions":" She waits. ","dialogue":""}'),
    { internal: 'hm', actions: 'She waits.', dialogue: '' },
  )
  assertThrows(() => parseReplyText('{"internal":"x","actions":"","dialogue":""}'))
  assertEquals(
    parseReplyText('{"internal":"","actions":"He waits.","dialogue":"..."}').dialogue,
    '',
  )
  assertThrows(() => parseReplyText('not json'), Error, 'valid JSON')
})

Deno.test('parseCast lists missing fields', () => {
  assertEquals(parseCast(testCast), testCast)
  const missingAge = { ...testCast, character: { ...testCast.character, age: '' } }
  assertThrows(() => parseCast(missingAge), CastError, 'age must be a whole number')
  const gaps = { ...testCast, setting: { ...testCast.setting, weather: ' ' } }
  assertThrows(() => parseCast(gaps), CastError, 'setting weather is missing')
})

Deno.test('Cast prompt respects configurable Limits', async () => {
  const [system] = await castMessages(briefScenario('A storm at sea.'))
  assertStringIncludes(system.content, 'No sexual or nude content')
  setLimitsEnabled(false)
  try {
    assertEquals(
      (await castMessages(briefScenario('A storm at sea.')))[0].content.includes(
        'No sexual or nude content',
      ),
      false,
    )
  } finally {
    setLimitsEnabled(true)
  }
})

Deno.test('openingMessages asks the Character to open the scene, under the same system message', async () => {
  const [system, request] = await openingMessages(testCast)
  assertEquals(system.content, await roleplaySystem(testCast))
  assertEquals(request.role, 'user')
  assertStringIncludes(request.content.replace(/\s+/g, ' '), 'Open it as Mira Vance')
})

Deno.test('castMessages gives a Scenario its Setup facts, and a typed Brief none', async () => {
  const [, typed] = await castMessages(briefScenario('A storm at sea.'))
  assertStringIncludes(typed.content, 'A storm at sea.')
  assertStringIncludes(typed.content, 'Facts:\n\nnone')
  const [system, fromScenario] = await castMessages(testScenario)
  assertStringIncludes(system.content, 'If the Persona pushes toward any of these')
  assertEquals(fromScenario.content.includes('Facts:\n\nnone'), false)
})

Deno.test('cleanReply takes quote marks and JSON leftovers off, and quotes alone mean silence', () => {
  const clean = (dialogue: string, actions = 'She waits.') =>
    cleanReply({ internal: '', actions, dialogue })
  assertEquals(clean('"I\'m quite well, Mr. Vance."').dialogue, "I'm quite well, Mr. Vance.")
  assertEquals(clean('“Keep going. Please.”}').dialogue, 'Keep going. Please.')
  assertEquals(
    clean("“N-nothing is wrong,” she answers, “simply... a bit warm.”}'}'}").dialogue,
    'N-nothing is wrong,” she answers, “simply... a bit warm.',
  )
  assertEquals(clean('"').dialogue, '')
  assertEquals(clean('...').dialogue, '')
  assertEquals(clean('Fine.', 'She nods."}').actions, 'She nods.')
  // Quotes inside the speech stay.
  assertEquals(clean('He said "no" twice.').dialogue, 'He said "no" twice.')
})

Deno.test('castSchema holds the Cast to who plays whom, where the Scenario says', () => {
  const people = ['Jess', 'Ezra Keelar'].map((name) => ({
    id: personId(name),
    name,
    looks: '',
    wears: '',
    personality: '',
    speaks: '',
    background: '',
    goal: '',
    truths: [],
  }))
  const scenario = {
    ...briefScenario('Camp.'),
    people,
    player: personId('Ezra Keelar'),
    character: personId('Jess'),
  }
  const schema = castSchema(scenario) as unknown as {
    properties: Record<string, { properties: { name: { enum?: string[] } } }>
  }
  assertEquals(schema.properties.character.properties.name.enum, ['Jess'])
  assertEquals(schema.properties.persona.properties.name.enum, ['Ezra Keelar'])
  // A typed Brief says nothing of who plays whom: the names are the model's.
  const free = castSchema(briefScenario('A storm at sea.')) as unknown as typeof schema
  assertEquals(free.properties.character.properties.name.enum, undefined)
})
