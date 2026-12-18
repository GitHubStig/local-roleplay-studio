import { effectScope, nextTick, ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useTappedInView } from './useTappedInView'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

/** A 600 px field in an area 200 px tall once the keyboard is up, tapped `down` px into it. */
async function tapAt(down: number) {
  const viewport = Object.assign(new EventTarget(), { height: 874, offsetTop: 0 })
  vi.stubGlobal('visualViewport', viewport)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(874)
  const area = document.body.appendChild(document.createElement('div'))
  const field = area.appendChild(document.createElement('textarea'))
  area.getBoundingClientRect = () => ({ top: 100, height: 200 }) as DOMRect
  field.getBoundingClientRect = () => ({ top: 100 - area.scrollTop }) as DOMRect
  const scope = effectScope()
  scope.run(() => useTappedInView(ref(area)))
  await nextTick()
  field.focus()
  field.dispatchEvent(new MouseEvent('click', { bubbles: true, clientY: 100 + down }))
  viewport.height = 420
  viewport.dispatchEvent(new Event('resize'))
  await nextTick()
  await nextTick()
  scope.stop()
  return area.scrollTop
}

it('brings a line tapped low in a field to the middle of what is left', async () => {
  expect(await tapAt(400)).toBe(300)
})

it("leaves a line that's in view where it is", async () => {
  expect(await tapAt(80)).toBe(0)
})
