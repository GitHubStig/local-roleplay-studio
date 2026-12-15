import { join } from '@std/path'
import { runModelScript } from '../../modelScript.ts'
import { pythonScript, SHIPPED_PYTHON, type ToolOptions } from '../../pythonTools.ts'
import { ACE_MUSIC_FLASH, flashLyrics, readPlan } from '../aceMusicFlash.ts'
import type { MusicGenerator } from '../musicGenerator.ts'

/**
 * Music on this machine (a Mac) with ACE Music V1 Flash, through mlx-audio (`python/music/make.py`).
 * Run once per track, so its memory (~9 GB) is freed when it's done and cancelling ends it; `command`
 * replaces it in tests. A track a server restart cut off is made again: the script ends with the
 * server, so there's none to pick up.
 */
export function mlxAudioMusicGenerator(opts: ToolOptions = {}): MusicGenerator {
  return {
    async makeMusic(req, signal, onProgress, onDownload) {
      const file = `${req.name}.flac`
      const out = join(req.dir, file)
      try {
        const made = await runModelScript(
          opts.command ??
            ['uv', 'run', '--quiet', pythonScript(opts.python ?? SHIPPED_PYTHON, 'music')],
          // With `=`, so words that begin with a dash aren't read as an option.
          [
            `--brief=${req.brief}`,
            `--lyrics=${flashLyrics(req.voices)}`,
            `--seconds=${req.seconds}`,
            `--seed=${req.seed}`,
            `--out=${out}`,
          ],
          ACE_MUSIC_FLASH,
          signal,
          onDownload,
          (line) => {
            const at = line.match(/^Progress (\d+)\/(\d+)\.$/)
            if (at) onProgress?.(Number(at[1]), Number(at[2]))
          },
        )
        return {
          file,
          model: ACE_MUSIC_FLASH,
          seconds: made.seconds as number,
          ...readPlan(made.plan as string),
        }
      } catch (err) {
        await Deno.remove(out).catch(() => {})
        throw err
      }
    },
  }
}
