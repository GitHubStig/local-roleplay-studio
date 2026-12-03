// A tavern Roleplay with each Reply spoken, pictured and rendered, waiting for a Frame's jobs
// before the next Message, as a listening player would. Reuses the replay tool's own steps.
// From the repo's root, with the app running and voices on in Settings:
//   deno run -A --config deno.json docs/bench/commit-charge/2026-11-30/run16gb.ts <label>
import { benchScenarioOf, createBody, follow, parseReplay, stepsOf } from '../../../../server/replay/replay.ts'

const server = 'http://127.0.0.1:8787'
const label = Deno.args[0] ?? 'run'
const replay = parseReplay(
  await Deno.readTextFile(
    new URL('../../../../server/replay/replays/tavern-arrival.yaml', import.meta.url),
  ),
)
const api = (path: string, init?: RequestInit) =>
  fetch(`${server}/api/${path}`, { ...init, headers: { 'content-type': 'application/json' } })
const stamp = () => new Date().toTimeString().slice(0, 8)

const created = await api('sessions', { method: 'POST', body: JSON.stringify(createBody(replay, await benchScenarioOf(replay))),
})
if (!created.ok) throw new Error((await created.json()).error)
const { id, settings } = await created.json()
console.log(`${stamp()} ${label}: Session ${id}, sheets ${settings.sheets}, image model ${settings.imageModel}`)

type Job = {
  id: string
  kind: string
  frameIndex: number
  status: string
  error?: string
  startedAt?: string
  endedAt?: string
}
const seen = new Set<string>()
async function settle() {
  while (true) {
    const jobs = await (await api(`sessions/${id}/jobs`)).json() as Job[]
    for (const j of jobs) {
      if (seen.has(j.id) || !['done', 'failed', 'cancelled'].includes(j.status)) continue
      seen.add(j.id)
      const secs = j.startedAt && j.endedAt
        ? ((Date.parse(j.endedAt) - Date.parse(j.startedAt)) / 1000).toFixed(0)
        : '?'
      const at = j.endedAt ? new Date(j.endedAt).toTimeString().slice(0, 8) : ''
      console.log(
        `  ${at} ${j.kind} ${j.frameIndex}: ${j.status}, ${secs} s${j.error ? ` (${j.error.slice(0, 140)})` : ''}`,
      )
    }
    if (!jobs.some((j) => j.status === 'queued' || j.status === 'running')) return
    await new Promise((r) => setTimeout(r, 2000))
  }
}

for (const step of stepsOf(replay, true)) {
  const body = step.body ? { ...(step.body as object), speak: true } : undefined
  const start = performance.now()
  try {
    await follow(
      await api(`sessions/${id}/${step.path}`, { method: 'POST', body: JSON.stringify(body ?? {}) }),
    )
    console.log(`${stamp()} ${step.what}: ${((performance.now() - start) / 1000).toFixed(0)} s`)
  } catch (err) {
    console.log(`${stamp()} ${step.what}: FAILED after ${((performance.now() - start) / 1000).toFixed(0)} s: ${String(err).slice(0, 160)}`)
  }
  await settle()
}
console.log(`${stamp()} done: ${id}`)
