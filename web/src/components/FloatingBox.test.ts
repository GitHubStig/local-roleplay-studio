import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import FloatingBox from './FloatingBox.vue'

enableAutoUnmount(afterEach)

/** The box on a phone, or a wide screen; what's typed in it is kept, as a screen keeps it. */
function mountBox(phone: boolean, props: Record<string, unknown> = {}) {
  vi.stubGlobal('matchMedia', () => ({
    matches: phone,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  const wrapper = mount(FloatingBox, {
    props: {
      modelValue: '',
      placeholder: 'What to change…',
      'onUpdate:modelValue': (text: string) => void wrapper.setProps({ modelValue: text }),
      ...props,
    },
    slots: { notice: '<p data-said>Crosses a limit</p>' },
    attachTo: document.body,
  })
  return wrapper
}
const isOpen = (w: ReturnType<typeof mountBox>) => w.find('textarea').exists()

describe('FloatingBox', () => {
  it('folds to a button on a phone, which opens it ready to type in', async () => {
    const wrapper = mountBox(true, { folds: true })
    await nextTick()
    expect(isOpen(wrapper)).toBe(false)
    // What the last send said still shows.
    expect(wrapper.find('[data-said]').exists()).toBe(true)
    await wrapper.find('[data-open-box]').trigger('click')
    await nextTick()
    expect(document.activeElement).toBe(wrapper.find('textarea').element)
  })

  it('folds again once sent', async () => {
    const wrapper = mountBox(true, { folds: true })
    await nextTick()
    await wrapper.find('[data-open-box]').trigger('click')
    await wrapper.find('textarea').setValue('He jumps')
    await wrapper.find('[data-send]').trigger('click')
    expect(wrapper.emitted('send')).toHaveLength(1)
    expect(isOpen(wrapper)).toBe(false)
  })

  it("says a draft is kept when it's folded by hand, even where it rests open", async () => {
    const wrapper = mountBox(true)
    await nextTick()
    expect(isOpen(wrapper)).toBe(true)
    await wrapper.find('textarea').setValue('He jumps')
    await wrapper.find('[data-fold-box]').trigger('click')
    expect(isOpen(wrapper)).toBe(false)
    expect(wrapper.find('[data-draft-kept]').exists()).toBe(true)
    await wrapper.find('[data-open-box]').trigger('click')
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('He jumps')
  })

  it('follows `folds` as it changes, whatever was done by hand before', async () => {
    const wrapper = mountBox(true, { folds: true })
    await nextTick()
    await wrapper.setProps({ folds: false })
    expect(isOpen(wrapper)).toBe(true)
    await wrapper.find('[data-fold-box]').trigger('click')
    await wrapper.setProps({ folds: true })
    await wrapper.setProps({ folds: false })
    expect(isOpen(wrapper)).toBe(true)
  })

  it('is Cancel while the Text Model works, folded', async () => {
    const wrapper = mountBox(true, { folds: true, busy: true })
    await nextTick()
    await wrapper.find('[data-cancel]').trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('never folds on a wide screen', async () => {
    const wrapper = mountBox(false, { folds: true })
    await nextTick()
    expect(isOpen(wrapper)).toBe(true)
    expect(wrapper.find('[data-fold-box]').exists()).toBe(false)
  })

  it('keeps the focus in the text when a button is pressed, so the keyboard stays up', async () => {
    const wrapper = mountBox(true)
    await nextTick()
    const press = (at: string) => {
      const e = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      wrapper.find(at).element.dispatchEvent(e)
      return e.defaultPrevented
    }
    expect(press('[data-send]')).toBe(true)
    expect(press('[data-fold-box]')).toBe(true)
    // The text itself still takes the caret where it's pressed.
    expect(press('textarea')).toBe(false)
  })
})
