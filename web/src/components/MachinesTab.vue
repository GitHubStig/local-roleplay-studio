<script setup lang="ts">
import { computed } from 'vue'
import {
  type Availability,
  type Backend,
  type BackendKind,
  BACKEND_NAMES,
  type ComfyStatus,
  type Feature,
  type MachineKey,
  machineName,
  onMachine,
  type TextModelList,
  unnamedMachine,
} from '../api'
import ComfyStatusLine from './ComfyStatusLine.vue'
import Icon from './Icon.vue'
import SettingRow from './SettingRow.vue'

/**
 * Settings' Machines section (ADR 0022): the Backends there are, this machine's own first until moved,
 * each with its address and whether it answers. Each section chooses which one its work prefers; a job
 * goes to the next listed that can do it when that one can't, so the order matters. Under them, a
 * name for each Machine they're on, which the Queue and the other sections call it by.
 */
const props = defineProps<{
  /** What this machine runs itself. */
  here: Record<Feature, Availability>
  /** Each ComfyUI's check, by id. */
  comfy: Record<string, ComfyStatus | 'checking'>
  /** What each text Backend lists, by id. */
  text: Record<string, TextModelList>
  /** The Backends with an API key saved. */
  apiKeysSet: string[]
  /** The Machines the Backends are on, in their order. */
  machines: MachineKey[]
  /** The Machine a Backend is on (`useBackends`). */
  machineOf: (backend: Backend) => MachineKey
}>()
const backends = defineModel<Backend[]>('backends', { required: true })
/** New API keys typed, by Backend id. */
const apiKeys = defineModel<Record<string, string>>('apiKeys', { required: true })
/** The names given the Machines, by key (`Settings.machineNames`). */
const names = defineModel<Record<MachineKey, string>>('names', { required: true })
const emit = defineEmits<{
  /** Check a ComfyUI again. */
  check: [backend: Backend]
  /** Take a Backend off the list. */
  remove: [index: number]
  /** Save a Backend's API key ('' removes it). */
  saveKey: [id: string, key: string]
}>()

/** Each kind's usual address, shown until one is typed. */
const PLACEHOLDERS: Record<Exclude<BackendKind, 'here'>, string> = {
  comfyui: 'http://127.0.0.1:8188',
  ollama: 'http://localhost:11434',
  openai: 'http://localhost:1234/v1',
}
/** What each kind is for, said as it's added. */
const HINTS: Record<Exclude<BackendKind, 'here'>, string> = {
  comfyui: "Pictures, Upscale, edits, voices and clips, with the model's files installed there.",
  ollama: 'The Text Model. Empty for Ollama on this machine.',
  openai:
    'The Text Model, with the API version as the server documents it: LM Studio http://localhost:1234/v1, llama.cpp http://localhost:8080/v1, OpenRouter https://openrouter.ai/api/v1. Renders can unload a model from Ollama to free memory, not from these.',
}
const ADDABLE = ['comfyui', 'ollama', 'openai'] as const

/** What this machine's own Backend runs. */
const hereRuns = computed(() => {
  const names: [Feature, string][] = [
    ['images', 'pictures, Upscale and edits with mflux'],
    ['voices', 'voices with the voice service'],
    ['scenes', 'SHARP'],
    ['figures', 'TripoSplat'],
    ['lito', 'LiTo'],
    ['style', 'the style scores'],
  ]
  const runs = names.filter(([f]) => props.here[f]?.available).map(([, name]) => name)
  return runs.length ? `Runs ${runs.join(', ')}.` : 'Runs none of the extras itself.'
})

/** The version of the program a Backend is, once it's answered: ComfyUI's check, Ollama's list. */
function versionOf(b: Backend): string | undefined {
  const comfy = props.comfy[b.id]
  return typeof comfy === 'object' && comfy.up ? comfy.version : props.text[b.id]?.version
}

/** A Backend of `kind`, its id the kind's name, numbered if that's taken. */
function add(kind: Exclude<BackendKind, 'here'>) {
  const taken = new Set(backends.value.map((b) => b.id))
  let id: string = kind
  for (let n = 2; taken.has(id); n++) id = `${kind}-${n}`
  backends.value.push({ id, kind, address: '' })
}

/** Moves a Backend earlier (-1) or later (1) in the order jobs try them. */
function move(index: number, by: -1 | 1) {
  const list = backends.value
  ;[list[index], list[index + by]] = [list[index + by], list[index]]
}

/** A key typed is saved when the field is left (not while it's typed). */
function keyTyped(id: string) {
  const key = apiKeys.value[id]?.trim()
  if (key) emit('saveKey', id, key)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-muted">
      Each section chooses which of these its work prefers; when that one can't do a job (it hasn't
      the model), the job goes to the next one listed here that can.
    </p>
    <ol class="flex flex-col">
      <li
        v-for="(b, i) in backends"
        :key="b.id"
        class="flex flex-col gap-2 border-t border-line py-3.5 first:border-t-0 first:pt-0"
        :data-backend="b.id"
      >
        <div class="flex items-center gap-2">
          <!-- This machine's own programs go by the machine's name; another Backend by its kind, on its machine. -->
          <span v-if="b.kind === 'here'" class="font-medium">{{ machineName('here', names) }}</span>
          <template v-else>
            <span class="font-medium">{{ BACKEND_NAMES[b.kind] }}</span>
            <span v-if="versionOf(b)" class="text-sm text-muted" data-backend-version>{{ versionOf(b) }}</span>
            <span class="text-sm text-muted" data-backend-machine>{{ onMachine(machineOf(b), names) }}</span>
          </template>
          <span class="ml-auto flex items-center gap-1 text-muted">
            <button
              type="button"
              class="rounded p-1 hover:text-fg disabled:opacity-30"
              title="Try it before the one above"
              :disabled="i === 0"
              data-move-up
              @click="move(i, -1)"
            >
              <Icon name="chevron-up" />
            </button>
            <button
              type="button"
              class="rounded p-1 hover:text-fg disabled:opacity-30"
              title="Try it after the one below"
              :disabled="i === backends.length - 1"
              data-move-down
              @click="move(i, 1)"
            >
              <Icon name="chevron-down" />
            </button>
            <button
              v-if="b.kind !== 'here'"
              type="button"
              class="rounded px-2 py-0.5 text-sm hover:text-danger"
              data-remove-backend
              @click="emit('remove', i)"
            >
              Remove
            </button>
          </span>
        </div>

        <p v-if="b.kind === 'here'" class="text-sm text-muted">{{ hereRuns }}</p>
        <template v-else>
          <input
            v-model.trim="b.address"
            class="field"
            :placeholder="PLACEHOLDERS[b.kind]"
            :aria-label="`${BACKEND_NAMES[b.kind]} address`"
            data-backend-address
          />
          <span class="text-sm text-muted">{{ HINTS[b.kind] }}</span>
          <ComfyStatusLine
            v-if="b.kind === 'comfyui'"
            :status="comfy[b.id] ?? null"
            @check="emit('check', b)"
          />
          <template v-else>
            <span v-if="text[b.id]?.textModelsError" class="text-sm text-warn" data-text-status>
              {{ text[b.id].textModelsError }}
            </span>
            <span v-else-if="text[b.id]" class="text-sm text-ok" data-text-status>
              Up: {{ text[b.id].textModels.length }} models.
            </span>
          </template>
          <div v-if="b.kind === 'openai'" class="flex flex-col gap-1">
            <input
              v-model="apiKeys[b.id]"
              type="password"
              autocomplete="off"
              class="field"
              aria-label="API key"
              data-api-key
              :placeholder="
                apiKeysSet.includes(b.id)
                  ? 'API key saved; type a new one to replace it'
                  : 'API key: none (a local server needs none)'
              "
              @change="keyTyped(b.id)"
            />
            <span class="text-sm text-muted">
              Kept in settings.json on this machine, never sent back to the browser.
              <button
                v-if="apiKeysSet.includes(b.id)"
                type="button"
                class="underline"
                data-remove-api-key
                @click="emit('saveKey', b.id, '')"
              >
                Remove the saved key
              </button>
            </span>
          </div>
        </template>
      </li>
    </ol>
    <div class="flex flex-wrap gap-2">
      <button
        v-for="kind in ADDABLE"
        :key="kind"
        type="button"
        class="flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-surface"
        :data-add-backend="kind"
        @click="add(kind)"
      >
        <Icon name="plus" />
        {{ BACKEND_NAMES[kind] }}
      </button>
    </div>

    <section class="flex flex-col gap-3 border-t border-line pt-4" data-machine-names>
      <div>
        <h3 class="font-medium">Names</h3>
        <p class="text-sm text-muted">What the Queue and the other sections call each machine.</p>
      </div>
      <SettingRow v-for="key in machines" :key="key" :label="unnamedMachine(key)">
        <input
          v-model="names[key]"
          class="field"
          placeholder='A name, like "The Mac" or "The PC"'
          :aria-label="`A name for ${unnamedMachine(key)}`"
          :data-machine-name="key"
        />
      </SettingRow>
    </section>
  </div>
</template>
