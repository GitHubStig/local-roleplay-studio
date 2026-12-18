<script setup lang="ts">
import { provide, ref, useTemplateRef, watch } from 'vue'
import { useTappedInView } from '../composables/useTappedInView'
import { PICTURE_RATIO } from './pictureRatio'

/**
 * The story's area under a Session's bar and strip, in every kind of Session: the picked Frame's
 * picture (`picture` slot) beside what goes with it (`side`: a Roleplay's story, a Chain's Action,
 * a Storyboard's Beat), and the floating text box over its foot (`box`). On a wide screen the
 * picture grows to the height there is and the side keeps a book-page width beside it, the two
 * centred, the side giving way to at most 45% of the stage where there isn't room for both (a drawer
 * open on a laptop's window left the picture 136px wide beside a 608px story, 2026-12-08); on a phone they stack, and on a phone on its side (`short:`) they're side by side again. The picture's shape (`SessionPicture` sets it once loaded,
 * `ratio` until then) sizes both.
 */
const props = withDefaults(defineProps<{
  /** The picture's shape until one has loaded: the Session's image size. */
  ratio?: number
  /** Whether the picture's side shows. */
  pictured?: boolean
  /**
   * What's beside the picture: a story to read (a Roleplay's), kept at a book-page width, or notes
   * (a Chain's Action, a Storyboard's Beat), narrower on a smaller screen, so the picture has the room.
   */
  side?: 'story' | 'notes'
}>(), { ratio: 1.5, pictured: true, side: 'story' })

const ratio = ref(props.ratio)
watch(() => props.ratio, (r) => (ratio.value = r))
provide(PICTURE_RATIO, ratio)
useTappedInView(useTemplateRef<HTMLElement>('beside'))
</script>

<template>
  <main class="story relative flex min-w-0 flex-1 flex-col" data-stage-area>
    <div
      class="mx-auto flex min-h-0 w-full flex-1 flex-col gap-3 px-4 pt-3 short:flex-row short:gap-4 lg:max-w-[calc((100dvh-14rem)*var(--ratio)+var(--side)+6rem)] lg:flex-row lg:gap-6 lg:px-6 lg:pt-4"
      :class="$slots.box ? 'pb-24 max-sm:pb-0 max-sm:composing:pb-24 lg:pb-[6.5rem]' : 'pb-4'"
      :style="{ '--ratio': ratio, '--side': side === 'story' ? '38rem' : 'clamp(20rem, 28vw, 34rem)' }"
      :data-ratio="ratio.toFixed(3)"
      data-stage
    >
      <section
        v-if="pictured && $slots.picture"
        class="flex shrink-0 justify-center short:min-w-0 short:flex-1 short:items-start short:justify-end short:[container-type:size] lg:min-w-0 lg:flex-1 lg:items-start lg:justify-end lg:[container-type:size]"
        :class="[
          'max-sm:writing:h-2/5 max-sm:writing:[container-type:size]',
          { 'max-sm:composing:min-h-0 max-sm:composing:flex-1': side === 'notes' },
        ]"
        data-picture-side
      >
        <slot name="picture" />
      </section>
      <div
        class="flex min-h-0 flex-1 flex-col"
        :class="pictured && $slots.picture && [
          'short:w-[45%] short:flex-none lg:w-[min(var(--side),45%)] lg:flex-none',
          // Out of sight rather than gone, so it's where it was read to when it's back.
          { 'max-sm:composing:invisible max-sm:composing:absolute max-sm:composing:h-0 max-sm:composing:w-full max-sm:composing:overflow-hidden': side === 'notes' },
        ]"
        ref="beside"
        data-stage-side
      >
        <slot name="side" />
      </div>
    </div>
    <!-- Floating over the foot of the story: the picture and the side end just above it at one
         line, and as it grows it rises over them. On a phone it's over the side's text, which
         leaves room for it at its own end: so folding it shows more text, and moves none. While
         it's typed in there, above the keyboard, what's behind ends above it again: the picture, in
         place of notes, or small over a story, which scrolls under it (as notes do while one of
         their own fields is written in). -->
    <div
      v-if="$slots.box"
      class="pointer-events-none absolute inset-x-0 bottom-0 z-30 mx-auto w-full max-w-3xl px-3 pb-4 max-sm:composing:pb-2 *:pointer-events-auto lg:pb-6"
    >
      <slot name="box" />
    </div>
  </main>
</template>
