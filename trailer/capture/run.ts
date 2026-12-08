/**
 * Captures beats of the trailer from the running app (`deno task dev` at the repo's root first):
 *
 *   npm run capture -- <beat>… [--dark] [--takes N] [--rehearse] [--clean]     e.g. npm run capture -- expand --takes 4
 *   npm run capture -- all [--dark]
 *
 * Each beat is a file in `beats/`, writing one or more `assets/captures/<beat>…[-dark][-take].mp4`.
 * `--takes` records a beat that comes out differently each time (a real Expand) N times, for the
 * owner to pick the take. `--rehearse` runs a beat that renders without rendering, to check its
 * timing and layout while the image backend is busy: what it writes is named `…-rehearsal`.
 * `--clean` records a beat that has a clean take with its clutter hidden (`declutter`): `…-clean`.
 */
import { readdirSync } from 'node:fs'

const args = process.argv.slice(2)
const dark = args.includes('--dark')
const rehearse = args.includes('--rehearse')
const clean = args.includes('--clean')
const takesAt = args.indexOf('--takes')
const takes = takesAt >= 0 ? Number(args[takesAt + 1]) : 0
const all = readdirSync(new URL('./beats/', import.meta.url)).map((f) => f.replace(/\.ts$/, ''))
const wanted = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--takes')
const beats = wanted.includes('all') ? all : wanted
if (beats.length === 0 || beats.some((b) => !all.includes(b))) {
  console.error(`Beats: ${all.join(', ')}, or all`)
  process.exit(1)
}
for (const beat of beats) {
  const { default: capture } = await import(`./beats/${beat}.ts`)
  for (const take of takes ? Array.from({ length: takes }, (_, i) => i + 1) : [undefined]) {
    const made: { file: string; framesASecond: number; note?: string }[] = [await capture({ dark, take, rehearse, clean })].flat()
    for (const { file, framesASecond, note } of made) {
      console.log(`${beat}: ${file} (${framesASecond.toFixed(1)} frames a second from Chromium)${note ? `: ${note}` : ''}`)
    }
  }
}
