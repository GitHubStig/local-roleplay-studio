/**
 * Runs the Remotion CLI with a temp folder of its own, deleted when it ends:
 *
 *   npm run render -- Act1 out/act1-v3.mp4      (remotion render …)
 *   npm run still -- Act1 out/act1.png --frame=30
 *
 * Each render bundles the project into the system's temp folder, copying all of `assets/` (4 GB),
 * and leaves it there: 23 renders in a morning left 86 GB in `$TMPDIR/remotion-webpack-bundle-*`
 * (2026-12-14, the Mac). Remotion takes its temp folder from `os.tmpdir()`, which follows
 * `TMPDIR`, so each run gets a folder of its own, removed however the run ends (done, failed or
 * Ctrl+C), without touching another render's. Render through this, never `npx remotion render`.
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const tmp = mkdtempSync(join(tmpdir(), 'trailer-remotion-'))
const cleanUp = () => rmSync(tmp, { recursive: true, force: true })

// The CLI's script run by this Node, not `.bin/remotion`, which on Windows is a `.cmd` that Node
// won't spawn without a shell. `os.tmpdir()` reads TEMP and TMP on Windows, TMPDIR elsewhere.
const cli = spawn(process.execPath, [join(import.meta.dirname, 'node_modules/@remotion/cli/remotion-cli.js'), ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, TMPDIR: tmp, TEMP: tmp, TMP: tmp },
})
// Ctrl+C reaches the CLI too, from the terminal: wait for it to stop, then clean up.
// Remotion exits 0 when stopped that way, so the run says it failed itself.
let stopped = false
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    stopped = true
    cli.kill(signal)
  })
}
cli.on('exit', (code, signal) => {
  cleanUp()
  process.exit(stopped || signal ? 130 : (code ?? 0))
})
