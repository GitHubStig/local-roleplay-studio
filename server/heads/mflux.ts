/**
 * Asks Qwen-Image 2.1's Qwen3-VL on mflux about a picture: `python/heads/make.py`, run once per
 * picture through uv with every question asked of it, so the model loads once (about 21 s with
 * Python starting and the model loading for one question, 7–9 s of it the answer, MLX's peak
 * 10.8 GB: 2026-11-25, the Mac). Only its text encoder is read.
 */
import { join } from '@std/path'
import { findImageModel } from '../images/imageModels.ts'
import { MFLUX_MODELS } from '../images/mflux/models.ts'
import { runModelScript } from '../modelScript.ts'
import { pythonScript, SHIPPED_PYTHON, type ToolOptions } from '../pythonTools.ts'
import type { Quantize } from '../../shared/settings.ts'
import type { AskPicture } from './heads.ts'

/** The weights it reads: mflux's Qwen-Image 2.1, as a render or an edit loads them. */
const QWEN = MFLUX_MODELS.find((m) => m.id === 'qwen-image-2.1')!

/** The size of the copy shown for `HeadRequest.larger`, in pixels squared: mflux's own is 512. */
const LARGER = 1024

/** `quantize`, Settings' `editQuantize` as each question is asked (8-bit by default). */
export function mfluxAskPicture(
  opts: ToolOptions & { quantize?: () => Promise<Quantize> } = {},
): AskPicture {
  if (!findImageModel('mflux', QWEN.id)) throw new Error('mflux has no Qwen-Image 2.1')
  return async (req, questions, signal) => {
    const quantize = opts.quantize ? await opts.quantize() : 8
    const result = await runModelScript(
      opts.command ??
        ['uv', 'run', '--quiet', pythonScript(opts.python ?? SHIPPED_PYTHON, 'heads')],
      [
        '--model',
        QWEN.model,
        '--base-model',
        QWEN.baseModel!,
        '--image',
        join(req.dir, req.image),
        ...questions.flatMap((q) => ['--ask', q]),
        '--quantize',
        String(quantize ?? 0),
        ...(req.larger ? ['--size', String(LARGER)] : []),
      ],
      'Qwen-Image 2.1',
      signal,
    )
    const replies = result.replies
    if (
      !Array.isArray(replies) || replies.length !== questions.length ||
      !replies.every((r) => typeof r === 'string')
    ) throw new Error("Qwen-Image 2.1 didn't answer")
    return replies as string[]
  }
}
