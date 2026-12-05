import { assertEquals, assertStringIncludes, assertThrows } from '@std/assert'
import { setLimitsEnabled } from '../limits.ts'
import { DEFAULT_SETTINGS } from '../settings.ts'
import { briefScenario, personId } from '../scenario.ts'
import type { Person } from '../../shared/scenario.ts'
import { lookForModel } from '../frameBody.ts'
import {
  artFrameMessages,
  artLookMessages,
  imageOf,
  lastWorn,
  parseRoleplayLook,
  parseWho,
  pictured,
  storyText,
  trimFields,
  withNewcomers,
} from './art.ts'
import { replyOf, testCast } from './testing.ts'
import type { RoleplayFrame, RoleplaySession } from '../../shared/roleplay.ts'
import type { Look } from '../../shared/session.ts'

const MIRA = 'Mira Vance'
const SAM = 'Sam Reyes'
const look = {
  subjects: [
    { name: MIRA, identity: 'a tall woman of 34.' },
    { name: SAM, identity: 'a slight man of 25.' },
  ],
  style: 'An oil painting.',
}

/** A Frame pictured as the Art Agent would, from its sentences, who it shows and what they wear. */
const picture = (frame: RoleplayFrame, l: Look, body: string, shown: string[], clothing = '') =>
  pictured(frame, {
    ...imageOf(l, { body, expression: '', shown, clothing }),
    written: { model: 'art', seconds: 1 },
  })

const session: RoleplaySession = {
  id: 'r1',
  kind: 'roleplay',
  lookBehindCast: false,
  sheets: [],
  title: 'A test roleplay',
  brief: 'A storm at sea.',
  scenarioId: null,
  settings: { ...DEFAULT_SETTINGS, sheets: false, autoFaces: false },
  seed: 1,
  createdAt: '2026-09-27T00:00:00.000Z',
  cast: testCast,
  cues: [],
  look,
  frames: [
    {
      index: 0,
      message: null,
      reply: replyOf('You are late.', { internal: 'He looks lost.' }),
      pictures: [],
      written: { model: 'scripted', seconds: 1 },
      createdAt: '2026-09-27T00:00:00.000Z',
    },
    {
      index: 1,
      message: 'I grab the rail.',
      reply: replyOf('', { actions: 'Mira steadies him.' }),
      pictures: [],
      written: { model: 'scripted', seconds: 1 },
      createdAt: '2026-09-27T00:00:00.000Z',
    },
  ],
}

Deno.test("The Look's call is given what the Scenario states of its People, as the Cast can drop it", async () => {
  const scenario = {
    ...briefScenario('A storm at sea.'),
    people: [
      {
        id: personId(MIRA),
        name: MIRA,
        looks: 'a tall woman, her red hair in a single braid',
        wears: '',
        personality: '',
        speaks: '',
        background: '',
        goal: '',
        truths: [],
      } satisfies Person,
    ],
  }
  const [system] = await artLookMessages(session, scenario)
  assertStringIncludes(system.content, 'her red hair in a single braid')
  // And picks how hair is worn where nothing says.
  assertStringIncludes(system.content, "how it's worn")
})

Deno.test('storyText has both sides of each exchange, but no thoughts, up to the Frame', () => {
  assertEquals(
    storyText(session, 1),
    'Frame 1\nMira Vance: Mira grips the wheel. "You are late."\n\n' +
      'Frame 2\nSam Reyes: I grab the rail.\nMira Vance: Mira steadies him.',
  )
  assertEquals(storyText(session, 0).includes('Frame 2'), false)
})

Deno.test('Undressed people are covered in pictures only while the Limits are on', async () => {
  const system = async () => (await artFrameMessages(session, 1))[0].content
  assertStringIncludes(await system(), 'nobody is shown undressed')
  setLimitsEnabled(false)
  try {
    const off = await system()
    assertEquals(off.includes('undressed'), false)
    assertEquals(off.includes('Everyone shown is an adult'), false)
  } finally {
    setLimitsEnabled(true)
  }
})

Deno.test('pictured composes the Image Prompt and blocks the remaining Limits', () => {
  const frame = picture(session.frames[1], look, 'She stands at the rail.', [MIRA])
  assertEquals(
    frame.image?.prompt,
    'Mira Vance, a tall woman of 34. She stands at the rail. An oil painting.',
  )
  assertEquals(frame.image?.shown, [MIRA])
  assertEquals(
    picture(session.frames[1], look, 'They talk.', ['mira', 'Sam']).image?.prompt,
    'Mira Vance, a tall woman of 34. Sam Reyes, a slight man of 25. They talk. An oil painting.',
  )
  assertEquals(frame.image?.blocked, undefined)
  const bare = picture(session.frames[1], look, 'She wears only a towel.', [MIRA])
  assertEquals(bare.image?.blocked, 'no sexual or nude imagery')
  assertEquals(
    picture(session.frames[1], look, 'A child at the rail.', [MIRA]).image?.blocked,
    undefined,
  )
  assertEquals(
    withNewcomers(look, [{ name: 'the child', identity: 'A 12-year-old child.' }]).subjects.at(-1)
      ?.name,
    'the child',
  )
})

Deno.test('trimFields keeps whole sentences within the length, and always the first', () => {
  const long = 'He stands at the window. '.repeat(20).trim()
  const trimmed = trimFields({ pose: long, shown: true }).pose as string
  assertEquals(trimmed.length <= 280, true)
  assertEquals(trimmed.endsWith('window.'), true)
  const one = 'A'.repeat(300) + '.'
  assertEquals(trimFields({ pose: one }), { pose: one })
  assertEquals(trimFields({ pose: 'Short.' }), { pose: 'Short.' })
})

Deno.test('parseWho reads who a picture shows and adds; parseRoleplayLook needs Subjects and a style', () => {
  assertEquals(
    parseWho({
      shown: ['Mira', '', 3, 'the barkeep'],
      newcomers: [{ name: 'the barkeep', identity: 'a stout man of 60.' }, {
        name: 'nobody',
      }],
    }),
    {
      shown: ['Mira', 'the barkeep'],
      newcomers: [{ name: 'the barkeep', identity: 'a stout man of 60.' }],
    },
  )
  assertEquals(parseWho({}), { shown: [], newcomers: [] })
  assertEquals(parseRoleplayLook(lookForModel(look)), look)
  assertThrows(
    () => parseRoleplayLook({ people: [], style: 'Ink.' }),
    Error,
    'needs its Subjects',
  )
})

Deno.test('Newcomers join the Look, unless already in it or crossing another Limit', () => {
  const barkeep = { name: 'the barkeep', identity: 'a stout man of 60.' }
  const grown = withNewcomers(look, [
    barkeep,
    { name: 'Mira', identity: 'Mira again, differently.' },
    { name: 'a boy', identity: 'A 12-year-old boy.' },
    { name: 'the goons', identity: 'Two men, mid-20s, sturdy builds.' },
  ])
  assertEquals(grown.subjects.map((p) => p.name), [MIRA, SAM, 'the barkeep', 'a boy'])
  assertEquals(withNewcomers(look, []), look)
  // Shown with the others, with their own identity.
  assertEquals(
    picture(session.frames[1], grown, 'They talk.', ['Barkeep', MIRA]).image?.prompt,
    'The barkeep, a stout man of 60. Mira Vance, a tall woman of 34. They talk. An oil painting.',
  )
})

Deno.test('While the Limits are on, a picture of two or more people must name what each wears', () => {
  const frame = session.frames[1]
  const both = (clothing: string) => picture(frame, look, 'They talk.', [MIRA, SAM], clothing)
  assertEquals(both('Mira wears a coat; Sam wears oilskins.').image?.blocked, undefined)
  assertEquals(
    both('Mira wears a heavy coat.').image?.blocked,
    "everyone shown must be dressed (name each person's clothes)",
  )
  // People dressed together are named by the plural ("the two men" for "the first man").
  const withMen = withNewcomers(look, [
    { name: 'the first man', identity: 'A tall man.' },
    { name: 'the second man', identity: 'A short man.' },
  ])
  assertEquals(
    picture(
      frame,
      withMen,
      'They talk.',
      [MIRA, 'the first man', 'the second man'],
      'Mira wears a coat. The two men wear tunics.',
    ).image?.blocked,
    undefined,
  )
  // One person shown: "She wears…" is fine. Someone named by a role is named by its word.
  const withBarkeep = withNewcomers(look, [{ name: 'the barkeep', identity: 'A stout man.' }])
  assertEquals(
    picture(
      frame,
      withBarkeep,
      'They talk.',
      [MIRA, 'the barkeep'],
      'Mira wears a coat; the barkeep an apron.',
    )
      .image?.blocked,
    undefined,
  )
  assertEquals(
    picture(frame, look, 'She waits.', [MIRA], 'She wears a coat.').image?.blocked,
    undefined,
  )
  setLimitsEnabled(false)
  try {
    assertEquals(both('Mira wears a heavy coat.').image?.blocked, undefined)
  } finally {
    setLimitsEnabled(true)
  }
})

Deno.test('A rendered picture whose Image Prompt changes is marked stale, by any model', () => {
  const rendered = {
    ...picture(session.frames[1], look, 'She waits.', [MIRA]),
    pictures: [
      { file: 'frame-1-aaaaaaaa.png', imageModel: 'qwen-image-2.1' },
      { file: 'frame-1-bbbbbbbb.png', imageModel: 'flux2-klein-4b' },
    ],
  }
  const same = picture(rendered, look, 'She waits.', [MIRA])
  assertEquals(same.pictures.map((p) => p.stale), [undefined, undefined])
  const changed = picture(rendered, look, 'She runs.', [MIRA])
  assertEquals(changed.pictures.map((p) => p.stale), [true, true])
})

Deno.test('A picture of no one has no identity sentences', () => {
  const empty = picture(session.frames[1], look, 'The door stands closed.', [])
  assertEquals(empty.image?.prompt, 'The door stands closed. An oil painting.')
  assertEquals(empty.image?.blocked, undefined)
})

Deno.test('lastWorn gives each person the clothing of the latest earlier picture showing them', () => {
  const at = (index: number, shown: string[], clothing?: string): RoleplayFrame => ({
    ...session.frames[0],
    index,
    ...(clothing
      ? {
        image: {
          ...imageOf(look, { body: 'They wait.', expression: '', shown, clothing }),
          written: { model: 'art', seconds: 1 },
        },
      }
      : {}),
  })
  const story = {
    ...session,
    frames: [
      at(0, [MIRA, SAM], 'Mira wears a coat; Sam wears oilskins.'),
      at(1, [MIRA], 'Mira has taken off her coat.'),
      at(2, [SAM]), // not pictured
      at(3, [MIRA, SAM], 'Mira wears a robe; Sam is soaked.'),
    ],
  }
  assertEquals(lastWorn(story, 0), '')
  assertEquals(
    lastWorn(story, 3),
    '- Frame 1, Sam Reyes: Mira wears a coat; Sam wears oilskins.\n' +
      '- Frame 2, Mira Vance: Mira has taken off her coat.',
  )
  assertEquals(
    lastWorn(story, 4),
    '- Frame 4, Mira Vance and Sam Reyes: Mira wears a robe; Sam is soaked.',
  )
})

Deno.test("lastWorn starts a Person not pictured yet from the Scenario's Wears", () => {
  const person = (name: string, wears: string): Person => ({
    id: personId(name),
    name,
    looks: '',
    wears,
    personality: '',
    speaks: '',
    background: '',
    goal: '',
    truths: [],
  })
  const story = {
    ...session,
    scenario: {
      ...briefScenario('A storm at sea.'),
      people: [
        person(MIRA, 'Mira wears a navy coat.'),
        person(SAM, ''),
        person('Ada', 'Ada wears a cap.'),
      ],
    },
    frames: [{
      ...session.frames[0],
      image: {
        body: 'She waits.',
        expression: '',
        prompt: 'She waits.',
        shown: ['mira vance'],
        clothing: 'Mira wears a robe.',
        written: { model: 'scripted', seconds: 1 },
      },
    }],
  }
  assertEquals(
    lastWorn(story, 0),
    '- At the start, Mira Vance: Mira wears a navy coat.\n- At the start, Ada: Ada wears a cap.',
  )
  // Pictured since (matched by name, whatever the case), Mira's picture stands; Sam has no Wears.
  assertEquals(
    lastWorn(story, 1),
    '- At the start, Ada: Ada wears a cap.\n- Frame 1, mira vance: Mira wears a robe.',
  )
})

Deno.test("lastWorn keeps the Scenario's Wears for someone shown but left out of the clothing", () => {
  const story = {
    ...session,
    scenario: {
      ...briefScenario('A storm at sea.'),
      people: [{
        id: personId(SAM),
        name: SAM,
        looks: '',
        wears: 'Sam wears oilskins.',
        personality: '',
        speaks: '',
        background: '',
        goal: '',
        truths: [],
      }],
    },
    frames: [{
      ...session.frames[0],
      image: {
        body: 'They wait.',
        expression: '',
        prompt: 'They wait.',
        shown: [MIRA, SAM],
        clothing: 'Mira wears a robe.',
        written: { model: 'scripted', seconds: 1 },
      },
    }],
  }
  // Sam was shown but not dressed by Frame 1's sentence, so he starts from his Wears still.
  assertEquals(
    lastWorn(story, 1),
    '- At the start, Sam Reyes: Sam wears oilskins.\n- Frame 1, Mira Vance: Mira wears a robe.',
  )
})
