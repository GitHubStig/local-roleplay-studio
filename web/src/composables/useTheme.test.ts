import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let systemDark = false
const listeners: ((e: { matches: boolean }) => void)[] = []

beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
  document.documentElement.className = ''
  systemDark = false
  listeners.length = 0
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return systemDark
    },
    addEventListener: (_: string, fn: (e: { matches: boolean }) => void) => listeners.push(fn),
    removeEventListener: () => {},
  }))
})

afterEach(() => vi.unstubAllGlobals())

const load = async () => (await import('./useTheme')).useTheme()
const isDark = () => document.documentElement.classList.contains('dark')

describe('useTheme', () => {
  it('follows the system by default', async () => {
    systemDark = true
    const { preference } = await load()
    expect(preference.value).toBe('system')
    expect(isDark()).toBe(true)
  })

  it('tracks system changes while on system', async () => {
    await load()
    expect(isDark()).toBe(false)
    systemDark = true
    listeners.forEach((fn) => fn({ matches: systemDark }))
    await nextTick()
    expect(isDark()).toBe(true)
  })

  it('applies and remembers an explicit choice', async () => {
    systemDark = true
    const { preference } = await load()
    preference.value = 'light'
    await nextTick()
    expect(isDark()).toBe(false)
    expect(localStorage.getItem('theme')).toBe('light')
    listeners.forEach((fn) => fn({ matches: systemDark }))
    expect(isDark()).toBe(false)
  })

  it('restores a saved choice and forgets it when set back to system', async () => {
    localStorage.setItem('theme', 'dark')
    const { preference } = await load()
    expect(preference.value).toBe('dark')
    expect(isDark()).toBe(true)
    preference.value = 'system'
    await nextTick()
    expect(localStorage.getItem('theme')).toBeNull()
    expect(isDark()).toBe(false)
  })

  it('treats an unexpected stored value as the system', async () => {
    localStorage.setItem('theme', 'purple')
    systemDark = true
    const { preference } = await load()
    expect(preference.value).toBe('system')
    expect(isDark()).toBe(true)
  })

  it("gives the browser tab the theme's icon, and leaves the home-screen icon alone", async () => {
    document.head.innerHTML = '<link rel="icon" href="/icon-light.svg">' +
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
    const href = (rel: string) => document.querySelector(`link[rel="${rel}"]`)?.getAttribute('href')
    systemDark = true
    const { preference } = await load()
    await nextTick()
    expect(href('icon')).toBe('/icon-dark.svg')
    preference.value = 'light'
    await nextTick()
    expect(href('icon')).toBe('/icon-light.svg')
    expect(href('apple-touch-icon')).toBe('/apple-touch-icon.png')
    document.head.innerHTML = ''
  })

  it('keeps working after the component that first used it is gone', async () => {
    const { mount } = await import('@vue/test-utils')
    const { defineComponent, h } = await import('vue')
    const mod = await import('./useTheme')
    const first = mount(defineComponent(() => {
      mod.useTheme()
      return () => h('div')
    }))
    first.unmount()
    mod.useTheme().preference.value = 'dark'
    await nextTick()
    expect(isDark()).toBe(true)
  })
})
