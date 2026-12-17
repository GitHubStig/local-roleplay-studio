/**
 * Lists the files in `assets/` a composition reads, into `assets-needed.txt`, and says which git hasn't,
 * so a clone can render it. `assets/` is ignored, 2 GB of takes, but for the files the finished trailer
 * reads, under 350 MB, which were added with `git add -f` (the owner, 2026-12-17): add a new one the same way. Every frame is drawn, tiny and thrown away, from a server
 * that notes what's asked for; a few minutes. Run it again when the cut changes.
 *
 *   node capture/needed.ts [composition]     Short-trailer if not said
 */
import { execFileSync } from 'node:child_process'
import { createReadStream, existsSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { bundle } from '@remotion/bundler'
import { renderFrames, selectComposition } from '@remotion/renderer'

const id = process.argv[2] ?? 'Short-trailer'
const root = new URL('..', import.meta.url).pathname
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.flac': 'audio/flac', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2',
}
/** Each file read, and the first and last second it's in the picture or heard, where Remotion says. */
const seen = new Map<string, [number, number] | null>()

// As in still.ts: the bundle copies all of `assets/` into the temp folder, and is removed however this ends.
const dir = await bundle({ entryPoint: join(root, 'src/index.ts'), publicDir: join(root, 'assets') })
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url!, 'http://x').pathname)
  const file = join(dir, path === '/' ? 'index.html' : path)
  if (!existsSync(file) || statSync(file).isDirectory()) return void response.writeHead(404).end()
  if (path.startsWith('/public/') && !seen.has(path.slice(8))) seen.set(path.slice(8), null)
  const size = statSync(file).size
  const head = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' }
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '')
  const start = range ? Number(range[1]) : 0, end = range?.[2] ? Number(range[2]) : size - 1
  response.writeHead(range ? 206 : 200, { ...head, 'content-length': end - start + 1, ...(range && { 'content-range': `bytes ${start}-${end}/${size}` }) })
  createReadStream(file, { start, end }).pipe(response)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
try {
  const serveUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  const composition = await selectComposition({ serveUrl, id })
  await renderFrames({
    serveUrl, composition, inputProps: {}, outputDir: null, imageFormat: 'jpeg', scale: 0.1, chromiumOptions: { gl: 'angle' },
    onStart: () => {}, onFrameUpdate: () => {}, onFrameBuffer: () => {},
  }).then(({ assetsInfo }) => {
    for (const frame of assetsInfo.assets) {
      for (const asset of [...frame.audioAndVideoAssets]) {
        const path = decodeURIComponent(new URL(asset.src, serveUrl).pathname).slice('/public/'.length), at = asset.frame / composition.fps
        const now = seen.get(path)
        seen.set(path, now ? [Math.min(now[0], at), Math.max(now[1], at)] : [at, at])
      }
    }
  })
} finally {
  server.close()
  server.closeAllConnections()
  rmSync(dir, { recursive: true, force: true })
}

const inGit = new Set(execFileSync('git', ['ls-files', 'assets'], { cwd: root, encoding: 'utf8' }).split('\n').map((f) => f.replace('assets/', '')))
const files = [...seen].sort(([a], [b]) => a.localeCompare(b))
const size = (file: string) => statSync(join(root, 'assets', file)).size
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
const total = files.reduce((sum, [file]) => sum + size(file), 0)
writeFileSync(join(root, 'assets-needed.txt'), [
  `# The files in assets/ that ${id} reads: ${files.length}, ${Math.round(total / 1e6)} MB.`,
  '# By capture/needed.ts. The MB, the file, and when it\'s in the trailer, where that\'s known.',
  ...files.map(([file, when]) => `${(size(file) / 1e6).toFixed(1).padStart(6)}  ${file}${when ? `  ${clock(when[0])}-${clock(when[1])}` : ''}`),
].join('\n') + '\n')
console.log(`${files.length} files, ${Math.round(total / 1e6)} MB: assets-needed.txt`)
const missing = files.filter(([file]) => !inGit.has(file))
if (missing.length) console.log(`Not in git, so a clone can't render it; git add -f in assets/:\n${missing.map(([file]) => `  ${file}`).join('\n')}`)
process.exit(0)
