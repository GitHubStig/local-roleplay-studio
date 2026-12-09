import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SessionPicture from './SessionPicture.vue'

// Its toolbar asks for the Settings' options, which these tests don't need answered.
vi.mock('../api', async (importOriginal) => ({
  ...await importOriginal<typeof import('../api')>(),
  getSettingsOptions: vi.fn(() => new Promise(() => {})),
}))

/** Stands in for the browser's image loader; `loadImages` finishes every pending preload. */
const preloads: (() => void)[] = []
class FakeImage {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  set src(_: string) {
    preloads.push(() => this.onload?.())
  }
}
const loadImages = async () => {
  while (preloads.length) preloads.shift()!()
  await flushPromises()
}

beforeEach(() => {
  preloads.length = 0
  vi.stubGlobal('Image', FakeImage)
})
afterEach(() => vi.unstubAllGlobals())

const mountIt = () =>
  mount(SessionPicture, {
    props: {
      name: 'Frame 2',
      hasJob: () => false,
      preview: null as { src: string; opacity: number } | null,
      src: null as string | null,
    },
  })

describe('SessionPicture', () => {
  it('shows a first picture at once when nothing is on screen', async () => {
    const wrapper = mountIt()
    await wrapper.setProps({ src: '/picture.png' })
    expect(wrapper.find('[data-frame-picture]').attributes('src')).toBe('/picture.png')
  })

  it("keeps the preview until a first picture has loaded, so the frame doesn't show empty between them", async () => {
    const wrapper = mountIt()
    await wrapper.setProps({ preview: { src: '/preview?step=7', opacity: 0.9 } })
    await loadImages()
    expect(wrapper.find('[data-preview]').exists()).toBe(true)

    // The render ends: its preview is gone and the picture comes, not loaded yet.
    await wrapper.setProps({ preview: null, src: '/picture.png' })
    expect(wrapper.find('[data-frame-picture]').exists()).toBe(false)
    expect(wrapper.find('[data-preview]').exists()).toBe(true)

    await loadImages()
    expect(wrapper.find('[data-frame-picture]').attributes('src')).toBe('/picture.png')
    expect(wrapper.find('[data-preview]').exists()).toBe(false)
  })
})
