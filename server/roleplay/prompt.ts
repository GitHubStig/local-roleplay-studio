import type { ChatMessage } from '../text/chat.ts'
import { limitsEnabled } from '../limits.ts'
import { loadPrompt, type PromptValues } from '../promptFiles.ts'
import { factsOf } from '../scenario.ts'
import type { Scenario } from '../../shared/scenario.ts'
import { excerpt } from '../session.ts'
import type {
  Cast,
  Character,
  Persona,
  Reply,
  RoleplaySession,
  Setting,
} from '../../shared/roleplay.ts'
import { Refusal } from '../refusal.ts'

/** The reply's fields, in the order the model writes them: think, then act, then speak. */
export const REPLY_FIELDS = ['internal', 'actions', 'dialogue'] as const

/**
 * The system message of every Reply, from `prompts/roleplay/character.md`: the same on every call
 * of a Roleplay (until the Cast is edited), so Ollama can reuse its work on it.
 */
export const roleplaySystem = async (cast: Cast): Promise<string> =>
  loadPrompt('roleplay/character', {
    ...cast,
    truths: cast.truths.length
      ? await loadPrompt('roleplay/truths', {
        ...cast,
        list: cast.truths.map((t) => `- ${t}`).join('\n'),
      })
      : '',
    others: cast.others.length
      ? await loadPrompt('roleplay/others', {
        ...cast,
        list: cast.others.map((o) => `- ${o}`).join('\n'),
      })
      : '',
    limits: await limitsFor({ ...cast }),
  })

/** The Limits as the model is told them, or nothing while they're off in Settings. */
const limitsFor = (values: PromptValues) =>
  limitsEnabled() ? loadPrompt('roleplay/limits', values) : Promise.resolve('')

/** The Character's latest line, for a Roleplay's card on Home. */
export function roleplayExcerpt(session: RoleplaySession): string | null {
  const last = session.frames.at(-1)?.reply
  const reply = last ? cleanReply(last) : undefined
  return excerpt(reply ? reply.dialogue || reply.actions : '')
}

/** A reply as it's sent back to the model in the history: the same JSON it wrote. */
export const replyContent = (reply: Reply) =>
  JSON.stringify(Object.fromEntries(REPLY_FIELDS.map((k) => [k, reply[k]])))

/**
 * The whole conversation for the next reply: the system message and the request to open the scene
 * (as the opening Reply was asked for), then each Frame's message and reply in turn, then the
 * player's new message. So turns alternate user, assistant from the start, which some models'
 * chat templates insist on (Mistral's refuses an assistant turn straight after the system message).
 */
export async function roleplayMessages(
  session: RoleplaySession,
  message: string,
  /** What happens instead, when the judge found the Message breaks a Truth (`judge.ts`). */
  outcome = '',
): Promise<ChatMessage[]> {
  if (!session.cast) throw new Error('This Roleplay has not been set up')
  const messages = await openingMessages(session.cast)
  for (const frame of session.frames) {
    if (frame.message !== null) messages.push({ role: 'user', content: frame.message })
    messages.push({ role: 'assistant', content: replyContent(cleanReply(frame.reply)) })
  }
  messages.push({
    role: 'user',
    content: outcome ? await loadPrompt('roleplay/message', { message, outcome }) : message,
  })
  return messages
}

/**
 * The call for the Character's opening Reply: the same system message as every Reply, then a
 * request to open the scene (`prompts/roleplay/opening-request.md`), which isn't kept in the
 * history.
 */
export async function openingMessages(cast: Cast): Promise<ChatMessage[]> {
  return [
    { role: 'system', content: await roleplaySystem(cast) },
    { role: 'user', content: await loadPrompt('roleplay/opening-request', { ...cast }) },
  ]
}

const text = (description: string) => ({ type: 'string', description })

export const replySchema = () => ({
  type: 'object',
  properties: {
    internal: text('brief first-person thought, or ""'),
    actions: text('what the character physically does'),
    dialogue: text('what the character says aloud, or ""'),
  },
  required: [...REPLY_FIELDS],
})

export const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Reads a Reply; throws if it has neither actions nor dialogue. */
export function parseReply(value: unknown): Reply {
  const o = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const reply = cleanReply({
    internal: str(o.internal),
    actions: str(o.actions),
    dialogue: str(o.dialogue),
  })
  if (!reply.actions && !reply.dialogue) throw new Error('The reply had no actions or dialogue')
  return reply
}

/** JSON left at the end of a field: a stray brace, with or without quotes around it (`"}'}'}`). */
const TRAILING_JSON = /["'“”‘’\s]*[}\]][\s"'“”‘’}\]]*$/
/** Quote marks around the whole of the dialogue: the screen adds its own. */
const OUTER_QUOTES = /^["'“”‘’\s]+|["“”\s]+$/g

/**
 * Tidies a Reply the model wrote: JSON fragments off the end of any field, quote marks off the
 * dialogue (the screen quotes it), and a dialogue of only quotes or an ellipsis counted as
 * silence. Used on new Replies, and on saved ones as they're sent back to the model, so it stops
 * copying its own mistakes.
 */
export function cleanReply(reply: Reply): Reply {
  const tidy = (text: string) => text.replace(TRAILING_JSON, '').trim()
  const dialogue = tidy(reply.dialogue).replace(OUTER_QUOTES, '').trim()
  return {
    internal: tidy(reply.internal),
    actions: tidy(reply.actions),
    dialogue: /^[\s.…"'“”‘’]*$/.test(dialogue) ? '' : dialogue,
  }
}

export const parseReplyText = (content: string): Reply => parseReply(parseJson(content))

export function parseJson(content: string): unknown {
  try {
    return JSON.parse(content)
  } catch {
    throw new Error('The Text Model did not reply with valid JSON')
  }
}

// --- Writing the Cast ---------------------------------------------------------------------------

/**
 * The Cast call (`prompts/roleplay/cast.md`, `cast-request.md`): a Scenario's Opening serves as the
 * Brief, with what else it states (who plays whom too) as facts.
 */
export async function castMessages(scenario: Scenario): Promise<ChatMessage[]> {
  const facts = factsOf(scenario, true) || 'none'
  return [
    {
      role: 'system',
      content: await loadPrompt('roleplay/cast', {
        limits: await limitsFor({
          character: { name: 'the Character' },
          persona: { name: 'the Persona' },
        }),
      }),
    },
    {
      role: 'user',
      content: await loadPrompt('roleplay/cast-request', { brief: scenario.opening, facts }),
    },
  ]
}

const object = (properties: Record<string, object>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
})

/**
 * The Cast's shape. Where the Scenario says who plays whom, each name can only be that Person's, so
 * what the model writes after it is about them: told only in words, it once made the player's
 * killer the Character and the player one of his victims (2026-12-02).
 */
export const castSchema = (scenario?: Scenario) => {
  const named = (id: string | undefined, fallback: object) => {
    const name = scenario?.people.find((p) => p.id === id)?.name
    return name ? { type: 'string', enum: [name] } : fallback
  }
  return object({
    character: object({
      name: named(scenario?.character, text('first and last name')),
      age: { type: 'integer', description: 'age in years' },
      appearance: text('build, skin, hair, face, what they wear'),
      personality: text('temperament and manner'),
      voice: text('how they speak'),
      background: text('who they are and what brought them here'),
      goal: text('what they want in this scene, and what drives them'),
    }),
    persona: object({
      name: named(
        scenario?.player,
        text("the player's character's name: a first name, or first and last"),
      ),
      role: text('who they are to the character'),
      appearance: text('a brief description'),
    }),
    setting: object({
      place: text('where the scene starts'),
      time: text('time of day'),
      weather: text('the weather, or conditions indoors'),
    }),
  })
}

/** A hand edit that's incomplete: a Cast or a Look. */
export class CastError extends Refusal {
  static override status = 400
}

/** Checks and tidies a Cast; throws a CastError listing what's wrong. */
export function parseCast(value: unknown): Cast {
  const o = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const part = (key: string) =>
    (typeof o[key] === 'object' && o[key] !== null ? o[key] : {}) as Record<string, unknown>
  const c = part('character')
  const p = part('persona')
  const s = part('setting')
  const age = typeof c.age === 'number' || (typeof c.age === 'string' && c.age.trim() !== '')
    ? Number(c.age)
    : Number.NaN
  const character: Character = {
    name: str(c.name),
    age,
    appearance: str(c.appearance),
    personality: str(c.personality),
    voice: str(c.voice),
    background: str(c.background),
    goal: str(c.goal),
  }
  const persona: Persona = { name: str(p.name), role: str(p.role), appearance: str(p.appearance) }
  const setting: Setting = { place: str(s.place), time: str(s.time), weather: str(s.weather) }
  const truths = (Array.isArray(o.truths) ? o.truths : []).map(str).filter(Boolean)
  const others = (Array.isArray(o.others) ? o.others : []).map(str).filter(Boolean)

  const issues: string[] = []
  if (!Number.isInteger(character.age)) {
    issues.push('the Character age must be a whole number')
  }
  for (
    const [what, fields] of [['character', character], ['persona', persona], [
      'setting',
      setting,
    ]] as const
  ) {
    for (const [key, value] of Object.entries(fields)) {
      if (value === '') issues.push(`${what} ${key} is missing`)
    }
  }
  if (issues.length) throw new CastError(`The Cast is incomplete: ${issues.join('; ')}`)
  return { character, persona, setting, truths, others }
}

/** Reads the Cast call's reply. */
export const parseCastText = (content: string): Cast => parseCast(parseJson(content))
