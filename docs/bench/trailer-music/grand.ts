/**
 * The trailer's music: one piece on ACE-Step through the app's own client (comfyuiMusicGenerator),
 * on the PC's ComfyUI, written as a course (as the owner's liked Cues were), growing grander
 * in waves without force (the owner, 2026-12-07). Two captions, three seeds each.
 */
import { comfyuiMusicGenerator } from '../../../server/music/comfyui/comfyui.ts'

const music = comfyuiMusicGenerator({ address: 'http://192.168.50.85:8188' })
const dir = new URL('./out/', import.meta.url).pathname
await Deno.mkdir(dir, { recursive: true })

const COURSE = 'then warm strings swell in beneath it, carrying the melody a little higher; a French horn takes up the melody over the strings, wider and warmer, with soft rolling timpani underneath; a low wordless choir rises in the background behind them, and each wave of the melody lands higher and broader than the last; at the peak the whole orchestra and the choir hold the melody broadly together, grand and warm, never harsh; then it falls to near silence, one quiet held note; a last soft swell of strings and choir rises and fades away. Wonder, awe, hope, expansive and soaring, growing grander and grander. Lush, wide and spacious, a polished film-score mix with a warm hall reverb.'
const captions = {
  a: 'Expansive cinematic film score that grows from one quiet instrument into a vast, warm orchestra. It opens on a soft solo piano playing a simple, hopeful melody, open and unhurried; ' + COURSE,
  b: 'Expansive cinematic film score that grows from one quiet instrument into a vast, warm orchestra. It opens on a single solo cello playing a simple, hopeful melody, open and unhurried; ' + COURSE,
}
const tags = (first: string) => `[Intro - ${first}, simple hopeful melody]

[Verse - warm strings swell beneath, a little higher]

[Build - French horn takes the melody, soft rolling timpani]

[Rise - low wordless choir in the background, each wave higher and broader]
Ooh... ooh...

[Climax - whole orchestra and choir hold the melody, grand and warm]
Aah... aah... aah...

[Break - near silence, one quiet held note]

[Outro - last soft swell of strings and choir, fading]
Ooh...`
const lyrics = { a: tags('soft solo piano'), b: tags('solo cello') }
for (const v of ['a', 'b'] as const) {
  for (const seed of [1, 2, 3]) {
    const t = Date.now()
    const file = await music.makeMusic(
      { caption: captions[v], lyrics: lyrics[v], seconds: 90, bpm: 80, key: 'D major', seed, dir, name: `grand-${v}-s${seed}` },
      new AbortController().signal,
    )
    console.log(file, ((Date.now() - t) / 1000).toFixed(0) + ' s')
  }
}
