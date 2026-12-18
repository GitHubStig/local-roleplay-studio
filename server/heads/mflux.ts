/**
 * Asks Qwen-Image 2.1's Qwen3-VL on mflux about a picture: `python/heads/make.py`, run once per
 * picture through uv with every question asked of it, so the model loads once (about 21 s with
 * Python starting and the model loading for one question, 7–9 s of it the answer, MLX's peak
 * 10.8 GB: 2026-11-25, the Mac). Only its text encoder is read.
 */
import { join } from '@std/path'
import { MFLUX_MODELS } from '../images/mflux/models.ts'
import { runModelScript } from '../modelScript.ts'
import { pythonScript, SHIPPED_PYTHON, type ToolOptions } from '../pythonTools.ts'
import type { EditModel } from '../../shared/images.ts'
import type { Quantize } from '../../shared/settings.ts'
import type { AskPicture } from './heads.ts'

/**
 * The weights it reads, as a render or an edit loads them: the face pass's edit model's own, so one
 * is enough to download. Qwen-Image 2.1's and its Turbo's Qwen3-VL are the same files.
 */
const weightsOf = (editModel: EditModel) =>
  MFLUX_MODELS.find((m) =>
    m.id === (editModel === 'qwen-image-2.1-turbo-edit' ? 'qwen-image-2.1-turbo' : 'qwen-image-2.1')
  )!

/** The size of the copy shown for `HeadRequest.larger`, in pixels squared: mflux's own is 512. */
const LARGER = 1024

/**
 * As each question is asked: `quantize`, Settings' `editQuantize` (8-bit by default), and
 * `editModel`, the face pass's (Qwen-Image 2.1 Edit by default).
 */
export function mfluxAskPicture(
  opts: ToolOptions & {
    quantize?: () => Promise<Quantize>
    editModel?: () => Promise<EditModel>
  } = {},
): AskPicture {
  return async (req, questions, signal) => {
    const quantize = opts.quantize ? await opts.quantize() : 8
    const weights = weightsOf(opts.editModel ? await opts.editModel() : 'qwen-image-2.1-edit')
    const result = await runModelScript(
      opts.command ??
        ['uv', 'run', '--quiet', pythonScript(opts.python ?? SHIPPED_PYTHON, 'heads')],
      [
        '--model',
        weights.model,
        '--base-model',
        weights.baseModel!,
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
