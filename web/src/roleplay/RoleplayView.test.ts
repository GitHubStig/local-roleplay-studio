import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ask } from '../ask'
import { createMemoryHistory, createRouter } from 'vue-router'
import * as api from '../api'
import { useCurrentSession } from '../composables/useCurrentSession'
import { useFeatures } from '../composables/useFeatures'
import { ALL_AVAILABLE, ALL_ON } from '../testing'
import * as roleplay from './api'
import RoleplayView from './RoleplayView.vue'
import { timingsOf } from '../testing'

vi.mock('../ask', () => ({ ask: vi.fn() }))
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof api>()),
  getSession: vi.fn(),
  cancelFrame: vi.fn(),
  getSettings: vi.fn(),
  getSettingsOptions: vi.fn(),
  listJobs: vi.fn(),
  queueJob: vi.fn(),
  cancelJob: vi.fn(),
  cancelAllJobs: vi.fn(),
  retryJob: vi.fn(),
  restartSession: vi.fn(),
  chainFromFrame: vi.fn(),
}))
vi.mock('./api', async (importOriginal) => ({
  ...(await importOriginal<typeof roleplay>()),
  writeCast: vi.fn(),
  beginRoleplay: vi.fn(),
  sendMessage: vi.fn(),
  suggestMessage: vi.fn(),
  undoExchanges: vi.fn(),
  saveCast: vi.fn(),
  saveLook: vi.fn(),
  saveVoice: vi.fn(),
}))

// The 3D viewer's drawing needs WebGL, which tests don't have; it reports it couldn't draw.
vi.mock('three', () => ({}))
vi.mock('@sparkjsdev/spark', () => ({}))
vi.mock('three/addons/controls/OrbitControls.js', () => ({}))

const cast: roleplay.Cast = {
  character: {
    name: 'Elena',
    age: 38,
    appearance: 'Wild hair, wool sweater.',
    personality: 'Gruff, kind underneath.',
    voice: 'Direct.',
    background: 'Five years on the rock.',
    goal: 'Keep the light burning.',
  },
  persona: { name: 'Cal', role: 'A stranded sailor.', appearance: 'Soaked.' },
  setting: { place: 'The lighthouse.', time: 'Midnight.', weather: 'A gale.' },
  truths: [],
  others: [],
}

const reply = (dialogue: string, extra: Partial<roleplay.Reply> = {}): roleplay.Reply => ({
  internal: 'He is freezing.',
  actions: 'Elena pulls him inside.',
  dialogue,
  ...extra,
})

/** A picture by the Roleplay's Image Model. */
const picture = (file: string, extra: Partial<api.Picture> = {}): api.Picture => ({
  file,
  imageModel: 'qwen-image-2.1',
  ...extra,
})

const frame = (
  index: number,
  message: string | null,
  dialogue: string,
): roleplay.RoleplayFrame => ({
  index,
  message,
  reply: reply(dialogue),
  written: { model: 'x', seconds: 1 },
  pictures: [],
  createdAt: '2026-09-27T00:00:00.000Z',
})

/** A Frame's image, as the Art Agent writes it, with its Image Prompt. */
const imageOf = (
  prompt: string,
  extra: Partial<roleplay.RoleplayImage> = {},
): roleplay.RoleplayImage => ({
  body: '',
  expression: '',
  prompt,
  shown: [],
  clothing: '',
  written: { model: 'x', seconds: 1 },
  ...extra,
})

const roleplaySession = (frames: roleplay.RoleplayFrame[] = []): roleplay.RoleplaySession => ({
  id: 'r1',
  kind: 'roleplay',
  title: 'A test roleplay',
  brief: 'A lighthouse in a storm.',
  scenarioId: null,
  settings: {
    imageModel: 'qwen-image-2.1',
    musicTaste: '',
  } as api.SessionSettings,
  seed: 1,
  createdAt: '2026-09-27T00:00:00.000Z',
  cast: frames.length ? cast : null,
  look: null,
  lookBehindCast: false,
  sheets: [],
  cues: [],
  frames,
})

async function mountIt() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: {} },
      { path: '/sessions/:id', component: {} },
      { path: '/roleplay/:id', component: {} },
    ],
  })
  await router.push('/roleplay/r1')
  const wrapper = mount(RoleplayView, { props: { id: 'r1' }, global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

/** A stream held open: `emit` sends events, `finish` ends it. */
function held() {
  let emit!: (e: roleplay.RoleplayEvent) => void
  let finish!: () => void
  const call = (onEvent: (e: roleplay.RoleplayEvent) => void) =>
    new Promise<void>((resolve) => {
      emit = onEvent
      finish = resolve
    })
  return { call, emit: (e: roleplay.RoleplayEvent) => emit(e), finish: () => finish() }
}

type Wrapper = Awaited<ReturnType<typeof mountIt>>['wrapper']
const buttonNamed = (wrapper: Wrapper, name: string) =>
  wrapper.findAll('button').find((b) => b.text() === name)!

/** Picks the newest Frame in the strip: a Roleplay opened afresh starts at its first. */
const toNewest = (wrapper: Wrapper) => wrapper.findAll('[data-tile]').at(-1)!.trigger('click')

/** Opens a menu (`PopMenu`) by its button, unless it's open already. */
async function openMenu(wrapper: Wrapper, button: string) {
  if (!wrapper.find(button).element.closest('[data-open]')) {
    await wrapper.find(button).trigger('click')
  }
}

beforeEach(() => {
  localStorage.clear()
  for (
    const fn of [
      roleplay.writeCast,
      roleplay.beginRoleplay,
      roleplay.sendMessage,
      roleplay.suggestMessage,
      roleplay.undoExchanges,
      roleplay.saveCast,
    ]
  ) {
    vi.mocked(fn).mockReset()
  }
  vi.mocked(api.getSession).mockResolvedValue(roleplaySession([frame(0, null, 'Get inside.')]))
  // A new Reply queues its picture and render (Picture replies is on by default).
  vi.mocked(api.queueJob).mockReset().mockResolvedValue([])
  vi.mocked(api.listJobs).mockReset().mockResolvedValue([])
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
enableAutoUnmount(afterEach)

describe('RoleplayView', () => {
  it('writes the Cast for review first, then begins with the opening reply', async () => {
    vi.mocked(api.getSession).mockResolvedValue(roleplaySession())
    const stream = held()
    vi.mocked(roleplay.writeCast).mockImplementation((_id, onEvent) => stream.call(onEvent))
    const { wrapper } = await mountIt()
    expect(wrapper.find('[role=status]').text()).toBe('Writing the Cast…')
    // The Cast's border sweeps while it's written.
    expect(wrapper.find('[data-cast]').classes()).toContain('render-sweep')

    stream.emit({ type: 'cast', cast, session: { ...roleplaySession(), cast } })
    stream.finish()
    await flushPromises()
    expect((wrapper.find('[data-field="character.name"]').element as HTMLInputElement).value)
      .toBe('Elena')
    expect(wrapper.find('[data-review]').exists()).toBe(true)
    expect(wrapper.find('textarea:not([data-field])').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-cast]').classes()).not.toContain('render-sweep')

    const opened = roleplaySession([frame(0, null, 'Get inside.')])
    vi.mocked(roleplay.beginRoleplay).mockImplementation((_id, _after, onEvent) => {
      onEvent({ type: 'replied', frame: opened.frames[0], session: opened })
      return Promise.resolve()
    })
    await wrapper.find('[data-begin]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-review]').exists()).toBe(false)
    expect(wrapper.find('[data-reply] [data-dialogue]').text()).toBe('“Get inside.”')
    expect(useCurrentSession().currentSessionKind.value).toBe('roleplay')
  })

  it('lays the scene out as begun while the Opening is written: the strip and the picture there', async () => {
    vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession(), cast })
    const stream = held()
    vi.mocked(roleplay.beginRoleplay).mockImplementation((_id, _after, onEvent) =>
      stream.call(onEvent)
    )
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-strip]').exists()).toBe(false)
    await wrapper.find('[data-begin]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-strip] [data-strip-next]').exists()).toBe(true)
    expect(wrapper.find('[data-not-pictured]').text()).toBe('Frame 1 is being written')
    stream.finish()
    await flushPromises()
  })

  it('saves Cast edits before beginning', async () => {
    vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession(), cast })
    vi.mocked(roleplay.saveCast).mockImplementation((_id, c) =>
      Promise.resolve({ ...roleplaySession(), cast: c })
    )
    vi.mocked(roleplay.beginRoleplay).mockResolvedValue()
    const { wrapper } = await mountIt()
    expect(roleplay.writeCast).not.toHaveBeenCalled()
    await wrapper.find('[data-field="character.goal"]').setValue('Find the missing boat.')
    await wrapper.find('[data-begin]').trigger('click')
    await flushPromises()
    expect(vi.mocked(roleplay.saveCast).mock.calls[0][1].character.goal).toBe(
      'Find the missing boat.',
    )
    expect(roleplay.beginRoleplay).toHaveBeenCalled()
    expect(vi.mocked(roleplay.saveCast).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(roleplay.beginRoleplay).mock.invocationCallOrder[0],
    )
  })

  it('rewrites the Cast on request, its border sweeping meanwhile', async () => {
    vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession(), cast })
    const stream = held()
    vi.mocked(roleplay.writeCast).mockImplementation((_id, onEvent) => stream.call(onEvent))
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-cast]').classes()).not.toContain('render-sweep')
    await wrapper.find('[data-rewrite]').trigger('click')
    await flushPromises()
    expect(roleplay.writeCast).toHaveBeenCalledWith('r1', expect.any(Function))
    expect(wrapper.find('[data-cast]').classes()).toContain('render-sweep')
    stream.emit({ type: 'cast', cast, session: { ...roleplaySession(), cast } })
    stream.finish()
    await flushPromises()
    expect(wrapper.find('[data-cast]').classes()).not.toContain('render-sweep')
  })

  it("doesn't write a Cast again once the scene has begun", async () => {
    await mountIt()
    expect(roleplay.writeCast).not.toHaveBeenCalled()
    expect(roleplay.beginRoleplay).not.toHaveBeenCalled()
  })

  it('shows the message at once, then the reply as each field arrives', async () => {
    const stream = held()
    vi.mocked(roleplay.sendMessage).mockImplementation((_id, _text, _after, onEvent) =>
      stream.call(onEvent)
    )
    const { wrapper } = await mountIt()
    await wrapper.find('textarea').setValue('Did anyone else make it?')
    await buttonNamed(wrapper, 'Send').trigger('click')
    await flushPromises()
    expect(roleplay.sendMessage).toHaveBeenCalledWith(
      'r1',
      'Did anyone else make it?',
      { speak: false, render: false, direct: false },
      expect.any(Function),
    )
    expect(wrapper.find('[data-pending-message]').text()).toContain('Did anyone else make it?')
    expect(wrapper.find('[role=status]').text()).toBe('Elena is replying…')

    // Its call waits for a render on the Text Model's machine, then is written.
    stream.emit({ type: 'phase', phase: 'queued' })
    await flushPromises()
    expect(wrapper.find('[role=status]').text()).toBe('Waiting for another render…')
    stream.emit({ type: 'phase', phase: 'text' })
    await flushPromises()
    expect(wrapper.find('[role=status]').text()).toBe('Elena is replying…')

    // Each part shows as it's written, then whole, in the card of the exchange being looked at.
    stream.emit({ type: 'reply-writing', key: 'actions', text: 'Elena looks' })
    await flushPromises()
    expect(wrapper.find('[data-pending-reply]').text()).toContain('Elena looks')
    expect(wrapper.find('[data-pending-exchange]').classes()).toContain('bg-surface')
    expect(wrapper.find('[data-exchange="0"]').classes()).not.toContain('bg-surface')
    stream.emit({ type: 'reply-part', key: 'actions', value: 'Elena looks away.' })
    await flushPromises()
    expect(wrapper.find('[data-pending-reply]').text()).toContain('Elena looks away.')

    const done = roleplaySession([
      frame(0, null, 'Get inside.'),
      frame(1, 'Did anyone else make it?', 'One.'),
    ])
    stream.emit({ type: 'replied', frame: done.frames[1], session: done })
    stream.finish()
    await flushPromises()
    expect(wrapper.findAll('[data-message]').map((m) => m.text())).toEqual([
      'CalDid anyone else make it?',
    ])
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('')
  })

  it('suggests a message into the box, from what was typed, without sending it', async () => {
    const stream = held()
    vi.mocked(roleplay.suggestMessage).mockImplementation((_id, _draft, onEvent) =>
      stream.call(onEvent)
    )
    const { wrapper } = await mountIt()
    const box = () => wrapper.find('textarea').element as HTMLTextAreaElement
    await wrapper.find('textarea').setValue('ask about the others')
    await wrapper.find('[data-suggest]').trigger('click')
    await flushPromises()
    expect(roleplay.suggestMessage).toHaveBeenCalledWith(
      'r1',
      'ask about the others',
      expect.any(Function),
    )
    expect(wrapper.find('[role=status]').text()).toBe("Suggesting Cal's message…")
    expect(wrapper.find('[data-suggesting]').exists()).toBe(true)
    expect(wrapper.find('[data-pending-reply]').exists()).toBe(false)
    expect(buttonNamed(wrapper, 'Cancel').exists()).toBe(true)

    stream.emit({ type: 'suggestion-part', text: 'Cal: I ask' })
    await flushPromises()
    expect(box().value).toBe('Cal: I ask')
    stream.emit({ type: 'suggestion', text: 'I ask whether anyone else made it.' })
    stream.finish()
    await flushPromises()
    expect(box().value).toBe('I ask whether anyone else made it.')
    expect(box().disabled).toBe(false)
    expect(roleplay.sendMessage).not.toHaveBeenCalled()
  })

  it('suggests a new message, not from the last one, when that is left untouched', async () => {
    let n = 0
    vi.mocked(roleplay.suggestMessage).mockImplementation((_id, _draft, onEvent) => {
      onEvent({ type: 'suggestion', text: `suggestion ${++n}` })
      return Promise.resolve()
    })
    const { wrapper } = await mountIt()
    const suggestNow = async () => {
      await wrapper.find('[data-suggest]').trigger('click')
      await flushPromises()
    }
    await wrapper.find('textarea').setValue('ask about the others')
    await suggestNow()
    await suggestNow()
    expect(vi.mocked(roleplay.suggestMessage).mock.calls[1][1]).toBe('')
    await wrapper.find('textarea').setValue('suggestion 2, louder')
    await suggestNow()
    expect(vi.mocked(roleplay.suggestMessage).mock.calls[2][1]).toBe('suggestion 2, louder')
  })

  it('puts back what was typed when a suggestion fails', async () => {
    vi.mocked(roleplay.suggestMessage).mockImplementation((_id, _draft, onEvent) => {
      onEvent({ type: 'suggestion-part', text: 'I pull' })
      onEvent({
        type: 'failed',
        message: 'The suggestion crossed a limit',
        sessionDiscarded: false,
      })
      return Promise.resolve()
    })
    const { wrapper } = await mountIt()
    await wrapper.find('textarea').setValue('grab her')
    await wrapper.find('[data-suggest]').trigger('click')
    await flushPromises()
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('grab her')
    expect(wrapper.find('[role=alert]').text()).toBe('The suggestion crossed a limit')
  })

  it('keeps a declined message in the box to reword', async () => {
    vi.mocked(roleplay.sendMessage).mockImplementation((_id, _text, _after, onEvent) => {
      onEvent({ type: 'declined', message: 'Declined: no restraint, captivity or non-consent.' })
      return Promise.resolve()
    })
    const { wrapper } = await mountIt()
    await wrapper.find('textarea').setValue('I tie her up.')
    await buttonNamed(wrapper, 'Send').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role=alert]').text()).toBe(
      'Declined: no restraint, captivity or non-consent.',
    )
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('I tie her up.')
    expect(wrapper.findAll('[data-message]')).toHaveLength(0)
  })

  it('undoes the latest exchange, putting its message back in the box; never the opening', async () => {
    const two = roleplaySession([frame(0, null, 'Get inside.'), frame(1, 'Thanks.', 'Sit.')])
    vi.mocked(api.getSession).mockResolvedValue(two)
    vi.mocked(roleplay.undoExchanges).mockResolvedValue(
      roleplaySession([frame(0, null, 'Get inside.')]),
    )
    const { wrapper } = await mountIt()
    await toNewest(wrapper)
    await wrapper.find('[data-undo]').trigger('click')
    await flushPromises()
    expect(roleplay.undoExchanges).toHaveBeenCalledWith('r1', 1, 1)
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('Thanks.')
    expect(wrapper.find('[data-undo]').attributes('disabled')).toBeDefined()
  })

  it('keeps a half-typed message on Undo, offering the undone one beside it', async () => {
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([frame(0, null, 'Get inside.'), frame(1, 'Thanks.', 'Sit.')]),
    )
    vi.mocked(roleplay.undoExchanges).mockResolvedValue(
      roleplaySession([frame(0, null, 'Get inside.')]),
    )
    const { wrapper } = await mountIt()
    await toNewest(wrapper)
    await wrapper.find('textarea').setValue('Hello?')
    await wrapper.find('[data-undo]').trigger('click')
    await flushPromises()
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('Hello?')
    expect(wrapper.find('[data-put-back]').text()).toContain("Frame 2's Message: Thanks.")
    await wrapper.find('[data-put-back-use]').trigger('click')
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('Thanks.')
  })

  it('undoes back to an earlier Frame selected, once confirmed, putting the next message back', async () => {
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([
        frame(0, null, 'Get inside.'),
        frame(1, 'Thanks.', 'Sit.'),
        frame(2, 'Tea?', 'Sure.'),
      ]),
    )
    vi.mocked(roleplay.undoExchanges).mockResolvedValue(
      roleplaySession([frame(0, null, 'Get inside.')]),
    )
    vi.mocked(ask).mockReset().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const { wrapper } = await mountIt()
    await toNewest(wrapper)
    const undo = () => wrapper.find('[data-undo]')
    expect(undo().attributes('aria-label')).toBe('Undo')
    await wrapper.findAll('[data-reply]')[0].trigger('click')
    expect(undo().attributes('aria-label')).toBe('Undo to Frame 1')
    expect(undo().text()).toBe('to Frame 1')
    await undo().trigger('click')
    await flushPromises()
    expect(vi.mocked(ask).mock.calls[0][0]).toContain('Undo Frames 2–3, back to Frame 1')
    expect(roleplay.undoExchanges).not.toHaveBeenCalled()
    await undo().trigger('click')
    await flushPromises()
    expect(roleplay.undoExchanges).toHaveBeenCalledWith('r1', 1, 2)
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('Thanks.')
  })

  it('opens at the first Frame, then picks the one picked in the strip or the story', async () => {
    const pictured = {
      ...frame(1, 'Thanks.', 'Sit.'),
      image: imageOf('Elena by the stove.'),
      pictures: [picture('frame-1.png')],
    }
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([frame(0, null, 'Get inside.'), pictured, frame(2, 'Tea?', 'Sure.')]),
    )
    const { wrapper } = await mountIt()
    const prompt = () => wrapper.find('[data-drawer-button="prompt"]').text()
    const current = () =>
      wrapper.findAll('[data-exchange]').map((r) => r.attributes('aria-current') === 'true')
    const tile = () => wrapper.findAll('[data-tile]').map((t) => t.attributes('aria-current'))
    // Opened afresh, it starts at the start.
    expect(prompt()).toBe("Frame 1's prompt")
    expect(current()).toEqual([true, false, false])
    expect(tile()).toEqual(['true', 'false', 'false'])
    await toNewest(wrapper)
    expect(prompt()).toBe("Frame 3's prompt")
    expect(tile()).toEqual(['false', 'false', 'true'])
    // The newest isn't pictured: its picture's place says so.
    expect(wrapper.find('[data-not-pictured]').text()).toContain("Frame 3 isn't pictured")

    await wrapper.findAll('[data-tile]')[1].trigger('click')
    expect(prompt()).toBe("Frame 2's prompt")
    expect(current()).toEqual([false, true, false])
    expect(wrapper.find('[data-picture-image] img').attributes('src')).toBe(
      '/api/sessions/r1/images/frame-1.png',
    )
    // The Image Prompt is in the drawer, the picture's buttons on the picture; the story keeps
    // only Listen.
    const panel = wrapper.find('[data-frame-panel]')
    expect(panel.find('[data-picture-button]').text()).toBe('Write again')
    expect(wrapper.find('[data-picture-toolbar] [data-render-button]').text()).toBe('Re-render')
    expect(panel.text()).toContain('Elena by the stove.')
    const transcript = wrapper.find('[data-transcript]')
    expect(transcript.find('[data-picture-button]').exists()).toBe(false)
    expect(transcript.find('[data-render-button]').exists()).toBe(false)
    await panel.find('[data-picture-button]').trigger('click')
    await flushPromises()
    expect(api.queueJob).toHaveBeenCalledWith('r1', 'picture', 1)

    await wrapper.findAll('[data-reply]')[0].trigger('click')
    expect(prompt()).toBe("Frame 1's prompt")
  })

  it("pictures a Frame from its picture's empty place: its Image Prompt first, then the render", async () => {
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([frame(0, null, 'Get inside.'), {
        ...frame(1, 'Hi.', 'Sit.'),
        image: imageOf('Elena.'),
      }]),
    )
    const { wrapper } = await mountIt()
    // Frame 1, with no Image Prompt yet: it's written, then rendered.
    await wrapper.find('[data-picture-it]').trigger('click')
    await flushPromises()
    expect(vi.mocked(api.queueJob).mock.calls.map((c) => `${c[1]} ${c[2]}`)).toEqual([
      'picture 0',
      'render 0',
    ])
    vi.mocked(api.queueJob).mockClear()
    await toNewest(wrapper)
    await wrapper.find('[data-picture-it]').trigger('click')
    await flushPromises()
    expect(vi.mocked(api.queueJob).mock.calls.map((c) => `${c[1]} ${c[2]}`)).toEqual(['render 1'])
  })

  it('makes a Chain from the selected Frame once pictured, and opens it', async () => {
    const pictured = (index: number, extra = {}) => ({
      ...frame(index, index ? 'Thanks.' : null, 'Sit.'),
      image: imageOf('Elena by the stove.'),
      pictures: [picture(`frame-${index}.png`)],
      ...extra,
    })
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([
        pictured(0, { image: imageOf('Elena by the stove.', { blocked: 'no nudity' }) }),
        pictured(1),
        frame(2, 'Tea?', 'Sure.'),
      ]),
    )
    vi.mocked(api.chainFromFrame).mockResolvedValue({ id: 'ch', kind: 'chain' } as never)
    const { wrapper, router } = await mountIt()
    await toNewest(wrapper)
    const button = () => wrapper.find('[data-continue-chain]')
    // In the text box's ⋯ menu, not in the drawer; the newest isn't pictured yet, so nothing to
    // start from.
    expect(wrapper.find('[data-frame-panel] [data-continue-chain]').exists()).toBe(false)
    await openMenu(wrapper, '[data-more]')
    expect(button().attributes('disabled')).toBeDefined()
    expect(button().attributes('title')).toContain('Picture Frame 3 first')
    expect(button().text()).toBe('Chain from Frame 3')
    const tiles = () => wrapper.findAll('[data-tile]')
    await tiles()[0].trigger('click')
    expect(button().attributes('disabled')).toBeDefined()
    await tiles()[1].trigger('click')
    expect(button().text()).toBe('Chain from Frame 2')
    await button().trigger('click')
    await flushPromises()
    expect(api.chainFromFrame).toHaveBeenCalledWith('r1', 1)
    expect(router.currentRoute.value.path).toBe('/sessions/ch')
  })

  it('opens the drawer on the Look and Cast for review, and closes it once the scene begins', async () => {
    vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession(), cast })
    const { wrapper } = await mountIt()
    const drawer = () => wrapper.find('[data-drawer]')
    expect(drawer().attributes('data-drawer-tab')).toBe('cast')
    expect(drawer().isVisible()).toBe(true)
    const opened = roleplaySession([frame(0, null, 'Get inside.')])
    vi.mocked(roleplay.beginRoleplay).mockImplementation((_id, _after, onEvent) => {
      onEvent({ type: 'replied', frame: opened.frames[0], session: opened })
      return Promise.resolve()
    })
    await wrapper.find('[data-begin]').trigger('click')
    await flushPromises()
    expect(drawer().attributes('data-drawer-tab')).toBeUndefined()
    // Asked for again, it opens where it's asked, and the same button closes it.
    await wrapper.find('[data-open-prompt]').trigger('click')
    expect(drawer().attributes('data-drawer-tab')).toBe('prompt')
    expect(localStorage.getItem('roleplay-drawer')).toBe('prompt')
    await wrapper.find('[data-open-prompt]').trigger('click')
    expect(drawer().attributes('data-drawer-tab')).toBeUndefined()
  })

  it('restarts back to the Cast once confirmed, to begin again', async () => {
    vi.mocked(api.restartSession).mockResolvedValue({ ...roleplaySession([]), cast })
    vi.mocked(ask).mockReset().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-review]').exists()).toBe(false)
    // At the right of the Cast's heading, not under its fields.
    expect(wrapper.find('[data-cast] summary [data-restart]').exists()).toBe(true)
    await wrapper.find('[data-restart]').trigger('click')
    await flushPromises()
    expect(api.restartSession).not.toHaveBeenCalled()
    await wrapper.find('[data-restart]').trigger('click')
    await flushPromises()
    expect(api.restartSession).toHaveBeenCalledWith('r1')
    expect(wrapper.find('[data-review]').exists()).toBe(true)
    expect(wrapper.find('[data-restart]').exists()).toBe(false)
  })

  it('collapses each part of the Cast to its title and a preview, remembering the choice', async () => {
    const { wrapper } = await mountIt()
    const group = wrapper.find('[data-collapsible="roleplay.cast.character"]')
    expect(group.attributes('open')).toBeDefined()
    ;(group.element as HTMLDetailsElement).open = false
    await group.trigger('toggle')
    expect(group.attributes('open')).toBeUndefined()
    expect(group.find('summary').text()).toContain(cast.character.name)
    expect(localStorage.getItem('collapsed:roleplay.cast.character')).toBe('1')
  })

  it('keeps how the scene started read-only once begun, under At the start before the Character', async () => {
    const { wrapper } = await mountIt()
    const sections = wrapper.findAll('[data-cast-form] > details')
    expect(sections.map((d) => d.attributes('data-collapsible'))).toEqual([
      'roleplay.cast.start',
      'roleplay.cast.character',
      'roleplay.cast.others',
      'roleplay.cast.truths',
    ])
    const start = wrapper.find('[data-cast-start]')
    expect(start.attributes('open')).toBeUndefined()
    expect(start.find('summary').text()).toContain(`${cast.character.name}, ${cast.character.age}`)
    for (
      const field of [
        'character.name',
        'character.age',
        'character.appearance',
        'persona.name',
        'setting.place',
      ]
    ) {
      const box = start.find(`[data-field="${field}"]`)
      expect(box.attributes('disabled'), field).toBeDefined()
    }
    // Each part of it collapses, the boxes inside it don't; the Character's below still do.
    for (const part of ['character', 'persona', 'setting']) {
      expect(start.find(`[data-collapsible="roleplay.cast.start.${part}"]`).exists(), part).toBe(
        true,
      )
    }
    expect(start.find('[data-collapsible="character.appearance"]').exists()).toBe(false)
    expect(start.find('[data-collapsible="persona.role"]').exists()).toBe(false)
    expect(wrapper.find('[data-collapsible="character.personality"]').exists()).toBe(true)
    expect(wrapper.find('[data-field="character.personality"]').attributes('disabled'))
      .toBeUndefined()
    expect(wrapper.find('[data-cast-list="truths"] [data-add-item]').attributes('disabled'))
      .toBeUndefined()
  })

  it('lists the Truths a box each: one added is typed in, one removed is saved at once', async () => {
    const truths = ['Elena: She never leaves the light.', 'The gale lasts all night.']
    vi.mocked(api.getSession).mockResolvedValue({
      ...roleplaySession([frame(0, null, 'Get inside.')]),
      cast: { ...cast, truths },
    })
    vi.mocked(roleplay.saveCast).mockImplementation((_id, c) =>
      Promise.resolve({ ...roleplaySession([frame(0, null, 'Get inside.')]), cast: c })
    )
    const { wrapper } = await mountIt()
    const list = () => wrapper.find('[data-cast-list="truths"]')
    expect(list().findAll('[data-item]').map((b) => (b.element as HTMLTextAreaElement).value))
      .toEqual(truths)

    await list().findAll('[data-remove-item]')[0].trigger('click')
    await flushPromises()
    expect(roleplay.saveCast).toHaveBeenLastCalledWith('r1', { ...cast, truths: [truths[1]] })

    await list().find('[data-add-item]').trigger('click')
    await list().findAll('[data-item]')[1].setValue('No ship comes.')
    await wrapper.find('[data-cast-form]').trigger('focusout')
    await flushPromises()
    expect(roleplay.saveCast).toHaveBeenLastCalledWith('r1', {
      ...cast,
      truths: [truths[1], 'No ship comes.'],
    })
  })

  it('edits all of the Cast while it is reviewed, before the scene begins', async () => {
    vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession([]), cast })
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-field="persona.name"]').exists()).toBe(true)
    expect(wrapper.find('[data-field="setting.place"]').exists()).toBe(true)
    expect(wrapper.find('[data-field="character.age"]').attributes('min')).toBeUndefined()
    expect(wrapper.find('[data-cast-start]').exists()).toBe(false)
  })

  it('saves an edited Cast once the focus leaves it', async () => {
    vi.mocked(roleplay.saveCast).mockImplementation((_id, c) =>
      Promise.resolve({ ...roleplaySession([frame(0, null, 'Get inside.')]), cast: c })
    )
    const { wrapper } = await mountIt()
    await wrapper.find('[data-field="character.goal"]').setValue('Leave town.')
    expect(wrapper.find('[data-cast-form] [data-save-status]').text()).toContain(
      'Saves when you click away',
    )
    await wrapper.find('[data-cast-form]').trigger('focusout')
    await flushPromises()
    expect(roleplay.saveCast).toHaveBeenCalledWith('r1', {
      ...cast,
      character: { ...cast.character, goal: 'Leave town.' },
    })
    expect(wrapper.find('[data-cast-form] [data-save-status]').text())
      .toContain('Saved · applies from the next reply')
  })

  const look = {
    subjects: [{ name: 'Elena', identity: 'Elena, 38.' }, { name: 'Cal', identity: 'Cal, 25.' }],
    style: 'Oil painting.',
  }
  const job = (extra: Partial<roleplay.Job>): roleplay.Job => ({
    id: 'j1',
    machine: 'here',
    kind: 'picture',
    frameIndex: 0,
    status: 'queued',
    createdAt: '2026-09-27T00:00:00.000Z',
    ...extra,
  })

  describe('the Look in the Cast review', () => {
    const reviewing = (extra: Partial<roleplay.RoleplaySession> = {}) => ({
      ...roleplaySession(),
      cast,
      ...extra,
    })

    it("shows the Look being written while the Cast is reviewed, and Begin needn't wait", async () => {
      vi.mocked(api.getSession).mockResolvedValue(reviewing())
      vi.mocked(api.listJobs).mockResolvedValue([
        job({ kind: 'look', status: 'running', phase: 'text' }),
      ])
      const { wrapper } = await mountIt()
      const section = wrapper.find('[data-look-section]')
      expect(section.classes()).toContain('render-sweep')
      expect(section.find('[data-look-job]').text()).toContain('Writing the Look…')
      expect(section.find('[data-write-look]').exists()).toBe(false)
      expect(wrapper.find('[data-begin]').attributes('disabled')).toBeUndefined()
    })

    it('offers to write the Look when it has none and none is being written', async () => {
      vi.mocked(api.getSession).mockResolvedValue(reviewing())
      vi.mocked(api.listJobs).mockResolvedValue([
        job({ kind: 'look', status: 'failed', error: 'Ollama is not running' }),
      ])
      const { wrapper } = await mountIt()
      const section = wrapper.find('[data-look-section]')
      expect(section.classes()).not.toContain('render-sweep')
      expect(section.find('[data-look-job]').text()).toContain('Dismiss')
      await section.find('[data-write-look]').trigger('click')
      await flushPromises()
      expect(api.queueJob).toHaveBeenCalledWith('r1', 'look', 0)
    })

    it("asks whether the Look follows when the Cast's start changed after it was written", async () => {
      vi.mocked(api.getSession).mockResolvedValue(reviewing({ look, lookBehindCast: true }))
      vi.mocked(roleplay.saveLook).mockResolvedValue(reviewing({ look }))
      const { wrapper } = await mountIt()
      expect(wrapper.find('[data-look-behind]').text()).toContain(
        'The Cast has changed since the Look was written.',
      )
      await wrapper.find('[data-look-behind] [data-write-look]').trigger('click')
      await flushPromises()
      expect(api.queueJob).toHaveBeenCalledWith('r1', 'look', 0)
      // Kept as it is: saved, it's taken to fit, and the question goes.
      await wrapper.find('[data-keep-look]').trigger('click')
      await flushPromises()
      expect(roleplay.saveLook).toHaveBeenCalledWith('r1', look)
      expect(wrapper.find('[data-look-behind]').exists()).toBe(false)
    })
  })

  describe('voices', () => {
    const voice = { description: 'A gruff woman of forty.', ref: 'voice-aaaaaaaa.wav' }
    const spoken = (ref = voice.ref) => ({
      ...frame(0, null, 'Get inside.'),
      speech: {
        file: 'speech-0-bbbbbbbb.wav',
        ref,
        timings: { audio: 1.2 },
        delivery: { pace: 'slow' as const, sound: 'sigh' as const },
      },
    })
    let played: string[]
    beforeEach(() => {
      played = []
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(
        function (this: HTMLMediaElement) {
          played.push(this.src.replace(/^.*\/images\//, ''))
          return Promise.resolve()
        },
      )
      vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
      vi.mocked(api.queueJob).mockReset().mockResolvedValue([])
    })
    afterEach(() => vi.restoreAllMocks())

    it('speaks a line on Listen, then plays it once it is ready', async () => {
      vi.useFakeTimers()
      vi.mocked(api.queueJob).mockResolvedValue([
        job({ kind: 'speak', status: 'running', phase: 'audio' }),
      ])
      const { wrapper } = await mountIt()
      await wrapper.find('[data-listen]').trigger('click')
      await flushPromises()
      expect(api.queueJob).toHaveBeenCalledWith('r1', 'speak', 0)
      expect(wrapper.find('[data-frame-job]').text()).toContain('Listen · Designing the voice…')
      expect(wrapper.find('[data-listen]').attributes('disabled')).toBeDefined()

      vi.mocked(api.listJobs).mockResolvedValue([])
      vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession([spoken()]), cast, voice })
      await vi.advanceTimersByTimeAsync(1100)
      await flushPromises()
      expect(played).toEqual(['speech-0-bbbbbbbb.wav'])
      expect(wrapper.find('[data-listen]').attributes('aria-label')).toBe('Stop')
    })

    it('plays a line already spoken, and speaks again one spoken in an earlier voice', async () => {
      vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession([spoken()]), cast, voice })
      const { wrapper } = await mountIt()
      await wrapper.find('[data-listen]').trigger('click')
      await flushPromises()
      expect([played, vi.mocked(api.queueJob).mock.calls]).toEqual([
        ['speech-0-bbbbbbbb.wav'],
        [],
      ])
      expect(wrapper.find('[data-delivery]').text()).toBe('· slowly, with a sigh')

      vi.mocked(api.getSession).mockResolvedValue({
        ...roleplaySession([spoken('voice-cccccccc.wav')]),
        cast,
        voice,
      })
      const { wrapper: other } = await mountIt()
      vi.mocked(api.queueJob).mockResolvedValue([job({ kind: 'speak' })])
      expect(other.find('[data-listen]').attributes('title')).toContain('earlier voice')
      await other.find('[data-listen]').trigger('click')
      await flushPromises()
      expect(api.queueJob).toHaveBeenCalledWith('r1', 'speak', 0)
    })

    it('says a line was spoken as written when directing it failed, and speaks it again', async () => {
      const { delivery: _, ...plain } = spoken().speech
      vi.mocked(api.getSession).mockResolvedValue({
        ...roleplaySession([{
          ...spoken(),
          speech: { ...plain, undirected: 'Ollama: llama-server process has terminated' },
        }]),
        cast,
        voice,
      })
      const { wrapper } = await mountIt()
      const note = wrapper.find('[data-undirected]')
      expect(note.text()).toContain('spoken as written')
      expect(note.attributes('title')).toContain('llama-server process has terminated')
      vi.mocked(api.queueJob).mockResolvedValue([job({ kind: 'speak' })])
      await note.find('[data-speak-again]').trigger('click')
      await flushPromises()
      expect(api.queueJob).toHaveBeenCalledWith('r1', 'speak', 0)
      // A directed line has no such note.
      vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession([spoken()]), cast, voice })
      const { wrapper: directed } = await mountIt()
      expect(directed.find('[data-undirected]').exists()).toBe(false)
    })

    it('speaks a thought on its own Listen', async () => {
      vi.useFakeTimers()
      vi.mocked(api.queueJob).mockResolvedValue([
        job({ kind: 'speak-thought', status: 'running', phase: 'audio' }),
      ])
      const { wrapper } = await mountIt()
      await wrapper.find('[data-listen-thought]').trigger('click')
      await flushPromises()
      expect(api.queueJob).toHaveBeenCalledWith('r1', 'speak-thought', 0)
      expect(wrapper.find('[data-frame-job]').text()).toContain('Listen to thought')

      vi.mocked(api.listJobs).mockResolvedValue([])
      vi.mocked(api.getSession).mockResolvedValue({
        ...roleplaySession([{
          ...frame(0, null, 'Get inside.'),
          thoughtSpeech: { file: 'thought-0-cccccccc.wav', ref: voice.ref, timings: { audio: 2 } },
        }]),
        cast,
        voice,
      })
      await vi.advanceTimersByTimeAsync(1100)
      await flushPromises()
      expect(played).toEqual(['thought-0-cccccccc.wav'])
      expect(wrapper.find('[data-listen-thought]').attributes('aria-label')).toBe('Stop')
      expect(wrapper.find('[data-listen]').attributes('aria-label')).toBe('Listen')
    })

    it('has nothing to Listen to in a line of only "…"', async () => {
      vi.mocked(api.getSession).mockResolvedValue(roleplaySession([frame(0, null, '...')]))
      const { wrapper } = await mountIt()
      expect(wrapper.find('[data-listen]').exists()).toBe(false)
    })

    it('asks for each new reply to be spoken and rendered as its switches say, the server queueing them', async () => {
      vi.mocked(api.queueJob).mockClear()
      const done = roleplaySession([frame(0, null, 'Get inside.'), frame(1, 'Hello.', 'Sit.')])
      vi.mocked(roleplay.sendMessage).mockImplementation((_id, _text, _after, onEvent) => {
        onEvent({ type: 'replied', frame: done.frames[1], session: done })
        return Promise.resolve()
      })
      const { wrapper } = await mountIt()
      const send = async (text: string) => {
        vi.mocked(roleplay.sendMessage).mockClear()
        await wrapper.find('textarea').setValue(text)
        await buttonNamed(wrapper, 'Send').trigger('click')
        await flushPromises()
        return vi.mocked(roleplay.sendMessage).mock.calls[0][2]
      }
      // The switches are behind the Session's models and switches, in its bar.
      await openMenu(wrapper, '[data-session-settings-button]')
      expect((wrapper.find('[data-render-replies] input').element as HTMLInputElement).checked)
        .toBe(false)
      expect(await send('Hello.')).toEqual({ speak: false, render: false, direct: false })
      await openMenu(wrapper, '[data-session-settings-button]')
      await wrapper.find('[data-render-replies] input').setValue(true)
      await wrapper.find('[data-autoplay] input').setValue(true)
      expect(await send('Hello.')).toEqual({ speak: true, render: true, direct: false })
      // The page queues none of it itself (ADR 0031).
      expect(api.queueJob).not.toHaveBeenCalled()
    })

    it('renders all that need it, picturing first the Frames without an Image Prompt', async () => {
      const pictured = (index: number, extra: Partial<roleplay.RoleplayFrame> = {}) => ({
        ...frame(index, index ? 'Hello.' : null, 'Sit.'),
        image: imageOf(`Prompt ${index}.`),
        ...extra,
      })
      vi.mocked(api.getSession).mockResolvedValue(roleplaySession([
        pictured(0, { pictures: [picture('frame-0-aaaaaaaa.png')] }),
        pictured(1),
        frame(2, 'Hello.', 'Sit.'),
        pictured(3, { image: imageOf('Prompt 3.', { blocked: 'restraint' }) }),
        // By another Image Model than the Roleplay's.
        pictured(4, {
          pictures: [picture('frame-4-aaaaaaaa.png', { imageModel: 'flux2-klein-4b' })],
        }),
      ]))
      const queued: api.Job[] = []
      vi.mocked(api.queueJob).mockReset().mockImplementation((_id, kind, frameIndex) => {
        queued.push(job({ id: `${kind}${frameIndex}`, kind, frameIndex }))
        return Promise.resolve([...queued])
      })
      const { wrapper } = await mountIt()
      // Under the Image Model, with how many it would render.
      await openMenu(wrapper, '[data-session-settings-button]')
      expect(wrapper.find('[data-image-model-to-render]').text()).toContain('3 Frames to render')
      await wrapper.find('[data-image-model-render-all]').trigger('click')
      await flushPromises()
      expect(vi.mocked(api.queueJob).mock.calls.map((c) => `${c[1]} ${c[2]}`)).toEqual([
        'picture 2',
        'render 1',
        'render 2',
        'render 4',
      ])
      expect(wrapper.find('[data-image-model-to-render]').exists()).toBe(false)
      // Each Frame's tile shows the work waiting on it.
      expect(wrapper.findAll('[data-tile]').map((t) => t.attributes('data-rendering'))).toEqual([
        undefined,
        'queued',
        'queued',
        undefined,
        'queued',
      ])
    })

    it('sweeps every Frame with a job running, as jobs on different machines run at once', async () => {
      vi.mocked(api.getSession).mockResolvedValue(
        roleplaySession([frame(0, null, 'Get inside.'), frame(1, 'Thanks.', 'Sit.')]),
      )
      vi.mocked(api.listJobs).mockResolvedValue([
        job({ id: 'u', kind: 'upscale', frameIndex: 0, status: 'running', phase: 'image' }),
        job({ id: 'r', kind: 'render', frameIndex: 1, status: 'running', phase: 'image' }),
      ])
      const { wrapper } = await mountIt()
      const tiles = wrapper.findAll('[data-tile]')
      expect(tiles.map((t) => t.classes().includes('render-sweep'))).toEqual([true, true])
      // And the picture shown, the newest's.
      expect(wrapper.find('[data-picture]').classes()).toContain('render-sweep')
    })

    it('cancels the render queued behind a picture with it', async () => {
      const picture = job({ id: 'p', kind: 'picture', frameIndex: 0, status: 'running' })
      const render = job({ id: 'r', kind: 'render', frameIndex: 0, status: 'queued' })
      vi.mocked(api.listJobs).mockResolvedValue([picture, render])
      vi.mocked(api.cancelJob).mockResolvedValue([render])
      const { wrapper } = await mountIt()
      await wrapper.find('[data-jobs-line]').trigger('click')
      const cancel = wrapper.find('[data-frame-job] [title="Cancel"]')
      await cancel.trigger('click')
      await flushPromises()
      expect(vi.mocked(api.cancelJob).mock.calls).toEqual([['r1', 'p'], ['r1', 'r']])
    })

    it('edits the voice, designs it again, and plays it', async () => {
      vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession([spoken()]), cast, voice })
      vi.mocked(roleplay.saveVoice).mockResolvedValue({
        ...roleplaySession([spoken()]),
        cast,
        voice: { description: 'A deep man.' },
      })
      vi.mocked(api.queueJob).mockResolvedValue([
        job({ kind: 'voice', status: 'running', phase: 'audio' }),
      ])
      const { wrapper } = await mountIt()
      const panel = wrapper.find('[data-voice]')
      expect(panel.classes()).not.toContain('render-sweep')
      await panel.find('[data-play-voice]').trigger('click')
      await flushPromises()
      expect(played).toEqual(['voice-aaaaaaaa.wav'])

      await panel.find('[data-field="voice.description"]').setValue('A deep man.')
      await panel.trigger('submit')
      await flushPromises()
      expect(roleplay.saveVoice).toHaveBeenCalledWith('r1', 'A deep man.')
      expect(api.queueJob).toHaveBeenCalledWith('r1', 'voice', 0)
      expect(wrapper.find('[data-voice-job]').text()).toContain('Designing the voice…')
      // Its panel's border sweeps meanwhile; not before.
      expect(wrapper.find('[data-voice]').classes()).toContain('render-sweep')
      // Designing the voice is the Roleplay's, not the opening Frame's.
      expect(wrapper.find('[data-frame-job]').exists()).toBe(false)
      expect(wrapper.find('[data-reply]').classes()).not.toContain('render-sweep')
    })

    it('collapses the voice to its heading and description, remembering the choice', async () => {
      vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession([spoken()]), cast, voice })
      const { wrapper } = await mountIt()
      const section = wrapper.find('[data-collapsible="roleplay.voice"]')
      ;(section.element as HTMLDetailsElement).open = false
      await section.trigger('toggle')
      expect(section.attributes('open')).toBeUndefined()
      expect(section.find('summary').text()).toContain(voice.description)
      expect(localStorage.getItem('collapsed:roleplay.voice')).toBe('1')
    })
  })

  it('queues picturing, shows it on the Frame, and shows the result once the job is done', async () => {
    vi.useFakeTimers()
    vi.mocked(api.queueJob).mockResolvedValue([job({ status: 'running', phase: 'text' })])
    const { wrapper } = await mountIt()
    await wrapper.find('[data-picture-button]').trigger('click')
    await flushPromises()
    expect(api.queueJob).toHaveBeenCalledWith('r1', 'picture', 0)
    expect(wrapper.find('[data-picture]').classes()).toContain('render-sweep')
    expect(wrapper.find('[data-jobs-line]').text()).toContain(
      'Picture · Picturing this moment…',
    )
    expect(wrapper.find('[data-picture-button]').attributes('disabled')).toBeDefined()
    // The conversation carries on meanwhile: the text box and Send stay usable.
    const box = wrapper.find('textarea:not([data-field])')
    expect(box.attributes('disabled')).toBeUndefined()
    await box.setValue('Next move')
    expect(buttonNamed(wrapper, 'Send').attributes('disabled')).toBeUndefined()

    // The job finishes: the queue empties and the Roleplay reloads with the picture.
    vi.mocked(api.listJobs).mockResolvedValue([])
    vi.mocked(api.getSession).mockResolvedValue({
      ...roleplaySession([{
        ...frame(0, null, 'Get inside.'),
        image: imageOf('Elena, 38. She waits. Oil painting.', {
          shown: ['Elena', 'the barkeep'],
          written: { model: 'gemma4', seconds: 24.6 },
        }),
      }]),
      look,
    })
    await vi.advanceTimersByTimeAsync(1100)
    await flushPromises()
    expect(wrapper.find('[data-picture]').classes()).not.toContain('render-sweep')
    expect(wrapper.find('[data-jobs-line]').exists()).toBe(false)
    expect(wrapper.find('[data-image-prompt]').text()).toContain('Elena, 38. She waits.')
    expect(wrapper.findAll('[data-shown-name]').map((p) => p.text())).toEqual([
      'Elena',
      'the barkeep',
    ])
    expect(await timingsOf(wrapper)).toContain('Pictured in 24.6 s by gemma4')
    expect(wrapper.find('[data-picture-button]').text()).toBe('Write again')

    vi.mocked(roleplay.saveLook).mockResolvedValue({ ...roleplaySession(), look })
    // The Look lists its people; their names come from the Cast, so they aren't edited, no one is
    // added by hand, and the Character and Persona can't be removed.
    expect(wrapper.findAll('[data-look] [data-subject]')).toHaveLength(2)
    expect(wrapper.find('[data-look] [data-subject-name]').exists()).toBe(false)
    expect(wrapper.find('[data-look] [data-add-subject]').exists()).toBe(false)
    expect(wrapper.findAll('[data-look] button').map((b) => b.text())).not.toContain('Remove')
    await wrapper.findAll('[data-look] textarea').at(-1)!.setValue('Ink.')
    await wrapper.find('[data-look]').trigger('submit')
    await flushPromises()
    expect(roleplay.saveLook).toHaveBeenCalledWith('r1', { ...look, style: 'Ink.' })
  })

  it('shows rendering progress on the picture, and the picture once rendered', async () => {
    vi.useFakeTimers()
    const pictured = { ...frame(0, null, 'Get inside.'), image: imageOf('Elena. Ink.') }
    vi.mocked(api.getSession).mockResolvedValue({ ...roleplaySession([pictured]), look })
    vi.mocked(api.listJobs).mockResolvedValue([
      job({ kind: 'render', status: 'running', phase: 'image', progress: { step: 2, total: 4 } }),
      job({ id: 'j2', kind: 'upscale' }),
    ])
    const { wrapper } = await mountIt()
    // One line: what runs, how far along, and how many more wait; a bar along the top.
    expect(wrapper.find('[data-jobs-line]').text()).toBe(
      'Render · Rendering… step 2 of 4 · 1 waiting',
    )
    expect(wrapper.find('[data-jobs-progress] span').attributes('style')).toContain('width: 50%')
    // The line says so; the picture's place says nothing more.
    expect(wrapper.find('[data-not-pictured]').text()).not.toContain('Frame 1')
    expect(wrapper.find('[data-picture-it]').exists()).toBe(false)
    // Clicked, it lists each.
    await wrapper.find('[data-jobs-line]').trigger('click')
    const lines = wrapper.findAll('[data-frame-job]').map((l) => l.text())
    expect(lines[0]).toContain('Render · Rendering… step 2 of 4')
    expect(lines[1]).toContain('Upscale · Queued')

    vi.mocked(api.listJobs).mockResolvedValue([])
    vi.mocked(api.getSession).mockResolvedValue({
      ...roleplaySession([{ ...pictured, pictures: [picture('frame-0-aaaaaaaa.png')] }]),
      look,
    })
    await vi.advanceTimersByTimeAsync(1100)
    await flushPromises()
    expect(wrapper.find('[data-picture-image] img').attributes('src')).toBe(
      '/api/sessions/r1/images/frame-0-aaaaaaaa.png',
    )
    expect(wrapper.find('[data-render-button]').text()).toBe('Re-render')
    // Clicking the picture opens it in the viewer, not a new tab.
    await wrapper.find('[data-picture-image]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-image-viewer] [data-image-frame]').exists()).toBe(true)
  })

  it('says when a job is downloading its model, the first time it is used', async () => {
    vi.mocked(api.listJobs).mockResolvedValue([
      job({ kind: 'speak', status: 'running', phase: 'download' }),
    ])
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-frame-job]').text()).toContain(
      'Listen · Downloading the model (first use only)…',
    )
  })

  it("shows a Frame's jobs on its picture: each can be cancelled, a failure retried", async () => {
    const failed = job({ id: 'j3', status: 'failed', error: "Frame 0 isn't pictured yet" })
    vi.mocked(api.listJobs).mockResolvedValue([failed])
    vi.mocked(api.retryJob).mockResolvedValue([job({ id: 'j3', status: 'running' })])
    const { wrapper } = await mountIt()
    // A failure stays on the line with Retry.
    expect(wrapper.find('[data-jobs-line]').text()).toBe(
      "Picture failed: Frame 0 isn't pictured yet",
    )
    await wrapper.find('[data-jobs-line-retry]').trigger('click')
    await flushPromises()
    expect(api.retryJob).toHaveBeenCalledWith('r1', 'j3')
    expect(wrapper.find('[data-jobs-line-retry]').exists()).toBe(false)

    // Several: Cancel all cancels this Frame's, one by one.
    vi.mocked(api.listJobs).mockResolvedValue([
      job({ status: 'running' }),
      job({ id: 'j2', kind: 'render' }),
    ])
    vi.mocked(api.cancelJob).mockResolvedValue([])
    const { wrapper: two } = await mountIt()
    await two.find('[data-jobs-line]').trigger('click')
    expect(two.findAll('[data-frame-job]')).toHaveLength(2)
    await two.find('[data-cancel-frame-jobs]').trigger('click')
    await flushPromises()
    expect(vi.mocked(api.cancelJob).mock.calls.map((c) => c[1])).toEqual(['j1', 'j2'])
  })

  it("hides what's off: voices, pictures and SHARP here, keeping TripoSplat", async () => {
    const off = (reason: string) => ({ available: false, reason })
    vi.mocked(api.getSettingsOptions).mockResolvedValue({
      features: { ...ALL_AVAILABLE, voices: off('mlx-audio'), images: off('mflux') },
    } as api.SettingsOptions)
    vi.mocked(api.getSettings).mockResolvedValue({
      features: { ...ALL_ON, scenes: false },
    } as api.Settings)
    await useFeatures().refreshFeatures()
    const rendered = {
      ...frame(0, null, 'Get inside.'),
      pictures: [picture('frame-0-aaaaaaaa.png')],
    }
    vi.mocked(api.getSession).mockResolvedValue(roleplaySession([rendered]))
    const { wrapper } = await mountIt()
    await openMenu(wrapper, '[data-session-settings-button]')
    await openMenu(wrapper, '[data-3d-menu-button]')
    for (
      const gone of [
        '[data-autoplay]',
        '[data-render-replies]',
        '[data-listen]',
        '[data-render-button]',
        '[data-upscale-button]',
        '[data-scene-button]',
        'form[data-voice]',
      ]
    ) {
      expect([gone, wrapper.find(gone).exists()]).toEqual([gone, false])
    }
    expect(wrapper.find('[data-figure-button]').exists()).toBe(true)
    // Picturing needs only the Text Model.
    expect(wrapper.find('[data-picture-button]').exists()).toBe(true)
    // The picture it already has still opens.
    expect(wrapper.find('[data-picture-image]').exists()).toBe(true)
    // Everything back on, for the other tests.
    vi.mocked(api.getSettingsOptions).mockResolvedValue(
      { features: ALL_AVAILABLE } as api.SettingsOptions,
    )
    vi.mocked(api.getSettings).mockResolvedValue({ features: ALL_ON } as api.Settings)
    await useFeatures().refreshFeatures()
  })

  it('has Music only while Music is on in Settings', async () => {
    const off = await mountIt()
    expect(off.wrapper.find('[data-open-music]').exists()).toBe(false)
    expect(off.wrapper.find('[data-drawer-button="music"]').exists()).toBe(false)
    expect(off.wrapper.find('[data-music-panel]').exists()).toBe(false)
    off.wrapper.unmount()

    vi.mocked(api.getSettings).mockResolvedValue({ features: ALL_ON, music: true } as api.Settings)
    await useFeatures().refreshFeatures()
    const on = await mountIt()
    // A button in the Session's bar, opening the drawer at its tab.
    await on.wrapper.find('[data-open-music]').trigger('click')
    expect(on.wrapper.find('[data-drawer]').attributes('data-drawer-tab')).toBe('music')
    expect(on.wrapper.find('[data-drawer-button="music"]').text()).toBe('Music')
    // Score as you play has each new Reply's music directed.
    await openMenu(on.wrapper, '[data-session-settings-button]')
    await on.wrapper.find('[data-score-as-you-play] input').setValue(true)
    vi.mocked(roleplay.sendMessage).mockResolvedValue()
    await on.wrapper.find('textarea').setValue('Hello.')
    await buttonNamed(on.wrapper, 'Send').trigger('click')
    await flushPromises()
    expect(vi.mocked(roleplay.sendMessage).mock.calls[0][2]).toEqual({
      speak: false,
      render: false,
      direct: true,
    })
    expect(on.wrapper.find('[data-music-panel] [data-write-score]').exists()).toBe(true)
    vi.mocked(api.getSettings).mockResolvedValue({ features: ALL_ON } as api.Settings)
    await useFeatures().refreshFeatures()
  })

  it('scores the whole Roleplay from the Music tab too, where a Frame says it is not directed', async () => {
    vi.mocked(api.getSettings).mockResolvedValue({ features: ALL_ON, music: true } as api.Settings)
    await useFeatures().refreshFeatures()
    vi.mocked(api.queueJob).mockReset().mockResolvedValue([
      job({ kind: 'score-roleplay', status: 'running', frameIndex: 0 }),
    ])
    const { wrapper } = await mountIt()
    await wrapper.find('[data-open-music]').trigger('click')
    expect(wrapper.find('[data-score-all-link]').text()).toBe('Score the Roleplay')
    await wrapper.find('[data-score-all-link]').trigger('click')
    await flushPromises()
    expect(api.queueJob).toHaveBeenCalledWith('r1', 'score-roleplay', 0)
    expect(wrapper.find('[data-not-directed]').text()).toBe('Scoring the Roleplay…')
    vi.mocked(api.getSettings).mockResolvedValue({ features: ALL_ON } as api.Settings)
    await useFeatures().refreshFeatures()
  })

  it('scores the whole Roleplay with hindsight in the ⋯ menu, once confirmed if it has Cues', async () => {
    const off = await mountIt()
    await openMenu(off.wrapper, '[data-more]')
    expect(off.wrapper.find('[data-score-all]').exists()).toBe(false)
    off.wrapper.unmount()

    vi.mocked(api.getSettings).mockResolvedValue({ features: ALL_ON, music: true } as api.Settings)
    await useFeatures().refreshFeatures()
    const cue = { id: 'cue-1', start: 0, entry: 'gentle', reading: 'Wary.', line: '' } as const
    vi.mocked(api.getSession).mockResolvedValue({
      ...roleplaySession([frame(0, null, 'Get inside.')]),
      cues: [cue],
    })
    vi.mocked(api.queueJob).mockReset().mockResolvedValue([
      job({ kind: 'score-roleplay', status: 'running', frameIndex: 0 }),
    ])
    vi.mocked(ask).mockReset().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    const { wrapper } = await mountIt()
    await openMenu(wrapper, '[data-more]')
    expect(wrapper.find('[data-score-all]').text()).toBe('Score the Roleplay')
    await wrapper.find('[data-score-all]').trigger('click')
    await flushPromises()
    expect(api.queueJob).not.toHaveBeenCalled()
    await openMenu(wrapper, '[data-more]')
    await wrapper.find('[data-score-all]').trigger('click')
    await flushPromises()
    expect(api.queueJob).toHaveBeenCalledWith('r1', 'score-roleplay', 0)
    await openMenu(wrapper, '[data-more]')
    expect(wrapper.find('[data-score-all]').text()).toBe('Scoring…')
    // The Roleplay's job, not Frame 1's.
    expect(wrapper.find('[data-jobs-line]').exists()).toBe(false)
    vi.mocked(api.getSettings).mockResolvedValue({ features: ALL_ON } as api.Settings)
    await useFeatures().refreshFeatures()
  })

  it('offers each picture in 3D by model: SHARP for the scene, TripoSplat and LiTo for the person', async () => {
    const image = 'frame-0-aaaaaaaa.png'
    const rendered = { ...frame(0, null, 'Get inside.'), pictures: [picture(image)] }
    vi.mocked(api.getSession).mockResolvedValue(roleplaySession([rendered]))
    vi.mocked(api.queueJob).mockResolvedValue([
      job({ kind: 'scene', status: 'running', phase: 'image' }),
    ])
    const { wrapper } = await mountIt()
    // In the picture's 3D menu.
    const menu = () => openMenu(wrapper, '[data-3d-menu-button]')
    await menu()
    expect(wrapper.find('[data-scene-button]').text()).toBe('SHARP')
    expect(wrapper.find('[data-figure-button]').text()).toBe('TripoSplat')
    expect(wrapper.find('[data-lito-button]').text()).toBe('LiTo')
    await wrapper.find('[data-scene-button]').trigger('click')
    await flushPromises()
    expect(api.queueJob).toHaveBeenCalledWith('r1', 'scene', 0)
    expect(wrapper.find('[data-jobs-line]').text()).toContain('SHARP · Making the 2.5D scene…')
    // The menu's button says it's at work.
    expect(wrapper.find('[data-3d-menu-button] [data-icon="spinner"]').exists()).toBe(true)
    await menu()
    expect(wrapper.find('[data-scene-button]').attributes('disabled')).toBeDefined()
    await wrapper.find('[data-figure-button]').trigger('click')
    await flushPromises()
    expect(api.queueJob).toHaveBeenLastCalledWith('r1', 'figure', 0)
    await menu()
    await wrapper.find('[data-lito-button]').trigger('click')
    await flushPromises()
    expect(api.queueJob).toHaveBeenLastCalledWith('r1', 'lito', 0)
    wrapper.unmount()

    // Once made, each is viewed; a scene made before the upscale can be made again from it.
    const scene = {
      file: 'scene-0-bbbbbbbb.ply',
      from: image,
      splats: 9,
      pivot: 1.2,
      fov: 54,
      aspect: 1,
      timings: { scene: 6 },
    }
    const figure = {
      file: 'figure-0-cccccccc.ply',
      from: image,
      splats: 8,
      timings: { figure: 70 },
    }
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([{
        ...rendered,
        pictures: [picture(image, {
          upscaled: 'frame-0-aaaaaaaa-2048.png',
          scene,
          figure,
          lito: { ...figure, file: 'lito-0-dddddddd.ply' },
        })],
      }]),
    )
    vi.mocked(api.listJobs).mockResolvedValue([])
    const again = (await mountIt()).wrapper
    const againMenu = () => openMenu(again, '[data-3d-menu-button]')
    // Its button counts what's made.
    expect(again.find('[data-3d-menu-button]').text()).toContain('3D3')
    await againMenu()
    expect(again.find('[data-scene-button]').text()).toBe('SHARP again from upscale')
    expect(again.find('[data-figure-button]').exists()).toBe(false)
    await again.find('[data-view-scene]').trigger('click')
    await flushPromises()
    const viewers = () => again.findAll('[data-scene-viewer]')
    expect(viewers()[0].text()).toContain('Frame 1 · SHARP, 2.5D')
    // No WebGL here, so it fails, once three and Spark have loaded: a wait of its own on a cold start.
    await vi.waitFor(() => expect(viewers()[0].text()).toContain("Couldn't show the scene"))
    await againMenu()
    await again.find('[data-view-figure]').trigger('click')
    await flushPromises()
    expect(viewers()[1].text()).toContain('Frame 1 · TripoSplat, 3D')
    await againMenu()
    expect(again.find('[data-lito-button]').exists()).toBe(false)
    await again.find('[data-view-lito]').trigger('click')
    await flushPromises()
    expect(viewers()[1].text()).toContain('Frame 1 · LiTo, 3D')
  })

  it('steps through the rendered Frames in the viewer, picking each and scrolling the story to it', async () => {
    const withImage = (index: number, message: string | null) => ({
      ...frame(index, message, `Line ${index}.`),
      pictures: [picture(`frame-${index}-aaaaaaaa.png`)],
    })
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([withImage(0, null), frame(1, 'Hi.', 'No picture.'), withImage(2, 'Go.')]),
    )
    const { wrapper } = await mountIt()
    await toNewest(wrapper)
    const story = wrapper.find('[data-transcript]').element as HTMLElement
    story.scrollTo = vi.fn()
    await wrapper.find('[data-picture-image]').trigger('click')
    await flushPromises()
    const viewer = () => wrapper.find('[data-image-viewer]')
    expect(viewer().find('[data-viewer-label]').text()).toBe('Frame 3 · 2 of 2')
    expect(viewer().find('[data-next]').attributes('disabled')).toBeDefined()

    // ← skips Frame 2, which has no picture.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    await flushPromises()
    await flushPromises()
    expect(viewer().find('[data-viewer-label]').text()).toBe('Frame 1 · 1 of 2')
    expect(viewer().find('[data-image-frame] img').attributes('src')).toBe(
      '/api/sessions/r1/images/frame-0-aaaaaaaa.png',
    )
    expect(story.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'smooth' }))
    expect(wrapper.find('[data-tile="0"]').attributes('aria-current')).toBe('true')
  })

  it('keeps picking the Frame being read while a flick glides on, long after the touch', async () => {
    vi.mocked(api.getSession).mockResolvedValue(
      roleplaySession([0, 1, 2, 3].map((i) => frame(i, i ? 'Hi.' : null, `Line ${i}.`))),
    )
    const { wrapper } = await mountIt()
    const story = wrapper.find('[data-transcript]')
    const list = story.element as HTMLElement
    // Four exchanges of 400 px, in a view of 400.
    Object.defineProperties(list, {
      scrollHeight: { value: 1600 },
      clientHeight: { value: 400 },
      scrollTop: { value: 0, writable: true },
    })
    list.getBoundingClientRect = () => ({ top: 0, bottom: 400 }) as DOMRect
    for (const el of list.querySelectorAll<HTMLElement>('[data-exchange]')) {
      const top = Number(el.dataset.exchange) * 400
      el.getBoundingClientRect = () =>
        ({ top: top - list.scrollTop, bottom: top + 400 - list.scrollTop }) as DOMRect
    }
    const start = Date.now()
    const now = vi.spyOn(Date, 'now').mockReturnValue(start)
    const picked = () =>
      wrapper.find('[data-transcript] [aria-current="true"]').attributes('data-exchange')
    await story.trigger('touchmove')
    // 1.5 s of gliding, a step every 100 ms, to the third exchange.
    for (let i = 1; i <= 15; i++) {
      now.mockReturnValue(start + i * 100)
      list.scrollTop = i * 55
      await story.trigger('scroll')
    }
    expect(picked()).toBe('2')
    // Once it has stopped, a scroll the player didn't make picks nothing.
    now.mockReturnValue(start + 10_000)
    list.scrollTop = 0
    await story.trigger('scroll')
    expect(picked()).toBe('2')
    now.mockRestore()
  })

  describe('typing on a phone, its keyboard up', () => {
    /** Three Frames, the second being read, then the text box opened and the keyboard up. */
    async function answering() {
      const viewport = Object.assign(new EventTarget(), { height: 874, offsetTop: 0 })
      vi.stubGlobal('visualViewport', viewport)
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width'),
        addEventListener: () => {},
        removeEventListener: () => {},
      }))
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(874)
      vi.mocked(api.getSession).mockResolvedValue(
        roleplaySession([0, 1, 2].map((i) => frame(i, i ? 'Hi.' : null, `Line ${i}.`))),
      )
      const { wrapper } = await mountIt()
      document.body.appendChild(wrapper.element)
      const story = wrapper.find('[data-transcript]').element as HTMLElement
      story.scrollTo = vi.fn() // its glide to the Frame, which would go on past this
      await wrapper.find('[data-tile="1"]').trigger('click')
      story.scrollTop = 120
      await wrapper.find('[data-open-box]').trigger('click')
      await flushPromises()
      viewport.height = 420
      viewport.dispatchEvent(new Event('resize'))
      await flushPromises()
      const shown = () =>
        wrapper.findAll('[data-exchange]').filter((e) => !e.classes('hidden!'))
          .map((e) => e.attributes('data-exchange'))
      const picked = () =>
        wrapper.find('[data-transcript] [aria-current="true"]').attributes('data-exchange')
      return { wrapper, story, shown, picked }
    }
    afterEach(() => vi.restoreAllMocks())

    it('shows only the newest exchange, then goes back to where the story was read to', async () => {
      const { wrapper, story, shown, picked } = await answering()
      expect(shown()).toEqual(['2'])
      expect(picked()).toBe('2')
      ;(wrapper.find('[data-floating-box] textarea').element as HTMLElement).blur()
      await flushPromises()
      expect(shown()).toEqual(['0', '1', '2'])
      expect(picked()).toBe('1')
      expect(story.scrollTop).toBe(120)
    })

    it('stays at the newest once a Message is sent', async () => {
      const stream = held()
      vi.mocked(roleplay.sendMessage).mockImplementation((_id, _text, _after, onEvent) =>
        stream.call(onEvent)
      )
      const { wrapper, shown } = await answering()
      await wrapper.find('[data-floating-box] textarea').setValue('Run!')
      await wrapper.find('[data-send]').trigger('click')
      await flushPromises()
      expect(roleplay.sendMessage).toHaveBeenCalled()
      expect(shown()).toEqual(['0', '1', '2'])
      expect(wrapper.find('[data-tile="1"]').attributes('aria-current')).toBe('false')
      stream.finish()
      await flushPromises()
    })
  })
})
