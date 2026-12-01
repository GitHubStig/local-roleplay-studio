<script setup lang="ts" generic="S extends { id: string; kind: SessionKind; settings: SessionSettings; frames: readonly PicturedFrame[] }">
import { computed, ref } from 'vue'
import {
  IMAGE_BACKEND_NAMES,
  type ImageBackend,
  type PicturedFrame,
  type SessionKind,
  type SessionSettings,
  setImageModel,
  SHEET_FLAWS,
  sheetsSettled,
} from '../api'
import { useFeatures } from '../composables/useFeatures'
import SelectField from './SelectField.vue'
import { byLabel, imageModelOf, useSettingsOptions } from '../composables/useSettingsOptions'

/**
 * The Session's Image Model, switched here (Settings has the one new Sessions start with), and the
 * steps it renders at. Each model under each kind of backend that has it and can render here
 * (mflux, ComfyUI): picking one keeps that kind on the Session, as where it would rather render
 * (ADR 0022); never an address, so its folder can be shared. Switching keeps the old model's
 * pictures, shown again on switching back; a Frame with none by the new model shows changed since
 * render. Renders already under way finish on the old model.
 */
const props = withDefaults(
  defineProps<{
    session: S
    /** How many Frames have no up-to-date picture by it, said under it with Render all; null for none. */
    toRender?: number | null
  }>(),
  { toRender: null },
)
const { settings } = useFeatures()
/**
 * Whether its reference sheets are made by its own Image Model (Settings' choice is the Session's),
 * while they can still be made: then each model that made unfit sheets in a bench says so.
 */
const sheetsByIt = computed(() =>
  props.session.settings.sheets && settings.value?.sheetImageModel === '' &&
  !sheetsSettled(props.session)
)
const sheetFlaw = (id: string) => (sheetsByIt.value ? SHEET_FLAWS[id] : undefined)
const emit = defineEmits<{ switched: [session: S]; failed: [message: string]; renderAll: [] }>()
const options = useSettingsOptions()
const switching = ref(false)
const current = computed(() => props.session.settings.imageModel)
/**
 * The kind its renders would go to: the one the Session picked, else where Settings send them,
 * else the first kind here that has the model.
 */
const currentKind = computed(() =>
  props.session.settings.imageBackend ?? options.value?.imageModelsOn?.[current.value] ??
    options.value?.imageBackends?.find((b) =>
      options.value?.imageModels[b]?.some((m) => m.id === current.value)
    )
)
const value = (backend: ImageBackend | undefined, id: string) => `${backend ?? ''}/${id}`
/** Each kind of backend that can render here, with its models. */
const groups = computed(() =>
  (options.value?.imageBackends ?? []).map((backend) => ({
    name: IMAGE_BACKEND_NAMES[backend],
    models: (options.value?.imageModels[backend] ?? []).map((m) => ({
      value: value(backend, m.id),
      label: `${m.label} · ${IMAGE_BACKEND_NAMES[backend]}` +
        (sheetFlaw(m.id) ? ` (sheets: ${sheetFlaw(m.id)})` : ''),
    })).sort(byLabel),
  })).filter((g) => g.models.length)
)
/** The Session's own, if no group has it (its kind isn't here, or the list hasn't loaded). */
const own = computed(() => {
  const v = value(currentKind.value, current.value)
  return groups.value.some((g) => g.models.some((m) => m.value === v)) ? null : v
})
const model = computed(() => imageModelOf(options.value, current.value, currentKind.value))
/**
 * The steps a render takes: the Session's, or, for a model with only some (presets), its default
 * where the Session's aren't one of them (as `mfluxArgs` renders it).
 */
const steps = computed(() => {
  const { steps } = props.session.settings
  const stepChoices = model.value?.stepChoices
  return !stepChoices || stepChoices.includes(steps) ? steps : model.value!.defaultSteps
})

/** The model being switched to, shown until it's in, or the Session's own if that failed. */
const picked = ref<string>()
const selected = computed({
  get: () => picked.value ?? value(currentKind.value, current.value),
  set: (v: string) => pick(v),
})
async function pick(v: string) {
  picked.value = v
  switching.value = true
  const [backend, id] = v.split('/') as [ImageBackend | '', string]
  try {
    emit('switched', await setImageModel<S>(props.session.id, id, backend || undefined))
  } catch (err) {
    emit('failed', (err as Error).message)
  } finally {
    picked.value = undefined
    switching.value = false
  }
}
</script>

<template>
  <!-- A row of the Session's models (`SessionSettings`): its name in the first column, the menu
       filling the second, the steps under it. -->
  <div class="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-muted">
    <label
      class="contents"
      title="The Image Model this Session renders with, and where its renders go now (Settings' Machines and Images sections); Settings has the one new Sessions start with"
    >
      <span class="whitespace-nowrap">Image Model</span>
      <SelectField
        v-model="selected"
        class="rounded-md border border-line bg-surface py-1 pl-2 text-fg"
        :disabled="switching"
        data-image-model
      >
        <option v-if="own" :value="own">{{ model?.label ?? current }}</option>
        <optgroup v-for="g in groups" :key="g.name" :label="g.name">
          <option v-for="m in g.models" :key="m.value" :value="m.value">{{ m.label }}</option>
        </optgroup>
      </SelectField>
    </label>
    <span class="col-start-2 text-xs" title="The steps each render takes with this model" data-image-steps>
      {{ steps }} {{ steps === 1 ? 'step' : 'steps' }} a render
    </span>
    <span v-if="toRender" class="col-start-2 text-xs" data-image-model-to-render>
      {{ toRender }} {{ toRender === 1 ? 'Frame' : 'Frames' }} to render with <span class="whitespace-nowrap">{{ model?.label ?? current }}</span> ·
      <button
        type="button"
        class="text-fg underline underline-offset-2 hover:no-underline"
        title="Queue a render of every Frame not rendered yet by this Image Model, or changed since"
        data-image-model-render-all
        @click="emit('renderAll')"
      >Render all</button>
    </span>
    <span v-if="sheetFlaw(current)" class="col-start-2 text-xs text-warn" data-image-model-sheets>
      It makes this Session's reference sheets: in a bench it {{ sheetFlaw(current) }}. Each is
      checked and made again once if it fails.
    </span>
  </div>
</template>
