<script setup lang="ts">
import { onClickOutside, useMediaQuery } from '@vueuse/core'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import ComposeBox from './ComposeBox.vue'
import Icon from './Icon.vue'

/**
 * The floating text box at the foot of a Session's story, in every kind of Session: what's typed,
 * the buttons the kind adds beside it (the default slot: Suggest, Undo, the ⋯ menu), and Send, which
 * stays put; Cancel in its place while the Text Model works. On a phone the buttons go on a row under
 * what's typed, which has the box's whole width. Its border sweeps while the Text Model
 * writes into the story or the box (`working`). It floats over what's behind it, which shows
 * through, blurred. Above it, what the last send said (the `notice` slot: a Limit crossed, an
 * error, a message put back).
 *
 * On a phone, where it covers much of the text, it folds to a round button (`folds`): tapped, it
 * opens ready to type in; sending, a tap outside or its ⌄ folds it again, what's typed kept (a dot
 * on the button says so). While the Text Model works the button is Cancel.
 */
const props = defineProps<{
  placeholder: string
  /** Nothing can be typed or sent yet (the scene hasn't begun). */
  disabled?: boolean
  /** The Text Model is at work: Cancel replaces Send. */
  busy?: boolean
  /** It's at work for another tab, which can't be cancelled from here. */
  detached?: boolean
  cancelling?: boolean
  /** The Text Model writes into the story or the box now: the border sweeps. */
  working?: boolean
  /** On a phone, it's folded until it's opened; otherwise open until it's folded. */
  folds?: boolean
}>()
const emit = defineEmits<{ send: []; cancel: [] }>()
const draft = defineModel<string>({ required: true })

const root = useTemplateRef<HTMLElement>('root')
/** A phone's width (Tailwind's `max-sm:`). */
const phone = useMediaQuery('(max-width: 39.99rem)')
/** Opened or folded by hand, or null to be as `folds` has it. */
const byHand = ref<'open' | 'folded' | null>(null)
watch(() => props.folds, () => (byHand.value = null))
const folded = computed(() =>
  phone.value && (byHand.value ? byHand.value === 'folded' : props.folds)
)
async function open() {
  byHand.value = 'open'
  await nextTick()
  // Within the tap, or a phone doesn't bring its keyboard up.
  root.value?.querySelector('textarea')?.focus()
}
/** Back to how it rests. Not by a tap in its own menu's sheet, or a question it asked (Undo's). */
const rest = () => byHand.value === 'open' && (byHand.value = null)
onClickOutside(root, rest, { ignore: ['[data-pop-panel]', 'dialog'] })
/**
 * A press on one of the box's buttons leaves the focus in the text. Otherwise a phone closes its
 * keyboard on the press, the screen moves back down, and the tap lands where the button was.
 */
function keepFocus(e: MouseEvent) {
  if (!(e.target instanceof HTMLTextAreaElement)) e.preventDefault()
}
function send() {
  if (draft.value.trim()) rest()
  emit('send')
}
</script>

<template>
  <!-- Folded, only its button and its notice take a tap: the text beside them is the story's. -->
  <div
    ref="root"
    class="flex w-full flex-col gap-1.5"
    :class="{ 'pointer-events-none!': folded }"
    data-floating-box
  >
    <!-- On a phone it's over the text, so it has a ground of its own. -->
    <div class="pointer-events-auto empty:hidden max-sm:rounded-lg max-sm:bg-surface/90 max-sm:py-1 max-sm:backdrop-blur-md">
      <slot name="notice" />
    </div>
    <template v-if="folded">
      <button
        v-if="busy && !detached"
        type="button"
        class="pointer-events-auto ml-auto h-13 rounded-full border border-danger bg-surface px-5 text-sm font-medium text-danger float-button disabled:opacity-50"
        :class="{ 'render-sweep': working && !cancelling }"
        :disabled="cancelling"
        data-cancel
        @click="emit('cancel')"
      >
        Cancel
      </button>
      <button
        v-else
        type="button"
        class="pointer-events-auto relative ml-auto grid size-13 place-items-center rounded-full bg-fg text-xl text-canvas float-button"
        :title="placeholder"
        :aria-label="draft.trim() ? `${placeholder} (a draft is kept)` : placeholder"
        data-open-box
        @click="open"
      >
        <Icon :name="busy ? 'spinner' : 'pen'" :class="{ 'animate-spin': busy }" />
        <span
          v-if="draft.trim()"
          class="absolute top-0 right-0 size-3.5 rounded-full border-2 border-canvas bg-info"
          data-draft-kept
        />
      </button>
    </template>
    <div
      v-else
      class="flex items-end gap-1 rounded-2xl border border-line bg-surface/90 p-1.5 float-box backdrop-blur-md max-sm:flex-wrap"
      :class="{ 'render-sweep': working && !cancelling }"
      :data-working="working ? '' : undefined"
      @mousedown="keepFocus"
    >
      <ComposeBox
        v-model="draft"
        floating
        class="max-sm:basis-full"
        :placeholder="placeholder"
        :disabled="disabled || busy"
        @send="send"
      />
      <button
        v-if="phone"
        type="button"
        class="shrink-0 rounded-lg px-2 py-1.5 text-sm text-muted hover:bg-canvas hover:text-fg"
        title="Fold the text box away"
        aria-label="Fold the text box away"
        data-fold-box
        @click="byHand = 'folded'"
      >
        <Icon name="chevron-down" />
      </button>
      <div class="flex shrink-0 items-center gap-0.5 text-sm text-muted max-sm:ml-auto">
        <slot />
        <button
          v-if="!busy"
          type="button"
          class="ml-1 rounded-lg bg-fg px-3.5 py-1.5 font-medium text-canvas disabled:opacity-50"
          :disabled="disabled || !draft.trim()"
          data-send
          @click="send"
        >
          Send
        </button>
        <button
          v-else-if="!detached"
          type="button"
          class="ml-1 rounded-lg border border-danger px-3.5 py-1.5 font-medium text-danger disabled:opacity-50"
          :disabled="cancelling"
          data-cancel
          @click="emit('cancel')"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
</template>
