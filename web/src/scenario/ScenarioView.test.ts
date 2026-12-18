import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import * as api from '../api'
import { agree, asking, decline, question } from '../ask'
import { clearScenarioDraft, useScenarioDraft } from '../composables/useScenarioDraft'
import { useFeatures } from '../composables/useFeatures'
import ScenarioView from './ScenarioView.vue'

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof api>()),
  getScenario: vi.fn(),
  expandScenario: vi.fn(),
  createSession: vi.fn(),
  suggestPart: vi.fn(),
  saveScenario: vi.fn(),
  createScenario: vi.fn(),
  getSettings: vi.fn(() => Promise.resolve({ textModel: 'x' })),
  getSettingsOptions: vi.fn(() => Promise.resolve({ textModels: ['x'] })),
  checkComfyUI: vi.fn(),
}))

const person = (id: string, name: string, extra: Partial<api.Person> = {}): api.Person => ({
  id,
  name,
  looks: '',
  wears: '',
  personality: '',
  speaks: '',
  background: '',
  goal: '',
  truths: [],
  ...extra,
})

const tavern: api.Scenario = {
  id: 'tavern',
  title: 'The Tavern',
  description: 'A stormy night.',
  opening: 'Kael waits.',
  place: '',
  time: '',
  style: '',
  music: '',
  truths: [],
  people: [person('kael', 'Kael', { goal: 'Find the sender.' })],
  character: 'kael',
}
const expandedTavern: api.Scenario = {
  ...tavern,
  people: [...tavern.people, person('elara', 'Elara')],
  player: 'elara',
}

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: {} },
      { path: '/scenario/:id?', name: 'scenario', component: ScenarioView, props: true },
      { path: '/roleplay/:id', component: {} },
      { path: '/storyboards/:id', component: {} },
    ],
  })
  await router.push(path)
  const wrapper = mount(ScenarioView, {
    props: { id: router.currentRoute.value.params.id as string | undefined },
    global: { plugins: [router] },
    attachTo: document.body,
  })
  await flushPromises()
  return { wrapper, router }
}

/** A part's Suggest button. */
const suggestOf = (w: Awaited<ReturnType<typeof mountAt>>['wrapper'], field: string) =>
  w.find(`[data-field="${field}"]`).element.parentElement!
    .querySelector('[data-suggest]') as HTMLButtonElement
const fieldValue = (w: Awaited<ReturnType<typeof mountAt>>['wrapper'], field: string) =>
  (w.find(`[data-field="${field}"]`).element as HTMLTextAreaElement).value

/** Opens a part folded into the line of chips. */
async function openPart(w: Awaited<ReturnType<typeof mountAt>>['wrapper'], field: string) {
  await w.find(`[data-open-part="${field}"]`).trigger('click')
  await flushPromises()
}

const startButton = (w: Awaited<ReturnType<typeof mountAt>>['wrapper']) =>
  w.find('[data-start]').element as HTMLButtonElement

beforeEach(() => {
  localStorage.clear()
  clearScenarioDraft()
  vi.mocked(api.getScenario).mockReset().mockResolvedValue(structuredClone(tavern))
  vi.mocked(api.expandScenario).mockReset().mockResolvedValue({
    scenario: structuredClone(expandedTavern),
    suggestions: [
      { field: 'time', text: 'A winter night.' },
      { field: 'people.elara.truths', text: 'Elara never lies.' },
    ],
  })
  vi.mocked(api.createSession).mockReset()
})

enableAutoUnmount(afterEach)

describe('ScenarioView', () => {
  it("shows the Music only once Settings' Music is on, or the Scenario has some", async () => {
    expect((await mountAt('/scenario/tavern')).wrapper.find('[data-field=music]').exists()).toBe(
      false,
    )
    clearScenarioDraft()
    vi.mocked(api.expandScenario).mockResolvedValueOnce({
      scenario: { ...structuredClone(expandedTavern), music: 'A lone fiddle.' },
      suggestions: [],
    })
    expect(fieldValue((await mountAt('/scenario/tavern')).wrapper, 'music')).toBe('A lone fiddle.')
    // Settings saved with Music on, as the page reads them again when it opens.
    vi.mocked(api.getSettings).mockResolvedValue({ textModel: 'x', music: true } as api.Settings)
    clearScenarioDraft()
    // On, and blank: left to the Text Model, a chip to open it from.
    expect((await mountAt('/scenario/tavern')).wrapper.find('[data-open-part=music]').exists())
      .toBe(
        true,
      )
    vi.mocked(api.getSettings).mockResolvedValue({ textModel: 'x' } as api.Settings)
    await useFeatures().refreshFeatures()
  })

  it("expands a Scenario as it opens, and shows who's who and the suggestions", async () => {
    const { wrapper } = await mountAt('/scenario/tavern')
    expect(api.expandScenario).toHaveBeenCalledWith({ scenario: tavern }, expect.anything())
    expect(wrapper.findAll('[data-person]').map((p) => p.attributes('data-person'))).toEqual([
      'kael',
      'elara',
    ])
    // Who plays whom is a chip beside each name.
    expect((wrapper.find('[data-role="elara"]').element as HTMLSelectElement).value).toBe('player')
    expect((wrapper.find('[data-role="kael"]').element as HTMLSelectElement).value).toBe(
      'character',
    )
    // Blank parts fold into one line of chips; one with a suggestion waiting keeps its row.
    expect(wrapper.find('[data-left-to-model="kael"]').text()).toContain('+ Wears')
    expect(wrapper.find('[data-left-to-model="kael"]').text()).not.toContain('Goal')
    expect(wrapper.find('[data-left-to-model="story"]').text()).not.toContain('Time')
    // Expand's suggestions wait in their empty parts, for Suggest to put in.
    expect(wrapper.find('[data-field=time]').attributes('placeholder')).toBe(
      'Suggested: A winter night.',
    )
    expect(wrapper.find('[data-truths="people.elara.truths"] [data-offer]').text()).toBe(
      'Suggested: Elara never lies.',
    )
  })

  it('starts a Roleplay from the Scenario as edited, and opens it', async () => {
    vi.mocked(api.createSession).mockResolvedValue({ id: 'r1', kind: 'roleplay' } as api.Session)
    const { wrapper, router } = await mountAt('/scenario/tavern')
    await wrapper.find('[data-field="people.kael.name"]').setValue('Tom')
    suggestOf(wrapper, 'time').click()
    ;(wrapper.find('[data-truths="people.elara.truths"] [data-suggest]').element as HTMLElement)
      .click()
    await flushPromises()
    // Expand's own suggestions: no call to the Text Model.
    expect(api.suggestPart).not.toHaveBeenCalled()
    // The player swapped to Kael's side: the Text Model's role clears.
    await wrapper.find('[data-role="kael"]').setValue('player')
    await wrapper.find('[data-start]').trigger('click')
    await flushPromises()
    expect(api.createSession).toHaveBeenCalledWith({
      kind: 'roleplay',
      scenarioId: 'tavern',
      // As Settings have it (on, unless they say otherwise).
      sheets: true,
      scenario: {
        ...expandedTavern,
        time: 'A winter night.',
        people: [
          { ...expandedTavern.people[0], name: 'Tom' },
          { ...expandedTavern.people[1], truths: ['Elara never lies.'] },
        ],
        player: 'kael',
        character: undefined,
      },
    })
    expect(router.currentRoute.value.path).toBe('/roleplay/r1')
  })

  it('writes a suggestion into a part, a new one each time, building on what was typed', async () => {
    vi.mocked(api.suggestPart).mockResolvedValueOnce({ text: 'A goal.' })
      .mockResolvedValueOnce({ text: 'Another goal.' })
      .mockResolvedValueOnce({ text: 'Revenge, and the letter.' })
    const { wrapper } = await mountAt('/scenario/tavern')
    const goal = 'people.elara.goal'
    // Blank, it's a chip: opening it gives it a row, the focus in it.
    await openPart(wrapper, goal)
    expect(document.activeElement).toBe(wrapper.find(`[data-field="${goal}"]`).element)
    suggestOf(wrapper, goal).click()
    await flushPromises()
    expect(fieldValue(wrapper, goal)).toBe('A goal.')
    suggestOf(wrapper, goal).click()
    await flushPromises()
    expect(fieldValue(wrapper, goal)).toBe('Another goal.')
    await wrapper.find(`[data-field="${goal}"]`).setValue('Revenge')
    suggestOf(wrapper, goal).click()
    await flushPromises()
    expect(fieldValue(wrapper, goal)).toBe('Revenge, and the letter.')
    expect(vi.mocked(api.suggestPart).mock.calls.map((c) => [c[1], c[2]])).toEqual([
      [goal, ''],
      [goal, ''],
      [goal, 'Revenge'],
    ])
  })

  it('comes back to the Scenario as it was left, without expanding it again', async () => {
    vi.mocked(api.createSession).mockResolvedValue({ id: 'r1', kind: 'roleplay' } as api.Session)
    const first = (await mountAt('/scenario/tavern')).wrapper
    await openPart(first, 'place')
    await first.find('[data-field=place]').setValue('A cellar.')
    first.unmount()
    const { wrapper } = await mountAt('/scenario/tavern')
    expect(api.expandScenario).toHaveBeenCalledTimes(1)
    expect(fieldValue(wrapper, 'place')).toBe('A cellar.')
    await wrapper.find('[data-start]').trigger('click')
    await flushPromises()
    // Started: the next visit begins afresh.
    wrapper.unmount()
    await mountAt('/scenario/tavern')
    expect(api.expandScenario).toHaveBeenCalledTimes(2)
  })

  it('saves to your Scenarios, or as a new one that the page then goes on with', async () => {
    vi.mocked(api.saveScenario).mockResolvedValue(expandedTavern)
    vi.mocked(api.createScenario).mockResolvedValue({ ...expandedTavern, id: 'the-tavern' })
    const { wrapper, router } = await mountAt('/scenario/tavern')
    await openPart(wrapper, 'place')
    await wrapper.find('[data-field=place]').setValue('A cellar.')
    await wrapper.find('[data-save-menu-button]').trigger('click')
    await wrapper.find('[data-save]').trigger('click')
    await flushPromises()
    expect(api.saveScenario).toHaveBeenCalledWith('tavern', {
      ...expandedTavern,
      place: 'A cellar.',
    })
    expect(wrapper.find('[data-save-status]').text()).toBe('Saved')
    await wrapper.find('[data-save-menu-button]').trigger('click')
    await wrapper.find('[data-save-new]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/scenario/the-tavern')
    // Its edits come along: the page there opens on them, without expanding again.
    const there = (await mountAt('/scenario/the-tavern')).wrapper
    expect(fieldValue(there, 'place')).toBe('A cellar.')
    expect(api.expandScenario).toHaveBeenCalledTimes(1)
  })

  it('discards the Scenario once the player agrees, and goes Home', async () => {
    const { scenarioDraft } = useScenarioDraft()
    const { wrapper, router } = await mountAt('/scenario/tavern')
    await openPart(wrapper, 'place')
    await wrapper.find('[data-field=place]').setValue('A cellar.')
    await wrapper.find('[data-discard]').trigger('click')
    expect(question.value!.message).toContain('“The Tavern”')
    decline()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/scenario/tavern')
    expect(scenarioDraft.value!.scenario!.place).toBe('A cellar.')

    await wrapper.find('[data-discard]').trigger('click')
    agree()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
    expect(scenarioDraft.value).toBeNull()
  })

  it('discards without asking what was just saved', async () => {
    vi.mocked(api.saveScenario).mockResolvedValue(expandedTavern)
    const { wrapper, router } = await mountAt('/scenario/tavern')
    await wrapper.find('[data-save-menu-button]').trigger('click')
    await wrapper.find('[data-save]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-discard]').trigger('click')
    await flushPromises()
    expect(asking.value).toBe(false)
    expect(router.currentRoute.value.path).toBe('/')
    expect(useScenarioDraft().scenarioDraft.value).toBeNull()
  })

  it('blocks Start while it expands', async () => {
    let answer!: (v: Awaited<ReturnType<typeof api.expandScenario>>) => void
    vi.mocked(api.expandScenario).mockImplementation(() => new Promise((r) => (answer = r)))
    const { wrapper } = await mountAt('/scenario/tavern')
    expect(wrapper.find('[data-expand-status]').exists()).toBe(true)
    expect(startButton(wrapper).disabled).toBe(true)
    answer({ scenario: structuredClone(expandedTavern), suggestions: [] })
    await flushPromises()
    expect(startButton(wrapper).disabled).toBe(false)
  })

  it('expands a typed Brief, and starts a Storyboard from it', async () => {
    vi.mocked(api.createSession).mockResolvedValue({ id: 'sb', kind: 'storyboard' } as api.Session)
    const { wrapper, router } = await mountAt('/scenario?brief=A%20dunk.')
    expect(api.expandScenario).toHaveBeenCalledWith({ brief: 'A dunk.' }, expect.anything())
    await wrapper.find('input[value=storyboard]').setValue()
    // Who plays whom is a Roleplay's alone.
    expect(wrapper.find('[data-role]').exists()).toBe(false)
    await wrapper.find('[data-frame-count]').setValue(6)
    await wrapper.find('[data-start]').trigger('click')
    await flushPromises()
    expect(api.createSession).toHaveBeenCalledWith({
      kind: 'storyboard',
      frameCount: 6,
      sheets: true,
      brief: 'A dunk.',
      scenario: expandedTavern,
    })
    expect(router.currentRoute.value.path).toBe('/storyboards/sb')
  })

  it("offers Retry when Expand fails, and starts from the Brief alone if it can't", async () => {
    vi.mocked(api.expandScenario).mockRejectedValue(new Error('Ollama is down'))
    vi.mocked(api.createSession).mockResolvedValue({ id: 'r1', kind: 'roleplay' } as api.Session)
    const { wrapper } = await mountAt('/scenario?brief=A%20dunk.')
    expect(wrapper.text()).toContain("Couldn't expand it: Ollama is down")
    expect(wrapper.find('[data-retry-expand]').exists()).toBe(true)
    await wrapper.find('[data-start]').trigger('click')
    expect(api.createSession).toHaveBeenCalledWith({
      kind: 'roleplay',
      sheets: true,
      brief: 'A dunk.',
    })
  })

  it("asks again in Start's menu whether to have reference sheets, set from Settings; none for a Chain", async () => {
    vi.mocked(api.createSession).mockResolvedValue({ id: 'r1', kind: 'roleplay' } as api.Session)
    vi.mocked(api.getSettings).mockResolvedValue({
      textModel: 'x',
      features: { sheets: false },
    } as unknown as api.Settings)
    await useFeatures().refreshFeatures()
    const { wrapper } = await mountAt('/scenario/tavern')
    await wrapper.find('[data-start-options]').trigger('click')
    const sheets = wrapper.find<HTMLInputElement>('[data-start-sheets] input')
    expect(sheets.element.checked).toBe(false)
    await sheets.setValue(true)
    await wrapper.find('[data-start]').trigger('click')
    await flushPromises()
    expect(vi.mocked(api.createSession).mock.lastCall?.[0].sheets).toBe(true)
    // A Chain: greyed, saying why, and not sent.
    await wrapper.find('input[value=chain]').setValue()
    expect(sheets.element.disabled).toBe(true)
    expect(wrapper.find('[data-sheets-blocker]').text()).toContain('A Chain has no Look')
    vi.mocked(api.getSettings).mockResolvedValue({ textModel: 'x' } as api.Settings)
    await useFeatures().refreshFeatures()
  })

  it("greys the sheets when the ComfyUI the face pass goes to lacks its edit model's files, as Settings' check finds", async () => {
    vi.mocked(api.getSettings).mockResolvedValue({
      textModel: 'x',
      faceEditModel: 'qwen-image-2.1-edit',
      backends: [{ id: 'pc', kind: 'comfyui', address: 'http://pc:8188' }],
      runOn: { edits: 'pc' },
    } as unknown as api.Settings)
    vi.mocked(api.getSettingsOptions).mockResolvedValue({
      textModels: ['x'],
      here: {},
      features: { sheets: { available: true } },
      editModels: [{ id: 'qwen-image-2.1-edit', backends: ['comfyui', 'mflux'] }],
    } as unknown as api.SettingsOptions)
    vi.mocked(api.checkComfyUI).mockResolvedValue({
      up: true,
      version: '0.46.3',
      device: 'cuda',
      missing: { faceEditModel: "ComfyUI doesn't have Qwen-Image 2.1's files: qwen.safetensors" },
    })
    await useFeatures().refreshFeatures()
    const { wrapper } = await mountAt('/scenario/tavern')
    await wrapper.find('[data-start-options]').trigger('click')
    await flushPromises()
    expect(vi.mocked(api.checkComfyUI)).toHaveBeenLastCalledWith('http://pc:8188', {
      faceEditModel: 'qwen-image-2.1-edit',
    })
    expect(wrapper.find<HTMLInputElement>('[data-start-sheets] input').element.disabled).toBe(true)
    expect(wrapper.find('[data-sheets-blocker]').text()).toContain(
      "The ComfyUI the face pass goes to doesn't have its files",
    )
    vi.mocked(api.getSettings).mockResolvedValue({ textModel: 'x' } as api.Settings)
    vi.mocked(api.getSettingsOptions).mockResolvedValue(
      { textModels: ['x'] } as api.SettingsOptions,
    )
    await useFeatures().refreshFeatures()
  })
})
