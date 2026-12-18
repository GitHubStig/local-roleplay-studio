import { assertEquals, assertRejects } from '@std/assert'
import { join, toFileUrl } from '@std/path'
import {
  DEFAULT_SETTINGS,
  fileSettingsStore,
  machineDefaults,
  renderSettings,
  sessionSettingsOf,
  validateSettings,
} from './settings.ts'
import { settingsFile } from './migrations/settings/index.ts'

async function withTempDir(fn: (dir: string) => Promise<void>) {
  const dir = await Deno.makeTempDir()
  try {
    await fn(dir)
  } finally {
    await Deno.remove(dir, { recursive: true })
  }
}

Deno.test('fileSettingsStore returns defaults when the file is missing', () =>
  withTempDir(async (dir) => {
    const store = fileSettingsStore(join(dir, 'settings.json'))
    assertEquals(await store.load(), DEFAULT_SETTINGS)
  }))

Deno.test('fileSettingsStore round-trips saved settings', () =>
  withTempDir(async (dir) => {
    const store = fileSettingsStore(join(dir, 'settings.json'))
    const next = { ...DEFAULT_SETTINGS, textModel: 'gemma4:31b-mlx', seedMode: 'fixed' as const }
    await store.save(next)
    assertEquals(await store.load(), next)
  }))

Deno.test('fileSettingsStore refuses a file missing a field, naming it, rather than filling it in', () =>
  withTempDir(async (dir) => {
    const path = join(dir, 'settings.json')
    const { musicTaste: _, ...missing } = DEFAULT_SETTINGS
    await Deno.writeTextFile(path, JSON.stringify(missing))
    await assertRejects(() => fileSettingsStore(path).load(), Error, 'musicTaste must be text')
  }))

Deno.test('fileSettingsStore reads a file from before versions, and saves the latest version', () =>
  withTempDir(async (dir) => {
    const path = join(dir, 'settings.json')
    const text = JSON.stringify({ ...DEFAULT_SETTINGS, textModel: 'llama3:latest' })
    await Deno.writeTextFile(path, text)
    const store = fileSettingsStore(path)
    const settings = await store.load()
    assertEquals(settings, { ...DEFAULT_SETTINGS, textModel: 'llama3:latest' })
    assertEquals(await Deno.readTextFile(path), text) // read, not rewritten
    await store.save(settings)
    const saved = JSON.parse(await Deno.readTextFile(path))
    assertEquals(Object.keys(saved)[0], 'version')
    assertEquals(saved.version, settingsFile.latest)
  }))

Deno.test('fileSettingsStore swaps an Image Model no longer in the app for the default', () =>
  withTempDir(async (dir) => {
    const path = join(dir, 'settings.json')
    await Deno.writeTextFile(
      path,
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        textModel: 'llama3:latest',
        imageModel: 'fibo-1.5',
        steps: 6,
      }),
    )
    const warn = console.warn
    console.warn = () => {}
    try {
      assertEquals(await fileSettingsStore(path).load(), {
        ...DEFAULT_SETTINGS,
        textModel: 'llama3:latest',
      })
    } finally {
      console.warn = warn
    }
  }))

/** Settings with LM Studio listed, which takes an API key. */
const withLmStudio = {
  ...DEFAULT_SETTINGS,
  backends: [
    ...DEFAULT_SETTINGS.backends,
    { id: 'lm', kind: 'openai' as const, address: 'http://localhost:1234/v1' },
  ],
  textModel: 'llama3:latest',
}

Deno.test("fileSettingsStore keeps each Backend's API key in the file but out of Settings", () =>
  withTempDir(async (dir) => {
    const path = join(dir, 'settings.json')
    const store = fileSettingsStore(path)
    await store.saveApiKey('lm', 'sk-secret')
    await store.save(withLmStudio)
    assertEquals(await store.loadApiKey('lm'), 'sk-secret') // saving Settings keeps it
    assertEquals(await store.loadApiKey('ollama'), '')
    assertEquals('apiKeys' in await store.load(), false)
    assertEquals(JSON.parse(await Deno.readTextFile(path)).apiKeys, { lm: 'sk-secret' })
    // Windows has no Unix modes: the file takes the folder's permissions there.
    if (Deno.build.os !== 'windows') assertEquals((await Deno.stat(path)).mode! & 0o777, 0o600)
    await store.saveApiKey('lm', '')
    assertEquals(await store.loadApiKey('lm'), '')
    assertEquals((await store.load()).textModel, 'llama3:latest')
    // A Backend taken off the list takes its key with it.
    await store.saveApiKey('lm', 'sk-secret')
    await store.save(DEFAULT_SETTINGS)
    assertEquals(await store.loadApiKey('lm'), '')
  }))

Deno.test('fileSettingsStore keeps both Settings and an API key saved at the same time', () =>
  withTempDir(async (dir) => {
    const store = fileSettingsStore(join(dir, 'settings.json'))
    await Promise.all([store.save(withLmStudio), store.saveApiKey('lm', 'sk-secret')])
    assertEquals(await store.load(), withLmStudio)
    assertEquals(await store.loadApiKey('lm'), 'sk-secret')
  }))

Deno.test('fileSettingsStore refuses a corrupt file, and a newer one, rather than overwrite it', () =>
  withTempDir(async (dir) => {
    const path = join(dir, 'settings.json')
    await Deno.writeTextFile(path, '{ nope')
    const store = fileSettingsStore(path)
    await assertRejects(() => store.load(), Error, "isn't valid JSON")
    await assertRejects(() => store.save(DEFAULT_SETTINGS), Error, "isn't valid JSON")
    assertEquals(await Deno.readTextFile(path), '{ nope')
    await Deno.writeTextFile(path, JSON.stringify({ version: settingsFile.latest + 1 }))
    await assertRejects(() => store.load(), Error, 'from a newer app')
  }))

Deno.test('fileSettingsStore saves to a file URL whose path has spaces', () =>
  withTempDir(async (dir) => {
    const url = toFileUrl(join(dir, 'my settings ü.json'))
    const store = fileSettingsStore(url)
    await store.save({ ...DEFAULT_SETTINGS, textModel: 'llama3:latest' })
    assertEquals((await store.load()).textModel, 'llama3:latest')
  }))

Deno.test('A Session keeps only its models, and renders with them and the rest as now', () => {
  const started = {
    ...DEFAULT_SETTINGS,
    textModel: 'gemma4',
    imageModel: 'flux2-klein-4b',
    steps: 4,
    musicTaste: 'Orchestral.',
  }
  const session = sessionSettingsOf(started, true)
  assertEquals(session, {
    textModel: 'gemma4',
    thinking: false,
    imageModel: 'flux2-klein-4b',
    steps: 4,
    musicTaste: 'Orchestral.',
    sheets: true,
    autoFaces: false,
  })
  const now = {
    ...DEFAULT_SETTINGS,
    imageModel: 'krea-2',
    steps: 8,
    size: 'landscape',
    stepCache: null,
    quantize: 8 as const,
  }
  assertEquals(renderSettings(session, now), { ...now, imageModel: 'flux2-klein-4b', steps: 4 })
})

Deno.test('validateSettings needs every field, keeps what it may be, refuses the rest', () => {
  // Each field: a value it may take, and one it may not.
  const fields: [keyof typeof DEFAULT_SETTINGS, unknown, unknown][] = [
    ['thinking', true, 'yes'],
    ['upscaler', 'seedvr2-3b', 'esrgan'],
    ['limits', false, 'no'],
    ['stepCache', null, 0.9],
    ['editQuantize', null, 6],
    ['float16', 'on', true],
    ['previews', false, 'yes'],
    ['sessionsFolder', '/Users/me/Sessions', 'Sessions'],
    ['music', true, 'yes'],
    ['musicTaste', 'Orchestral.', 3],
    ['machineNames', { here: 'The Mac', '192.0.2.85': 'The PC' }, { here: 3 }],
    ['features', { ...DEFAULT_SETTINGS.features, video: false }, { images: true }],
  ]
  for (const [field, valid, invalid] of fields) {
    const { [field]: _, ...missing } = DEFAULT_SETTINGS
    assertEquals(validateSettings(missing).ok, false, `${field} when missing`)
    const kept = validateSettings({ ...DEFAULT_SETTINGS, [field]: valid })
    assertEquals(kept.ok && kept.settings[field], valid, `${field} = ${JSON.stringify(valid)}`)
    assertEquals(
      validateSettings({ ...DEFAULT_SETTINGS, [field]: invalid }).ok,
      false,
      `${field} = ${JSON.stringify(invalid)}`,
    )
  }
})

Deno.test('validateSettings trims Machine names, and drops one cleared', () => {
  const result = validateSettings({
    ...DEFAULT_SETTINGS,
    machineNames: { here: ' The Mac ', '192.0.2.85': '  ' },
  })
  assertEquals(result.ok && result.settings.machineNames, { here: 'The Mac' })
})

Deno.test('validateSettings keeps only the fields Settings have', () => {
  const result = validateSettings({ ...DEFAULT_SETTINGS, fast: true })
  assertEquals(result.ok && 'fast' in result.settings, false)
})

Deno.test('validateSettings checks the Backends, and always lists this machine', () => {
  const ollama = DEFAULT_SETTINGS.backends[1]
  /** What's wrong with these Backends listed after Ollama, which Settings send text to. */
  const issues = (backends: unknown) => {
    const listed = Array.isArray(backends) ? [ollama, ...backends] : backends
    const result = validateSettings({ ...DEFAULT_SETTINGS, backends: listed })
    return result.ok ? [] : result.issues
  }
  // This machine's own, when left out, comes first.
  const filled = validateSettings({ ...DEFAULT_SETTINGS, backends: [ollama] })
  assertEquals(filled.ok && filled.settings.backends, DEFAULT_SETTINGS.backends)
  assertEquals(issues([ollama]), ['Each Backend needs an id of its own'])
  assertEquals(issues([{ id: 'x', kind: 'a1111', address: '' }]), [
    "Backend x's kind must be one of: here, comfyui, ollama, openai",
  ])
  assertEquals(issues([{ id: 'pc', kind: 'here', address: '' }]), [
    'Only this machine\'s own Backend is "here"',
  ])
  assertEquals(issues([{ id: 'pc', kind: 'comfyui', address: 'http://pc:8188' }]), [])
  assertEquals(issues([{ id: 'pc', kind: 'comfyui', address: 'not an address' }]), [
    "Backend pc's address must be like http://127.0.0.1:8188",
  ])
  assertEquals(issues('ollama')[0], 'backends must be a list')
})

Deno.test('Where mflux and the voice service cannot run, Settings default to a ComfyUI here', () => {
  const pc = machineDefaults({ mflux: false, voiceService: false, installed: false })
  assertEquals(pc.backends.map((b) => [b.kind, b.address]), [
    ['here', ''],
    ['ollama', ''],
    ['comfyui', ''],
  ])
  assertEquals(pc.runOn, {
    text: 'ollama',
    images: 'comfyui',
    upscale: 'comfyui',
    edits: 'comfyui',
    voices: 'comfyui',
  })
  assertEquals([pc.editModel, pc.imageModel], ['qwen-image-2.1-edit', 'qwen-image-2.1'])
  assertEquals(validateSettings(pc).ok, true)
  assertEquals(
    machineDefaults({ mflux: true, voiceService: true, installed: false }),
    { ...DEFAULT_SETTINGS, faceEditModel: 'qwen-image-2.1-turbo-edit' },
  )
  assertEquals(pc.faceEditModel, 'qwen-image-2.1-edit')
})

Deno.test('An installed app lists no ComfyUI, which may not be there', () => {
  const installed = machineDefaults({ mflux: false, voiceService: false, installed: true })
  assertEquals(installed, DEFAULT_SETTINGS)
  assertEquals(validateSettings(installed).ok, true)
})

Deno.test('Clips may name a ComfyUI to go to, one on the Machines tab', () => {
  const comfy = { id: 'pc', kind: 'comfyui' as const, address: 'http://192.0.2.20:8188' }
  const backends = [...DEFAULT_SETTINGS.backends, comfy]
  const ok = validateSettings({ ...DEFAULT_SETTINGS, backends, videoOn: 'pc' })
  assertEquals(ok.ok && ok.settings.videoOn, 'pc')
  const none = validateSettings({ ...DEFAULT_SETTINGS, backends })
  assertEquals(none.ok && 'videoOn' in none.settings, false)
  for (const videoOn of ['gone', 'ollama']) {
    const bad = validateSettings({ ...DEFAULT_SETTINGS, backends, videoOn })
    assertEquals(bad.ok ? [] : bad.issues, ['videoOn must be a ComfyUI on the Machines tab'])
  }
})

Deno.test('Music may name this machine or a ComfyUI to go to, one on the Machines tab', () => {
  const comfy = { id: 'pc', kind: 'comfyui' as const, address: 'http://192.0.2.20:8188' }
  const backends = [...DEFAULT_SETTINGS.backends, comfy]
  const ok = validateSettings({ ...DEFAULT_SETTINGS, backends, musicOn: 'pc' })
  assertEquals(ok.ok && ok.settings.musicOn, 'pc')
  const mac = validateSettings({ ...DEFAULT_SETTINGS, backends, musicOn: 'here' })
  assertEquals(mac.ok && mac.settings.musicOn, 'here')
  const none = validateSettings({ ...DEFAULT_SETTINGS, backends })
  assertEquals(none.ok && 'musicOn' in none.settings, false)
  for (const musicOn of ['gone', 'ollama']) {
    const bad = validateSettings({ ...DEFAULT_SETTINGS, backends, musicOn })
    assertEquals(bad.ok ? [] : bad.issues, [
      'musicOn must be this machine or a ComfyUI on the Machines tab',
    ])
  }
})

Deno.test('Each video model may have a clip size, Small or Large; one not given makes its own', () => {
  const ok = validateSettings({ ...DEFAULT_SETTINGS, videoSizes: { 'wan-2.2': 'large' } })
  assertEquals(ok.ok && ok.settings.videoSizes, { 'wan-2.2': 'large' })
  const none = validateSettings({ ...DEFAULT_SETTINGS })
  assertEquals(none.ok && 'videoSizes' in none.settings, false)
  for (const videoSizes of [{ 'wan-9': 'large' }, { 'wan-2.2': 'medium' }, 'large']) {
    const bad = validateSettings({ ...DEFAULT_SETTINGS, videoSizes })
    assertEquals(bad.ok ? [] : bad.issues, ['videoSizes must map video models to small or large'])
  }
})

Deno.test('The face pass takes only an edit model that repaints faces from a sheet', () => {
  for (
    const faceEditModel of ['qwen-image-2.1-edit', 'qwen-image-2.1-turbo-edit', 'ideogram-4.6-edit']
  ) {
    assertEquals(validateSettings({ ...DEFAULT_SETTINGS, faceEditModel }).ok, true)
  }
  const bad = validateSettings({ ...DEFAULT_SETTINGS, faceEditModel: 'flux3-klein-edit' })
  assertEquals(bad.ok ? [] : bad.issues, [
    'faceEditModel must be one of: qwen-image-2.1-edit, qwen-image-2.1-turbo-edit, ideogram-4.6-edit',
  ])
})
