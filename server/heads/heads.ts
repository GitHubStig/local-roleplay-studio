/**
 * Finding heads in a picture, for the face pass of reference sheets, and looking a sheet over
 * before it's used (docs/design/pictures.md): asked of the Qwen3-VL that Qwen-Image 2.1 loads as
 * its text encoder, on mflux (`mflux.ts`) or a ComfyUI (`comfyui.ts`), the only finder of five
 * benched that found every head and says whose it is (2026-11-25). Each backend only answers
 * questions about a picture; the questions (`prompts/heads/`) and reading the answers are here,
 * the same for both.
 */
import type { Backend } from '../../shared/backends.ts'
import type { Subject } from '../../shared/session.ts'
import { loadPrompt } from '../promptFiles.ts'
import { namedIdentity } from '../identity.ts'

/** Which way a head is turned, as seen in the picture. */
export const FACINGS = [
  'front',
  'three-quarter left',
  'profile left',
  'three-quarter right',
  'profile right',
] as const

export type Facing = (typeof FACINGS)[number]

/** A head found: who the model took it for, its box in thousandths of the picture, its turn. */
export interface Head {
  label: string
  /** Left, top, right, bottom, each from 0 to 1000. */
  box: [number, number, number, number]
  /**
   * Said when asked (`find`): how far it's turned as the model says it, to which side from its nose
   * and ear where both are found (`withSides`).
   */
  facing?: Facing
}

/** The picture asked about, and the Backend to ask on (else where the face pass's edits go). */
export interface HeadRequest {
  /** The picture's file inside `dir`. */
  image: string
  dir: string
  backend?: Backend
  /**
   * Shown to the model larger, where a backend shrinks it (mflux): asked for a person's head, as the
   * side it faces is then right more often (docs/bench/reference-sheets/2026-12-18/). The other
   * questions were measured at mflux's own size.
   */
  larger?: boolean
}

/** A reference sheet as Qwen3-VL saw it (`lookOver`), for `sheetFlaw` to judge. */
export interface SheetLook {
  /** Each time the Subject is shown, left to right, with its turn. */
  views: Head[]
  /** How many heads of a person or creature it has: none for a thing. */
  heads: number
  /** What's written on it, '' for nothing. */
  writing: string
  /** Anything else in it ("a lit oil lamp"), '' for nothing: noted, not judged. */
  others: string
}

export interface HeadFinder {
  /** Where `who` is in the picture: their head, or all of a `thing`, by name and identity. */
  find(req: HeadRequest & { who: Subject; thing?: boolean }, signal: AbortSignal): Promise<Head[]>
  /** Looks over `who`'s reference sheet: three questions at once (one load on mflux). */
  lookOver(req: HeadRequest & { who: Subject }, signal: AbortSignal): Promise<SheetLook>
}

/** What a backend does: asks Qwen3-VL each question about the picture, and answers each reply. */
export type AskPicture = (
  req: HeadRequest,
  questions: string[],
  signal: AbortSignal,
) => Promise<string[]>

/** A head finder over a backend's `ask`. */
export function headFinder(ask: AskPicture): HeadFinder {
  return {
    async find(req, signal) {
      const who = { who: namedIdentity(req.who) }
      if (req.thing) {
        const [things] = await ask(req, [await loadPrompt('heads/find-thing', who)], signal)
        return parseHeads(things)
      }
      const [heads, sides] = await ask({ ...req, larger: true }, [
        await loadPrompt('heads/find', who),
        await loadPrompt('heads/side', who),
      ], signal)
      return withSides(parseHeads(heads), parseHeads(sides))
    },
    async lookOver(req, signal) {
      const who = { who: namedIdentity(req.who), name: req.who.name }
      const [views, heads, sheet] = await ask(req, [
        await loadPrompt('heads/views', who),
        await loadPrompt('heads/count'),
        await loadPrompt('heads/sheet', who),
      ], signal)
      const said = parseObject(sheet)
      const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
      return {
        views: parseHeads(views).sort((a, b) => a.box[0] - b.box[0]),
        heads: parseHeads(heads).length,
        writing: text(said.writing),
        others: text(said.others),
      }
    },
  }
}

/** A turn as the sheet's views are made: the face pass picks a view by it (`viewFor`). */
const turn = (facing?: Facing) =>
  facing === 'front'
    ? 'front'
    : facing?.startsWith('three-quarter')
    ? 'three-quarter'
    : facing?.startsWith('profile')
    ? 'profile'
    : 'unsaid'

/**
 * Why a reference sheet is unfit for the face pass, or undefined when it's fit (2026-11-26, 42
 * sheets by seven Image Models, docs/bench/reference-sheets/2026-11-26/check/): it must show its
 * Subject three times, one to each third, as it's cut into thirds; a person's or creature's
 * from the front, at a three-quarter turn and in profile, in that order, as the face pass picks the
 * view nearest a head's turn by its place (a thing's turns Qwen3-VL doesn't read, so only its
 * three are checked); and no writing, which the bench's FIBO 2.0 Turbo sheets had (a name). The
 * backdrop isn't checked: every one of the 42 was read as dark and plain. Nor what else is in it
 * (an oil lamp from the style): it isn't pasted in by the face pass, though its light can come with
 * the face (docs/bench/reference-sheets/2026-11-26/lamp/).
 */
export function sheetFlaw(look: SheetLook, name: string): string | undefined {
  const flaws: string[] = []
  const n = look.views.length
  if (n !== 3) {
    flaws.push(
      n
        ? `It shows ${name} ${n === 1 ? 'once' : `${n} times`}, not three times.`
        : `${name.charAt(0).toUpperCase()}${name.slice(1)} isn't found in it.`,
    )
  }
  if (n === 3 && look.heads > 0) {
    const turns = look.views.map((v) => turn(v.facing))
    if (turns.join() !== 'front,three-quarter,profile') {
      flaws.push(
        `Its views aren't the front, a three-quarter turn and the profile, in that order (it read ${
          turns.join(', ')
        }).`,
      )
    }
  }
  if (look.writing) flaws.push(`It has writing on it: “${look.writing}”.`)
  return flaws.length ? flaws.join(' ') : undefined
}

/** The first JSON object in a reply (fenced or not), or {} when there's none. */
function parseObject(reply: string): Record<string, unknown> {
  const match = reply.match(/\{[\s\S]*\}/)
  try {
    const value = match && JSON.parse(match[0])
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/**
 * `facing` with its side worked out from where the nose and the ear that shows most are: a head
 * faces right where its nose is right of its ear. Asked which way a head faces, Qwen3-VL says left
 * for right on nearly half of them, however left and right are explained
 * (docs/bench/reference-sheets/2026-12-18/). As said where either point is missing (a thing, or a
 * reply to `find.md`, which doesn't ask for them) or the head faces the front.
 */
function sideOf(facing: Facing | undefined, nose: unknown, ear: unknown): Facing | undefined {
  const x = (point: unknown) =>
    Array.isArray(point) && typeof point[0] === 'number' ? point[0] : undefined
  const [noseX, earX] = [x(nose), x(ear)]
  if (!facing || facing === 'front') return facing
  if (noseX === undefined || earX === undefined || noseX === earX) return facing
  const turned = facing.startsWith('profile') ? 'profile' : 'three-quarter'
  return `${turned} ${noseX > earX ? 'right' : 'left'}`
}

/**
 * `heads`, each facing the side its counterpart in `sides` does (the one whose box overlaps it
 * most), where that side is known: their boxes and how far they're turned stay as found.
 */
export function withSides(heads: Head[], sides: Head[]): Head[] {
  return heads.map((head) => {
    const same = sides.filter((s) => overlap(s.box, head.box) > 0)
      .sort((a, b) => overlap(b.box, head.box) - overlap(a.box, head.box))[0]
    const side = same?.facing?.match(/left|right/)?.[0]
    if (!side || !head.facing) return head
    return { ...head, facing: head.facing.replace(/left|right/, side) as Facing }
  })
}

/** How much two boxes overlap: their intersection over their union. */
export function overlap(a: Head['box'], b: Head['box']): number {
  const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]))
  const h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))
  const area = (x: Head['box']) => (x[2] - x[0]) * (x[3] - x[1])
  const both = w * h
  return both / (area(a) + area(b) - both)
}

/**
 * The heads in a reply: each complete object with a box, read one by one, so a reply cut off at
 * its token cap still gives those before the cut (the bench's collage of 16 heads stopped at 5).
 * Its JSON may come fenced (```json). Boxes are kept within 0–1000, left to right and top to
 * bottom; one with no area is left out.
 */
export function parseHeads(reply: string): Head[] {
  const heads: Head[] = []
  for (const match of reply.matchAll(/\{[^{}]*\}/g)) {
    let value: {
      label?: unknown
      bbox_2d?: unknown
      facing?: unknown
      nose?: unknown
      ear?: unknown
    }
    try {
      value = JSON.parse(match[0])
    } catch {
      continue
    }
    const raw = value.bbox_2d
    if (!Array.isArray(raw) || raw.length !== 4 || !raw.every((n) => typeof n === 'number')) {
      continue
    }
    const [x1, y1, x2, y2] = raw.map((n: number) => Math.min(1000, Math.max(0, Math.round(n))))
    const box: Head['box'] = [
      Math.min(x1, x2),
      Math.min(y1, y2),
      Math.max(x1, x2),
      Math.max(y1, y2),
    ]
    if (box[2] === box[0] || box[3] === box[1]) continue
    const facing = sideOf(FACINGS.find((f) => f === value.facing), value.nose, value.ear)
    heads.push({
      label: typeof value.label === 'string' ? value.label : '',
      box,
      ...(facing && { facing }),
    })
  }
  return heads
}

/**
 * Asks each question on the Backend given, or the one the face pass's edits go to now: mflux
 * here, or a ComfyUI at its address (as `imageBackends` sends edits).
 */
export function headBackends(backends: {
  mflux?: AskPicture
  comfyui: (address: string) => AskPicture
  /** The Backend the face pass's edits go to now; none when no Backend can run them. */
  backendOf: () => Promise<Backend | undefined>
}): AskPicture {
  return async (req, questions, signal) => {
    const backend = req.backend ?? await backends.backendOf()
    if (backend?.kind === 'comfyui') {
      return backends.comfyui(backend.address)(req, questions, signal)
    }
    if (backend?.kind === 'here' && backends.mflux) return backends.mflux(req, questions, signal)
    throw new Error(
      'No Backend can find heads: add one with Qwen-Image 2.1 in Settings, on the Machines tab',
    )
  }
}
