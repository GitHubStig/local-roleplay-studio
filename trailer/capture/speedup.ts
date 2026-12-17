/**
 * Writes a piece of a capture sped up past what the studio's preview can play (a video element plays
 * at most 16×: act 3's renders at 200× stopped the preview with "playback rate (200) is not in the
 * supported playback range", 2026-12-09), as a file of its own that `Capture` plays at 1×:
 *
 *   node capture/speedup.ts <capture> <from> <to> <rate>     e.g. render-all-clean 16.4 621.4 200
 *
 * writes `assets/captures/<capture>@<from>-<to>x<rate>.mp4` (`spedUpName` in `src/Capture.tsx`).
 *
 * `render-all-clean` and `feature-clip-bridge-clean` have had their waits cut out (2026-12-17): put the
 * whole one back from `assets/captures/full/` first.
 */
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { CAPTURES } from './record.ts'

const [name, from, to, rate] = process.argv.slice(2)
if (!name || !from || !to || !rate) {
  console.error('node capture/speedup.ts <capture> <from> <to> <rate>')
  process.exit(1)
}
const out = join(CAPTURES, `${name}@${from}-${to}x${rate}.mp4`)
const ff = spawnSync('ffmpeg', [
  '-v', 'error', '-y', '-ss', from, '-to', to, '-i', join(CAPTURES, `${name}.mp4`),
  '-vf', `setpts=(PTS-STARTPTS)/${rate}`, '-fps_mode', 'cfr', '-r', '60', '-an',
  '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', out,
], { stdio: 'inherit' })
if (ff.status !== 0) process.exit(1)
console.log(out)
