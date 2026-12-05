<script setup lang="ts" generic="S extends { id: string; kind: SessionKind; settings: SessionSettings; frames: readonly PicturedFrame[] }">
import { computed } from 'vue'
import { type PicturedFrame, type SessionKind, type SessionSettings, setAutoFaces } from '../api'
import { useFeatures } from '../composables/useFeatures'
import { useImageModels } from '../composables/useSettingsOptions'
import Icon from './Icon.vue'
import ImageModelPicker from './ImageModelPicker.vue'
import PopMenu from './PopMenu.vue'
import TextModelPicker from './TextModelPicker.vue'
import ToggleSwitch from './ToggleSwitch.vue'

/**
 * A Session's models and switches, behind one button in its bar that names its Image Model (the
 * one that matters to see; the owner, 2026-11-12): the Text Model, the Image Model and its steps,
 * then the kind's own switches (the default slot). Given `toRender`, the Image Model says how many
 * Frames it has to render, with Render all beside it. A Session with reference sheets also says
 * whether each picture gets its face pass as it's made, or only when asked (ADR 0046).
 */
const props = withDefaults(defineProps<{ session: S; title: string; toRender?: number | null }>(), { toRender: null })
const emit = defineEmits<{ switched: [session: S]; failed: [message: string]; renderAll: [] }>()
const { on: featureOn } = useFeatures()
const { labelOf } = useImageModels()

const autoFaces = computed({
  get: () => props.session.settings.autoFaces,
  set: async (on: boolean) => {
    try {
      emit('switched', (await setAutoFaces(props.session.id, on)) as unknown as S)
    } catch (err) {
      emit('failed', (err as Error).message)
    }
  },
})
</script>

<template>
  <PopMenu align="end" panel-class="w-[26rem] p-4 text-sm" data-session-settings>
    <template #button="{ open, toggle }">
      <button
        type="button"
        class="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-surface hover:text-fg"
        :class="{ 'bg-surface text-fg': open }"
        :title="`${title}'s models and switches`"
        data-session-settings-button
        @click="toggle"
      >
        <Icon name="sliders" />
        <span v-if="featureOn('images')" class="max-w-40 truncate max-md:hidden">{{ labelOf(session.settings.imageModel) }}</span>
      </button>
    </template>
    <div class="flex flex-col gap-3">
      <h2 class="font-semibold">{{ title }}</h2>
      <TextModelPicker
        :session="session"
        @switched="(s) => emit('switched', s as S)"
        @failed="(m) => emit('failed', m)"
      />
      <ImageModelPicker
        v-if="featureOn('images')"
        :session="session"
        :to-render="toRender"
        @switched="(s) => emit('switched', s)"
        @failed="(m) => emit('failed', m)"
        @render-all="emit('renderAll')"
      />
      <div v-if="$slots.default || session.settings.sheets" class="flex flex-col gap-3 border-t border-line pt-3">
        <slot />
        <ToggleSwitch
          v-if="session.settings.sheets && featureOn('images')"
          v-model="autoFaces"
          title="Faces after each render"
          data-auto-faces
        >
          Each render and edit has its faces repainted from their sheets. Off: only a picture you pick, with Faces from sheets under Re-render
        </ToggleSwitch>
      </div>
    </div>
  </PopMenu>
</template>
