/**
 * `session.json`'s versions (ADR 0041): read through `sessionFile.migrate`, saved through
 * `sessionFile.stamp` (`server/session.ts`). A change to `shared/session.ts` (or a type it uses)
 * that old files don't fit fails to type-check here until it has a version: a `vN.ts` copied from
 * the last, its step, and `.then(vN)` below.
 */
import type { Session } from '../../../shared/session.ts'
import { type Migrations, migrations } from '../migrate.ts'
import { v1 } from './v1.ts'
import { v2 } from './v2.ts'
import { v3 } from './v3.ts'
import { v4 } from './v4.ts'
import { v5 } from './v5.ts'
import { v6 } from './v6.ts'
import { v7 } from './v7.ts'
import { v8 } from './v8.ts'

export const sessionFile: Migrations<Session> = migrations()
  .then(v1)
  .then(v2)
  .then(v3)
  .then(v4)
  .then(v5)
  .then(v6)
  .then(v7)
  .then(v8)
  .done((doc): Session => doc)
