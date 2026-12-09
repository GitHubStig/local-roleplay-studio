/**
 * A capture's marks, from the `<name>.json` the capture scripts write beside it
 * (`capture/record.ts`'s `Mark`): keys, backspaces, clicks with where they landed, and clips started.
 */
import { useEffect, useState } from 'react'
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion'

export interface Mark {
  /** Seconds from the capture's first frame. */
  t: number
  kind: 'key' | 'backspace' | 'click' | 'plays' | 'moment' | 'move'
  what?: string
  /** Where a click landed, in the capture's pixels. */
  at?: [number, number]
}

export interface Marks {
  seconds: number
  marks: Mark[]
}

/** The marks of capture `name`, once loaded (the frame waits for them). */
export function useMarks(name: string): Marks | undefined {
  const [marks, setMarks] = useState<Marks>()
  const [handle] = useState(() => delayRender(`Loading ${name}.json`))
  useEffect(() => {
    fetch(staticFile(`captures/${name}.json`))
      .then((r) => r.json() as Promise<Marks>)
      .then((m) => {
        setMarks(m)
        continueRender(handle)
      })
      .catch((e: unknown) => cancelRender(e))
  }, [name, handle])
  return marks
}

/** The click marked `what` in a capture's marks. */
export function clickOf(marks: Marks | undefined, what: string): (Mark & { at: [number, number] }) | undefined {
  const m = marks?.marks.find((m) => m.kind === 'click' && m.what === what)
  return m?.at ? { ...m, at: m.at } : undefined
}
