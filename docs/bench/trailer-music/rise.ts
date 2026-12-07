/**
 * The trailer's music: one piece on ACE-Step through the app's own client (comfyuiMusicGenerator),
 * on the PC's ComfyUI, written as a course (as the owner's liked Cues were), growing grander
 * without force, and now gaining momentum as it goes, as the grand takes stayed slow throughout
 * (the owner, 2026-12-07). Two captions, three seeds each.
 */
import { comfyuiMusicGenerator } from '../../../server/music/comfyui/comfyui.ts'

const music = comfyuiMusicGenerator({ address: 'http://192.168.50.85:8188' })
const dir = new URL('./out/', import.meta.url).pathname
await Deno.mkdir(dir, { recursive: true })

const COURSE = 'then warm strings enter beneath it with a gentle pulse, and the music begins to move; the strings break into flowing, running notes, the rhythm growing busier and the melody climbing; a French horn takes up the melody over the running strings, wider and warmer, with soft timpani rolls; a low wordless choir rises in the background, the whole orchestra now moving together in quick, flowing lines, each wave higher, broader and more urgent than the last, gathering momentum all the way; at the peak the orchestra and choir soar on the melody, grand and warm, never harsh; then it falls to near silence, one quiet held note; a last swell of strings and choir rises and fades away. Wonder, awe, hope, rising momentum, growing grander and faster-feeling throughout. Lush, wide and spacious, a polished film-score mix with a warm hall reverb.'
const captions = {
  a: 'Expansive cinematic film score that grows from one quiet instrument into a vast orchestra in full flight. It opens on a soft solo piano playing a simple, hopeful melody in long, sparse notes; ' + COURSE,
  b: 'Expansive cinematic film score that grows from one quiet instrument into a vast orchestra in full flight. It opens on a single solo cello playing a simple, hopeful melody in long, sparse notes; ' + COURSE,
}
const tags = (first: string) => `[Intro - ${first}, long sparse notes, hopeful]

[Verse - strings enter with a gentle pulse, beginning to move]

[Build - strings break into running notes, rhythm busier, melody climbing]

[Rise - French horn over running strings, soft timpani, gathering momentum]

[Rise - low wordless choir, whole orchestra in quick flowing lines, each wave higher]
Ooh... ooh...

[Climax - orchestra and choir soar on the melody, grand and warm]
Aah... aah... aah...

[Break - near silence, one quiet held note]

[Outro - last swell of strings and choir, fading]
Ooh...`
const lyrics = { a: tags('soft solo piano'), b: tags('solo cello') }
for (const v of ['a', 'b'] as const) {
  for (const seed of [1, 2, 3]) {
    const t = Date.now()
    const file = await music.makeMusic(
      { caption: captions[v], lyrics: lyrics[v], seconds: 90, bpm: 110, key: 'D major', seed, dir, name: `rise-${v}-s${seed}` },
      new AbortController().signal,
    )
    console.log(file, ((Date.now() - t) / 1000).toFixed(0) + ' s')
  }
}
