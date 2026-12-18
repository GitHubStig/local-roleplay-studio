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

Deno.test("mflux reads the face pass's own edit model's weights, full or Turbo", async () => {
  const script = 'const of = (a) => Deno.args[Deno.args.indexOf(a) + 1];' +
    'console.log(JSON.stringify({ replies: [of("--model") + " " + of("--base-model")] }))'
  const command = [Deno.execPath(), 'eval', script, '--']
  const req = { dir: '.', image: 'frame-0.png' }
  const signal = new AbortController().signal
  const turbo = mfluxAskPicture({
    command,
    editModel: () => Promise.resolve('qwen-image-2.1-turbo-edit'),
  })
  assertEquals(await turbo(req, ['q'], signal), [
    'mflux-community/qwen-image-2-1-turbo-mflux-bf16 qwen-image-2.1-turbo',
  ])
  assertEquals(await mfluxAskPicture({ command })(req, ['q'], signal), [
    'mflux-community/qwen-image-2-1-mflux-bf16 qwen-image-2.1',
  ])
})
