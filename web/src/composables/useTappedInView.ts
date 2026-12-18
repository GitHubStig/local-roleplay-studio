import { useEventListener } from '@vueuse/core'
import { nextTick, type Ref, watch } from 'vue'
import { useOnScreenKeyboard } from './useOnScreenKeyboard'

/** The keyboard takes less than this to come up after the tap that brings it. */
const COMES_UP_WITHIN = 2000

/**
 * Keeps the line tapped in a long text field in view as the on-screen keyboard comes up. The screen
 * is laid out again in what's left above the keyboard, after Safari has scrolled to the caret, which
 * left a line tapped low in the field out of sight. `area` holds the fields, and what scrolls them.
 */
export function useTappedInView(area: Readonly<Ref<HTMLElement | null>>) {
  const { visible } = useOnScreenKeyboard()
  let tapped: { field: HTMLTextAreaElement; down: number; at: number } | null = null
  useEventListener(area, 'click', (e: MouseEvent) => {
    const field = e.target
    tapped = field instanceof HTMLTextAreaElement
      ? { field, down: e.clientY - field.getBoundingClientRect().top, at: Date.now() }
      : null
  })
  watch(() => visible.value?.height, async (height) => {
    if (!height || !tapped || Date.now() - tapped.at > COMES_UP_WITHIN) return
    const { field, down } = tapped
    await nextTick()
    let scroller = field.parentElement
    while (scroller && scroller !== area.value && scroller.scrollHeight <= scroller.clientHeight) {
      scroller = scroller.parentElement
    }
    if (!scroller) return
    const view = scroller.getBoundingClientRect()
    const line = field.getBoundingClientRect().top + down - view.top
    // A line's height from either edge, or it's cut by it.
    if (line < 24 || line > view.height - 24) scroller.scrollTop += line - view.height / 2
  })
}
