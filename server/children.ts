/**
 * Child processes the server starts (mflux renders, the voice service), killed if the server stops
 * or restarts so the GPU memory they hold is freed.
 */
const running = new Map<Deno.ChildProcess, Deno.Signal>()

function killAll() {
  for (const [child, signal] of running) {
    try {
      child.kill(signal)
    } catch {
      // Already exited.
    }
  }
}

let cleanupInstalled = false
function installCleanup() {
  if (cleanupInstalled) return
  cleanupInstalled = true
  // `deno run --watch` fires `unload` when it restarts the server; Ctrl+C and kill don't.
  globalThis.addEventListener('unload', killAll)
  // Windows has no SIGTERM to listen for (Deno allows only SIGINT and SIGBREAK there).
  const signals = Deno.build.os === 'windows'
    ? ['SIGINT', 'SIGBREAK'] as const
    : ['SIGINT', 'SIGTERM'] as const
  for (const signal of signals) {
    Deno.addSignalListener(signal, () => {
      killAll()
      Deno.exit(signal === 'SIGINT' ? 130 : 143)
    })
  }
}

/**
 * Kills `child` along with the server; forgets it once it exits. `signal` is SIGTERM unless the
 * child puts that off. Never SIGKILL for one run through `uv`: it couldn't stop the Python it
 * started, which would run on.
 */
export function track(
  child: Deno.ChildProcess,
  signal: Deno.Signal = 'SIGTERM',
): Deno.ChildProcess {
  installCleanup()
  running.set(child, signal)
  child.status.finally(() => running.delete(child))
  return child
}
