/**
 * The trailer's music: one piece on ACE-Step through the app's own client (comfyuiMusicGenerator),
 * on the PC's ComfyUI, written as a course (tense-d's way of building) after the shape of
 * an organ-led space-film cue the owner named. Two captions, three seeds each.
 */
import { comfyuiMusicGenerator } from '../../../server/music/comfyui/comfyui.ts'

const music = comfyuiMusicGenerator({ address: 'http://192.168.50.85:8188' })
const dir = new URL('./out/', import.meta.url).pathname
await Deno.mkdir(dir, { recursive: true })

const captions = {
  a: 'Cinematic space-epic film score built on a pipe organ. It opens on a single pipe organ repeating a short, urgent figure, steady as a ticking clock, alone in a vast space; low strings take up the figure beneath it, then a second organ voice weaves a counter-line above, the pulse never changing while layer after layer stacks on top; a deep drum begins to pound and brass enters, the figure louder and denser, the organ swelling toward full power, relentless and climbing; at the peak everything cuts to near silence and one soft, held organ note; then a final vast swell of full organ and orchestra, held, and fading away. Awe, urgency, relentless momentum, overwhelming scale. Huge and reverberant, a polished film-score mix.',
  b: 'Cinematic space-epic film score built on a pipe organ. It opens on a single pipe organ repeating a short, urgent figure, steady as a ticking clock, alone in a vast space; low strings take up the figure beneath it, then a second organ voice weaves a counter-line above, the pulse never changing while layer after layer stacks on top; a deep drum begins to pound, a low wordless choir rises in the background, and the figure grows louder and denser, the organ swelling toward full power, relentless and climbing; at the peak everything cuts to near silence and one soft, held organ note; then a final vast swell of full organ, choir and strings, held, and fading away. Awe, urgency, relentless momentum, overwhelming scale. Huge and reverberant, a polished film-score mix.',
}
const lyrics = {
  a: `[Intro - lone pipe organ, repeating urgent figure, ticking]

[Build - low strings take up the figure]

[Build - second organ line weaves above, layers stacking]

[Rise - deep drum and brass join, louder and denser]

[Climax - full organ, relentless, climbing]

[Break - near silence, one soft held organ note]

[Outro - final vast swell, held, fading]`,
  b: `[Intro - lone pipe organ, repeating urgent figure, ticking]

[Build - low strings take up the figure]

[Build - second organ line weaves above, layers stacking]

[Rise - deep drum, low choir rising]
Aah... aah...

[Climax - full organ and choir, relentless, climbing]
Aah... aah... aah...

[Break - near silence, one soft held organ note]

[Outro - final vast swell, held, fading]`,
}
for (const v of ['a', 'b'] as const) {
  for (const seed of [1, 2, 3]) {
    const t = Date.now()
    const file = await music.makeMusic(
      { caption: captions[v], lyrics: lyrics[v], seconds: 90, bpm: 120, key: 'A minor', seed, dir, name: `organ-${v}-s${seed}` },
      new AbortController().signal,
    )
    console.log(file, ((Date.now() - t) / 1000).toFixed(0) + ' s')
  }
}
