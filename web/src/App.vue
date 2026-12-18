<script setup lang="ts">
import { onKeyStroke, useEventListener, useIntervalFn, useScrollLock } from '@vueuse/core'
import { computed, ref, shallowRef, watch } from 'vue'
import { type RouteLocationNormalizedLoaded, useRoute, useRouter } from 'vue-router'
import { getHealth, KIND_LABELS } from './api'
import { useCurrentSession } from './composables/useCurrentSession'
import { loadSessions } from './composables/useSessionList'
import { scenarioPagePath, useScenarioDraft } from './composables/useScenarioDraft'
import { sessionPath } from './sessionPath'
import ConfirmDialog from './components/ConfirmDialog.vue'
import ThemeButton from './components/ThemeButton.vue'
import Icon from './components/Icon.vue'
import QueuePanel from './components/QueuePanel.vue'
import SettingsView from './views/SettingsView.vue'
import { useQueue } from './composables/useQueue'
import { isOpen } from './jobs'
import { useOnScreenKeyboard } from './composables/useOnScreenKeyboard'

const serverOnline = ref<boolean | null>(null)
const route = useRoute()
const router = useRouter()

/**
 * Settings is drawn over the screen it was opened from, which stays on screen behind it (inert)
 * rather than being left; opened at its own address straight away (a link, a reload), it's over
 * Home. The ✕, Esc or a click beside it go back to that screen.
 */
const settingsOpen = computed(() => route.name === 'settings')
const behind = shallowRef<RouteLocationNormalizedLoaded | null>(null)
watch(() => router.currentRoute.value, (r) => {
  if (r.name !== 'settings') behind.value = r
}, { immediate: true })
const shownRoute = computed(() =>
  settingsOpen.value
    // Home, resolved: all `RouterView` reads of it is what it matches.
    ? (behind.value ?? (router.resolve('/') as unknown as RouteLocationNormalizedLoaded))
    : router.currentRoute.value
)
function closeSettings() {
  const to = behind.value?.fullPath ?? '/'
  // Back where the browser's history has it (a section's change replaces, so it's one step);
  // straight to it otherwise.
  if (window.history.state?.back === to) router.back()
  else router.replace(to)
}
onKeyStroke('Escape', (e) => {
  if (!settingsOpen.value || e.defaultPrevented) return
  // A menu or a question open over it closes first.
  if (document.querySelector('[data-pop-panel], dialog[open]:not([data-settings-overlay])')) return
  closeSettings()
})
const { currentSessionId, currentSessionKind, currentSessionTitle } = useCurrentSession()
// The Session list, for Current Session's title (Home loads it again as it opens).
void loadSessions()

/**
 * Current Session leads back to the Session opened last, saying which kind it is; there's no link
 * while there's none.
 */
const currentTo = computed(() =>
  currentSessionId.value ? sessionPath(currentSessionId.value, currentSessionKind.value) : null
)
/** The Scenario being set up leads back to its page, as the current Session does to it. */
const { scenarioDraft } = useScenarioDraft()
const scenarioTo = computed(() => scenarioDraft.value && scenarioPagePath(scenarioDraft.value.from))
const scenarioTitle = computed(() => {
  const d = scenarioDraft.value
  return d?.scenario?.title ?? (d && 'brief' in d.from ? d.from.brief : '')
})
const onSession = computed(() =>
  route.name === 'session' || route.name === 'storyboard' || route.name === 'roleplay'
)

/** The Queue sliding in from the rail, and how many jobs run or wait, on its button. */
const queueOpen = ref(false)
const { queue } = useQueue()
const queueCount = computed(() => queue.value?.jobs.filter(isOpen).length ?? 0)
/** The Session on screen, whose jobs the panel lists first. */
const sessionOnScreen = computed(() => (onSession.value ? String(route.params.id) : null))

async function checkServer() {
  try {
    serverOnline.value = (await getHealth()).ok
  } catch {
    serverOnline.value = false
  }
}

/**
 * While the on-screen keyboard is up, the screen is pinned to what's seen above it, so the text box
 * sits on the keyboard; the rail goes and the strip folds (`typing:`, `fold:`) to leave room.
 */
const { visible: aboveKeyboard } = useOnScreenKeyboard()
const keyboardStyle = computed(() =>
  aboveKeyboard.value
    ? { position: 'fixed' as const, insetInline: 0, top: `${aboveKeyboard.value.top}px`, height: `${aboveKeyboard.value.height}px` }
    : undefined
)
// Safari keeps the page its full height behind the keyboard, and a drag on anything that doesn't
// scroll by itself (the text box) pulled the whole screen up into it, off the keyboard.
const pageLocked = useScrollLock(document.documentElement)
watch(() => !!aboveKeyboard.value, (up) => (pageLocked.value = up))

// Re-checked every 15 s and whenever the window regains focus.
useIntervalFn(checkServer, 15000, { immediateCallback: true })
useEventListener(window, 'focus', checkServer)
</script>

<template>
  <!-- The rail down the left (along the bottom on a phone held upright), the screen beside it. -->
  <div
    class="flex h-dvh flex-col bg-canvas text-fg sm:flex-row short:flex-row"
    :style="keyboardStyle"
    :data-typing="aboveKeyboard ? '' : undefined"
  >
    <nav
      class="order-last flex shrink-0 items-center typing:hidden! justify-around border-t border-line px-2 py-1 sm:order-first sm:w-12 sm:flex-col sm:justify-start sm:gap-2 sm:border-t-0 sm:border-r sm:px-0 sm:py-3 short:order-first short:w-12 short:flex-col short:justify-start short:gap-2 short:overflow-y-auto short:border-t-0 short:border-r short:px-0 short:py-3"
      aria-label="Screens"
      data-rail
    >
      <RouterLink to="/" class="rail-item" exact-active-class="rail-active" title="Home: your Sessions, and new ones" data-nav-home>
        <Icon name="house" />
        <span class="sr-only">Home</span>
      </RouterLink>
      <RouterLink
        v-if="currentTo"
        :to="currentTo"
        class="rail-item"
        :class="{ 'rail-active': onSession }"
        :title="`${KIND_LABELS[currentSessionKind]}${currentSessionTitle ? `: ${currentSessionTitle}` : ''}, the Session opened last`"
        data-current-session
      >
        <Icon name="session" />
        <span class="sr-only">
          <span data-current-kind>{{ KIND_LABELS[currentSessionKind] }}</span>
          <template v-if="currentSessionTitle">: <span data-current-title>{{ currentSessionTitle }}</span></template>
        </span>
      </RouterLink>
      <RouterLink
        v-if="scenarioTo"
        :to="scenarioTo"
        class="rail-item"
        :class="{ 'rail-active': route.name === 'scenario' }"
        :title="`The Scenario you're setting up: ${scenarioTitle}`"
        data-current-scenario
      >
        <Icon name="scenario" />
        <span class="sr-only">Scenario: {{ scenarioTitle }}</span>
      </RouterLink>
      <!-- On a phone the Queue's page; beside a rail, its panel, sliding in over the screen. -->
      <RouterLink to="/queue" class="rail-item relative sm:hidden! short:hidden!" active-class="rail-active" title="Queue: every machine's work, across Sessions" data-nav-queue-page>
        <Icon name="queue" />
        <span class="sr-only">Queue</span>
        <span v-if="queueCount" class="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-fg px-1 text-[0.6rem] leading-4 text-canvas tabular-nums">{{ queueCount }}</span>
      </RouterLink>
      <button
        type="button"
        class="rail-item relative hidden! sm:grid! short:grid!"
        :class="{ 'rail-active': queueOpen || route.name === 'queue' }"
        :title="`Queue: ${queueCount ? `${queueCount} running or waiting` : 'nothing running'}`"
        :aria-expanded="queueOpen"
        data-nav-queue
        @click="queueOpen = !queueOpen"
      >
        <Icon name="queue" />
        <span class="sr-only">Queue</span>
        <span v-if="queueCount" class="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-fg px-1 text-[0.6rem] leading-4 text-canvas tabular-nums" data-queue-count>{{ queueCount }}</span>
      </button>
      <RouterLink
        to="/sessions"
        class="rail-item"
        :class="{ 'rail-active': route.name === 'session-manager' }"
        title="Session manager: what each Session holds, its size, renaming and deleting"
        data-nav-sessions
      >
        <Icon name="folder" />
        <span class="sr-only">Session manager</span>
      </RouterLink>
      <!-- What's set once in a while, at the rail's foot: not on a phone's tab bar but Settings. -->
      <span
        class="hidden h-9 w-9 place-items-center sm:mt-auto sm:grid short:mt-auto short:grid"
        role="status"
        :title="serverOnline === null ? 'Checking the server…' : serverOnline ? 'Server online' : 'Server offline'"
        data-server
      >
        <span
          class="h-2 w-2 rounded-full"
          :class="serverOnline === null ? 'bg-line' : serverOnline ? 'bg-ok' : 'bg-danger'"
        />
        <span v-if="serverOnline === false" class="sr-only">Server offline</span>
      </span>
      <ThemeButton class="rail-item hidden! sm:grid! short:grid!" />
      <RouterLink to="/settings" class="rail-item" active-class="rail-active" title="Settings" data-nav-settings>
        <Icon name="settings" />
        <span class="sr-only">Settings</span>
      </RouterLink>
    </nav>
    <!-- The screen, which what's laid over it (Settings, All Frames) fills. Clipped on a phone, so
         the text box's shadow stops at the tab bar under it. -->
    <div class="relative flex min-h-0 min-w-0 flex-1 flex-col max-sm:overflow-clip">
      <!-- The rail has no room to say it: a line across the top while the server is down. -->
      <p
        v-if="serverOnline === false"
        class="shrink-0 border-b border-line bg-danger px-4 py-1 text-sm text-canvas"
        role="alert"
        data-server-offline
      >
        Server offline: the app can't reach it. Checking again every 15 s.
      </p>
      <!-- The last Session screen stays alive while you visit Home, the Queue or Settings, so its
           draft, the viewed Frame and running Frames survive going there and back. Opening another
           Session replaces it, as only one is in progress at a time. -->
      <RouterView v-slot="{ Component, route: r }" :route="shownRoute">
        <KeepAlive :include="['ChainView', 'StoryboardView', 'RoleplayView']" :max="1">
          <component :is="Component" :key="r.path" class="min-h-0 flex-1" :inert="settingsOpen || undefined" />
        </KeepAlive>
      </RouterView>
      <!-- Settings over the screen beside the rail; the whole screen on a phone. -->
      <dialog
        v-if="settingsOpen"
        open
        class="absolute inset-0 z-40 m-0 flex h-full max-h-none w-full max-w-none bg-canvas p-0 text-fg sm:bg-[rgb(30_20_10/0.35)] sm:p-5 short:bg-[rgb(30_20_10/0.35)] short:p-3 dark:sm:bg-black/60 dark:short:bg-black/60"
        aria-label="Settings"
        data-settings-overlay
        @click.self="closeSettings"
      >
        <SettingsView
          :section="typeof route.params.section === 'string' ? route.params.section : undefined"
          class="mx-auto min-h-0 w-full min-w-0 max-w-5xl flex-1"
          @close="closeSettings"
        />
      </dialog>
    </div>
    <QueuePanel v-model:open="queueOpen" :session-id="sessionOnScreen" />
    <ConfirmDialog />
  </div>
</template>

<style scoped>
@reference "./style.css";

.rail-item {
  @apply grid h-9 w-9 place-items-center rounded-lg text-lg text-muted transition-colors hover:text-fg;
}
/* The screen on show: a chip tinted with the text's colour, which stands out on the rail in
   either theme (the surface colour was a shade off the rail's own). */
.rail-active {
  @apply bg-fg/10 text-fg;
}
</style>
