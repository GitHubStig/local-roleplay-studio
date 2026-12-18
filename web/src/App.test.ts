import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import * as api from './api'
import { ALL_AVAILABLE, ALL_ON, promptFor } from './testing'
import App from './App.vue'
import { clearCurrentSession } from './composables/useCurrentSession'
import HomeView from './views/HomeView.vue'
import ChainView from './chain/ChainView.vue'
import SettingsView from './views/SettingsView.vue'
import StoryboardView from './storyboard/StoryboardView.vue'

vi.mock('./api', async (importOriginal) => ({
  ...(await importOriginal<typeof api>()),
  getHealth: vi.fn(() => Promise.resolve({ ok: true })),
  getSession: vi.fn(),
  getSettings: vi.fn(),
  getSettingsOptions: vi.fn(),
  getScenarios: vi.fn(() => Promise.resolve({ scenarios: [], errors: [] })),
  listSessions: vi.fn(() => Promise.resolve([])),
  listJobs: vi.fn(() => Promise.resolve([])),
  getQueue: vi.fn(() => Promise.resolve({ machines: [], sessions: [], jobs: [], text: [] })),
  getSessionsFolder: vi.fn(() =>
    Promise.resolve({ inUse: '/sessions', default: '/sessions', count: 0 })
  ),
  listTextModels: vi.fn(() => Promise.resolve({ textModels: [], thinkingModels: [] })),
  streamFrame: vi.fn(),
  cancelFrame: vi.fn(),
}))

const session: api.Session = {
  id: 's1',
  kind: 'chain',
  brief: null,
  scenarioId: 'tavern',
  title: 'The Tavern',
  settings: {} as api.SessionSettings,
  seed: 1,
  createdAt: '2026-09-24T00:00:00.000Z',
  frames: [{
    index: 0,
    action: null,
    image: { prompt: promptFor(0) },
    narration: 'Kael looks up.',
    outcome: 'done',
    written: { model: 'x', seconds: 1 },
    pictures: [{ file: 'frame-0.png', imageModel: 'qwen-image-2.1' }],
    createdAt: '2026-09-24T00:00:00.000Z',
  }],
}

async function mountApp(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: HomeView },
      { path: '/sessions/:id', name: 'session', component: ChainView, props: true },
      { path: '/storyboards/:id', name: 'storyboard', component: StoryboardView, props: true },
      { path: '/settings/:section?', name: 'settings', component: SettingsView, props: true },
    ],
  })
  await router.push(path)
  const wrapper = mount(App, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

const currentLink = (w: Awaited<ReturnType<typeof mountApp>>['wrapper']) =>
  w.find('[data-current-session]')

beforeEach(() => {
  localStorage.clear()
  clearCurrentSession('s1')
  vi.mocked(api.listSessions).mockResolvedValue([])
  vi.mocked(api.getSession).mockReset().mockResolvedValue(structuredClone(session))
  vi.mocked(api.streamFrame).mockReset()
  vi.mocked(api.cancelFrame).mockReset()
  vi.mocked(api.getSettings).mockResolvedValue({
    backends: [
      { id: 'here', kind: 'here', address: '' },
      { id: 'ollama', kind: 'ollama', address: '' },
    ],
    machineNames: {},
    runOn: { text: 'ollama', images: 'here', upscale: 'here', edits: 'here', voices: 'here' },
    textModel: 'llama3:latest',
    thinking: false,
    imageModel: 'flux2-klein-4b',
    steps: 4,
    size: 'portrait',
    quantize: null,
    stepCache: 0.4,
    float16: 'auto',
    previews: true,
    seedMode: 'random',
    seed: 1,
    upscaler: 'seedvr2-7b',
    editModel: 'qwen-image-2.1-edit',
    editQuantize: 8,
    faceEditModel: 'qwen-image-2.1-edit',
    sheetImageModel: '',
    videoModel: 'ltx-2.5',
    limits: true,
    callLog: false,
    music: false,
    musicTaste: '',
    sessionsFolder: '',
    sessionsFolders: [],
    features: ALL_ON,
  })
  vi.mocked(api.getSettingsOptions).mockResolvedValue({
    ownNames: [],
    textModels: ['llama3:latest'],
    thinkingModels: [],
    imageBackends: ['mflux', 'comfyui'],
    imageModels: { mflux: [], comfyui: [] },
    sizePresets: [],
    upscalers: [],
    videoModels: [
      {
        id: 'ltx-2.5',
        label: 'LTX 2.5',
        sound: true,
        size: 'large',
        longest: { small: 10, large: 10 },
      },
    ],
    editModels: [],
    features: ALL_AVAILABLE,
    here: ALL_AVAILABLE,
  })
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('App navigation', () => {
  it('shows no Current Session link when no Session is in progress', async () => {
    const { wrapper } = await mountApp('/settings')
    expect(currentLink(wrapper).exists()).toBe(false)
  })

  it('returns to the Session in progress from Settings, keeping the typed Direction', async () => {
    // The rail's title comes from the Session list.
    vi.mocked(api.listSessions).mockResolvedValue([
      { id: 's1', kind: 'chain', title: 'The Tavern' } as api.SessionSummary,
    ])
    const { wrapper, router } = await mountApp('/sessions/s1')
    await wrapper.find('textarea').setValue('Sit on the stool')

    await router.push('/settings')
    await flushPromises()
    // Settings is over the Session, which stays behind it, out of reach.
    expect(wrapper.find('[data-settings-overlay]').exists()).toBe(true)
    expect(wrapper.find('textarea').element.closest('[inert]')).not.toBeNull()
    expect(currentLink(wrapper).attributes('href')).toBe('/sessions/s1')
    expect(wrapper.find('[data-current-kind]').text()).toBe('Chain')
    expect(wrapper.find('[data-current-title]').text()).toBe('The Tavern')
    // The screen on show is the filled tab.
    expect(wrapper.find('nav .rail-active').text()).toBe('Settings')

    await currentLink(wrapper).trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/sessions/s1')
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe(
      'Sit on the stool',
    )
    // Loaded once, then re-checked on return; the screen itself was kept, not rebuilt.
    expect(api.getSession).toHaveBeenCalledTimes(2)
  })

  it('opens Settings over the screen it was opened from, and Esc or ✕ goes back to it', async () => {
    const { wrapper, router } = await mountApp('/sessions/s1')
    await router.push('/settings/images')
    await flushPromises()
    expect(wrapper.find('[data-settings-overlay] [data-section-title]').text()).toBe('Images')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/sessions/s1')
    expect(wrapper.find('[data-settings-overlay]').exists()).toBe(false)

    await router.push('/settings')
    await flushPromises()
    await wrapper.find('[data-settings-close]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/sessions/s1')
  })

  it('opens Settings over Home when its address is opened straight away', async () => {
    const { wrapper } = await mountApp('/settings/text')
    expect(wrapper.find('[data-settings-overlay]').exists()).toBe(true)
    expect(wrapper.findComponent(HomeView).exists()).toBe(true)
  })

  it('returns to a Storyboard in progress from Settings', async () => {
    vi.mocked(api.getSession).mockResolvedValue({
      id: 'sb',
      kind: 'storyboard',
      title: 'A test storyboard',
      brief: 'A first dunk.',
      scenarioId: null,
      settings: {} as api.SessionSettings,
      seed: 1,
      createdAt: '2026-09-25T00:00:00.000Z',
      frameCount: 1,
      look: { subjects: [{ name: 'Rin', identity: 'Rin, a student.' }], style: 'Manga.' },
      sheets: [],
      frames: [{
        index: 0,
        beat: 'The dunk.',
        shown: ['Rin'],
        image: {
          body: 'Body.',
          expression: '',
          clothing: '',
          prompt: promptFor(0),
          written: { model: 'x', seconds: 1 },
        },
        pictures: [],
        createdAt: '2026-09-25T00:00:00.000Z',
      }],
    })
    const { wrapper, router } = await mountApp('/storyboards/sb')
    await router.push('/settings')
    await flushPromises()
    expect(currentLink(wrapper).attributes('href')).toBe('/storyboards/sb')
    expect(wrapper.find('[data-current-kind]').text()).toBe('Storyboard')
  })

  it('has a Home tab, and fills the tab of the screen on show', async () => {
    const { wrapper, router } = await mountApp('/sessions/s1')
    expect(wrapper.find('[data-nav-home]').attributes('href')).toBe('/')
    expect(wrapper.find('[data-nav-sessions]').attributes('href')).toBe('/sessions')
    // A Chain's address is under /sessions too, and isn't the Session manager.
    expect(wrapper.findAll('nav .rail-active')).toHaveLength(1)
    expect(wrapper.find('nav .rail-active').attributes('data-current-session')).toBeDefined()
    await router.push('/')
    await flushPromises()
    expect(wrapper.find('nav .rail-active').text()).toBe('Home')
  })

  it('keeps each Session as it was when switching between two', async () => {
    vi.mocked(api.getSession).mockImplementation((id) =>
      Promise.resolve({ ...structuredClone(session), id })
    )
    const { wrapper, router } = await mountApp('/sessions/s1')
    await wrapper.find('textarea').setValue('Direction for one')
    await router.push('/')
    await router.push('/sessions/s2')
    await flushPromises()
    await wrapper.find('textarea').setValue('Direction for two')
    expect(currentLink(wrapper).attributes('href')).toBe('/sessions/s2')

    await router.push('/sessions/s1')
    await flushPromises()
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe(
      'Direction for one',
    )
    await router.push('/sessions/s2')
    await flushPromises()
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe(
      'Direction for two',
    )
  })

  it('leaves a Session while its Frame waits for a render, and finds it still waiting on return', async () => {
    let emit!: (e: api.FrameEvent) => void
    vi.mocked(api.streamFrame).mockImplementation((_id, _action, onEvent) => {
      emit = onEvent
      return new Promise(() => {})
    })
    const { wrapper, router } = await mountApp('/sessions/s1')
    await wrapper.find('textarea').setValue('Sit')
    await wrapper.findAll('button').find((b) => b.text() === 'Send')!.trigger('click')
    emit({ type: 'phase', phase: 'queued' })
    await flushPromises()

    // Its render no longer waits inside it (ADR 0030): only its text call does, kept running.
    await router.push('/settings')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/settings')
    await router.push('/sessions/s1')
    await flushPromises()
    expect(wrapper.find('[data-session-bar] [role=status]').text()).toContain(
      'Waiting for another render',
    )
    emit({ type: 'phase', phase: 'text' })
    await flushPromises()
    expect(wrapper.find('[data-session-bar] [role=status]').text()).toContain('Writing the prompt')
  })

  it('writes the Opening Frame exactly once for a new Session', async () => {
    vi.mocked(api.getSession).mockResolvedValue({ ...structuredClone(session), frames: [] })
    vi.mocked(api.streamFrame).mockImplementation(() => new Promise(() => {}))
    await mountApp('/sessions/s1')
    expect(api.streamFrame).toHaveBeenCalledTimes(1)
  })

  it("doesn't pull the player Home when a background Session's Opening fails", async () => {
    vi.mocked(api.getSession).mockResolvedValue({ ...structuredClone(session), frames: [] })
    let emit!: (e: api.FrameEvent) => void
    vi.mocked(api.streamFrame).mockImplementation((_id, _action, onEvent) => {
      emit = onEvent
      return new Promise(() => {})
    })
    const { router, wrapper } = await mountApp('/sessions/s1')
    await router.push('/settings')
    await flushPromises()

    emit({ type: 'failed', message: 'Ollama: model not found', sessionDiscarded: true })
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/settings')

    // Returning to it leads Home with the reason.
    await router.push('/sessions/s1')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
    expect(wrapper.text()).toContain("Couldn't start the Session: Ollama: model not found")
  })

  it('recovers a Session screen once the server answers again', async () => {
    vi.mocked(api.getSession).mockRejectedValueOnce(new Error('Failed to fetch'))
    const { wrapper, router } = await mountApp('/sessions/s1')
    expect(wrapper.text()).toContain('Could not load this Session')
    await router.push('/settings')
    await router.push('/sessions/s1')
    await flushPromises()
    expect(wrapper.text()).not.toContain('Could not load this Session')
    expect(wrapper.find('textarea').exists()).toBe(true)
  })

  it('follows a Frame it did not start, with Cancel, until it finishes', async () => {
    vi.useFakeTimers()
    try {
      const running = { ...structuredClone(session), activity: 'text' as const }
      const done = {
        ...structuredClone(session),
        activity: null,
        frames: [...session.frames, { ...session.frames[0], index: 1, action: 'Sit' }],
      }
      vi.mocked(api.getSession).mockResolvedValueOnce(running).mockResolvedValueOnce(running)
        .mockResolvedValue(done)
      const { wrapper } = await mountApp('/sessions/s1')
      expect(wrapper.find('[data-session-bar] [role=status]').text()).toContain(
        'Writing the prompt',
      )
      expect(wrapper.find('textarea').attributes('disabled')).toBeDefined()
      await wrapper.findAll('button').find((b) => b.text() === 'Cancel')!.trigger('click')
      expect(api.cancelFrame).toHaveBeenCalledWith('s1')

      await vi.advanceTimersByTimeAsync(1500)
      expect(wrapper.find('[data-session-bar] [role=status]').exists()).toBe(true)
      await vi.advanceTimersByTimeAsync(1500)
      expect(wrapper.find('[data-session-bar] [role=status]').exists()).toBe(false)
      expect(wrapper.findAll('[data-tile]')).toHaveLength(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('re-checks the server status every 15 seconds', async () => {
    vi.useFakeTimers()
    try {
      vi.mocked(api.getHealth).mockClear()
      vi.mocked(api.getHealth).mockResolvedValueOnce({ ok: true }).mockRejectedValueOnce(
        new Error('down'),
      )
      const { wrapper } = await mountApp('/settings')
      expect(api.getHealth).toHaveBeenCalledTimes(1)
      // A dot while it's up; said in words once it's down.
      expect(wrapper.find('[data-server]').text()).toBe('')
      await vi.advanceTimersByTimeAsync(15000)
      expect(api.getHealth).toHaveBeenCalledTimes(2)
      expect(wrapper.find('[data-server]').text()).toBe('Server offline')
    } finally {
      vi.useRealTimers()
    }
  })

  it('forgets a Session that no longer exists and goes Home', async () => {
    vi.mocked(api.getSession).mockRejectedValue(new api.ApiError('Session not found', 404))
    const { wrapper, router } = await mountApp('/sessions/s1')
    expect(router.currentRoute.value.path).toBe('/')
    expect(currentLink(wrapper).exists()).toBe(false)
  })
})
