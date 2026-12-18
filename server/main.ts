import { fromFileUrl } from '@std/path'
import { createHandler } from './app.ts'
import { backendAddress } from './backends.ts'
import { type Backend, BACKEND_NAMES, BACKEND_WORK } from '../shared/backends.ts'
import { placeholderImageGenerator } from './images/imageGenerator.ts'
import { mfluxImageGenerator } from './images/mflux/mflux.ts'
import {
  backendOf,
  editJob,
  type HeavyJob,
  machineOf,
  sameMachine,
  textBackendFor,
} from './machine.ts'
import { RenderQueue } from './renderQueue.ts'
import { fileQueueStore } from './queueStore.ts'
import { comfyuiImageGenerator } from './images/comfyui/comfyui.ts'
import { comfyuiStatus } from './comfyui/status.ts'
import { imageBackends } from './images/backend.ts'
import { dirScenarioFolder, seedScenarios } from './scenario.ts'
import { dirSessionStore } from './session.ts'
import { fileSettingsStore, machineDefaults } from './settings.ts'
import type { Settings } from '../shared/settings.ts'
import { chatTextModel } from './textModel.ts'
import { chatRoleplayModel } from './roleplay/model.ts'
import { connectionOf, textBackend, type TextChoice } from './text/backend.ts'
import type { Chat } from './text/chat.ts'
import { routedChat } from './text/routed.ts'
import { seededChat } from './text/seeded.ts'
import { turnTakingChat } from './text/turns.ts'
import {
  loggedChat,
  loggedEmbedder,
  loggedHeads,
  loggedImages,
  loggedMaker,
  loggedVoice,
} from './calls.ts'
import { headBackends, headFinder } from './heads/heads.ts'
import { mfluxAskPicture } from './heads/mflux.ts'
import { comfyuiAskPicture } from './heads/comfyui.ts'
import { litoFigureMaker, tripoFigureMaker } from './3d/figure.ts'
import { sharpSceneMaker } from './3d/scene.ts'
import { checkFolder } from './sessionsFolder.ts'
import { clearImportLeftovers } from './manager/unzip.ts'
import { webApp } from './webApp.ts'
import { copyPythonTools, SHIPPED_PYTHON } from './pythonTools.ts'
import { makeDataDirs, thisRunsDataDirs } from './dataDirs.ts'
import { openFolder, pickFolder } from './folderPicker.ts'
import { uvStyleEmbedder } from './style/embedder.ts'
import { buildComparisonPage, builtComparisonPage } from './export/page.ts'
import { voiceBackends, voiceService } from './voice/voice.ts'
import { comfyuiVoiceEngine } from './voice/comfyui/comfyui.ts'
import { videoBackends } from './video/videoGenerator.ts'
import { comfyuiVideoGenerator } from './video/comfyui/comfyui.ts'
import { musicBackends } from './music/musicGenerator.ts'
import { comfyuiMusicGenerator } from './music/comfyui/comfyui.ts'
import { mlxAudioMusicGenerator } from './music/mlx-audio/mlxAudio.ts'
import { detectFeatures, FEATURE_NAMES, thisMachine, withBackends } from './features.ts'
import { type Feature, FEATURES } from '../shared/features.ts'

const port = Number(Deno.env.get('PORT') ?? 8787)
// The player's data: in the repo from a clone, in the OS's folders from an install (`dataDirs.ts`).
const data = thisRunsDataDirs()
await makeDataDirs(data)
// The Python tools, run by uv: an install copies its own out of the executable first.
const python = data.python ? await copyPythonTools(data.python) : SHIPPED_PYTHON
const defaultSessionsDir = data.sessions

// What this machine can run, worked out once: a backend it can't run isn't set up at all, and
// Settings says why (`features.ts`). IMAGE_GENERATOR=placeholder renders SVG cards instead of
// running mflux, for working without it.
const placeholderImages = Deno.env.get('IMAGE_GENERATOR') === 'placeholder'
const features = await detectFeatures(thisMachine(), { placeholderImages })

// Where mflux or the voice service can't run (a PC), Settings default to a ComfyUI here.
const settings = fileSettingsStore(
  data.settings,
  machineDefaults({
    mflux: features.images.available,
    voiceService: features.voices.available,
    installed: Deno.build.standalone,
  }),
)
// The Session folder Settings keep; one that isn't a folder is passed over for the default.
const sessionsDir = await (async () => {
  const kept = (await settings.load()).sessionsFolder
  if (!kept) return defaultSessionsDir
  const there = await checkFolder({
    default: defaultSessionsDir,
    inUse: () => '',
    moveTo: () => Promise.resolve(),
  }, kept)
  if (there.ok) return kept
  console.warn(`The Session folder can't be used (${there.reason}); using ${defaultSessionsDir}`)
  return defaultSessionsDir
})()
await logFeatures(await settings.load())
/** The Backend a heavy job goes to as Settings are now (ADR 0022). */
const backendNow = async (job: HeavyJob) => backendOf(job, await settings.load(), features)
// A text Backend, with its saved API key unless given another.
const text = (backend: Backend, apiKey?: string) =>
  textBackend(
    connectionOf(backend),
    () => apiKey !== undefined ? Promise.resolve(apiKey) : settings.loadApiKey(backend.id),
  )

const listings = new Map<string, Promise<string[]>>()
/**
 * The Text Models a Backend lists, for finding which runs a Session's (`textBackendFor`): kept a
 * minute, so each call doesn't ask again; a failure isn't kept.
 */
function listed(backend: Backend): Promise<string[]> {
  const key = `${backend.id} ${backend.address}`
  const kept = listings.get(key)
  if (kept) return kept
  const names = text(backend).listModels().then((models) => models.map((m) => m.name))
  listings.set(key, names)
  names.then(
    () => setTimeout(() => listings.delete(key), 60_000),
    () => listings.delete(key),
  )
  return names
}
const textBackendOf = async (model: string) => textBackendFor(await settings.load(), model, listed)

/**
 * One heavy job at a time on each machine, the Text Model's calls taking turns with them there
 * (`RenderQueue`). A big render next to a loaded Text Model pushed a 48 GB Mac into swap (375 s
 * instead of 66 s for Qwen-Image 2.1 at 1024 px), so each render, upscale, scene and figure unloads
 * it first, from every text Backend that can (Ollama; not a server on the OpenAI API) on the
 * machine the job runs on: a render on a ComfyUI across the network leaves this one's loaded (ADR
 * 0013).
 */
const renderQueue = new RenderQueue({
  machineOf: async (job) => machineOf(backendOf(job, await settings.load(), features)),
  freeMemory: async (job) => {
    const now = await settings.load()
    const where = backendOf(job, now, features)
    const machine = where && backendAddress(where)
    const there = now.backends.filter((b) =>
      BACKEND_WORK[b.kind].includes('text') && sameMachine(backendAddress(b), machine)
    )
    await Promise.all(there.map((b) => text(b).freeMemory?.()))
  },
})

/**
 * A chat with the model a choice names, on the Backend Settings send it to at each call, seeded
 * from its Session's seed when it has one, each call taking its turn on that Backend's machine.
 */
const chat = (c: TextChoice) => {
  const chats = new Map<string, Chat>()
  const routed = routedChat(c.model, c.thinking, async () => {
    const backend = await textBackendOf(c.model)
    if (!backend) {
      throw new Error('No Backend runs the Text Model: add one in Settings, on the Machines tab')
    }
    const key = `${backend.id} ${backend.address}`
    if (!chats.has(key)) chats.set(key, text(backend).chat(c.model, c.thinking))
    return chats.get(key)!
  })
  // Logged inside the seeding, so the log has each call's seed.
  const plain = loggedChat(routed)
  const seeded = c.seeding ? seededChat(plain, c.seeding) : plain
  return turnTakingChat(
    seeded,
    async (call, onWait) =>
      renderQueue.textTurn(machineOf(await textBackendOf(c.model)), call.signal, {
        ...(c.seeding && { session: c.seeding.session }),
        job: call.job ?? 'text',
      }, onWait),
  )
}

const sessionStore = dirSessionStore(sessionsDir)
// An import cut off by the last stop (a restart under `deno task dev`, say) left its upload behind.
const leftovers = await clearImportLeftovers(sessionsDir)
if (leftovers.length) console.log(`Removed what cut-off imports left: ${leftovers.join(', ')}`)
// A port of its own for a second checkout, which would otherwise use the first's service and its
// Sessions folder.
const voicePort = Deno.env.get('VOICE_PORT')
const mlxVoice = features.voices.available
  ? voiceService({ root: sessionsDir, port: voicePort ? Number(voicePort) : undefined, python })
  : undefined

/**
 * The player's Scenarios (gitignored), which Home lists and the Scenario page saves to (ADR 0032):
 * the examples are copied in when there's no such folder yet, so they're the player's to keep or
 * delete.
 */
const seeded = await seedScenarios(
  data.scenarios,
  new URL('../example-scenarios/', import.meta.url),
)
if (seeded.length) {
  console.log(`Copied the example Scenarios into ${data.scenarios}: ${seeded.join(', ')}`)
}
const ownScenarios = dirScenarioFolder(data.scenarios)

const handler = createHandler({
  settings,
  listTextModels: (backend, apiKey) => text(backend, apiKey).listModels(),
  textBackendVersion: (backend) => text(backend).version?.() ?? Promise.resolve(undefined),
  textBackendOf,
  comfyuiStatus,
  scenarios: ownScenarios,
  ownScenarios,
  sessions: sessionStore,
  sessionsFolder: {
    default: defaultSessionsDir,
    inUse: sessionStore.root,
    moveTo: async (path) => {
      await mlxVoice?.moveTo(path)
      sessionStore.moveTo(path)
    },
  },
  pickFolder,
  openFolder,
  // Built fresh from a clone, so it matches the Compare dialog; an install reads the one it shipped.
  exports: {
    dir: data.exports,
    page: Deno.build.standalone ? () => builtComparisonPage() : buildComparisonPage,
  },
  // The built web app, so the server alone is the app; `deno task dev` serves it from Vite instead.
  web: webApp(fromFileUrl(new URL('../web/dist/', import.meta.url))),
  textModel: (c) => chatTextModel(chat(c)),
  roleplayModel: (c) => chatRoleplayModel(chat(c)),
  // Each render, upscale and edit goes to the Backend Settings send it to: this machine's mflux
  // where it's installed (a Mac), or a ComfyUI (any machine).
  imageGenerator: loggedImages(
    placeholderImages ? placeholderImageGenerator() : imageBackends({
      mflux: features.images.available ? mfluxImageGenerator() : undefined,
      comfyui: (address) => comfyuiImageGenerator({ address }),
      backendOf: backendNow,
    }),
  ),
  // Finds heads for reference sheets' face pass, where its edits go: Qwen-Image 2.1's Qwen3-VL on
  // this machine's mflux, or on a ComfyUI.
  headFinder: loggedHeads(headFinder(headBackends({
    mflux: features.images.available
      ? mfluxAskPicture({
        quantize: async () => (await settings.load()).editQuantize,
        editModel: async () => (await settings.load()).faceEditModel,
      })
      : undefined,
    comfyui: (address) => comfyuiAskPicture({ address }),
    backendOf: async () => backendNow(editJob((await settings.load()).faceEditModel)),
  }))),
  features,
  renderQueue,
  queue: fileQueueStore(data.queue),
  // Voices on the Backend Settings send them to: this machine's voice service where it runs (a
  // Mac), or a ComfyUI with TTS Audio Suite's nodes.
  voice: voiceBackends({
    mlx: mlxVoice && loggedVoice(mlxVoice, 'mlx-audio'),
    comfyui: (address) => loggedVoice(comfyuiVoiceEngine({ address }), 'comfyui'),
    backend: () => backendNow({ kind: 'voice' }),
  }),
  // Clips on a ComfyUI with LTX 2.5: the one pictures go to, if they go to one.
  video: videoBackends({
    comfyui: (address) => comfyuiVideoGenerator({ address }),
    backend: () => backendNow({ kind: 'video' }),
  }),
  // Music with ACE Music V1 Flash, on the Backend Settings name for it, or else where pictures go:
  // this machine through mlx-audio where that runs (a Mac, as for voices), or a ComfyUI.
  music: musicBackends({
    mlx: features.voices.available ? mlxAudioMusicGenerator({ python }) : undefined,
    comfyui: (address) => comfyuiMusicGenerator({ address }),
    backend: () => backendNow({ kind: 'music' }),
  }),
  // Logged like the Text and Image Models' calls (`calls.ts`).
  scene: features.scenes.available
    ? loggedMaker(sharpSceneMaker({ python }), 'scene', 'SHARP')
    : undefined,
  figure: features.figures.available
    ? loggedMaker(tripoFigureMaker({ python }), 'figure', 'TripoSplat')
    : undefined,
  lito: features.lito.available
    ? loggedMaker(litoFigureMaker({ python }), 'lito', 'LiTo')
    : undefined,
  style: features.style.available ? loggedEmbedder(uvStyleEmbedder({ python })) : undefined,
})

// DENO_SERVE_ADDRESS, where it's set, wins over the port: `deno desktop` sets it to the port its
// window opens.
Deno.serve({ port }, handler)

/**
 * Says at startup what can run with the saved Settings, and on which Backend (Settings shows the
 * same, as it changes); and for each ComfyUI something is sent to, whether it answers and has what
 * it needs.
 */
async function logFeatures(saved: Settings) {
  const named = (b: Backend | undefined) =>
    !b
      ? 'no Backend'
      : b.kind === 'here'
      ? 'this machine'
      : `${BACKEND_NAMES[b.kind]} at ${backendAddress(b)}`
  const render = backendOf({ kind: 'render', model: saved.imageModel }, saved, features)
  const upscale = backendOf({ kind: 'upscale' }, saved, features)
  const voices = backendOf({ kind: 'voice' }, saved, features)
  const clips = backendOf({ kind: 'video' }, saved, features)
  const music = backendOf({ kind: 'music' }, saved, features)
  const on: Partial<Record<Feature, string>> = {
    images: placeholderImages ? 'placeholders' : named(render),
    upscale: named(upscale),
    edits: named(backendOf(editJob(saved.editModel), saved, features)),
    voices: named(voices),
    video: named(clips),
  }
  const now = withBackends(features, saved)
  for (const feature of FEATURES) {
    const { available, reason } = now[feature]
    const where = on[feature] ? ` (${on[feature]})` : ''
    console.log(
      `${FEATURE_NAMES[feature]}: ${available ? `available${where}` : `not available (${reason})`}`,
    )
  }
  for (const comfy of saved.backends.filter((b) => b.kind === 'comfyui')) {
    const uses = {
      imageModel: render?.id === comfy.id ? saved.imageModel : undefined,
      upscaler: upscale?.id === comfy.id ? saved.upscaler : undefined,
      voices: voices?.id === comfy.id || undefined,
      videoModel: clips?.id === comfy.id ? saved.videoModel : undefined,
      music: (saved.music && music?.id === comfy.id) || undefined,
    }
    if (!uses.imageModel && !uses.upscaler && !uses.voices && !uses.videoModel && !uses.music) {
      continue
    }
    const address = backendAddress(comfy)
    const status = await comfyuiStatus(comfy.address, uses)
    const missing = status.up ? Object.values(status.missing).join('; ') : ''
    console.log(
      !status.up
        ? `ComfyUI: not answering at ${address}; start it before rendering or speaking`
        : !missing
        ? `ComfyUI at ${address}: up, ${status.version} on ${status.device}, with what it's sent`
        : `ComfyUI at ${address}: up (${status.version}), but ${missing}`,
    )
  }
}
