/**
 * The phone views, for act 3's flash of them side by side (and the README): stills at a phone's
 * window (390×844, scale 3, so 1170×2532) with its touch screen, of Home, a Roleplay, a Chain and a
 * Storyboard, as they are. `--dark` for dark, `--clean` without the picture's label, Prompt
 * button and toolbar (always there on a touch screen), and Home's Manage on each card. Render-free.
 */
import { clear, declutter, openApp, pause, still } from '../record.ts'

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'roleplay', path: '/roleplay/20261205-005850-be23' }, // The Hired Hand, as Clara
  { name: 'chain', path: '/sessions/20261204-134931-a799' }, // Night Market
  { name: 'storyboard', path: '/storyboards/20261204-135450-9c95' }, // The Last of the Black Kestrel
]

export default async function phone(opts: { dark?: boolean; clean?: boolean }) {
  const suffix = `${opts.dark ? '-dark' : ''}${opts.clean ? '-clean' : ''}`
  const made = []
  for (const { name, path } of PAGES) {
    const app = await openApp(path, { ...opts, viewport: { width: 390, height: 844 }, scale: 3, touch: true })
    const { page } = app
    try {
      // A touch screen shows the picture's toolbar all the time; Home's cards each say Manage.
      if (opts.clean) await declutter(page, ['[data-picture-label]', '[data-open-prompt]', '[data-picture-toolbar]', '[data-manage]'])
      await clear(page)
      await pause(page, 2000)
      const file = await still(page, `phone-${name}${suffix}`)
      made.push({ file, framesASecond: 0 })
    } finally {
      await app.close()
    }
  }
  return made
}
