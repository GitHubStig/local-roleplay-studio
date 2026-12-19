import { assertEquals, assertRejects, assertThrows } from '@std/assert'
import {
  argsOf,
  benchScenarioOf,
  createBody,
  follow,
  keepsTo,
  parseReplay,
  reachedFrom,
  stepOf,
  stepsOf,
} from './replay.ts'

Deno.test('a replay file names a kind and a Scenario or a Brief', () => {
  assertEquals(parseReplay('kind: roleplay\nscenario: tavern\nmessages: [hi]').messages, ['hi'])
  assertThrows(() => parseReplay('kind: novel\nscenario: tavern'), Error, 'kind')
  assertThrows(() => parseReplay('kind: chain'), Error, 'scenario or a brief')
  assertThrows(
    () => parseReplay('kind: chain\nscenario: a\nbrief: b'),
    Error,
    'scenario or a brief',
  )
})

Deno.test("a replay's course has a step for each Frame, the opening first", () => {
  const replay = parseReplay(
    'kind: roleplay\nscenario: t\nmusic: {}\nmessages: [a]\ncourse:\n  - begin: wary\n  - sharp: a blade',
  )
  assertEquals(replay.course, [{ step: 'begin', why: 'wary' }, { step: 'sharp', why: 'a blade' }])
  assertThrows(
    () => parseReplay('kind: roleplay\nscenario: t\nmessages: [a]\ncourse: [begin: x]'),
    Error,
    '1 steps for 2 Frames',
  )
  assertThrows(
    () => parseReplay('kind: roleplay\nscenario: t\nmessages: []\ncourse: [loud: x]'),
    Error,
    'not loud',
  )
  assertEquals(stepsOf(replay, false)[1].body, { picture: false, render: false, direct: true })
})

Deno.test("a Frame's decision keeps to its course step, or doesn't", () => {
  const sharp = stepOf({ decision: 'transition', entry: 'sharp' })
  assertEquals([sharp, stepOf({ decision: 'continue', entry: 'gentle' })], ['sharp', 'hold'])
  assertEquals(
    [keepsTo('change', sharp), keepsTo('gentle', sharp), keepsTo('hold', 'silence')],
    [true, false, false],
  )
  assertEquals([keepsTo('begin', 'gentle'), keepsTo('any', 'hold')], [true, true])
})

Deno.test('the replay files in replays/ parse', async () => {
  for await (const entry of Deno.readDir(new URL('./replays/', import.meta.url))) {
    parseReplay(await Deno.readTextFile(new URL(`./replays/${entry.name}`, import.meta.url)))
  }
})

Deno.test('a Session is created with the Scenario or Brief, and the seed, of the replay', () => {
  assertEquals(createBody({ kind: 'roleplay', scenario: 'tavern', seed: 0 }), {
    kind: 'roleplay',
    scenarioId: 'tavern',
    seed: 0,
  })
  assertEquals(createBody({ kind: 'storyboard', brief: 'b', frameCount: 4, sheets: true }), {
    kind: 'storyboard',
    brief: 'b',
    frameCount: 4,
    sheets: true,
  })
})

Deno.test('a replay of the bench tavern sends it with the Session, as it is on no Home', async () => {
  const replay = { kind: 'roleplay', scenario: 'tavern' } as const
  const tavern = await benchScenarioOf(replay)
  assertEquals(tavern?.title, 'The Tavern (bench)')
  assertEquals(createBody(replay, tavern), {
    kind: 'roleplay',
    scenarioId: 'tavern',
    scenario: tavern,
  })
  assertEquals(await benchScenarioOf({ kind: 'roleplay', scenario: 'the-hired-hand' }), undefined)
})

Deno.test('a Roleplay writes its Cast, begins, then sends each Message, asking for pictures or not', () => {
  const steps = stepsOf({ kind: 'roleplay', scenario: 't', messages: ['a', 'b'] })
  const on = { picture: true, render: true, direct: false }
  assertEquals(steps.map((s) => [s.path, s.body]), [
    ['roleplay/cast', undefined],
    ['roleplay/begin', on],
    ['roleplay/messages', { text: 'a', ...on }],
    ['roleplay/messages', { text: 'b', ...on }],
  ])
  const off = stepsOf({ kind: 'roleplay', scenario: 't', messages: ['a'] }, false)
  assertEquals(off[2].body, { text: 'a', picture: false, render: false, direct: false })
})

Deno.test('a Chain makes its Opening Frame, then one for each Action, rendered or not', () => {
  const steps = stepsOf({ kind: 'chain', scenario: 't', actions: ['go'] })
  assertEquals(steps.map((s) => [s.path, s.body]), [['frames', { render: true }], [
    'frames',
    { action: 'go', render: true },
  ]])
  assertEquals(stepsOf({ kind: 'chain', scenario: 't' }, false)[0].body, { render: false })
})

Deno.test('a Storyboard plans, then writes', () => {
  assertEquals(stepsOf({ kind: 'storyboard', brief: 'b' }).map((s) => s.path), ['plan', 'write'])
})

Deno.test('the command line takes a file, a server, --no-pictures, and an Image Model and runtime', () => {
  assertEquals(argsOf(['r.yaml']), {
    file: 'r.yaml',
    server: 'http://127.0.0.1:8787',
    pictures: true,
    imageModel: undefined,
    on: undefined,
  })
  assertEquals(
    argsOf([
      '--server',
      'http://h:1',
      '--no-pictures',
      'r.yaml',
      '--image-model',
      'qwen-image-2.1',
      '--on',
      'mflux',
    ]),
    {
      file: 'r.yaml',
      server: 'http://h:1',
      pictures: false,
      imageModel: 'qwen-image-2.1',
      on: 'mflux',
    },
  )
})

Deno.test("an app on another machine has its own Ollama unloaded, not this one's", () => {
  const ollama = { id: 'o', kind: 'ollama', address: 'http://localhost:11434' } as const
  const elsewhere = { ...ollama, address: 'http://studio:11434' }
  assertEquals(reachedFrom('http://127.0.0.1:8787', ollama), ollama)
  assertEquals(reachedFrom('http://pc:8787', ollama).address, 'http://pc:11434/')
  assertEquals(reachedFrom('http://pc:8787', elsewhere), elsewhere)
})

const events = (...list: object[]) =>
  new Response(list.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(''))

Deno.test('a work stream that ends well is followed to its end', async () => {
  await follow(events({ type: 'phase', phase: 'text' }, { type: 'done' }))
})

Deno.test('a failed or cancelled work stream, or a refusal, throws', async () => {
  await assertRejects(
    () => follow(events({ type: 'failed', message: 'no model' })),
    Error,
    'no model',
  )
  await assertRejects(() => follow(events({ type: 'cancelled' })), Error, 'cancelled')
  await assertRejects(
    () => follow(Response.json({ error: 'Scenario not found' }, { status: 404 })),
    Error,
    'Scenario not found',
  )
})
