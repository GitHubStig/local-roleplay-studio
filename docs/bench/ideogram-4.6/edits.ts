/**
 * Ideogram 4.6's edits on the Mac (OsaurusAI's 8-bit copy on mflux) beside the PC's (the app's
 * ComfyUI edit), one seed each:
 *
 *   deno run -A docs/bench/ideogram-4.6/edits.ts <pc <address> | mac> [case…]
 *
 * Reads `out/edits/`: `sign.png` and `kael.png` (the pictures), `coat-mask.png`, `face-mask.png` and
 * `view.png` (a reference sheet's view). mflux's edit takes no mask, so a painted one runs with
 * `--no-snapback` and goes through the app's own paste-back.
 */
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { editArgs } from '../../../server/images/mflux/mflux.ts'
import { pasteBack } from '../../../server/images/pasteBack.ts'
import { pngSize } from '../../../server/png.ts'
import { comfyuiImageGenerator } from '../../../server/images/comfyui/comfyui.ts'

const DIR = join(fileURLToPath(new URL('.', import.meta.url)), 'out/edits')
const MODEL = ['--model', 'OsaurusAI/Ideogram-4.6-dev-mflux-8bit', '--base-model', 'ideogram-4.6-dev']
const COAT = 'Make his coat dark green. Keep everything else the same.'
interface Edit {
  image: string
  instruction: string
  mask?: string
  references?: string[]
}
const CASES: Record<string, Edit> = {
  words: {
    image: 'sign.png',
    instruction: 'Change the words on the sign to "THE SILVER STAG". Keep everything else the same.',
  },
  coat: { image: 'kael.png', instruction: COAT },
  'coat-painted': { image: 'kael.png', instruction: COAT, mask: 'coat-mask.png' },
  face: {
    image: 'kael.png',
    instruction:
      "Repaint the man's face in image 1 as the same man's in image 2, keeping his expression, the angle of his head and the light.",
    mask: 'face-mask.png',
    references: ['view.png'],
  },
}
const [where, ...rest] = Deno.args
const address = where === 'pc' ? rest.shift() : undefined
for (const name of rest.length ? rest : Object.keys(CASES)) {
  const file = `${name}-${where}`
  const req = { ...CASES[name], model: 'ideogram-4.6-edit' as const, seed: 42, dir: DIR, name: file }
  const started = performance.now()
  let log = ''
  if (where === 'pc') {
    await comfyuiImageGenerator({ address }).edit(req, new AbortController().signal)
  } else {
    const output = join(DIR, `${file}.png`)
    const picture = await Deno.readFile(join(DIR, req.image))
    const args = [...MODEL, ...(req.mask ? ['--no-snapback'] : []), ...editArgs(req, pngSize(picture), output)]
    const out = await new Deno.Command('/usr/bin/time', {
      args: ['-l', 'mflux-generate-ideogram4.6-edit', ...args],
      stdout: 'piped',
      stderr: 'piped',
    }).output()
    log = new TextDecoder().decode(out.stdout) + new TextDecoder().decode(out.stderr)
    await Deno.writeTextFile(join(DIR, `${file}.log`), log)
    if (!out.success) throw new Error(`${file}: ${log.slice(-600)}`)
    if (req.mask) {
      const mask = await Deno.readFile(join(DIR, req.mask))
      await Deno.copyFile(output, join(DIR, `${file}-raw.png`))
      await Deno.writeFile(output, await pasteBack(picture, await Deno.readFile(output), mask))
    }
  }
  const row = {
    name: file,
    seconds: Math.round((performance.now() - started) / 100) / 10,
    footprintGB: Math.round(Number(/(\d+)\s+peak memory footprint/.exec(log)?.[1]) / 1e7) / 100,
    seed: req.seed,
    at: new Date().toISOString(),
  }
  console.log(JSON.stringify(row))
  await Deno.writeTextFile(join(DIR, 'results.jsonl'), JSON.stringify(row) + '\n', { append: true })
}
