/**
 * A Storyboard's or a Roleplay's reference sheets (`sheets.ts`): turned on or off, and by
 * Subject, Redo one with the next seed, or tick it (its face repainted from it) or untick it. Each
 * is refused once the story
 * has begun; the sheets to make are queued after (`queueSheets`). The sheets themselves are made
 * from the Look, as it's written and edited.
 */
import { error, json, readJson, type Route } from '../http.ts'
import type { AppContext } from '../appContext.ts'
import type { Session } from '../../shared/session.ts'
import { updateSession } from '../update.ts'
import { changeSheet, redoSheet, setSheets, tickSheet, type WithSheets } from './sheets.ts'

export function sheetRoutes(ctx: AppContext): Route[] {
  const { deps, locked, stream, frameDeps, featureOff, queueSheets, loadSession } = ctx
  const path = (rest = '') =>
    new URLPattern({ pathname: `/api/sessions/:id/sheets/:subject${rest}` })

  /** Runs `change` on a Session with sheets, then queues what's to make, answering the Session. */
  const withSheets = (
    id: string,
    change: (session: WithSheets) => Promise<unknown>,
  ) =>
    locked(id, 'edit', async (session: Session) => {
      if (session.kind === 'chain') return error('A Chain has no sheets', 409)
      const off = await featureOff('sheets')
      if (off) return off
      await change(session)
      await queueSheets(session.id)
      return json(await deps.sessions.load(session.id))
    })

  return [
    // `{ on }`: the Session's sheets turned on or off, while the story hasn't begun (one made
    // without them, or after a Restart). On, the sheets of its Look are queued; off, those queued
    // are cancelled, and those made kept.
    ['PUT', new URLPattern({ pathname: '/api/sessions/:id/sheets' }), async (req, p) => {
      const body = await readJson(req) as { on?: unknown } | undefined
      if (typeof body?.on !== 'boolean') return error('on must be true or false', 400)
      const on = body.on
      return await locked(p.id!, 'edit', async (session: Session) => {
        if (session.kind === 'chain') return error('A Chain has no sheets', 409)
        const off = on && await featureOff('sheets')
        if (off) return off
        await setSheets(deps.sessions, session, on)
        await queueSheets(session.id)
        return json(await deps.sessions.load(session.id))
      })
    }],

    // `{ on }`: whether each render and edit gets its face pass as it's made, or only a picture it's
    // asked for (ADR 0046). Any time, in a Session with sheets: it changes only what's made next.
    ['PUT', new URLPattern({ pathname: '/api/sessions/:id/auto-faces' }), async (req, p) => {
      const body = await readJson(req) as { on?: unknown } | undefined
      if (typeof body?.on !== 'boolean') return error('on must be true or false', 400)
      const on = body.on
      const session = await loadSession(p.id!)
      if (session.kind === 'chain' || !session.settings.sheets) {
        return error('This Session has no reference sheets', 409)
      }
      return json(
        await updateSession(deps.sessions, session.id, session.kind, (s) => ({
          ...s,
          settings: { ...s.settings, autoFaces: on },
        })),
      )
    }],

    // Change…: `{ note }`, the identity rewritten with it by the Text Model (streamed: its phase and
    // thinking, then `identity`), not saved: saved in the Look, the sheet is made again from it.
    ['POST', path('/change'), async (req, p) => {
      const body = await readJson(req) as { note?: unknown } | undefined
      if (typeof body?.note !== 'string') return error('note must be text', 400)
      const note = body.note
      const subject = decodeURIComponent(p.subject!)
      return await locked(p.id!, 'edit', async (session: Session) => {
        if (session.kind === 'chain') return error('A Chain has no sheets', 409)
        const off = await featureOff('sheets')
        if (off) return off
        return stream(session, null, false, async (send, signal) => {
          await changeSheet(frameDeps(session), session, subject, note, send, signal)
        })
      })
    }],

    // Made again with the next seed, its old picture gone.
    [
      'POST',
      path('/redo'),
      (_req, p) =>
        withSheets(
          p.id!,
          (session) => redoSheet(deps.sessions, session, decodeURIComponent(p.subject!)),
        ),
    ],

    // `{ ticked }`: unticked, its sheet isn't made (one queued is cancelled) and its face is left
    // as rendered; ticked again, it's made if it wasn't.
    ['PUT', path(), async (req, p) => {
      const body = await readJson(req) as { ticked?: unknown } | undefined
      if (typeof body?.ticked !== 'boolean') return error('ticked must be true or false', 400)
      const ticked = body.ticked
      return await withSheets(
        p.id!,
        (session) => tickSheet(deps.sessions, session, decodeURIComponent(p.subject!), ticked),
      )
    }],
  ]
}
