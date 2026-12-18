<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { nextTick, useTemplateRef, watch } from 'vue'
import { usePictureMenu } from '../composables/usePictureMenu'
import Icon from './Icon.vue'

/** One Frame's tile: its picture small, or its words where it has none. */
export interface StripTile {
  index: number
  /** The picture's address, if it has one. */
  thumb?: string | null
  /** What the Frame says (the Message, the Beat), shown where it has no picture. */
  words?: string
  /** Work on it: running, or waiting its turn. */
  working?: 'running' | 'queued' | null
  /** The picture is out of date (changed since it was rendered). */
  dimmed?: boolean
  /** How many clips its picture has. */
  clips?: number
}

/**
 * A Session's Frames as a strip of tiles under its bar, in every kind of Session: the strip is the
 * Frames list. The picked tile is ringed and kept in view; clicking a tile picks it. A short window,
 * or the on-screen keyboard up, folds the tiles to a thin line of numbers (`fold:`), and a phone on
 * its side hides the strip, as one does while the text box is typed in (collapsed). ← and → pick
 * the tile before or after, the focus going with it, so holding a key runs through them. What follows
 * the tiles (a Frame being written) is the `end` slot's.
 */
const props = defineProps<{ tiles: readonly StripTile[]; picked: number | null }>()
/** `all`: the ▦ at its end, which opens every Frame at once (`AllFrames`). */
const emit = defineEmits<{ pick: [index: number]; all: [] }>()
const strip = useTemplateRef<HTMLElement>('strip')
/** A picture's menu, from a right-click or a long press on its tile. */
const pictureMenu = usePictureMenu()

async function onKey(e: KeyboardEvent) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault()
  const at = props.tiles.findIndex((t) => t.index === props.picked)
  const next = props.tiles[at + (e.key === 'ArrowLeft' ? -1 : 1)]
  if (!next) return
  emit('pick', next.index)
  await nextTick()
  strip.value?.querySelector<HTMLElement>('[aria-current="true"]')?.focus()
}

// The first time straight there, so the strip doesn't glide past (and load) every tile on the way;
// then gliding, as the pick moves.
let placed = false
function place(behavior: ScrollBehavior) {
  const tile = strip.value?.querySelector('[aria-current="true"]')
  if (!tile) return
  tile.scrollIntoView({ behavior, block: 'nearest', inline: 'nearest' })
  placed = true
}
watch(() => [props.picked, props.tiles.length], async () => {
  await nextTick()
  place(placed ? 'smooth' : 'instant')
}, { immediate: true })
// Folded or unfolded, its tiles change width, which would leave the picked one out of view.
const { height } = useElementSize(strip)
watch(height, (now, before) => now && before !== now && place('instant'))
</script>

<template>
  <nav
    ref="strip"
    class="flex shrink-0 items-center border-b border-line pr-4 max-sm:composing:invisible max-sm:composing:h-0 max-sm:composing:overflow-hidden max-sm:composing:border-b-0 short:hidden"
    aria-label="Frames"
    data-strip
    @keydown="onKey"
  >
    <!-- The tiles scroll; the ▦ stays beside them, so it never covers one. -->
    <div class="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scroll-px-1 py-2 pl-4 pr-2 [scrollbar-width:thin]">
    <button
      v-for="tile in tiles"
      :key="tile.index"
      type="button"
      class="relative h-12 w-20 shrink-0 overflow-hidden rounded text-left [-webkit-touch-callout:none] lg:h-16 lg:w-28 fold:h-6 fold:w-9"
      :class="[
        tile.index === picked ? 'ring-2 ring-fg ring-offset-1 ring-offset-canvas' : 'hover:ring-1 hover:ring-muted',
        tile.thumb ? '' : 'border border-dashed border-line bg-surface',
        { 'render-sweep': tile.working },
      ]"
      :data-rendering="tile.working === 'queued' ? 'queued' : undefined"
      :aria-current="tile.index === picked"
      :title="tile.words"
      :data-tile="tile.index"
      v-on="tile.thumb && pictureMenu ? pictureMenu.on(tile.index) : {}"
      @click="emit('pick', tile.index)"
    >
      <img
        v-if="tile.thumb"
        :src="tile.thumb"
        alt=""
        class="h-full w-full object-cover fold:hidden"
        :class="{ 'opacity-50': tile.dimmed }"
        loading="lazy"
      />
      <!-- No picture: its number over its words, as a plan's Beat cards have it, the padding
           outside what's clamped (inside, a third line showed through it). -->
      <span v-else class="flex h-full flex-col gap-0.5 px-1.5 py-1 fold:hidden">
        <span class="text-[0.6rem] leading-none tabular-nums text-muted">{{ tile.index + 1 }}</span>
        <span class="line-clamp-2 text-[0.6rem] leading-tight text-fg lg:line-clamp-3 lg:text-[0.65rem]">{{ tile.words }}</span>
      </span>
      <span
        class="absolute bottom-0 left-1 text-[0.6rem] tabular-nums fold:inset-0 fold:grid fold:place-items-center fold:text-muted"
        :class="tile.thumb ? 'text-white [text-shadow:0_0_3px_black]' : 'hidden text-muted fold:grid'"
      >{{ tile.index + 1 }}</span>
      <span
        v-if="tile.clips"
        class="absolute right-0.5 top-0.5 flex items-center gap-0.5 rounded bg-black/70 px-0.5 text-[0.55rem] leading-3 text-white fold:hidden"
        :title="tile.clips === 1 ? '1 clip' : `${tile.clips} clips`"
      ><Icon name="play" />{{ tile.clips }}</span>
    </button>
    <slot name="end" />
    </div>
    <button
      type="button"
      class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line bg-canvas text-muted hover:text-fg fold:h-6 fold:w-6"
      title="All Frames: search them, and compare their pictures by each Image Model"
      aria-label="All Frames"
      data-all-frames-button
      @click="emit('all')"
    >
      <Icon name="grid" />
    </button>
  </nav>
</template>
