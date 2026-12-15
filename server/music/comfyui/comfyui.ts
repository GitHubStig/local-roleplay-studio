import { extname, join } from '@std/path'
import {
  comfyBase,
  download,
  fillWorkflow,
  loadWorkflow,
  runWorkflow,
  upload,
} from '../../comfyui/client.ts'
import type { ComfyFile } from '../../../shared/comfyui.ts'
import { clearTraces, historyOf, type ModelFiles, modelFiles } from '../../comfyui/files.ts'
import { ACE_MUSIC_FLASH, flashLyrics, readPlan } from '../aceMusicFlash.ts'
import type { MadeMusic, MusicGenerator } from '../musicGenerator.ts'

/** ACE Music V1 Flash's one checkpoint, in ComfyUI's int8 build. */
export const ACE_MUSIC_FLASH_FILES: ModelFiles = {
  label: ACE_MUSIC_FLASH,
  files: {
    checkpoint: { folder: 'checkpoints', patterns: [/^ace_music_v1_flash/] },
  },
}

/** What a finished workflow reported: its track, its plan and its length. */
type Outputs = Record<string, Record<string, unknown> | undefined>

const textOf = (outputs: Outputs, node: string) =>
  String((outputs[node]?.text as string[] | undefined)?.[0] ?? '')

/** The track's file, and what the music model made of the brief, from a finished workflow. */
function trackOf(outputs: Outputs) {
  const file = (outputs.out?.audio as ComfyFile[] | undefined)?.[0]
  if (!file) throw new Error('ComfyUI finished without the music')
  const seconds = Number(textOf(outputs, 'length'))
  if (!Number.isFinite(seconds) || seconds <= 0) {
    throw new Error('ComfyUI finished without saying how long the music is')
  }
  return { file, seconds, ...readPlan(textOf(outputs, 'plan')) }
}

/**
 * Music from a ComfyUI server with ACE Music V1 Flash, by ComfyUI's own nodes. As for a voice, the
 * track comes from `PreviewAudio` in ComfyUI's temp folder, as a FLAC: it's fetched (`/view`), then
 * overwritten with an empty stub, so no copy stays with ComfyUI.
 */
export function comfyuiMusicGenerator(opts: {
  /** ComfyUI's address, its Backend's ('' for its usual one here). */
  address?: string
  /** How often a running job checks that ComfyUI still answers; shorter in tests. */
  checkEveryMs?: number
}): MusicGenerator {
  const checkEveryMs = opts.checkEveryMs ?? 15_000
  const base = comfyBase(opts.address ?? '')

  /** Saves a finished workflow's track into `dir` as `name`. */
  async function save(outputs: Outputs, dir: string, name: string): Promise<MadeMusic> {
    const { file, ...made } = trackOf(outputs)
    const saved = `${name}${extname(file.filename)}`
    await Deno.writeFile(join(dir, saved), await download(base, file))
    return { file: saved, model: ACE_MUSIC_FLASH, ...made }
  }

  return {
    async makeMusic(req, signal, onProgress) {
      const workflow = fillWorkflow(
        await loadWorkflow(new URL('./workflows/ace-music-v1-flash.json', import.meta.url)),
        {
          ...await modelFiles(base, ACE_MUSIC_FLASH_FILES, signal),
          brief: req.brief,
          lyrics: flashLyrics(req.voices),
          seconds: req.seconds,
          seed: req.seed,
        },
      )
      const { outputs } = await runWorkflow(base, workflow, signal, checkEveryMs, onProgress)
      const file = (outputs.out?.audio as ComfyFile[] | undefined)?.[0]
      try {
        return await save(outputs, req.dir, req.name)
      } finally {
        if (file) {
          await upload(base, file.filename, new Uint8Array(), file.subfolder).catch(() => {})
        }
      }
    },

    async pickUp(left, dir, name, signal) {
      const prompt = left.prompts.at(-1)
      try {
        if (!prompt) return undefined
        const done = await historyOf(base, prompt.promptId, { signal, everyMs: checkEveryMs / 5 })
        if (done?.status?.status_str !== 'success' || !done.outputs?.out?.audio) return undefined
        return await save(done.outputs, dir, name)
      } finally {
        await clearTraces(left, 30_000, 1000).catch((err) =>
          console.warn(`Couldn't clean up after music on ComfyUI: ${err.message}`)
        )
      }
    },
  }
}
