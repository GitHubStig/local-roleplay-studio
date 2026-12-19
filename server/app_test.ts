import { assertEquals, assertMatch, assertStringIncludes } from '@std/assert'
import type { ComfyUses } from '../shared/comfyui.ts'
import type { Backend } from '../shared/backends.ts'
import { SESSION_TITLE_LENGTH } from '../shared/session.ts'
import { DEFAULT_SETTINGS } from './settings.ts'
import { join } from '@std/path'
import { dirScenarioFolder } from './scenario.ts'
import {
  fakeImageGenerator,
  reply,
  scenarioText,
  scriptedTextModel,
  testScenario,
  withTempDir,
} from './testing.ts'
import {
  comfyStatusIn,
  eventOf,
  expansionIn,
  getOptions,
  getSession,
  getSettings,
  healthIn,
  listJobs,
  listScenarios,
  listSessions,
  madeFrame,
  readEvents,
  refusalIn,
  scenarioIn,
  sessionFrom,
  settingsIn,
  setup,
  suggestedIn,
  textModelsIn,
} from './appTesting.ts'

Deno.test('GET /api/health reports ok', async () => {
  const res = await setup().call('GET', '/api/health')
  assertEquals(await healthIn(res), { ok: true })
})

Deno.test('unknown routes return 404', async () => {
  assertEquals((await setup().call('GET', '/api/nope')).status, 404)
  assertEquals((await setup().call('DELETE', '/api/settings')).status, 404)
})

Deno.test('GET /api/settings returns stored settings', async () => {
  const res = await setup({ settings: DEFAULT_SETTINGS }).call('GET', '/api/settings')
  assertEquals(await settingsIn(res), { ...DEFAULT_SETTINGS, apiKeysSet: [] })
})

/** Settings with OpenRouter listed, as the Text Model's Backend. */
const withOpenRouter = {
  ...DEFAULT_SETTINGS,
  backends: [
    ...DEFAULT_SETTINGS.backends,
    { id: 'openrouter', kind: 'openai', address: 'https://openrouter.ai/api/v1' },
  ],
  runOn: { ...DEFAULT_SETTINGS.runOn, text: 'openrouter' },
}

Deno.test("A Backend's API key is saved apart from Settings, and never sent back", async () => {
  const { settings, call } = setup()
  const next = { ...withOpenRouter, apiKeys: { openrouter: ' sk-secret ', nowhere: 'sk-lost' } }
  const saved = await settingsIn(await call('PUT', '/api/settings', next))
  // Only for a Backend that's listed.
  assertEquals(settings.apiKeys, { openrouter: 'sk-secret' })
  assertEquals('apiKeys' in settings.current, false)
  assertEquals(saved.apiKeysSet, ['openrouter'])
  assertEquals(JSON.stringify(saved).includes('sk-secret'), false)
  assertEquals(
    JSON.stringify(await getSettings(call)).includes('sk-secret'),
    false,
  )

  // Left out, the key is kept; '' removes it.
  await call('PUT', '/api/settings', withOpenRouter)
  assertEquals(settings.apiKeys.openrouter, 'sk-secret')
  await call('PUT', '/api/settings', { ...withOpenRouter, apiKeys: { openrouter: '' } })
  assertEquals(settings.apiKeys.openrouter, '')
})

Deno.test('An OpenAI-compatible server needs an address', async () => {
  const res = await setup().call('PUT', '/api/settings', {
    ...withOpenRouter,
    backends: [...DEFAULT_SETTINGS.backends, { id: 'lm', kind: 'openai', address: '' }],
    runOn: DEFAULT_SETTINGS.runOn,
  })
  assertEquals(res.status, 400)
})

Deno.test('Each kind of work is sent to a listed Backend that can do it', async () => {
  const { call } = setup()
  const issues = async (runOn: object) =>
    (await refusalIn(
      await call('PUT', '/api/settings', {
        ...DEFAULT_SETTINGS,
        runOn: { ...DEFAULT_SETTINGS.runOn, ...runOn },
      }),
    )).issues
  assertEquals(await issues({ images: 'pc' }), ['runOn.images must be a Backend that can do it'])
  assertEquals(await issues({ text: 'here' }), ['runOn.text must be a Backend that can do it'])
  assertEquals(await issues({ voices: 'ollama' }), [
    'runOn.voices must be a Backend that can do it',
  ])
})

Deno.test('POST /api/settings/text-models lists a Backend not saved yet', async () => {
  const asked: [Backend, string | undefined][] = []
  const { call } = setup({
    listTextModels: (backend, apiKey) => {
      asked.push([backend, apiKey])
      return Promise.reject(new Error('401 Unauthorized'))
    },
  })
  const body = await textModelsIn(
    await call('POST', '/api/settings/text-models', {
      id: 'lm',
      kind: 'openai',
      address: ' http://localhost:1234/v1 ',
      apiKey: 'sk-new',
    }),
  )
  assertEquals(asked, [[
    { id: 'lm', kind: 'openai', address: 'http://localhost:1234/v1' },
    'sk-new',
  ]])
  assertEquals(body.textModels, [])
  assertEquals(body.textModelsError, 'Could not reach OpenAI-compatible server: 401 Unauthorized')
  const bad = await call('POST', '/api/settings/text-models', { kind: 'comfyui', address: '' })
  assertEquals(bad.status, 400)
})

Deno.test("POST /api/settings/text-models says a Backend's version, and lists one that won't", async () => {
  const { call } = setup({
    textBackendVersion: (backend) =>
      backend.address ? Promise.reject(new Error('404')) : Promise.resolve('0.40.23'),
  })
  const said = await textModelsIn(
    await call('POST', '/api/settings/text-models', { kind: 'ollama', address: '' }),
  )
  assertEquals([said.version, said.textModels.length], ['0.40.23', 2])
  const silent = await textModelsIn(
    await call('POST', '/api/settings/text-models', {
      kind: 'openai',
      address: 'http://localhost:1234/v1',
    }),
  )
  assertEquals([silent.version, silent.textModels.length, silent.textModelsError], [
    undefined,
    2,
    undefined,
  ])
})

Deno.test("A POST that isn't JSON is refused, as another site could send it", async () => {
  let listed = false
  const { handler } = setup({
    listTextModels: () => {
      listed = true
      return Promise.resolve([])
    },
  })
  const res = await handler(
    new Request('http://localhost/api/settings/text-models', {
      method: 'POST',
      // What a page on another site can send without a preflight.
      body: JSON.stringify({ kind: 'openai', address: 'http://elsewhere/v1' }),
    }),
  )
  assertEquals([res.status, (await refusalIn(res)).error, listed], [415, 'Send JSON', false])
})

Deno.test('PUT /api/settings saves valid settings', async () => {
  const { settings, call } = setup()
  const next = { ...DEFAULT_SETTINGS, textModel: 'llama3:latest', steps: 12, quantize: 8 as const }
  assertEquals((await call('PUT', '/api/settings', next)).status, 200)
  assertEquals(settings.current, next)
})

Deno.test('PUT /api/settings rejects invalid settings without saving', async () => {
  const { settings, call } = setup({ settings: DEFAULT_SETTINGS })
  const res = await call('PUT', '/api/settings', { ...DEFAULT_SETTINGS, imageModel: 'x', steps: 0 })
  assertEquals(res.status, 400)
  assertEquals((await refusalIn(res)).issues!.length, 2)
  assertEquals(settings.current, DEFAULT_SETTINGS)
})

Deno.test('PUT /api/settings rejects a non-JSON body', async () => {
  assertEquals((await setup().call('PUT', '/api/settings', 'not json')).status, 400)
})

Deno.test('GET /api/settings/options lists Text and Image Models', async () => {
  const body = await getOptions(setup().call)
  assertEquals(body.textModels, ['llama3:latest', 'qwen3.8:27b-mlx'])
  assertEquals(body.thinkingModels, ['qwen3.8:27b-mlx'])
  assertEquals(body.imageModels.mflux[0].id, 'flux2-klein-4b')
  // Where each model's renders go now: here on mflux, with no ComfyUI listed.
  assertEquals(body.imageModelsOn?.['qwen-image-2.1'], 'mflux')
  // And each edit model's: every one runs on mflux too.
  assertEquals(body.editModelsOn, {
    'qwen-image-2.1-edit': 'mflux',
    'qwen-image-2.1-turbo-edit': 'mflux',
    'flux3-klein-edit': 'mflux',
    'fibo-2.0-dev-edit': 'mflux',
    'fibo-2.0-edit-turbo': 'mflux',
    'ideogram-4.6-edit': 'mflux',
  })
  assertEquals(body.imageModels.comfyui.map((m: { id: string }) => m.id), [
    'qwen-image-2.1',
    'qwen-image-2.1-turbo',
    'flux2-klein-4b',
    'flux3-klein',
    'ming-image',
    'ming-image-0.2',
    'moss-image',
    'moss-image-turbo',
    'fibo-2.0',
    'fibo-2.0-turbo',
    'z-image-turbo',
    'anima-turbo',
    'anima-aesthetic',
    'krea-2',
    'krea-2-lora',
    'ideogram-4.6',
  ])
})

Deno.test('POST /api/settings/comfyui checks an address not saved yet', async () => {
  const asked: [
    string,
    ComfyUses,
  ][] = []
  const { call } = setup({
    comfyuiStatus: (url, uses) => {
      asked.push([url, uses])
      return Promise.resolve({
        up: true,
        version: '0.39.1',
        device: 'cuda:0 NVIDIA GeForce RTX 4070',
        missing: {},
      })
    },
  })
  const res = await call('POST', '/api/settings/comfyui', {
    address: ' http://192.0.2.20:8188 ',
    imageModel: 'qwen-image-2.1',
  })
  const status = await comfyStatusIn(res)
  assertEquals(status.up && status.device, 'cuda:0 NVIDIA GeForce RTX 4070')
  // A Mac rendering with mflux checks only the upscaler it sends there.
  await call('POST', '/api/settings/comfyui', {
    address: 'http://192.0.2.20:8188',
    upscaler: 'seedvr2-7b',
  })
  // And the video model, where clips go.
  await call('POST', '/api/settings/comfyui', {
    address: 'http://192.0.2.20:8188',
    videoModel: 'ltx-2.5',
  })
  // And the face pass's edit model, where edits go.
  await call('POST', '/api/settings/comfyui', {
    address: 'http://192.0.2.20:8188',
    faceEditModel: 'qwen-image-2.1-edit',
  })
  const none = {
    imageModel: undefined,
    upscaler: undefined,
    voices: undefined,
    videoModel: undefined,
    music: undefined,
    faceEditModel: undefined,
  }
  assertEquals(asked, [
    ['http://192.0.2.20:8188', { ...none, imageModel: 'qwen-image-2.1' }],
    ['http://192.0.2.20:8188', { ...none, upscaler: 'seedvr2-7b' }],
    ['http://192.0.2.20:8188', { ...none, videoModel: 'ltx-2.5' }],
    ['http://192.0.2.20:8188', { ...none, faceEditModel: 'qwen-image-2.1-edit' }],
  ])
})

Deno.test('Adding a ComfyUI makes pictures, Upscale, voices, clips and sheets available where mflux is not', async () => {
  const off = { available: false, reason: 'mflux runs only on Apple Silicon Macs' }
  const on = { available: true }
  const { call } = setup({
    features: {
      images: off,
      upscale: off,
      edits: off,
      voices: off,
      scenes: on,
      figures: on,
      lito: off,
      style: off,
      video: off,
      sheets: off,
    },
  })
  const before = (await getOptions(call)).features
  for (const extra of ['images', 'upscale', 'edits', 'voices', 'video', 'sheets'] as const) {
    assertEquals(before[extra].available, false)
    assertStringIncludes(before[extra].reason!, 'or add a ComfyUI in Settings')
  }
  const settings = await getSettings(call)
  const saved = await call('PUT', '/api/settings', {
    ...settings,
    backends: [...settings.backends, { id: 'pc', kind: 'comfyui', address: '' }],
    runOn: { ...settings.runOn, images: 'pc' },
    imageBackend: 'comfyui',
    imageModel: 'qwen-image-2.1',
  })
  assertEquals(saved.status, 200)
  const after = (await getOptions(call)).features
  for (const extra of ['images', 'upscale', 'edits', 'voices', 'video', 'sheets'] as const) {
    assertEquals(after[extra].available, true)
  }
  // An Image Model must be one some backend has.
  const wrong = await call('PUT', '/api/settings', { ...settings, imageModel: 'dall-e' })
  assertEquals(wrong.status, 400)
})

Deno.test('GET /api/settings/options still answers when Ollama is down', async () => {
  const { call } = setup({ listTextModels: () => Promise.reject(new Error('connection refused')) })
  const body = await getOptions(call)
  assertEquals(body.textModels, [])
  assertEquals(body.textModelsError, 'Could not reach Ollama: connection refused')
})

Deno.test('GET /api/scenarios lists summaries and load errors', async () => {
  assertEquals(await listScenarios(setup().call), {
    scenarios: [{ id: 'test', title: 'Test Shoot', description: 'A short test.', own: false }],
    errors: [{ file: 'broken.md', message: 'title must be a non-empty string' }],
  })
})

Deno.test("The player's Scenarios are saved, imported and deleted", () =>
  withTempDir(async (root) => {
    const ownScenarios = dirScenarioFolder(join(root, 'scenarios'))
    const { call } = setup({ ownScenarios, scenarios: ownScenarios })
    const ids = async () =>
      (await listScenarios(call)).scenarios.map(
        (s: { id: string; own: boolean }) => `${s.id}${s.own ? ' (own)' : ''}`,
      )
    // Saved over its file (made, the first time).
    const edited = { ...testScenario, place: 'A cellar.' }
    assertEquals((await call('PUT', '/api/scenarios/test', { scenario: edited })).status, 200)
    const first = await ownScenarios.get('test')
    assertEquals([first?.place, first?.created === first?.modified], ['A cellar.', true])
    // Saved again: made when it was first saved, changed now.
    await call('PUT', '/api/scenarios/test', { scenario: edited })
    const second = await ownScenarios.get('test')
    assertEquals(second?.created, first?.created)
    assertEquals(second!.modified! >= first!.modified!, true)
    // A new one never takes another's id: its title's, made unique.
    const copy = await scenarioIn(await call('POST', '/api/scenarios', { scenario: edited }))
    assertEquals(copy.id, 'test-shoot')
    const again = await scenarioIn(await call('POST', '/api/scenarios', { scenario: edited }))
    assertEquals(again.id, 'test-shoot-2')
    // An import keeps the dates its file gives.
    const dated = scenarioText.replace(
      'title: Test Shoot',
      'title: Test Shoot\ncreated: 2020-01-01T00:00:00Z',
    )
    const imported = await scenarioIn(
      await call('POST', '/api/scenarios', { markdown: dated, name: 'Test.md' }),
    )
    assertEquals([imported.id, imported.created], ['test-2', '2020-01-01T00:00:00.000Z'])
    // A file that wouldn't load back isn't saved, nor one outside the folder.
    const broken = await call('POST', '/api/scenarios', { markdown: '# no frontmatter' })
    assertEquals(broken.status, 400)
    assertEquals((await call('PUT', '/api/scenarios/..%2Fx', { scenario: edited })).status, 400)
    assertEquals((await call('DELETE', '/api/scenarios/test-shoot-2')).status, 204)
    assertEquals((await call('DELETE', '/api/scenarios/nope')).status, 404)
    assertEquals(await ids(), ['test-2 (own)', 'test-shoot (own)', 'test (own)'])
  }))

Deno.test('POST /api/sessions snapshots settings and resolves the seed', () =>
  withTempDir(async (root) => {
    const { call } = setup({ root, settings: { textModel: 'llama3:latest' } })
    const res = await call('POST', '/api/sessions', { scenarioId: 'test' })
    assertEquals(res.status, 201)
    const session = await sessionFrom(res)
    assertEquals(session.id, 's1')
    assertEquals(session.kind, 'chain')
    assertEquals(session.seed, 1234)
    assertEquals(session.settings.textModel, 'llama3:latest')
    assertEquals(session.frames, [])
  }))

Deno.test('A Session keeps its own copy of its Scenario, to work without the file', () =>
  withTempDir(async (root) => {
    const made = setup({ root, settings: { textModel: 'x' } })
    await made.call('POST', '/api/sessions', { scenarioId: 'test' })
    assertEquals((await made.sessions.load('s1'))?.scenario, testScenario)

    const gone = {
      list: () => Promise.resolve({ scenarios: [], errors: [] }),
      get: () => Promise.resolve(undefined),
    }
    const { call } = setup({
      root,
      settings: { textModel: 'x' },
      scenarios: gone,
      textModel: scriptedTextModel([reply('standing')]),
    })
    assertEquals((await getSession(call, 'chain')).title, 'Test Shoot')
    await madeFrame(call)
    assertEquals((await getSession(call, 'chain')).frames.length, 1)
  }))

Deno.test('POST /api/sessions uses a fixed seed when set', () =>
  withTempDir(async (root) => {
    const { call } = setup({
      root,
      settings: { textModel: 'x', seedMode: 'fixed', seed: 99 },
    })
    assertEquals(
      (await sessionFrom(await call('POST', '/api/sessions', { scenarioId: 'test' }))).seed,
      99,
    )
  }))

Deno.test('POST /api/sessions takes a seed of its own over Settings', () =>
  withTempDir(async (root) => {
    const { call } = setup({
      root,
      settings: { textModel: 'x', seedMode: 'fixed', seed: 99 },
    })
    const create = (seed: unknown) => call('POST', '/api/sessions', { scenarioId: 'test', seed })
    assertEquals((await sessionFrom(await create(7))).seed, 7)
    assertEquals((await sessionFrom(await create(0))).seed, 0)
    assertEquals((await create(-1)).status, 400)
    assertEquals((await create(1.5)).status, 400)
    assertEquals((await create('7')).status, 400)
    assertEquals((await create(2 ** 32)).status, 400)
  }))

Deno.test('POST /api/sessions refuses without a Text Model or a known Scenario', async () => {
  assertEquals((await setup().call('POST', '/api/sessions', { scenarioId: 'test' })).status, 400)
  const { call } = setup({ settings: { textModel: 'x' } })
  assertEquals((await call('POST', '/api/sessions', { scenarioId: 'nope' })).status, 404)
  assertEquals((await call('POST', '/api/sessions', {})).status, 400)
})

Deno.test('GET /api/sessions lists Sessions newest first with their activity', () =>
  withTempDir(async (root) => {
    const { call } = setup({
      root,
      settings: { textModel: 'x' },
      textModel: scriptedTextModel([reply('standing'), reply('sitting'), reply('kneeling')]),
    })
    assertEquals(await listSessions(call), [])
    await call('POST', '/api/sessions', { scenarioId: 'test' })
    await madeFrame(call)
    await call('POST', '/api/sessions', { scenarioId: 'test' })
    await madeFrame(call, undefined, 's2')
    // Timestamps have millisecond resolution; make s1's latest Frame clearly the newest.
    await new Promise((r) => setTimeout(r, 5))
    await madeFrame(call, 'Sit')

    const list = await listSessions(call)
    assertEquals(list.map((s: { id: string }) => s.id), ['s1', 's2'])
    assertEquals(list[0].title, 'Test Shoot')
    // A Session on its own carries its title too, for the screen's tab.
    assertEquals((await getSession(call, 'chain')).title, 'Test Shoot')
    assertEquals(list[0].frames, 2)
    assertMatch(list[0].thumbnail!, /^frame-1-/)
    assertEquals(list[0].activity, null)
  }))

Deno.test("PATCH /api/sessions/:id renames a Session, leaving its Scenario's title alone", () =>
  withTempDir(async (root) => {
    const { call } = setup({ root, settings: { textModel: 'x' } })
    await call('POST', '/api/sessions', { scenarioId: 'test' })
    const renamed = await sessionFrom(
      await call('PATCH', '/api/sessions/s1', { title: '  The shoot, take two ' }),
    )
    assertEquals(renamed.title, 'The shoot, take two')
    assertEquals(renamed.scenario?.title, 'Test Shoot')
    assertEquals((await getSession(call, 'chain')).title, 'The shoot, take two')
    assertEquals((await listSessions(call))[0].title, 'The shoot, take two')
  }))

Deno.test('PATCH /api/sessions/:id refuses a title that is blank, too long or not text', () =>
  withTempDir(async (root) => {
    const { call } = setup({ root, settings: { textModel: 'x' } })
    await call('POST', '/api/sessions', { scenarioId: 'test' })
    for (const title of ['', '   ', 'x'.repeat(SESSION_TITLE_LENGTH + 1), 7, null]) {
      assertEquals((await call('PATCH', '/api/sessions/s1', { title })).status, 400)
    }
    assertEquals((await getSession(call, 'chain')).title, 'Test Shoot')
    assertEquals((await call('PATCH', '/api/sessions/none', { title: 'A' })).status, 404)
  }))

Deno.test('DELETE /api/sessions/:id removes a Session and its images', () =>
  withTempDir(async (root) => {
    const { call } = setup({
      root,
      settings: { textModel: 'x' },
      textModel: scriptedTextModel([reply('standing')]),
    })
    await call('POST', '/api/sessions', { scenarioId: 'test' })
    await madeFrame(call)
    assertEquals((await call('DELETE', '/api/sessions/s1')).status, 204)
    assertEquals((await call('GET', '/api/sessions/s1')).status, 404)
    assertEquals(await Deno.stat(`${root}/s1`).then(() => true, () => false), false)
    assertEquals((await call('DELETE', '/api/sessions/s1')).status, 404)
  }))

Deno.test('GET /api/scenarios/:id returns the whole Scenario', async () => {
  const { call } = setup()
  assertEquals(await scenarioIn(await call('GET', '/api/scenarios/test')), testScenario)
  assertEquals((await call('GET', '/api/scenarios/nope')).status, 404)
})

Deno.test('POST /api/scenarios/expand expands a Scenario, as filed or as edited, or a Brief, saving nothing', () =>
  withTempDir(async (root) => {
    const textModel = scriptedTextModel([], {
      expansions: [
        {
          people: [{ name: 'Ann', truths: [] }],
          suggestions: [{ person: '', field: 'time', text: 'Dusk.' }],
        },
        { title: 'Fog', opening: 'Ann rides into fog.' },
        { player: 'Ann', suggestions: [] },
      ],
    })
    const { call, sessions } = setup({ root, settings: { textModel: 'x' }, textModel })
    const fromFile = await expansionIn(
      await call('POST', '/api/scenarios/expand', { scenarioId: 'test' }),
    )
    assertEquals(fromFile.scenario.people.map((p: { name: string }) => p.name), ['Ann'])
    assertEquals(fromFile.suggestions, [{ field: 'time', text: 'Dusk.' }])
    const fromBrief = await expansionIn(
      await call('POST', '/api/scenarios/expand', { brief: 'A knight.' }),
    )
    assertEquals([fromBrief.scenario.title, fromBrief.scenario.opening], [
      'Fog',
      'Ann rides into fog.',
    ])
    // As edited on the page: its edits stand.
    const edited = { ...testScenario, place: 'A cellar.', people: [{ id: 'p1', name: 'Ann' }] }
    const fromPage = await expansionIn(
      await call('POST', '/api/scenarios/expand', { scenario: edited }),
    )
    assertEquals([fromPage.scenario.place, fromPage.scenario.player], ['A cellar.', 'p1'])
    assertEquals((await call('POST', '/api/scenarios/expand', {})).status, 400)
    assertEquals((await call('POST', '/api/scenarios/expand', { scenarioId: 'nope' })).status, 404)
    assertEquals(await sessions.list(), [])
  }))

Deno.test('POST /api/scenarios/suggest suggests for one part of the Scenario as sent', async () => {
  const textModel = scriptedTextModel([], { suggestions: ['A winter night.'] })
  const { call } = setup({ settings: { textModel: 'x' }, textModel })
  const ask = (field: string, scenario: object = testScenario) =>
    call('POST', '/api/scenarios/suggest', { scenario, field })
  assertEquals(await suggestedIn(await ask('time')), { text: 'A winter night.' })
  assertEquals(textModel.suggestRequests, [{ scenario: testScenario, field: 'time', notes: '' }])
  assertEquals((await ask('people.nobody.goal')).status, 400)
  assertEquals((await ask('time', { ...testScenario, opening: '' })).status, 400)
})

Deno.test('POST /api/sessions keeps the Scenario as the Scenario page sends it', () =>
  withTempDir(async (root) => {
    const { call } = setup({ root, settings: { textModel: 'x' } })
    const sent = {
      ...testScenario,
      people: [{ id: 'p1', name: 'Ann', looks: 'Tall.', truths: [] }, { id: 'p2', name: 'Bo' }],
      player: 'p2',
      character: 'p1',
    }
    const res = await call('POST', '/api/sessions', {
      kind: 'roleplay',
      scenarioId: 'test',
      scenario: sent,
    })
    const session = await sessionFrom(res)
    assertEquals([session.scenarioId, session.scenario?.id], ['test', 'test'])
    assertEquals([session.scenario?.player, session.scenario?.people[0].looks], ['p2', 'Tall.'])
    const brief = { brief: 'A knight.', scenario: { ...sent, title: 'Fog' } }
    const fromBrief = await sessionFrom(await call('POST', '/api/sessions', brief))
    assertEquals([fromBrief.brief, fromBrief.scenario?.title], ['A knight.', 'Fog'])
    const incomplete = { scenarioId: 'test', scenario: { ...sent, opening: '' } }
    assertEquals((await call('POST', '/api/sessions', incomplete)).status, 400)
  }))

Deno.test('POST /api/sessions starts from a typed Brief or a Scenario, not both', () =>
  withTempDir(async (root) => {
    const { call } = setup({ root, settings: { textModel: 'x' } })
    const chain = await sessionFrom(
      await call('POST', '/api/sessions', { brief: 'A knight in fog.' }),
    )
    assertEquals([chain.kind, chain.brief, chain.scenarioId], ['chain', 'A knight in fog.', null])
    assertEquals(
      (await call('POST', '/api/sessions', { brief: 'x', scenarioId: 'test' })).status,
      400,
    )
    assertEquals((await call('POST', '/api/sessions', {})).status, 400)
    assertEquals((await call('POST', '/api/sessions', { brief: 'a child on a swing' })).status, 201)
  }))

Deno.test('Without pictures every kind starts; a Chain writes its Frames without rendering', () =>
  withTempDir(async (root) => {
    const images = fakeImageGenerator()
    const off = { available: false, reason: 'mflux runs only on Apple Silicon Macs' }
    const { call } = setup({
      root,
      settings: { textModel: 'x' },
      textModel: scriptedTextModel([reply('standing')]),
      imageGenerator: images,
      features: {
        images: off,
        upscale: off,
        edits: off,
        voices: off,
        scenes: off,
        figures: off,
        lito: off,
        style: off,
        video: off,
        sheets: off,
      },
    })
    for (const kind of ['chain', 'storyboard', 'roleplay']) {
      const res = await call('POST', '/api/sessions', { kind, brief: 'A rainy street.' })
      assertEquals(res.status, 201)
    }
    const opening = await readEvents(await call('POST', '/api/sessions/s1/frames', {}))
    const frame = eventOf(opening, 'committed').frame
    assertEquals(frame.pictures, [])
    assertStringIncludes(frame.image.prompt, 'standing')
    assertEquals(images.prompts.length, 0)
    // Rendering needs pictures: none is queued with the Frame, nor can one be asked for.
    assertEquals(await listJobs(call), [])
    const job = await call('POST', '/api/sessions/s1/jobs', { kind: 'render', frameIndex: 0 })
    assertEquals(job.status, 409)

    // Home shows the Chain's Narration in place of a picture (a Storyboard its first Beat).
    const cards = await listSessions(call)
    const chainCard = cards.find((c: { id: string }) => c.id === 's1')
    assertEquals([chainCard!.thumbnail, chainCard!.excerpt], [null, 'Pose: standing.'])
  }))

Deno.test('Turning the Limits off in Settings disables all Limits at once', () =>
  withTempDir(async (root) => {
    const { call, settings } = setup({ root, settings: { textModel: 'x' } })
    try {
      settings.current = { ...settings.current, limits: false }
      const nude = await call('POST', '/api/sessions', { brief: 'A nude figure study.' })
      assertEquals(nude.status, 201)
      const young = await call('POST', '/api/sessions', { brief: 'A fifteen-year-old runner.' })
      assertEquals(young.status, 201)
    } finally {
      settings.current = { ...settings.current, limits: true }
      await call('GET', '/api/sessions')
    }
    assertEquals(
      (await call('POST', '/api/sessions', { brief: 'A nude figure study.' })).status,
      422,
    )
  }))

Deno.test('A Session has sheets as Settings say, or as asked when it starts; a Chain never', () =>
  withTempDir(async (root) => {
    const on = { available: true }
    const features = {
      images: on,
      upscale: on,
      edits: on,
      voices: on,
      scenes: on,
      figures: on,
      lito: on,
      style: on,
      video: on,
      sheets: on,
    }
    const { call, settings } = setup({
      root,
      settings: { textModel: 'x', features: DEFAULT_SETTINGS.features },
      features,
    })
    const start = async (kind: string, sheets?: boolean) =>
      await call('POST', '/api/sessions', { kind, brief: 'A rainy street.', sheets })
    const sheetsOf = async (res: Response) => (await sessionFrom(res)).settings.sheets
    // On in Settings, as every Feature starts.
    assertEquals(await sheetsOf(await start('roleplay')), true)
    assertEquals(await sheetsOf(await start('storyboard', false)), false)
    assertEquals(await sheetsOf(await start('chain')), false)
    assertEquals((await refusalIn(await start('chain', true))).error, 'A Chain has no sheets')
    const notBoolean = await call('POST', '/api/sessions', {
      kind: 'roleplay',
      brief: 'A rainy street.',
      sheets: 'yes',
    })
    assertEquals(notBoolean.status, 400)
    // Switched off in Settings: none, unless asked for, which is refused saying why.
    settings.current = {
      ...settings.current,
      features: { ...settings.current.features, sheets: false },
    }
    assertEquals(await sheetsOf(await start('storyboard')), false)
    assertEquals(
      (await refusalIn(await start('storyboard', true))).error,
      'Reference sheets is switched off in Settings',
    )
  }))
