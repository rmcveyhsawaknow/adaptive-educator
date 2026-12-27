// Tables on the device, with a memory version for browsers that block storage.
import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction, type StoreNames } from 'idb'
import type { MasteryRecord, PlanRecord } from '../../engine/records.ts'
import type { LearningEvent, Preferences, Profile } from './schema.ts'

type Owned<T> = T & { profile: string }

/** One row type per table. */
export interface Rows {
  profiles: Profile
  preferences: Owned<Preferences>
  mastery: Owned<MasteryRecord>
  plans: Owned<PlanRecord>
  events: Owned<LearningEvent> & { sequence?: number }
  settings: { name: 'active-profile'; value: string }
}
export type Table = keyof Rows
/** Tables with rows that belong to one learner. */
export type OwnedTable = Exclude<Table, 'profiles' | 'settings'>

export type Change =
  | { [T in Table]: { put: T; row: Rows[T] } }[Table]
  | { remove: 'profiles' | 'settings'; key: string }
  | { clear: OwnedTable; profile: string }

export interface Database {
  /** False when nothing outlives the page, so the app can tell the learner. */
  readonly persistent: boolean
  get<T extends 'profiles' | 'settings' | 'preferences' | 'plans'>(
    table: T,
    key: string,
  ): Promise<Rows[T] | undefined>
  profiles(): Promise<Profile[]>
  owned<T extends OwnedTable>(table: T, profile: string): Promise<Rows[T][]>
  /** Applies every change or none. */
  write(changes: readonly Change[]): Promise<void>
  close(): void
}

interface Tables extends DBSchema {
  profiles: { key: string; value: Rows['profiles'] }
  preferences: { key: string; value: Rows['preferences']; indexes: { profile: string } }
  mastery: { key: [string, string]; value: Rows['mastery']; indexes: { profile: string } }
  plans: { key: string; value: Rows['plans']; indexes: { profile: string } }
  events: { key: number; value: Rows['events']; indexes: { profile: string } }
  settings: { key: string; value: Rows['settings'] }
}

export type Migration = (
  database: IDBPDatabase<Tables>,
  transaction: IDBPTransaction<Tables, StoreNames<Tables>[], 'versionchange'>,
) => void | Promise<void>

/**
 * One step per version, applied in order. Never edit a step that has been released: add another.
 * Steps may only await requests on the transaction they are given.
 */
export const migrations: readonly Migration[] = [
  (database) => {
    database.createObjectStore('profiles', { keyPath: 'id' })
    database.createObjectStore('settings', { keyPath: 'name' })
    database.createObjectStore('preferences', { keyPath: 'profile' }).createIndex('profile', 'profile')
    database.createObjectStore('plans', { keyPath: 'profile' }).createIndex('profile', 'profile')
    database
      .createObjectStore('mastery', { keyPath: ['profile', 'skill'] })
      .createIndex('profile', 'profile')
    database
      .createObjectStore('events', { keyPath: 'sequence', autoIncrement: true })
      .createIndex('profile', 'profile')
  },
]

export async function openIndexedDatabase(
  name: string,
  steps: readonly Migration[] = migrations,
  onOutdated: () => void = () => {},
): Promise<Database> {
  const database = await openDB<Tables>(name, steps.length, {
    async upgrade(database, from, _to, transaction) {
      for (const step of steps.slice(from)) await step(database, transaction)
    },
    // Another tab has a newer version of the app. Let it upgrade, and ask this one to reload.
    blocking() {
      database.close()
      onOutdated()
    },
  })
  return {
    persistent: true,
    get: (table, key) => database.get(table, key) as Promise<never>,
    profiles: () => database.getAll('profiles'),
    owned: (table, profile) =>
      database.getAllFromIndex(table as 'events', 'profile', profile) as Promise<never>,
    async write(changes) {
      if (changes.length === 0) return
      const names = changes.map((change) =>
        'put' in change ? change.put : 'remove' in change ? change.remove : change.clear,
      )
      const transaction = database.transaction([...new Set(names)], 'readwrite')
      const apply = async (change: Change) => {
        if ('put' in change) await transaction.objectStore(change.put).put(change.row)
        else if ('remove' in change) await transaction.objectStore(change.remove).delete(change.key)
        else {
          const rows = transaction.objectStore(change.clear).index('profile')
          for await (const cursor of rows.iterate(change.profile)) await cursor.delete()
        }
      }
      try {
        // Clearing reads as it goes, so each change finishes before the next one starts.
        for (const change of changes) await apply(change)
      } catch (error) {
        try {
          transaction.abort()
        } catch {
          // A failed write has already ended the transaction.
        }
        await transaction.done.catch(() => {})
        throw error
      }
      await transaction.done
    },
    close: () => database.close(),
  }
}

export function openMemoryDatabase(): Database {
  const tables: { [T in Table]: Map<string, Rows[T]> } = {
    profiles: new Map(),
    preferences: new Map(),
    mastery: new Map(),
    plans: new Map(),
    events: new Map(),
    settings: new Map(),
  }
  let sequence = 0
  const keys: { [T in Table]: (row: Rows[T]) => string } = {
    profiles: (row) => row.id,
    preferences: (row) => row.profile,
    mastery: (row) => JSON.stringify([row.profile, row.skill]),
    plans: (row) => row.profile,
    events: () => String(++sequence),
    settings: (row) => row.name,
  }
  const put = <T extends Table>(table: T, row: Rows[T]) =>
    tables[table].set(keys[table](row), structuredClone(row))
  return {
    persistent: false,
    get: async (table, key) => structuredClone(tables[table].get(key)) as never,
    profiles: async () => structuredClone([...tables.profiles.values()]),
    owned: async (table, profile) =>
      structuredClone([...tables[table].values()].filter((row) => row.profile === profile)) as never,
    async write(changes) {
      for (const change of changes) {
        if ('put' in change) put(change.put, change.row)
        else if ('remove' in change) tables[change.remove].delete(change.key)
        else
          for (const [key, row] of tables[change.clear])
            if (row.profile === change.profile) tables[change.clear].delete(key)
      }
    },
    close() {},
  }
}
