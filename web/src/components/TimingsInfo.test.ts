import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TimingsInfo from './TimingsInfo.vue'

const mountIt = (lines = ['Text 3.7 s by gemma', 'Image 17.7 s · by Krea 2']) =>
  mount(TimingsInfo, { attachTo: document.body, props: { lines } })
type Wrapper = ReturnType<typeof mountIt>
const button = (w: Wrapper) => w.find('[data-timings-button]')
const shown = (w: Wrapper) => w.find('[data-timings]').exists()
const hover = (w: Wrapper, event: string, pointerType = 'mouse') =>
  w.find('[data-timings-button]').element.parentElement!.dispatchEvent(
    Object.assign(new Event(event), { pointerType }),
  ) && w.vm.$nextTick()

describe('TimingsInfo', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows them while hovered, and keeps them on a click until Esc', async () => {
    const wrapper = mountIt()
    expect(shown(wrapper)).toBe(false)
    await hover(wrapper, 'pointerenter')
    expect(wrapper.find('[data-timings]').text()).toContain('Image 17.7 s · by Krea 2')
    await hover(wrapper, 'pointerleave')
    expect(shown(wrapper)).toBe(false)

    await hover(wrapper, 'pointerenter')
    await button(wrapper).trigger('click')
    await hover(wrapper, 'pointerleave')
    expect([shown(wrapper), button(wrapper).attributes('aria-expanded')]).toEqual([true, 'true'])
    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(shown(wrapper)).toBe(false)
    wrapper.unmount()
  })

  it('unfolds in place on a touch screen, until tapped again', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(hover: none)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    const wrapper = mountIt()
    await hover(wrapper, 'pointerenter', 'touch')
    expect(shown(wrapper)).toBe(false)
    await button(wrapper).trigger('click')
    expect(shown(wrapper)).toBe(true)
    // In the row itself, not a panel over it.
    expect(wrapper.find('[data-pop-panel]').exists()).toBe(false)
    await button(wrapper).trigger('click')
    expect(shown(wrapper)).toBe(false)
    wrapper.unmount()
  })

  it('has no icon with nothing to say', () => {
    expect(button(mountIt([])).exists()).toBe(false)
  })
})
