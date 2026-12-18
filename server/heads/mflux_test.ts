import { assertEquals } from '@std/assert'
import { mfluxAskPicture } from './mflux.ts'

Deno.test('mflux is shown a larger picture only where a question asks for one', async () => {
  // Stands in for `python/heads/make.py`: answers with the size it was told.
  const script = 'const i = Deno.args.indexOf("--size");' +
    'console.log(JSON.stringify({ replies: [i < 0 ? "its own" : Deno.args[i + 1]] }))'
  const ask = mfluxAskPicture({ command: [Deno.execPath(), 'eval', script, '--'] })
  const req = { dir: '.', image: 'frame-0.png' }
  const signal = new AbortController().signal
  assertEquals(await ask({ ...req, larger: true }, ['q'], signal), ['1024'])
  assertEquals(await ask(req, ['q'], signal), ['its own'])
})
