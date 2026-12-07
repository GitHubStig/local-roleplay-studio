/**
 * The trailer's music: one piece on ACE-Step through the app's own client (comfyuiMusicGenerator),
 * on the PC's ComfyUI, written as a course from the owner's liked captions (tavern-d's opening,
 * tense-d's way of building). Two captions, three seeds each.
 */
import { comfyuiMusicGenerator } from '../../../server/music/comfyui/comfyui.ts'

const music = comfyuiMusicGenerator({ address: 'http://192.168.50.85:8188' })
const dir = new URL('./out/', import.meta.url).pathname
await Deno.mkdir(dir, { recursive: true })

const OPEN = 'It opens on a lone fiddle playing a slow, weary melody, a low cello slipping in beneath it, then a soft squeezebox breathing in with gentle chords, hushed and close, like a harbour tavern on a rainy night; '
const captions = {
  a: 'Cinematic adventure trailer score that grows from intimate acoustic folk into a full orchestra. ' + OPEN +
    'then a steady frame-drum pulse begins and the fiddle\'s tune quickens; strings swell in beneath and the drums grow, the melody climbing in waves as brass and big drums join, bold and soaring; it stays full and driving for a long stretch, the fiddle and the orchestra together on the theme; then it drops to a single held string note, near silence; one last swell of the whole orchestra lands on a long, warm chord that fades away. Epic, adventurous, wondrous, building excitement. Big, wide and cinematic, a polished film-trailer mix.',
  b: 'Hopeful cinematic trailer score that grows from intimate acoustic folk into soaring strings. ' + OPEN +
    'then a light frame-drum pulse begins and the fiddle\'s tune lifts; strings swell in beneath it and a pounding drum line joins, the melody rising in waves, brighter each time, until the full string orchestra and the fiddle soar together on the theme for a long stretch; then everything drops away to one held note, near silence; a final swell of strings and drums lands on a long, warm chord that fades away. Adventurous, hopeful, full of wonder, building momentum. Wide and cinematic, a polished film-trailer mix.',
}
const lyrics = {
  a: `[Intro - lone fiddle, slow and weary, low cello beneath]

[Verse - soft squeezebox chords, hushed]

[Build - frame drum pulse begins, fiddle quickens, strings swell]

[Rise - brass and big drums join, climbing in waves]

[Climax - full orchestra and fiddle on the theme, soaring]

[Break - single held note, near silence]

[Outro - one last swell, long warm chord, fading]`,
  b: `[Intro - lone fiddle, slow and weary, low cello beneath]

[Verse - soft squeezebox chords, hushed]

[Build - light drum pulse begins, fiddle lifts, strings swell]

[Rise - pounding drum line joins, rising in waves]

[Climax - full strings and fiddle soaring on the theme]

[Break - one held note, near silence]

[Outro - final swell, long warm chord, fading]`,
}
for (const v of ['a', 'b'] as const) {
  for (const seed of [1, 2, 3]) {
    const t = Date.now()
    const file = await music.makeMusic(
      { caption: captions[v], lyrics: lyrics[v], seconds: 90, bpm: 100, key: 'A minor', seed, dir, name: `trailer-${v}-s${seed}` },
      new AbortController().signal,
    )
    console.log(file, ((Date.now() - t) / 1000).toFixed(0) + ' s')
  }
}
