import { assert, assertEquals, assertMatch } from '@std/assert'
import { join } from '@std/path'
import { getSession, listJobs, readEvents, refusalIn, settled, setup } from '../../appTesting.ts'
import type { MusicGenerator, MusicRequest } from '../../music/musicGenerator.ts'
import { withTempDir } from '../../testing.ts'
import { replyOf, scriptedRoleplayModel, testCast, testScore } from '../testing.ts'

const COMFY = { id: 'pc', kind: 'comfyui' as const, address: 'http://192.0.2.20:8188' }
const direction = (decision: string) => ({
  reading: 'The ground has moved.',
  decision,
  entry: 'gentle',
  line: 'A wave!',
})
const cue = (mood: string, extra: Record<string, unknown> = {}) => ({
  mood,
  energy: 'restrained',
  density: 'sparse',
  tempo: 'slow',
  instruments: ['fiddle'],
  vocals: 'none',
  brief: `Folk, ${mood}. It opens on a fiddle.`,
  ...extra,
})

/** A stand-in music model, which writes a small file and remembers what it was asked. */
function fakeMusic() {
  const asked: MusicRequest[] = []
  const music: MusicGenerator = {
    async makeMusic(req) {
      asked.push(req)
      await Deno.writeFile(join(req.dir, `${req.name}.flac`), new Uint8Array([1, 2, 3]))
      return {
        file: `${req.name}.flac`,
        model: 'Fake music',
        seconds: 57.5,
        bpm: 64,
        key: 'A minor',
        planned: 'A wary folk duet.',
      }
    },
  }
  return { music, asked }
}

/** A begun Roleplay of two Frames, with Music on and a ComfyUI listed. */
async function played(root: string, script: Parameters<typeof scriptedRoleplayModel>[0]) {
  const { music, asked } = fakeMusic()
  const model = scriptedRoleplayModel({
    casts: [testCast],
    replies: [replyOf('Hello.'), replyOf('Yes.')],
    scores: [testScore()],
    ...script,
  })
  const harness = setup({
    root,
    settings: {
      textModel: 'x',
      music: true,
      backends: [{ id: 'here', kind: 'here', address: '' }, COMFY],
    },
    roleplayModel: model,
    music,
  })
  const { call } = harness
  await call('POST', '/api/sessions', { kind: 'roleplay', brief: 'A storm at sea.' })
  await readEvents(await call('POST', '/api/sessions/s1/roleplay/cast'))
  const after = { picture: false }
  await readEvents(await call('POST', '/api/sessions/s1/roleplay/begin', after))
  await readEvents(
    await call('POST', '/api/sessions/s1/roleplay/messages', { text: 'Sorry.', ...after }),
  )
  return { ...harness, asked, model }
}
const roleplay = async (call: ReturnType<typeof setup>['call']) =>
  await getSession(call, 'roleplay')
const direct = async (call: ReturnType<typeof setup>['call'], frameIndex: number) => {
  await call('POST', '/api/sessions/s1/jobs', { kind: 'direct', frameIndex })
  await settled(call)
}

Deno.test('A Cue the Director begins gets its track, made from its words', () =>
  withTempDir(async (root) => {
    const { call, asked } = await played(root, {
      directions: [direction('transition')],
      cues: [cue('wary')],
    })
    await direct(call, 0)
    const session = await roleplay(call)
    const track = session.cues![0].track!
    assertMatch(track.file, /^music-cue-[0-9a-f]{8}-[0-9a-f]{8}\.flac$/)
    // What the model made of it: its length, tempo and key, and its own plan.
    assertEquals(
      [track.model, track.seconds, track.bpm, track.key, track.planned, track.seed],
      ['Fake music', 57.5, 64, 'A minor', 'A wary folk duet.', session.seed],
    )
    assertEquals(asked.length, 1)
    assertEquals(
      [asked[0].brief, asked[0].voices, asked[0].seconds],
      ['Folk, wary. It opens on a fiddle.', false, 60],
    )
    const jobs = await listJobs(call)
    assertEquals(jobs.find((j) => j.kind === 'music')!.machine, '192.0.2.20')
    // The page can fetch it.
    const res = await call('GET', `/api/sessions/s1/images/${track.file}`)
    assertEquals(res.status, 200)
    await res.body?.cancel()
  }))

Deno.test('A silence, and a Frame where the music continues, make no track', () =>
  withTempDir(async (root) => {
    const { call, asked } = await played(root, {
      directions: [direction('transition'), direction('continue')],
      cues: [cue('wary')],
    })
    await direct(call, 0)
    await direct(call, 1)
    assertEquals(asked.length, 1)
  }))

Deno.test('A Cue directed again gets a new track, and the old file goes', () =>
  withTempDir(async (root) => {
    const { call, asked } = await played(root, {
      directions: [direction('transition'), direction('transition')],
      cues: [cue('wary'), cue('warmer')],
    })
    await direct(call, 0)
    const first = (await roleplay(call)).cues![0].track!.file
    await direct(call, 0)
    const second = (await roleplay(call)).cues![0].track!.file
    assert(first !== second)
    assertEquals(asked.map((a) => a.brief.split(',')[1].trim()), [
      'wary. It opens on a fiddle.',
      'warmer. It opens on a fiddle.',
    ])
    const dir = join(root, 's1')
    const files = [...Deno.readDirSync(dir)].map((f) => f.name).filter((n) =>
      n.startsWith('music-')
    )
    assertEquals(files, [second])
  }))

Deno.test('A new take makes the same words again with the next seed, replacing the track', () =>
  withTempDir(async (root) => {
    const { call, asked } = await played(root, {
      directions: [direction('transition')],
      cues: [cue('wary')],
    })
    await direct(call, 0)
    const first = (await roleplay(call)).cues![0]
    const res = await call('POST', '/api/sessions/s1/jobs', { kind: 'music', frameIndex: 0 })
    assertEquals(res.status, 201)
    await settled(call)
    const second = (await roleplay(call)).cues![0]
    assertEquals(second.id, first.id)
    assertEquals(second.values, first.values)
    assertEquals(second.track!.seed, first.track!.seed + 1)
    assert(second.track!.file !== first.track!.file)
    assertEquals(asked.map((a) => a.seed), [first.track!.seed, first.track!.seed + 1])
    assertEquals(asked[1].brief, asked[0].brief)
    const files = [...Deno.readDirSync(join(root, 's1'))].map((f) => f.name)
    assertEquals(files.filter((n) => n.startsWith('music-')), [second.track!.file])
  }))

Deno.test('A steer writes the Cue again with the words first, then makes its new take', () =>
  withTempDir(async (root) => {
    const { call, asked, model } = await played(root, {
      directions: [direction('transition'), direction('transition')],
      cues: [cue('wary'), cue('darker'), cue('later')],
    })
    await direct(call, 0)
    const before = (await roleplay(call)).cues![0]
    const res = await call('PUT', `/api/sessions/s1/roleplay/cues/${before.id}/steer`, {
      steer: ' more piano, darker ',
    })
    assertEquals(res.status, 200)
    await call('POST', '/api/sessions/s1/jobs', { kind: 'steer', frameIndex: 0 })
    await settled(call)
    const after = (await roleplay(call)).cues![0]
    assertEquals([after.id, after.steer, after.values!.mood], [
      before.id,
      'more piano, darker',
      'darker',
    ])
    // Told it first.
    assertMatch(model.cued[1].messages[1].content, /asked for this music: "more piano, darker"/)
    // Its words are what's made, with the next seed.
    assertEquals(asked.at(-1)!.brief, 'Folk, darker. It opens on a fiddle.')
    assertEquals(after.track!.seed, before.track!.seed + 1)
    // The next Cue is told, so it isn't dropped.
    await direct(call, 1)
    assertMatch(
      model.cued[2].messages[1].content,
      /asked this of the music before this: "more piano, darker"/,
    )
  }))

Deno.test('A steer that says nothing, or for no Cue, is refused', () =>
  withTempDir(async (root) => {
    const { call } = await played(root, {
      directions: [direction('transition')],
      cues: [cue('wary')],
    })
    await direct(call, 0)
    const { id } = (await roleplay(call)).cues![0]
    const steer = (cueId: string, text: string) =>
      call('PUT', `/api/sessions/s1/roleplay/cues/${cueId}/steer`, { steer: text })
    assertEquals((await steer(id, '  ')).status, 400)
    assertEquals((await steer(id, 'x'.repeat(301))).status, 400)
    assertEquals((await steer('cue-none', 'darker')).status, 404)
    // Nothing asked yet, so nothing to write.
    const queued = await call('POST', '/api/sessions/s1/jobs', { kind: 'steer', frameIndex: 0 })
    assertEquals(queued.status, 409)
  }))

Deno.test("A track can't be made without Music on, a Cue there, or a ComfyUI", () =>
  withTempDir(async (root) => {
    const { call, settings } = await played(root, {
      directions: [direction('transition')],
      cues: [cue('wary')],
    })
    const queue = () => call('POST', '/api/sessions/s1/jobs', { kind: 'music', frameIndex: 1 })
    assertEquals((await queue()).status, 409)
    const on = await settings.load()
    await settings.save({ ...on, music: false })
    assertEquals((await queue()).status, 409)
    await settings.save({ ...on, backends: [{ id: 'here', kind: 'here', address: '' }] })
    const none = await queue()
    assertEquals(none.status, 409)
    assertMatch((await refusalIn(none)).error, /Machines tab/)
  }))
