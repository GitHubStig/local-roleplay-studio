/**
 * Captures beats of the trailer from the running app (`deno task dev` at the repo's root first):
 *
 *   npm run capture -- <beat>… [--dark]     e.g. npm run capture -- brief
 *   npm run capture -- all [--dark]
 *
 * Each beat is a file in `beats/`, writing one or more `assets/captures/<beat>…[-dark].mp4`.
 */
import { readdirSync } from 'node:fs'

const args = process.argv.slice(2)
const dark = args.includes('--dark')
const all = readdirSync(new URL('./beats/', import.meta.url)).map((f) => f.replace(/\.ts$/, ''))
const wanted = args.filter((a) => !a.startsWith('--'))
const beats = wanted.includes('all') ? all : wanted
if (beats.length === 0 || beats.some((b) => !all.includes(b))) {
  console.error(`Beats: ${all.join(', ')}, or all`)
  process.exit(1)
}
for (const beat of beats) {
  const { default: capture } = await import(`./beats/${beat}.ts`)
  const made: { file: string; framesASecond: number }[] = [await capture({ dark })].flat()
  for (const { file, framesASecond } of made) {
    console.log(`${beat}: ${file} (${framesASecond.toFixed(1)} frames a second from Chromium)`)
  }
}
