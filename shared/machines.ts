/**
 * Machines (CONTEXT.md): the computers Backends run on, known by their address, and the names the
 * player gives them in Settings' Machines. Shared by the server and the web app: plain functions
 * of their arguments, as only the server knows its own names and addresses (`own`).
 */
import type { Backend } from './backends.ts'

/** A Machine as a key: `here` for the server's, else its host. */
export type MachineKey = string

/** What a Machine is called until the player names it: the server's "This machine", another its host. */
export const unnamedMachine = (key: MachineKey): string => key === 'here' ? 'This machine' : key

/** A Machine as the screens call it: the name the player gave it, or else as it's unnamed. */
export const machineName = (key: MachineKey, names: Record<MachineKey, string>): string =>
  names[key] || unnamedMachine(key)

/** "on" a Machine, as a Backend's is said: "on The PC", or "on this machine" unnamed. */
export const onMachine = (key: MachineKey, names: Record<MachineKey, string>): string =>
  `on ${names[key] || (key === 'here' ? 'this machine' : key)}`

/** An address's host, lower case, without an IPv6 address's brackets; the address if it's none. */
export const hostOf = (address: string): string => {
  try {
    return new URL(address).hostname.replace(/^\[|\]$/g, '').toLowerCase()
  } catch {
    return address.toLowerCase()
  }
}

/** Whether `address` is the server's machine: none, loopback, or one of its `own` names and addresses. */
export function isThisMachine(address: string | undefined, own: ReadonlySet<string>): boolean {
  if (!address) return true
  const host = hostOf(address)
  return host === 'localhost' || host.endsWith('.localhost') || /^127\./.test(host) ||
    host === '::1' || host === '0.0.0.0' || own.has(host)
}

/** Whether two addresses are the same machine: both this one, or the same host. */
export function sameMachine(
  a: string | undefined,
  b: string | undefined,
  own: ReadonlySet<string>,
): boolean {
  if (isThisMachine(a, own) && isThisMachine(b, own)) return true
  return !!a && !!b && hostOf(a) === hostOf(b)
}

/**
 * The machine a job takes turns on, as a key: `here` for this one, its host for another. Jobs on
 * different machines run side by side; on one, they take turns.
 */
export const machineKey = (address: string | undefined, own: ReadonlySet<string>): MachineKey =>
  isThisMachine(address, own) ? 'here' : hostOf(address!)

/**
 * The machine a Backend is on, by its address as Settings list it: an empty one is its kind's
 * usual address on this machine (the server's `backendAddress`).
 */
export const backendMachine = (backend: Backend, own: ReadonlySet<string>): MachineKey =>
  machineKey(backend.kind === 'here' ? undefined : backend.address || undefined, own)
