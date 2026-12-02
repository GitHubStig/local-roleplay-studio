/**
 * The Art Agent: turns a Roleplay Frame into an Image Prompt, the same shape as a Storyboard
 * Frame's: identities, the Frame's seven sentences, then style (ADR 0012). The identities are the
 * Look's sentences for the Subjects the picture shows, so someone who has left the scene isn't
 * drawn into it, and someone the story brings in joins the Look, to look the same next time.
 * Its prompts are `prompts/roleplay/art-*.md`.
 */
import { frameName } from '../frames.ts'
import { stringify } from '@std/yaml'
import { crossedLimit, limitsEnabled } from '../limits.ts'
import { composePrompt, matchShown, shownSubjects } from '../look.ts'
import type { ChatMessage } from '../text/chat.ts'
import { loadPrompt } from '../promptFiles.ts'
import { withNotes } from '../promptParts.ts'
import { personId } from '../scenario.ts'
import type { Scenario } from '../../shared/scenario.ts'
import { frameSchema, lookForModel, lookSchema, parseLook } from '../frameBody.ts'
import type { Look, Subject } from '../../shared/session.ts'
import type { RoleplayFrame, RoleplayImage, RoleplaySession } from '../../shared/roleplay.ts'
import { allStale } from '../pictures.ts'

/**
 * Who a picture adds and shows, after its sentences: anyone in it the Look doesn't have yet (a
 * name and an identity), then the names of everyone in it, the most prominent first.
 *
 * These come last: put first, gemma4 wrote the yes/no answers that came before them and then only
 * blank lines until its token cap, 6 times in 6; last, 0 in 6. Nor is there a `maxLength` per
 * field, which did the same; `trimFields` keeps the sentences short instead.
 */
const whoSchema = {
  newcomers: lookSchema.properties.people,
  shown: {
    type: 'array',
    items: { type: 'string' },
    description: 'the names of everyone in the picture, most prominent first',
  },
}

/** A Frame's seven sentences, then who the picture adds and shows. */
export const artFrameSchema = {
  type: 'object',
  properties: { ...frameSchema.properties, ...whoSchema },
  required: [...frameSchema.required, 'newcomers', 'shown'],
}

/** Who a picture shows and adds, from the Art Agent's reply: names, and new people. */
export function parseWho(
  fields: Record<string, unknown>,
): { shown: string[]; newcomers: Subject[] } {
  const shown = Array.isArray(fields.shown)
    ? fields.shown.filter((n): n is string => typeof n === 'string' && n.trim() !== '')
    : []
  // Read as a Look's Subjects are: tidied, each with a name and an identity, no name twice.
  const newcomers = Array.isArray(fields.newcomers)
    ? parseLook({ people: fields.newcomers, style: '-' }).subjects
    : []
  return { shown, newcomers }
}

/** A Roleplay's Look: everyone the Cast and Brief name, then the art style. */
export const roleplayLookSchema = {
  type: 'object',
  properties: {
    people: lookSchema.properties.people,
    style: { type: 'string', description: 'the art style and medium' },
  },
  required: ['people', 'style'],
}

/** Whether a Roleplay has a Look of Subjects (one from before this has none: it's written again). */
export const isLook = (look: unknown): look is Look =>
  Array.isArray((look as Look | null)?.subjects) && typeof (look as Look).style === 'string'

/** Reads a written Look; throws if it has no one or no style. */
export function parseRoleplayLook(value: unknown): Look {
  const look = parseLook(value)
  if (!look.subjects.length || !look.style) {
    throw new Error('The Look needs its Subjects and a style')
  }
  return look
}

/**
 * An identity for several people at once ("two men, mid-20s…"): a Roleplay's Look holds one person per Subject,
 * as each may be pictured alone. Told so, the Art Agent still once added a pair as one (2026-10-09).
 */
const isGroup = (identity: string) =>
  /^(two|three|four|five|several|some|a few|a group|a pair|a crowd|a gang|a band)\b/i
    .test(identity.trim())

/**
 * The Look with a picture's newcomers added: each whose name isn't in it yet, who is one person,
 * and whose identity crosses no Limit (anyone left out is described by the picture's own
 * sentences instead).
 */
export function withNewcomers(look: Look, newcomers: Subject[]): Look {
  const subjects = [...look.subjects]
  for (const person of newcomers) {
    if (matchShown(subjects, [person.name]).length) continue
    if (isGroup(person.identity) || crossedLimit(person.identity)) continue
    subjects.push(person)
  }
  return subjects.length === look.subjects.length ? look : { ...look, subjects }
}

/** How long each of a picture's sentences may run, in characters. */
export const FIELD_LENGTH = 280

/**
 * Keeps each field to its whole sentences within `FIELD_LENGTH` characters, and always its first.
 * A long story gives the Art Agent a lot to say: left alone, Qwen3.8 wrote three or four sentences
 * per aspect for a busy Frame, and a long prompt dilutes, or is cut off by, the Image Model.
 */
export function trimFields(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => {
      if (typeof value !== 'string' || value.length <= FIELD_LENGTH) return [key, value]
      const sentences = value.match(/[^.!?]+[.!?]+["')\]]?\s*/g) ?? [value]
      let kept = sentences[0]
      for (const next of sentences.slice(1)) {
        if ((kept + next).trim().length > FIELD_LENGTH) break
        kept += next
      }
      return [key, kept.trim()]
    }),
  )
}

const block = (value: object) => stringify(value, { lineWidth: 100 }).trim()

const artLimits = () => limitsEnabled() ? loadPrompt('roleplay/art-limits') : Promise.resolve('')

/**
 * The story up to and including Frame `upTo`, as the Art Agent reads it: each Message and what the
 * Character did and said. Thoughts are left out: a picture can't show them.
 */
export function storyText(session: RoleplaySession, upTo: number): string {
  return session.frames.slice(0, upTo + 1)
    .map((f) => `${frameName(f.index)}\n${exchangeText(session, f.index)}`)
    .join('\n\n')
}

/** One exchange, as `storyText` has it: the Message, and what the Character did and said. */
export function exchangeText(session: RoleplaySession, index: number): string {
  const f = session.frames[index]
  const character = session.cast?.character.name ?? 'The Character'
  const persona = session.cast?.persona.name ?? 'The player'
  const lines = f.message !== null ? [`${persona}: ${f.message}`] : []
  const said = f.reply.dialogue ? ` "${f.reply.dialogue}"` : ''
  lines.push(`${character}: ${f.reply.actions}${said}`)
  return lines.join('\n')
}

/** Whether a sentence names someone: their whole name, or a word of it (three letters or more). */
function names(sentence: string, name: string): boolean {
  const words = sentence.toLowerCase().match(/[\p{L}']+/gu) ?? []
  const said = new Set(words)
  const whole = name.toLowerCase()
  return sentence.toLowerCase().includes(whole) ||
    whole.split(/\s+/).some((word) => word.length >= 3 && said.has(word))
}

/**
 * What each person wore when last pictured before Frame `index`: the clothing sentence of the
 * latest earlier picture showing them, one line per picture ("Frame 12, Kael and Elara Vance:
 * …"); for a Person of the Scenario not pictured yet, what they wear at the start, as it states
 * ("At the start, Kael: …"); '' if neither. The Art Agent copies it forward and changes only what
 * the story changed since, so clothes (and marks such as blood) don't come and go between pictures.
 */
export function lastWorn(session: RoleplaySession, index: number): string {
  const lastFrame = new Map<string, RoleplayFrame>()
  for (const f of session.frames.slice(0, index)) {
    if (!f.image?.clothing) continue
    // Only those its clothing sentence names: one it left out keeps what they wore before, or
    // their Scenario's Wears, rather than nothing (a player's person dressed in "casual attire"
    // from then on, 2026-12-02).
    for (const name of f.image.shown) if (names(f.image.clothing, name)) lastFrame.set(name, f)
  }
  const byFrame = new Map<RoleplayFrame, string[]>()
  for (const [name, f] of lastFrame) byFrame.set(f, [...(byFrame.get(f) ?? []), name])
  const seen = new Set([...lastFrame.keys()].map(personId))
  const atStart = (session.scenario?.people ?? [])
    .filter((p) => p.wears && !seen.has(personId(p.name)))
    .map((p) => `- At the start, ${p.name}: ${p.wears}`)
  return [
    ...atStart,
    ...[...byFrame].sort(([a], [b]) => a.index - b.index)
      .map(([f, names]) => `- ${frameName(f.index)}, ${names.join(' and ')}: ${f.image?.clothing}`),
  ].join('\n')
}

/**
 * The call that writes a Roleplay's Look, from its Cast and Brief, with what the Scenario states (its
 * People's Looks among it) and its Truths, as a Storyboard's plan has them: the Cast sums each
 * person up and can drop what the Scenario says of their hair, which the Look then never saw
 * (docs/bench/reference-sheets/2026-11-26/hair/).
 */
export async function artLookMessages(
  session: RoleplaySession,
  scenario: Scenario,
): Promise<ChatMessage[]> {
  const rules = await loadPrompt('roleplay/art-look', {
    ...session.cast!,
    identity: await loadPrompt('shared/identity'),
    limits: await artLimits(),
  })
  return [
    { role: 'system', content: await withNotes(rules, scenario, true) },
    {
      role: 'user',
      content: await loadPrompt('roleplay/art-look-request', {
        brief: scenario.opening,
        cast: block(session.cast!),
      }),
    },
  ]
}

/** The call that writes Frame `index`'s seven sentences, reading the story up to it. */
export async function artFrameMessages(
  session: RoleplaySession,
  index: number,
): Promise<ChatMessage[]> {
  return [
    {
      role: 'system',
      content: await loadPrompt(
        'roleplay/art-frame',
        {
          ...session.cast!,
          placeAlone: await loadPrompt('shared/place-alone'),
          eachPerson: await loadPrompt('shared/each-person'),
          who: await loadPrompt('roleplay/art-who', {
            identity: await loadPrompt('shared/identity'),
            shown: await loadPrompt('shared/shown'),
          }),
          limits: await artLimits(),
        },
      ),
    },
    {
      role: 'user',
      content: await loadPrompt('roleplay/art-frame-request', {
        look: block(lookForModel(session.look!)),
        story: storyText(session, index),
        worn: lastWorn(session, index) || '(no one has been pictured yet)',
        frame: index + 1,
      }),
    },
  ]
}

/**
 * Who of the two or more people a picture shows its clothing sentence leaves out (none when it
 * shows one, whom "She wears…" names). A person counts as named by any word of their name ("the
 * barkeep" by "barkeep"), or its plural, as people dressed together are ("the first man" by "the
 * two men wear…").
 */
export function leftOut(people: Subject[], clothing: string): string[] {
  if (people.length < 2) return []
  const text = clothing.toLowerCase()
  const plural = (w: string) => w.endsWith('man') ? `${w.slice(0, -3)}men` : `${w}s`
  const named = (name: string) =>
    name.toLowerCase().split(/\s+/).filter((w) => w.length > 2 && w !== 'the')
      .some((w) => text.includes(w) || text.includes(plural(w)))
  return people.filter((p) => !named(p.name)).map((p) => p.name)
}

/** Who a drawn picture shows but leaves out of its clothing sentence. */
export function leftOutOf(look: Look, drawn: Drawn): string[] {
  return leftOut(shownSubjects(look, matchShown(look.subjects, drawn.shown)), drawn.clothing)
}

/**
 * While the Limits are on, a picture showing two or more people must say what each wears. Told to
 * keep within the Limits, the Art Agent sometimes leaves an undressed person's clothing out
 * instead of dressing them, and an image model left to guess may not dress them either.
 */
export function undressed(people: Subject[], clothing: string): string | undefined {
  if (!limitsEnabled() || leftOut(people, clothing).length === 0) return undefined
  return "everyone shown must be dressed (name each person's clothes)"
}

/** What the Art Agent writes of a picture: its sentences, who it shows and what they wear. */
export type Drawn = Pick<RoleplayImage, 'body' | 'expression' | 'shown' | 'clothing'>

/** A picture's image without who wrote it: its Image Prompt, and whether it crosses a Limit. */
export function imageOf(look: Look, drawn: Drawn): Omit<RoleplayImage, 'written'> {
  const shown = matchShown(look.subjects, drawn.shown)
  const prompt = composePrompt(look, drawn.body, shown)
  const blocked = crossedLimit(prompt)?.message ??
    undressed(shownSubjects(look, shown), drawn.clothing)
  return {
    body: drawn.body,
    expression: drawn.expression,
    prompt,
    shown,
    clothing: drawn.clothing,
    ...(blocked ? { blocked } : {}),
  }
}

/**
 * A Frame with its image. A Frame's pictures, by every Image Model, are marked stale when its
 * Image Prompt changes, until rendered again.
 */
export function pictured(frame: RoleplayFrame, image: RoleplayImage): RoleplayFrame {
  const same = image.prompt === frame.image?.prompt
  return { ...frame, image, pictures: same ? frame.pictures : allStale(frame.pictures) }
}

/**
 * A pictured Frame's image made again with a new Look, its sentences and who wrote them kept, and
 * who it shows (`shown`, when people were renamed); a Frame not pictured stays as it is.
 */
export function repictured(frame: RoleplayFrame, look: Look, shown?: string[]): RoleplayFrame {
  if (!frame.image) return frame
  const drawn = { ...frame.image, shown: shown ?? frame.image.shown }
  return pictured(frame, { ...imageOf(look, drawn), written: frame.image.written })
}
