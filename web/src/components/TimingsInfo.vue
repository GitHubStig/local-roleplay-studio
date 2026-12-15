<script setup lang="ts">
import { onClickOutside, onKeyStroke, useMediaQuery } from '@vueuse/core'
import { computed, onDeactivated, ref, useTemplateRef } from 'vue'
import Icon from './Icon.vue'

/**
 * How long something took and by which model, behind an info icon at the end of its heading's row.
 * With a mouse, hovering shows it beside the icon, and a click keeps it there until the icon again,
 * Esc or a click outside. On a touch screen, which can't hover, a tap unfolds it under the heading
 * and another folds it: it has no box of its own, so the row it's in wraps (`flex flex-wrap`).
 */
defineProps<{ lines: readonly string[] }>()
// A class goes to the icon.
defineOptions({ inheritAttrs: false })

const touch = useMediaQuery('(hover: none)')
const hovered = ref(false)
const pinned = ref(false)
const open = computed(() => pinned.value || (hovered.value && !touch.value))
const close = () => (hovered.value = pinned.value = false)
const toggle = () => (pinned.value ? close() : (pinned.value = true))

const root = useTemplateRef<HTMLElement>('root')
// Unfolded, it stays: folding it on any tap would move what was tapped.
onClickOutside(root, () => !touch.value && close())
onKeyStroke('Escape', () => open.value && !touch.value && close())
onDeactivated(close)
</script>

<template>
  <template v-if="lines.length">
    <!-- A click is kept from a <summary> it may be in, which would fold its section. -->
    <span
      ref="root"
      v-bind="$attrs"
      class="relative inline-flex shrink-0 text-xs"
      @pointerenter="hovered = $event.pointerType !== 'touch'"
      @pointerleave="hovered = false"
      @click.stop.prevent
    >
      <button
        type="button"
        class="rounded p-1 text-sm leading-none text-muted hover:text-fg touch:p-2"
        :class="{ 'text-fg': open }"
        aria-label="How long it took, and by which model"
        :aria-expanded="open"
        data-timings-button
        @click="toggle"
      >
        <Icon name="info" class="block" />
      </button>
      <!-- Its padding bridges the gap, so the pointer can reach the text. -->
      <span v-if="open && !touch" class="absolute top-full right-0 z-40 cursor-auto pt-1" data-pop-panel>
        <span
          class="flex w-max max-w-76 flex-col gap-1 rounded-lg border border-line bg-surface px-3 py-2 font-normal text-fg shadow-lg"
          data-timings
        >
          <span v-for="line in lines" :key="line">{{ line }}</span>
        </span>
      </span>
    </span>
    <span
      v-if="open && touch"
      class="order-last flex basis-full flex-col gap-1 pt-1 text-xs font-normal text-muted"
      data-timings
      @click.stop.prevent
    >
      <span v-for="line in lines" :key="line">{{ line }}</span>
    </span>
  </template>
</template>
