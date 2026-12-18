import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import * as api from '../api'
import HomeView from './HomeView.vue'

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof api>()),
  listSessions: vi.fn(),
  getScenarios: vi.fn(() => Promise.resolve({ scenarios: [], errors: [] })),
  getSettings: vi.fn(() => Promise.resolve({ textModel: 'x' })),
  getSettingsOptions: vi.fn(() =>
    Promise.resolve({ textModels: ['x'], imageModels: [], sizePresets: [] })
  ),
}))

const summary = (id: string, extra: Partial<api.SessionSummary> = {}): api.SessionSummary => ({
  id,
  kind: 'chain',
  scenarioId: 'tavern',
  title: 'The Rain-Soaked Tavern',
  frames: 3,
  thumbnail: 'frame-2-abcdef12.png',
  excerpt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  activity: null,
  ...extra,
})

async function mountIt() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: HomeView },
      { path: '/sessions', component: {} },
      { path: '/sessions/:id', component: {} },
      { path: '/storyboards/:id', component: {} },
      { path: '/scenario/:id?', name: 'scenario', component: {} },
    ],
  })
  await router.push('/')
  const wrapper = mount(HomeView, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

/** Home measures itself (`useElementSize`): every element observed reports this width. */
function homeIs(width: number) {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      report: ResizeObserverCallback
      constructor(report: ResizeObserverCallback) {
        this.report = report
      }
      observe(el: Element) {
        const box = [{ inlineSize: width, blockSize: 900 }]
        this.report(
          [{
            target: el,
            contentRect: { width, height: 900 },
            contentBoxSize: box,
            borderBoxSize: box,
          } as unknown as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        )
      }
      unobserve() {}
      disconnect() {}
    },
  )
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.mocked(api.listSessions).mockReset().mockResolvedValue([summary('a'), summary('b')])
})

afterEach(() => vi.unstubAllGlobals())

describe('HomeView', () => {
  it('splits Home in two once it is 1000 px wide, New Session open without its button; the splitter resets on a double-click', async () => {
    homeIs(1900)
    localStorage.setItem('home.start-width', '1000')
    const { wrapper } = await mountIt()
    const pane = () => (wrapper.find('[data-start-pane]').element as HTMLElement).style.width
    expect(wrapper.find('[data-new-session]').exists()).toBe(false)
    expect(wrapper.find('[data-brief]').exists()).toBe(true)
    expect(pane()).toBe('1000px')
    await wrapper.find('[data-split-handle]').trigger('dblclick')
    // A third of Home, within 360 and 704 px.
    expect(pane()).toBe('633px')
    expect(localStorage.getItem('home.start-width')).toBeNull()
  })

  it('folds Start something new to a strip at the edge by its caret, and remembers it', async () => {
    homeIs(1400)
    const first = (await mountIt()).wrapper
    await first.find('[data-start-fold]').trigger('click')
    expect(first.find('[data-start-pane]').exists()).toBe(false)
    expect(first.find('[data-split-handle]').exists()).toBe(false)
    first.unmount()
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-start-pane]').exists()).toBe(false)
    await wrapper.find('[data-start-unfold]').trigger('click')
    expect(wrapper.find('[data-brief]').exists()).toBe(true)
  })

  it('keeps New Session behind its button just short of 1000 px, as on a phone', async () => {
    homeIs(990)
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-split-handle]').exists()).toBe(false)
    expect(wrapper.find('[data-brief]').exists()).toBe(false)
    await wrapper.find('[data-new-session]').trigger('click')
    expect(wrapper.find('[data-brief]').exists()).toBe(true)
    expect(wrapper.find('[data-session]').element.closest('[style*="display: none"]')).not
      .toBeNull()
  })

  it('finds a Session by a part of its title, its kind, or its folder', async () => {
    vi.mocked(api.listSessions).mockResolvedValue([
      { ...summary('a'), title: 'The Tavern', kind: 'roleplay' },
      { ...summary('20261205-052317-8cc4'), title: 'A ship', kind: 'chain' },
    ])
    const { wrapper } = await mountIt()
    const titles = () => wrapper.findAll('[data-session]').map((s) => s.find('a').text())
    await wrapper.find('[data-session-search]').setValue('tav')
    expect(titles()).toHaveLength(1)
    expect(titles()[0]).toContain('The Tavern')
    await wrapper.find('[data-session-search]').setValue('chain')
    expect(titles()[0]).toContain('A ship')
    await wrapper.find('[data-session-search]').setValue('8cc4')
    expect(titles()).toEqual([expect.stringContaining('A ship')])
    await wrapper.find('[data-session-search]').setValue('nothing')
    expect(wrapper.find('[data-no-match]').exists()).toBe(true)
  })

  it('keeps the search and the scroll for this tab, coming back to Home', async () => {
    homeIs(800)
    // jsdom lays nothing out: here each box starts at the top of its parent, moved up as it scrolls.
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        return { top: -(this.parentElement?.scrollTop ?? 0) } as DOMRect
      },
    )
    vi.mocked(api.listSessions).mockResolvedValue([
      { ...summary('a'), title: 'The Tavern' },
      { ...summary('b'), title: 'A ship' },
    ])
    const first = await mountIt()
    await first.wrapper.find('[data-session-search]').setValue('ship')
    const scroller = first.wrapper.find('div').element
    scroller.scrollTop = 300
    scroller.dispatchEvent(new Event('scroll'))
    first.wrapper.unmount()

    const { wrapper } = await mountIt()
    expect((wrapper.find('[data-session-search]').element as HTMLInputElement).value).toBe('ship')
    expect(wrapper.findAll('[data-session]')).toHaveLength(1)
    expect(wrapper.find('div').element.scrollTop).toBe(300)
    rect.mockRestore()
  })

  it('opens at the top, the New Session button in view, and keeps no scroll of the New Session screen', async () => {
    homeIs(800)
    // The Sessions start 80 px down Home, under the button.
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        return { top: this.parentElement?.hasAttribute('data-v-app') ? 0 : 80 } as DOMRect
      },
    )
    const { wrapper } = await mountIt()
    const scroller = wrapper.find('div').element
    expect(scroller.scrollTop).toBe(0)
    await wrapper.find('[data-new-session]').trigger('click')
    scroller.scrollTop = 300
    scroller.dispatchEvent(new Event('scroll'))
    expect(sessionStorage.getItem('home.scroll')).toBeNull()
    rect.mockRestore()
  })

  it('opens New Session as a screen of its own on a phone, with a way back', async () => {
    homeIs(390)
    const { wrapper } = await mountIt()
    await wrapper.find('[data-new-session]').trigger('click')
    expect(wrapper.find('[data-brief]').exists()).toBe(true)
    const hidden = () =>
      !!wrapper.find('[data-session]').element.closest('[style*="display: none"]')
    expect(hidden()).toBe(true)
    await wrapper.find('[data-new-session]').trigger('click')
    expect(wrapper.find('[data-brief]').exists()).toBe(false)
    expect(hidden()).toBe(false)
  })

  it('lists saved Sessions linking to each, with the latest image', async () => {
    const { wrapper } = await mountIt()
    const cards = wrapper.findAll('[data-session]')
    expect(cards).toHaveLength(2)
    expect(cards[0].find('a').attributes('href')).toBe('/sessions/a')
    expect(cards[0].find('img').attributes('src')).toBe(
      '/api/sessions/a/images/frame-2-abcdef12.png',
    )
    expect(cards[0].text()).toContain('3 Frames')
    expect(cards[0].find('[data-kind]').text()).toBe('Chain')
  })

  it('keeps New Session closed behind its button on a phone while there are Sessions', async () => {
    homeIs(390)
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-new-session]').attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-brief]').exists()).toBe(false)
  })

  it('remembers New Session opened or closed on a phone, for this tab', async () => {
    homeIs(390)
    const first = (await mountIt()).wrapper
    await first.find('[data-new-session]').trigger('click')
    first.unmount()
    const again = (await mountIt()).wrapper
    expect(again.find('[data-new-session]').attributes('aria-expanded')).toBe('true')
    expect(localStorage.getItem('home.new-session-open')).toBeNull()
  })

  it('opens Start a new Session when there are no Sessions yet', async () => {
    vi.mocked(api.listSessions).mockResolvedValue([])
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-brief]').exists()).toBe(true)
  })

  it('starts the first Session in one column in the middle, without the split or the fold', async () => {
    vi.mocked(api.listSessions).mockResolvedValue([])
    homeIs(1900)
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-split-handle]').exists()).toBe(false)
    expect(wrapper.find('[data-start-fold]').exists()).toBe(false)
    expect(wrapper.find('[data-start-column]').classes()).toContain('mx-auto')
    expect(wrapper.find('[data-brief]').exists()).toBe(true)
  })

  it('offers no way back to the Sessions on a phone when there are none', async () => {
    vi.mocked(api.listSessions).mockResolvedValue([])
    homeIs(390)
    // Even closed before, in this tab, while there were Sessions.
    sessionStorage.setItem('home.new-session-open', '0')
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-new-session]').exists()).toBe(false)
    expect(wrapper.find('[data-brief]').exists()).toBe(true)
  })

  it("shows a Roleplay's latest line in place of an image", async () => {
    vi.mocked(api.listSessions).mockResolvedValue([
      summary('r', { kind: 'roleplay', thumbnail: null, excerpt: 'Sit down.' }),
    ])
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-session] a').attributes('href')).toBe('/roleplay/r')
    expect(wrapper.find('[data-excerpt]').text()).toBe('“Sit down.”')
  })

  it("shows a Storyboard's Beat in place of an image, without a line's quotation marks", async () => {
    vi.mocked(api.listSessions).mockResolvedValue([
      summary('s', { kind: 'storyboard', thumbnail: null, excerpt: 'Kael reads the letter.' }),
    ])
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-excerpt]').text()).toBe('Kael reads the letter.')
  })

  it('links a Storyboard to its own screen', async () => {
    vi.mocked(api.listSessions).mockResolvedValue([summary('s', { kind: 'storyboard' })])
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-session] a').attributes('href')).toBe('/storyboards/s')
    expect(wrapper.find('[data-kind]').text()).toBe('Storyboard')
  })

  it('hides Your Sessions when there are none', async () => {
    vi.mocked(api.listSessions).mockResolvedValue([])
    const { wrapper } = await mountIt()
    expect(wrapper.text()).not.toContain('Your Sessions')
  })

  it("opens the Session manager at a card's Session from its Manage, and deletes nothing here", async () => {
    const { wrapper, router } = await mountIt()
    expect(wrapper.find('[data-delete]').exists()).toBe(false)
    const manage = wrapper.findAll('[data-manage]')[0]
    expect(manage.attributes('href')).toBe('/sessions?id=a')
    await manage.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/sessions?id=a')
  })

  it('shows what a busy Session is doing', async () => {
    vi.mocked(api.listSessions).mockResolvedValue([summary('a', { activity: 'queued' })])
    const { wrapper } = await mountIt()
    expect(wrapper.find('[data-activity]').text()).toBe('Waiting for another render…')
  })

  it('shows an Opening failure that arrives while already on Home', async () => {
    const { wrapper, router } = await mountIt()
    await router.replace({ path: '/', query: { error: 'Ollama: model not found' } })
    await flushPromises()
    expect(wrapper.text()).toContain("Couldn't start the Session: Ollama: model not found")
  })

  it('drops the failure from the address once shown, so a refresh clears it', async () => {
    const { wrapper, router } = await mountIt()
    await router.replace({ path: '/', query: { error: 'Ollama: model not found' } })
    await flushPromises()
    expect(router.currentRoute.value.query.error).toBeUndefined()
    expect(wrapper.text()).toContain("Couldn't start the Session: Ollama: model not found")
  })

  it('stops polling once Home is left, even mid-request', async () => {
    vi.useFakeTimers()
    try {
      let answer!: (list: api.SessionSummary[]) => void
      vi.mocked(api.listSessions).mockImplementation(() => new Promise((r) => (answer = r)))
      const { wrapper } = await mountIt()
      wrapper.unmount()
      answer([summary('a', { activity: 'image' })])
      await vi.advanceTimersByTimeAsync(10000)
      expect(api.listSessions).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('opens the Scenario page on a Scenario picked', async () => {
    vi.mocked(api.getScenarios).mockResolvedValue({
      scenarios: [{ id: 'tavern', title: 'The Rain-Soaked Tavern', description: '', own: false }],
      errors: [],
    })
    const { wrapper, router } = await mountIt()
    await wrapper.find('[data-scenario=tavern]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/scenario/tavern')
  })
})
