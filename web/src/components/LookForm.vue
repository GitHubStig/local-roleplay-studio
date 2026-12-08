<script setup lang="ts">
import { type Job, type Look, redoSheet, setSheets, type Sheet, type StoryboardSession, tickSheet } from '../api'
import type { RoleplaySession } from '../roleplay/api'
import { computed } from 'vue'
import { type SaveLine, useAutosave } from '../composables/useAutosave'
import { useStoredFlag } from '../composables/useStoredFlag'
import CollapsibleTextarea from './CollapsibleTextarea.vue'
import LookSubject from './LookSubject.vue'
import SaveStatus from './SaveStatus.vue'
import SubjectSheet from './SubjectSheet.vue'
import ToggleSwitch from './ToggleSwitch.vue'
import { useSheetsBlocker } from '../composables/useSheetsBlocker'

/** A Session's reference sheets, for the Look to show under each Subject's identity. */
export interface LookSheets {
  sessionId: string
  /** The Session has them: turned on or off here until the story begins. */
  on: boolean
  /** One per Subject of the Look as saved, by name. */
  list: Sheet[]
  /** The Session's open or failed sheet jobs. */
  jobs: Job[]
  /** The story has begun: they're shown, no longer changed. */
  settled: boolean
  /** How to change them once settled. */
  settledText: string
  /** The Session as the server answers a tick or a Redo. */
  saved: (session: StoryboardSession | RoleplaySession) => void
  /** Why a tick or a Redo was refused. */
  failed: (message: string) => void
}

/**
 * A Look edited by hand: a card per Subject (name and identity), Subjects added or removed, and
 * the art style. Saved once the focus leaves the form, or a Subject is removed (`useAutosave`); the
 * screen calls `flush` before work that reads it. It collapses to its heading and who's in it by
 * clicking the heading, remembered per browser by `idPrefix`. Shared by Storyboards and Roleplays
 * (ADR 0012). In a page with room (`cards`), each Subject is a container in a grid.
 */
const props = defineProps<{
  /** The Look as saved; the draft starts again from it whenever it changes elsewhere. */
  look: Look
  /** Saves a Look, returning it as saved. Throws if refused. */
  save: (look: Look) => Promise<Look>
  /** Remembers its own and each card's collapsed state under this, e.g. `storyboard.look`. */
  idPrefix: string
  /** What the Look applies to, after its heading: "every Frame", "every picture". */
  every: string
  disabled?: boolean
  /**
   * A Roleplay's: names come from its Cast and story, so they aren't edited, no one is added by
   * hand, and these Subjects (the Character and Persona) can't be removed.
   */
  kept?: string[]
  /**
   * Can't be changed until something's undone (a Storyboard's, once its Frames are written): the
   * names, Add and Remove are left out rather than greyed, as the card titles say who's in it.
   */
  fixed?: boolean
  /** Said while saving, e.g. that it waits for the render running. */
  savingText?: string
  /** The Session's line of saves, shared with its other drafts. */
  line?: SaveLine
  /** Each Subject a container in a grid, for a page with the room (a Storyboard's plan); else a column. */
  cards?: boolean
  /** Its reference sheets, when the Session has them. */
  sheets?: LookSheets
}>()

const trimmed = (l: Look): Look => ({
  subjects: l.subjects.map((p) => ({ name: p.name.trim(), identity: p.identity.trim() })),
  style: l.style.trim(),
})
/** Why the Look can't be saved yet: what the server would refuse it for. */
function hold(look: Look): string | null {
  const l = trimmed(look)
  if (l.subjects.some((p) => !p.name || !p.identity)) return 'each subject needs a name and an identity'
  if (new Set(l.subjects.map((p) => p.name.toLowerCase())).size < l.subjects.length) {
    return 'two subjects have the same name'
  }
  return l.style ? null : 'the Look needs a style'
}
const { draft, status, canRevert, flush, revert, onFocusout } = useAutosave<Look>({
  source: () => props.look,
  save: (look) => props.save(trimmed(look)),
  hold,
  normal: trimmed,
  line: props.line,
})

const collapsed = useStoredFlag(`collapsed:${props.idPrefix}`)
const preview = computed(() => draft.value?.subjects.map((p) => p.name.trim()).filter(Boolean).join(', '))

function remove(i: number) {
  draft.value!.subjects.splice(i, 1)
  flush()
}

// --- Reference sheets: one per Subject as saved, by its name.

const sheetOf = (name: string) =>
  props.sheets?.on ? props.sheets.list.find((s) => s.subject === name.trim()) : undefined
/** Why sheets can't be turned on here, or null: asked only while they can still change. */
const sheetsBlocker = useSheetsBlocker()
async function turnSheets(on: boolean) {
  if (await flush()) onSheet(() => setSheets(props.sheets!.sessionId, on))
}
/**
 * A Subject's sheet job to show: one queued or running, else a failed one while there's still no
 * sheet (a failure stays in the queue until dismissed, though a Redo has made the sheet since).
 */
function sheetJobOf(name: string): Job | undefined {
  const of = props.sheets?.jobs.filter((j) => j.sheet?.subject === name.trim()) ?? []
  return of.find((j) => j.status !== 'failed') ?? (sheetOf(name)?.made ? undefined : of[0])
}
const savedIdentity = (name: string) =>
  props.look.subjects.find((p) => p.name === name.trim())?.identity ?? ''

async function onSheet(act: () => Promise<StoryboardSession | RoleplaySession>) {
  try {
    props.sheets!.saved(await act())
  } catch (err) {
    props.sheets!.failed((err as Error).message)
  }
}
async function tick(name: string, ticked: boolean) {
  if (await flush()) onSheet(() => tickSheet(props.sheets!.sessionId, name, ticked))
}
async function redo(name: string) {
  if (await flush()) onSheet(() => redoSheet(props.sheets!.sessionId, name))
}
/** Change…'s rewritten identity, saved in the Look, which makes the sheet again from it. */
function changeIdentity(name: string, identity: string) {
  const subject = draft.value?.subjects.find((p) => p.name.trim() === name)
  if (!subject) return
  subject.identity = identity
  flush()
}

defineExpose({ flush })
</script>

<template>
  <form
    v-if="draft"
    class="flex min-w-0 flex-col gap-2"
    data-look
    @submit.prevent="flush"
    @focusout="onFocusout"
  >
    <details
      class="group/look"
      :open="!collapsed"
      :data-collapsible="idPrefix"
      @toggle="collapsed = !($event.target as HTMLDetailsElement).open"
    >
      <summary class="flex cursor-pointer select-none items-baseline gap-1.5 hover:text-fg">
        <span class="fold-caret group-open/look:rotate-90">›</span>
        <h3 class="shrink-0 text-base font-semibold">Look</h3>
        <span class="min-w-0 truncate text-muted">· {{ collapsed && preview ? preview : every }}</span>
        <!-- At the right of the heading, e.g. a Storyboard's Restart… -->
        <slot name="actions" />
      </summary>
      <div class="mt-3 flex flex-col gap-3">
        <!-- Until the story begins: a Session started without sheets can have them, as one restarted can. -->
        <ToggleSwitch
          v-if="sheets && !sheets.settled"
          title="Reference sheets"
          :disabled="disabled || (!sheets.on && !!sheetsBlocker)"
          :model-value="sheets.on"
          class="text-sm"
          data-look-sheets
          @update:model-value="turnSheets"
        >
          The same faces from Frame to Frame; about 3× as long a picture.
          <template v-if="!sheets.on && sheetsBlocker" #after>
            <span class="text-sm text-muted" data-look-sheets-blocker>{{ sheetsBlocker }}</span>
          </template>
        </ToggleSwitch>
        <div :class="cards ? 'grid grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] items-start gap-3' : 'contents'" data-look-subjects>
        <LookSubject
          v-for="(subject, i) in draft.subjects"
          :id="`${idPrefix}.subject.${i}`"
          :key="i"
          v-model:name="subject.name"
          v-model:identity="subject.identity"
          :disabled="disabled"
          :name-fixed="!!kept || fixed"
          :kept="fixed || kept?.includes(subject.name)"
          :class="{ 'rounded-lg border border-line bg-surface/60 p-3': cards }"
          @remove="remove(i)"
        >
          <template v-if="sheets && sheetOf(subject.name)" #tick>
            <input
              v-if="!sheets.settled"
              type="checkbox"
              class="self-center"
              :checked="sheetOf(subject.name)!.ticked"
              :disabled="disabled"
              :aria-label="`A reference sheet for ${subject.name}`"
              :title="sheetOf(subject.name)!.ticked ? 'Their face is repainted from the sheet: untick to leave it as rendered' : 'Tick to repaint their face from a sheet'"
              data-sheet-tick
              @click.stop
              @change="tick(subject.name, ($event.target as HTMLInputElement).checked)"
            >
          </template>
          <!-- Said only when unticked: a ticked one's tick and its sheet below say it, and "· reference
               sheet" after every name was the same words five times (the owner, 2026-12-08). -->
          <template v-if="sheets && sheetOf(subject.name) && !sheetOf(subject.name)!.ticked" #after-name>
            · no sheet: the face is left as rendered
          </template>
          <SubjectSheet
            v-if="sheets && sheetOf(subject.name) && (sheetOf(subject.name)!.ticked || !sheets.settled)"
            :session-id="sheets.sessionId"
            :subject="subject.name.trim()"
            :identity="savedIdentity(subject.name)"
            :sheet="sheetOf(subject.name)!"
            :job="sheetJobOf(subject.name)"
            :settled="sheets.settled"
            :settled-text="sheets.settledText"
            :disabled="disabled"
            @redo="redo(subject.name.trim())"
            @change="changeIdentity(subject.name.trim(), $event)"
          />
        </LookSubject>
        <button
          v-if="!kept && !fixed"
          type="button"
          class="text-xs text-muted hover:text-fg disabled:opacity-50"
          :class="cards ? 'min-h-24 rounded-lg border border-dashed border-line hover:border-fg' : 'w-fit'"
          :disabled="disabled"
          data-add-subject
          @click="draft.subjects.push({ name: '', identity: '' })"
        >
          + Add a subject
        </button>
        </div>
        <CollapsibleTextarea
          :id="`${idPrefix}.style`"
          v-model="draft.style"
          label="Art style and medium"
          heading
          always-open
          :disabled="disabled"
        />
      </div>
    </details>
    <SaveStatus
      :status="status"
      :can-revert="canRevert"
      :disabled="disabled"
      :saving-text="savingText"
      @revert="revert"
    />
  </form>
</template>
