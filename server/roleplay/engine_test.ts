import { assertEquals, assertRejects, assertStringIncludes } from '@std/assert'
import { dirSessionStore, type SessionStore } from '../session.ts'
import { DEFAULT_SETTINGS } from '../settings.ts'
import { setLimitsEnabled } from '../limits.ts'
import { briefScenario, scenarioFrom } from '../scenario.ts'
import { fakeImageGenerator, withTempDir } from '../testing.ts'
import {
  beginRoleplay,
  pictureFrame,
  renderRoleplayFrame,
  restartRoleplay,
  type RoleplayDeps,
  RoleplayError,
  RoleplayLimitError,
  sendMessage,
  setCast,
  setLook,
  undoExchanges,
  writeCast,
  writeLook,
} from './engine.ts'
import type { RoleplayEvent } from '../../shared/events.ts'
import { CastError } from './prompt.ts'
import { replyOf, scriptedRoleplayModel, testCast, testLook } from './testing.ts'
import { updateSession } from './update.ts'
import type { RoleplaySession } from '../../shared/roleplay.ts'

const signal = () => new AbortController().signal
const scenario = briefScenario('A storm at sea; the player is the new first mate.')

const newSession = (): RoleplaySession => ({
  id: 'r1',
  kind: 'roleplay',
  title: 'A test roleplay',
  brief: 'A storm at sea; the player is the new first mate.',
  scenarioId: null,
  settings: { ...DEFAULT_SETTINGS, sheets: false, autoFaces: false },
  seed: 1,
  createdAt: '2026-09-27T00:00:00.000Z',
  cast: null,
  look: null,
  lookBehindCast: false,
  sheets: [],
  cues: [],
  frames: [],
})

/** A new Roleplay, saved as the app saves it when it's started. */
async function savedSession(store: SessionStore): Promise<RoleplaySession> {
  const session = newSession()
  await store.save(session)
  return session
}

async function setUp(
  root: string,
  replies: Parameters<typeof scriptedRoleplayModel>[0]['replies'] = [],
) {
  const store = dirSessionStore(root)
  const roleplayModel = scriptedRoleplayModel({
    casts: [testCast],
    replies: [replyOf('You are late.'), ...(replies ?? [])],
  })
  const deps = {
    store,
    roleplayModel,
    imageGenerator: fakeImageGenerator(),
  }
  const events: RoleplayEvent[] = []
  const emit = (e: RoleplayEvent) => events.push(e)
  const cast = await writeCast(deps, await savedSession(store), scenario, emit, signal())
  const session = await beginRoleplay(deps, cast, emit, signal())
  roleplayModel.asked.length = 0
  return { store, deps, session, events, roleplayModel }
}

Deno.test('writeCast saves the Cast for review; beginRoleplay has the Character speak first', () =>
  withTempDir(async (root) => {
    const { store, session, events } = await setUp(root)
    assertEquals(session.cast, testCast)
    assertEquals(session.frames.map((f) => [f.message, f.reply.dialogue]), [[
      null,
      'You are late.',
    ]])
    assertEquals(events.map((e) => e.type), [
      'phase',
      'cast',
      'phase',
      'reply-part',
      'reply-part',
      'reply-part',
      'replied',
    ])
    assertEquals((await store.load('r1')) as RoleplaySession, session)
  }))

Deno.test('beginRoleplay writes the opening from the Cast as edited, and only once', () =>
  withTempDir(async (root) => {
    const store = dirSessionStore(root)
    const roleplayModel = scriptedRoleplayModel({ casts: [testCast], replies: [replyOf('Hi.')] })
    const deps = {
      store,
      roleplayModel,
      imageGenerator: fakeImageGenerator(),
    }
    const written = await writeCast(deps, await savedSession(store), scenario, () => {}, signal())
    const edited = await setCast(store, written, {
      ...testCast,
      character: { ...testCast.character, name: 'Mara Vance' },
    })
    const begun = await beginRoleplay(deps, edited, () => {}, signal())
    assertEquals(roleplayModel.asked[0].map((m) => m.role), ['system', 'user'])
    assertStringIncludes(
      roleplayModel.asked[0][0].content.replace(/\s+/g, ' '),
      'You are Mara Vance',
    )
    await assertRejects(() => beginRoleplay(deps, begun, () => {}, signal()), RoleplayError)
    await assertRejects(
      () => writeCast(deps, begun, scenario, () => {}, signal()),
      RoleplayError,
      'already begun',
    )
  }))

Deno.test("Editing the Cast's start leaves the Look behind it, until it's written or saved", () =>
  withTempDir(async (root) => {
    const store = dirSessionStore(root)
    const roleplayModel = scriptedRoleplayModel({
      casts: [testCast, testCast],
      looks: [testLook(), testLook('Ink.')],
    })
    const deps = { store, roleplayModel, imageGenerator: fakeImageGenerator() }
    const cast = await writeCast(deps, await savedSession(store), scenario, () => {}, signal())
    assertEquals(cast.lookBehindCast, false) // no Look yet to be behind
    const looked = await writeLook(deps, cast, scenario, () => {}, signal())
    // A steer isn't how it started: the Look still fits.
    const steered = { ...testCast, character: { ...testCast.character, goal: 'Leave town.' } }
    assertEquals((await setCast(store, looked, steered)).lookBehindCast, false)
    const aged = { ...testCast, character: { ...testCast.character, age: 50 } }
    const behind = await setCast(store, looked, aged)
    assertEquals(behind.lookBehindCast, true)
    // Saved as it is, it's taken to fit; written again, it does.
    assertEquals((await setLook(store, behind, behind.look)).lookBehindCast, false)
    await setCast(store, behind, testCast)
    const rewritten = await writeCast(
      deps,
      (await store.load('r1')) as RoleplaySession,
      scenario,
      () => {},
      signal(),
    )
    assertEquals(rewritten.lookBehindCast, true) // a new Cast, until its Look is written
    const again = await writeLook(deps, rewritten, scenario, () => {}, signal())
    assertEquals([again.lookBehindCast, again.look?.style], [false, 'Ink.'])
  }))

Deno.test('writeLook, written from a Cast edited meanwhile, is behind it', () =>
  withTempDir(async (root) => {
    const store = dirSessionStore(root)
    const roleplayModel = scriptedRoleplayModel({ casts: [testCast], looks: [testLook()] })
    const deps = { store, roleplayModel, imageGenerator: fakeImageGenerator() }
    const cast = await writeCast(deps, await savedSession(store), scenario, () => {}, signal())
    const renamed = { ...testCast, persona: { ...testCast.persona, name: 'Alex' } }
    const editing = {
      ...deps,
      roleplayModel: {
        ...roleplayModel,
        async writeLook(...args: Parameters<typeof roleplayModel.writeLook>) {
          await setCast(store, cast, renamed)
          return await roleplayModel.writeLook(...args)
        },
      },
    }
    const looked = await writeLook(editing, cast, scenario, () => {}, signal())
    assertEquals([looked.cast?.persona.name, looked.lookBehindCast], ['Alex', true])
  }))

Deno.test('writeCast keeps a voice designed while the Cast was written', () =>
  withTempDir(async (root) => {
    const store = dirSessionStore(root)
    const session = await savedSession(store)
    const voice = { description: 'Low and calm.', model: 'scripted', ref: 'voice-1a2b3c4d.wav' }
    const roleplayModel = scriptedRoleplayModel({ casts: [testCast] })
    const deps = {
      store,
      roleplayModel: {
        ...roleplayModel,
        // The voice job saves while the Cast is being written.
        async writeCast(...args: Parameters<typeof roleplayModel.writeCast>) {
          await updateSession(store, session.id, (latest) => ({ ...latest, voice }))
          return await roleplayModel.writeCast(...args)
        },
      },
      imageGenerator: fakeImageGenerator(),
    }
    const written = await writeCast(deps, session, scenario, () => {}, signal())
    assertEquals(written.cast, testCast)
    assertEquals(written.voice, voice)
    assertEquals((await store.load('r1')) as RoleplaySession, written)
  }))

Deno.test('writeCast fails, saving nothing, when the Cast crosses a Limit', () =>
  withTempDir(async (root) => {
    const store = dirSessionStore(root)
    const roleplayModel = scriptedRoleplayModel({
      casts: [{
        ...testCast,
        setting: { ...testCast.setting, place: 'A cell; Sam is held captive.' },
      }],
    })
    await assertRejects(
      () =>
        writeCast(
          {
            store,
            roleplayModel,
            imageGenerator: fakeImageGenerator(),
          },
          newSession(),
          scenario,
          () => {},
          signal(),
        ),
      Error,
      'crossed a limit',
    )
    assertEquals(await store.load('r1'), undefined)
  }))

Deno.test('sendMessage sends the whole conversation and saves the reply as a Frame', () =>
  withTempDir(async (root) => {
    const { deps, session, roleplayModel } = await setUp(root, [replyOf('Take the wheel.')])
    const events: RoleplayEvent[] = []
    const updated = await sendMessage(
      deps,
      session,
      'Sorry, captain.',
      (e) => events.push(e),
      signal(),
    )
    assertEquals(updated!.frames.map((f) => f.message), [null, 'Sorry, captain.'])
    assertEquals(roleplayModel.asked[0].map((m) => m.role), ['system', 'user', 'assistant', 'user'])
    assertEquals(
      events.filter((e) => e.type === 'reply-part').map((e) => e.type === 'reply-part' && e.key),
      ['internal', 'actions', 'dialogue'],
    )
    assertEquals(events.at(-1)!.type, 'replied')
  }))

Deno.test('sendMessage judges a Message against the Truths, and tells the Character what happens instead', () =>
  withTempDir(async (root) => {
    const { deps, session, store, roleplayModel } = await setUp(root, [
      replyOf('Take the wheel.'),
      replyOf('Steady.'),
    ])
    // No Truths, nothing to judge.
    const plain = await sendMessage(deps, session, 'Sorry, captain.', () => {}, signal())
    assertEquals(roleplayModel.judged.length, 0)
    assertEquals(plain!.frames[1].outcome, undefined)

    const withTruths = await setCast(store, plain!, {
      ...testCast,
      truths: ['Mira is the stronger.'],
      others: ['Old Tom: the cook.'],
    })
    roleplayModel.judge = (messages) => {
      roleplayModel.judged.push(messages)
      return Promise.resolve({ breaks: true, outcome: 'Sam shoves, but Mira does not budge.' })
    }
    const judged = await sendMessage(
      deps,
      withTruths,
      'I shove Mira overboard.',
      () => {},
      signal(),
    )
    assertStringIncludes(roleplayModel.judged[0][0].content, '- Mira is the stronger.')
    assertStringIncludes(roleplayModel.judged[0][0].content, '- Old Tom: the cook.')
    assertStringIncludes(roleplayModel.judged[0][1].content, 'Take the wheel.')
    assertStringIncludes(roleplayModel.judged[0][1].content, 'I shove Mira overboard.')
    const told = roleplayModel.asked.at(-1)!.at(-1)!.content
    assertStringIncludes(told, 'I shove Mira overboard.')
    assertStringIncludes(told, '(What actually happens: Sam shoves, but Mira does not budge.)')
    assertEquals(judged!.frames[2].message, 'I shove Mira overboard.')
    assertEquals(judged!.frames[2].outcome, 'Sam shoves, but Mira does not budge.')
  }))

Deno.test('sendMessage permits age references but declines Messages or Replies crossing a Limit', () =>
  withTempDir(async (root) => {
    const { deps, session, store, roleplayModel } = await setUp(root, [
      replyOf('Fine.'),
      replyOf('Fine.', { actions: 'She pulls off her sweater, then her underwear.' }),
    ])
    const events: RoleplayEvent[] = []
    const emit = (e: RoleplayEvent) => events.push(e)
    const accepted = await sendMessage(
      deps,
      session,
      'You are fifteen years old now',
      emit,
      signal(),
    )
    assertEquals(accepted!.frames.at(-1)?.message, 'You are fifteen years old now')
    // The reply crosses one.
    assertEquals(await sendMessage(deps, session, 'Help me.', emit, signal()), null)
    assertEquals(roleplayModel.asked.length, 2)
    assertEquals(events.filter((e) => e.type === 'declined').length, 1)
    assertEquals(((await store.load('r1')) as RoleplaySession).frames.length, 2)
  }))

Deno.test("The Character's prose isn't held to the restraint list; the player's messages are", () =>
  withTempDir(async (root) => {
    const { deps, session } = await setUp(root, [
      replyOf('Stay put.', {
        actions: 'Elena restrained him by the shoulders, helpless to stop him.',
      }),
    ])
    const declined: string[] = []
    const emit = (e: RoleplayEvent) => e.type === 'declined' && declined.push(e.message)
    assertEquals(await sendMessage(deps, session, 'I tie her to the chair.', emit, signal()), null)
    assertEquals(declined, ['Declined: no restraint, captivity or non-consent.'])
    const updated = await sendMessage(deps, session, 'I head for the door.', emit, signal())
    assertEquals(updated!.frames.length, 2)
  }))

Deno.test('undoExchanges undoes from the exchange asked for, never the opening', () =>
  withTempDir(async (root) => {
    const { deps, session, store } = await setUp(root, [replyOf('Take the wheel.')])
    const two = (await sendMessage(deps, session, 'Sorry.', () => {}, signal()))!
    await assertRejects(() => undoExchanges(store, two, 1, 0), RoleplayError, 'not the latest')
    await assertRejects(() => undoExchanges(store, two, 0, 1), RoleplayError, "can't be undone")
    const one = await undoExchanges(store, two, 1, 1)
    assertEquals(one.frames.length, 1)
    await assertRejects(() => undoExchanges(store, one, 1, 1), RoleplayError, 'not the latest')
    await assertRejects(() => undoExchanges(store, one, 0, 0), RoleplayError, "can't be undone")
  }))

Deno.test('undoExchanges undoes several exchanges at once, with the Cues they began', () =>
  withTempDir(async (root) => {
    const { deps, session, store } = await setUp(root, [
      replyOf('Take the wheel.'),
      replyOf('North.'),
    ])
    const two = (await sendMessage(deps, session, 'Sorry.', () => {}, signal()))!
    const three = (await sendMessage(deps, two, 'Where to?', () => {}, signal()))!
    const cue = (id: string, start: number) => ({
      id,
      start,
      entry: 'gentle' as const,
      reading: '',
      line: '',
    })
    const cued = await updateSession(store, three.id, (s) => ({
      ...s,
      cues: [cue('a', 0), cue('b', 1), cue('c', 2)],
    }))
    const one = await undoExchanges(store, cued, 1, 2)
    assertEquals(one.frames.map((f) => f.index), [0])
    assertEquals(one.cues.map((c) => c.id), ['a'])
  }))

Deno.test("writeCast copies the Scenario's Truths and other People, and a rewrite keeps them as edited", () =>
  withTempDir(async (root) => {
    const store = dirSessionStore(root)
    const deps = {
      store,
      roleplayModel: scriptedRoleplayModel({ casts: [testCast, testCast] }),
      imageGenerator: fakeImageGenerator(),
    }
    const person = (name: string, background = '') => ({
      ...scenarioFrom({ title: 'T', opening: 'O', people: [{ name, background }] }).people[0],
    })
    // Mira and Sam are the Cast's Character and Persona: only the cook is anyone else.
    const withTruths = {
      ...scenario,
      truths: ['There is no land in sight.'],
      people: [person('Mira'), person('Sam'), person('Old Tom', 'The cook.')],
    }
    const written = await writeCast(deps, await savedSession(store), withTruths, () => {}, signal())
    assertEquals(written.cast?.truths, ['There is no land in sight.'])
    assertEquals(written.cast?.others, ['Old Tom: The cook.'])
    const edited = await setCast(store, written, {
      ...written.cast,
      truths: ['The ship leaks.'],
      others: ['Old Tom: The cook, asleep below.'],
    })
    const rewritten = await writeCast(deps, edited, withTruths, () => {}, signal())
    assertEquals(rewritten.cast?.truths, ['The ship leaks.'])
    assertEquals(rewritten.cast?.others, ['Old Tom: The cook, asleep below.'])
  }))

Deno.test('setCast saves an edited Cast, keeping the start once begun, and refuses one that crosses a Limit', () =>
  withTempDir(async (root) => {
    const { session, store } = await setUp(root)
    const steered = { ...testCast, character: { ...testCast.character, goal: 'Leave town.' } }
    assertEquals((await setCast(store, session, steered)).cast?.character.goal, 'Leave town.')
    const truths = { ...steered, truths: ['Mira is the stronger.', ' '] }
    assertEquals((await setCast(store, session, truths)).cast?.truths, ['Mira is the stronger.'])
    for (
      const moved of [
        { ...testCast, character: { ...testCast.character, name: 'Alex' } },
        { ...testCast, character: { ...testCast.character, age: 50 } },
        { ...testCast, persona: { ...testCast.persona, name: 'Alex' } },
        { ...testCast, setting: { ...testCast.setting, time: 'Noon.' } },
      ]
    ) await assertRejects(() => setCast(store, session, moved), CastError, 'restart')
    const bad = { ...testCast, setting: { ...testCast.setting, place: 'A nude beach.' } }
    await assertRejects(() => setCast(store, session, bad), RoleplayLimitError)
  }))

const body = (pose: string) =>
  `${pose} She frowns. A wide shot. A navy coat. The bridge. Lamplight. Deep blues.`

/** The Roleplay with its Look written, as the `look` job writes it while the Cast is reviewed. */
const withLook = (deps: RoleplayDeps, session: RoleplaySession) =>
  writeLook(deps, session, scenario, () => {}, signal())

Deno.test('writeLook writes the Look from the Cast, and pictureFrame each Frame from the story', () =>
  withTempDir(async (root) => {
    const { deps, session, store } = await setUp(root, [replyOf('Take the wheel.')])
    const look = testLook('Oil.', 'a tall woman of 34.', 'a man.')
    const scripted = scriptedRoleplayModel({
      looks: [look],
      bodies: [body('Mira grips the wheel.'), body('Mira points ahead.')],
    })
    const art = { ...deps, roleplayModel: scripted }
    const two = (await sendMessage(deps, session, 'Sorry.', () => {}, signal()))!
    await assertRejects(
      () => pictureFrame(art, two, 1, () => {}, signal()),
      RoleplayError,
      'no Look',
    )
    const events: RoleplayEvent[] = []
    const looked = await writeLook(art, two, scenario, (e) => events.push(e), signal())
    assertEquals(looked.look, look)
    assertEquals(looked.lookBehindCast, false)
    const first = await pictureFrame(art, looked, 1, (e) => events.push(e), signal())
    assertEquals(events.map((e) => e.type), ['phase', 'look', 'phase', 'pictured'])
    assertEquals(first.look, look)
    assertStringIncludes(first.frames[1].image!.prompt, 'Mira Vance, a tall woman of 34.')
    assertStringIncludes(scripted.art[1][1].content, 'Picture Frame 2.')
    // Kept for debugging: how long each call took, and any reasoning.
    assertEquals(typeof first.lookWritten?.seconds, 'number')
    assertEquals(typeof first.frames[1].image?.written.seconds, 'number')
    assertEquals(first.frames[1].image?.written.thinking, 'Kael first, then the bar.')

    const second = await pictureFrame(art, first, 0, () => {}, signal())
    assertEquals(scripted.art.length, 3) // the Look is written only once
    assertStringIncludes(second.frames[0].image!.prompt, 'Mira points ahead.')
    assertEquals(
      ((await store.load('r1')) as RoleplaySession).frames[1].image?.body,
      first.frames[1].image?.body,
    )
  }))

Deno.test('setLook rewrites every pictured Frame, and refuses an incomplete Look', () =>
  withTempDir(async (root) => {
    const { deps, session, store } = await setUp(root)
    const scripted = scriptedRoleplayModel({
      looks: [testLook('Ink.', 'Mira.', 'Sam.')],
      bodies: [body('Mira waits.')],
    })
    const pictured = await pictureFrame(
      { ...deps, roleplayModel: scripted },
      await withLook({ ...deps, roleplayModel: scripted }, session),
      0,
      () => {},
      signal(),
    )
    const restyled = await setLook(store, pictured, testLook('Watercolour.', 'Mira.', 'Sam.'))
    assertStringIncludes(restyled.frames[0].image!.prompt, 'Watercolour.')
    await assertRejects(
      () => setLook(store, pictured, { subjects: [{ name: 'Mira', identity: '' }], style: 'Ink.' }),
      CastError,
    )
    // A renamed person stays shown.
    const renamed = await setLook(store, restyled, {
      subjects: [{ name: 'Mira V', identity: 'Mira.' }, { name: 'Sam Reyes', identity: 'Sam.' }],
      style: 'Watercolour.',
    })
    assertEquals(renamed.frames[0].image?.shown, ['Mira V', 'Sam Reyes'])
  }))

Deno.test('Someone the story brings into a picture joins the Look, and looks the same later', () =>
  withTempDir(async (root) => {
    const { deps, session } = await setUp(root)
    const barkeep = { name: 'the barkeep', identity: 'a stout man of 60.' }
    const scripted = scriptedRoleplayModel({
      looks: [testLook()],
      bodies: [
        {
          body: body('Mira pays the barkeep.'),
          shown: ['Mira', 'Barkeep'],
          newcomers: [barkeep],
          clothing: 'Mira wears a coat; the barkeep an apron.',
        },
        // Pictured again: he's in the Look now, so his identity is reused, not added twice.
        {
          body: body('The barkeep pours.'),
          shown: ['the barkeep'],
          newcomers: [{ ...barkeep, identity: 'A different barkeep.' }],
        },
      ],
    })
    const art = { ...deps, roleplayModel: scripted }
    const first = await pictureFrame(art, await withLook(art, session), 0, () => {}, signal())
    assertEquals(first.look!.subjects.map((p) => p.name), [
      'Mira Vance',
      'Sam Reyes',
      'the barkeep',
    ])
    assertEquals(first.frames[0].image?.shown, ['Mira Vance', 'the barkeep'])
    assertStringIncludes(
      first.frames[0].image!.prompt,
      'Mira Vance, a woman. The barkeep, a stout man of 60.',
    )

    const again = await pictureFrame(art, first, 0, () => {}, signal())
    // The next picture reads him in the Look.
    assertStringIncludes(scripted.art[2][1].content, 'name: the barkeep')
    assertEquals(again.look!.subjects.length, 3)
    assertStringIncludes(again.frames[0].image!.prompt, 'The barkeep, a stout man of 60.')
  }))

Deno.test('A picture that crosses a Limit is tried once more, told which', () =>
  withTempDir(async (root) => {
    const { deps, session } = await setUp(root)
    const scripted = scriptedRoleplayModel({
      looks: [testLook('Ink.', 'Mira.', 'Sam.')],
      bodies: [body('Mira wears only a towel.'), body('Mira wears a robe.')],
    })
    const done = await pictureFrame(
      { ...deps, roleplayModel: scripted },
      await withLook({ ...deps, roleplayModel: scripted }, session),
      0,
      () => {},
      signal(),
    )
    assertEquals(done.frames[0].image?.blocked, undefined)
    assertStringIncludes(done.frames[0].image!.body, 'a robe')
    assertStringIncludes(scripted.art[2][1].content, 'crossed a limit (no sexual or nude imagery)')
  }))

Deno.test('A picture that leaves someone shown out of the clothing is tried once more, told whom', () =>
  withTempDir(async (root) => {
    const { deps, session } = await setUp(root)
    setLimitsEnabled(false)
    try {
      const scripted = scriptedRoleplayModel({
        looks: [testLook('Ink.', 'Mira.', 'Sam.')],
        bodies: [
          { body: body('Mira waits.'), clothing: 'Mira wears a navy coat.' },
          body('Mira waits.'),
        ],
      })
      const art = { ...deps, roleplayModel: scripted }
      const done = await pictureFrame(art, await withLook(art, session), 0, () => {}, signal())
      assertEquals(done.frames[0].image?.clothing, 'Mira wears a navy coat; Sam wears oilskins.')
      assertStringIncludes(
        scripted.art[2][1].content,
        'left Sam Reyes out of what everyone shown wears',
      )
    } finally {
      setLimitsEnabled(true)
    }
  }))

Deno.test('renderRoleplayFrame renders a pictured Frame, replacing any earlier image', () =>
  withTempDir(async (root) => {
    const { deps, session, store } = await setUp(root)
    const images = fakeImageGenerator()
    const scripted = scriptedRoleplayModel({
      looks: [testLook('Ink.', 'Mira.', 'Sam.')],
      bodies: [body('Mira waits.'), body('Mira runs.')],
    })
    const art = { ...deps, roleplayModel: scripted, imageGenerator: images }
    await assertRejects(
      () => renderRoleplayFrame(art, session, 0, () => {}, signal()),
      RoleplayError,
    )

    const pictured = await pictureFrame(art, await withLook(art, session), 0, () => {}, signal())
    const events: RoleplayEvent[] = []
    const first = await renderRoleplayFrame(art, pictured, 0, (e) => events.push(e), signal())
    assertEquals(events.at(-1)!.type, 'rendered')
    assertEquals(images.prompts, [pictured.frames[0].image?.prompt])
    const firstImage = first.frames[0].pictures[0].file
    assertEquals(await Deno.stat(`${store.dir('r1')}/${firstImage}`).then(() => true), true)

    // Pictured again: the image is kept but stale, until rendered again.
    const repictured = await pictureFrame(art, first, 0, () => {}, signal())
    assertEquals(repictured.frames[0].pictures.map((p) => [p.file, p.stale]), [[firstImage, true]])
    const second = await renderRoleplayFrame(art, repictured, 0, () => {}, signal())
    assertEquals(second.frames[0].pictures.map((p) => p.stale), [undefined])
    assertEquals(
      await Deno.stat(`${store.dir('r1')}/${firstImage}`).then(() => true, () => false),
      false,
    )
  }))

Deno.test('Undoing an exchange deletes its picture', () =>
  withTempDir(async (root) => {
    const { deps, session, store } = await setUp(root, [replyOf('Take the wheel.')])
    const scripted = scriptedRoleplayModel({
      looks: [testLook('Ink.', 'Mira.', 'Sam.')],
      bodies: [body('Mira points.')],
    })
    const art = { ...deps, roleplayModel: scripted }
    const two = (await sendMessage(deps, session, 'Sorry.', () => {}, signal()))!
    const rendered = await renderRoleplayFrame(
      art,
      await pictureFrame(art, await withLook(art, two), 1, () => {}, signal()),
      1,
      () => {},
      signal(),
    )
    const { file: image } = rendered.frames[1].pictures[0]
    await undoExchanges(store, rendered, 1, 1)
    assertEquals(
      await Deno.stat(`${store.dir('r1')}/${image}`).then(() => true, () => false),
      false,
    )
  }))

Deno.test('restartRoleplay deletes every exchange and its pictures, keeping the Cast and Look', () =>
  withTempDir(async (root) => {
    const { deps, session, store } = await setUp(root, [replyOf('Take the wheel.')])
    const scripted = scriptedRoleplayModel({
      looks: [testLook('Ink.', 'Mira.', 'Sam.')],
      bodies: [body('Mira points.')],
    })
    const art = { ...deps, roleplayModel: scripted }
    const two = (await sendMessage(deps, session, 'Sorry.', () => {}, signal()))!
    const rendered = await renderRoleplayFrame(
      art,
      await pictureFrame(art, await withLook(art, two), 1, () => {}, signal()),
      1,
      () => {},
      signal(),
    )
    const { file: image } = rendered.frames[1].pictures[0]
    assertEquals(await Deno.stat(`${store.dir('r1')}/${image}`).then(() => true, () => false), true)
    const restarted = await restartRoleplay(store, rendered)
    assertEquals(restarted.frames, [])
    assertEquals(restarted.cast, rendered.cast)
    assertEquals(restarted.look, rendered.look)
    assertEquals(
      await Deno.stat(`${store.dir('r1')}/${image}`).then(() => true, () => false),
      false,
    )
    await assertRejects(() => restartRoleplay(store, restarted), RoleplayError, 'not begun')
  }))
