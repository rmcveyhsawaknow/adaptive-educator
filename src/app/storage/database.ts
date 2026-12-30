// Tables on the device, with a memory version for browsers that block storage.
import {
  openDB,
  type DBSchema,
  type IDBPDatabase,
  type IDBPObjectStore,
  type IDBPTransaction,
  type StoreNames,
} from 'idb'
import type { EventSummary, LearningEvent } from '../../engine/events.ts'
import type { EngineRecords, MasteryRecord } from '../../engine/records.ts'
import type { Bookmark, Preferences, Profile } from './schema.ts'

type Owned<T> = T & { profile: string }

/** One row type per table. */
export interface Rows {
  profiles: Profile
  preferences: Owned<Preferences>
  mastery: Owned<MasteryRecord>
  records: Owned<{ [N in keyof EngineRecords]: { name: N; value: EngineRecords[N] } }[keyof EngineRecords]>
  /** The sequence is given on saving and keeps the order. */
  events: Owned<LearningEvent> & { sequence?: number }
  /** Events that were just recorded. They stay until the engine has learned from them. */
  waiting: Rows['events']
  summaries: Owned<EventSummary>
  /** One per activity. The key keeps placement, which has no course, in the same table. */
  bookmarks: Owned<Bookmark> & { key: string }
  settings: { name: 'active-profile'; value: string }
}
export type Table = keyof Rows
/** Tables with rows that belong to one learner. */
export type OwnedTable =
  'preferences' | 'mastery' | 'records' | 'events' | 'waiting' | 'summaries' | 'bookmarks'
/** Tables whose rows are read one at a time by a single key. */
export type KeyedTable = 'profiles' | 'preferences' | 'settings'

/** Reads and writes that see one consistent state and are saved together. */
export interface Transaction {
  get<T extends KeyedTable>(table: T, key: string): Promise<Rows[T] | undefined>
  profiles(): Promise<Profile[]>
  /** The learners who have waiting events. */
  waitingFor(): Promise<string[]>
  /** Rows of one learner. Events come oldest first, and `limit` keeps only the first ones. */
  owned<T extends OwnedTable>(table: T, profile: string, limit?: number): Promise<Rows[T][]>
  count(table: OwnedTable, profile: string): Promise<number>
  put<T extends Table>(table: T, row: Rows[T]): Promise<void>
  remove(table: 'profiles' | 'settings', key: string): Promise<void>
  removeBookmark(profile: string, key: string): Promise<void>
  /** Removes the oldest events of one learner. */
  removeEvents(profile: string, count: number): Promise<void>
  /** Removes every row of one learner. */
  clear(table: OwnedTable, profile: string): Promise<void>
}

export interface Database {
  /** False when nothing outlives the page, so the app can tell the learner. */
  readonly persistent: boolean
  /**
   * Runs the work in one transaction. If it throws, nothing is saved. The work may only await calls on the
   * transaction it is given, because a browser ends a transaction that is left idle.
   */
  run<T>(
    tables: readonly Table[],
    mode: 'readonly' | 'readwrite',
    work: (transaction: Transaction) => Promise<T>,
  ): Promise<T>
  close(): void
}

interface Tables extends DBSchema {
  profiles: { key: string; value: Rows['profiles'] }
  preferences: { key: string; value: Rows['preferences']; indexes: { profile: string } }
  mastery: { key: [string, string]; value: Rows['mastery']; indexes: { profile: string } }
  records: { key: [string, string]; value: Rows['records']; indexes: { profile: string } }
  events: { key: number; value: Rows['events']; indexes: { profile: string } }
  waiting: { key: number; value: Rows['waiting']; indexes: { profile: string } }
  summaries: {
    key: [string, number, string, string, string, string]
    value: Rows['summaries']
    indexes: { profile: string }
  }
  bookmarks: { key: [string, string]; value: Rows['bookmarks']; indexes: { profile: string } }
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
    const owned = (table: OwnedTable, options: IDBObjectStoreParameters) =>
      database.createObjectStore(table as 'events', options).createIndex('profile', 'profile')
    database.createObjectStore('profiles', { keyPath: 'id' })
    database.createObjectStore('settings', { keyPath: 'name' })
    owned('preferences', { keyPath: 'profile' })
    owned('mastery', { keyPath: ['profile', 'skill'] })
    owned('records', { keyPath: ['profile', 'name'] })
    owned('summaries', { keyPath: ['profile', 'week', 'verb', 'course', 'skill', 'object'] })
    owned('events', { keyPath: 'sequence', autoIncrement: true })
  },
  (database) => {
    database
      .createObjectStore('bookmarks', { keyPath: ['profile', 'key'] })
      .createIndex('profile', 'profile')
  },
  (database) => {
    database
      .createObjectStore('waiting', { keyPath: 'sequence', autoIncrement: true })
      .createIndex('profile', 'profile')
  },
]

export interface ConnectionEvents {
  /**
   * The connection is gone: another tab has a newer version of the app, or the browser closed the storage.
   * Later calls fail, so ask the learner to reload.
   */
  onClosed?: () => void
  /** Another tab holds an older version open. Opening waits until that tab is closed. */
  onBlocked?: () => void
}

export async function openIndexedDatabase(
  name: string,
  steps: readonly Migration[] = migrations,
  { onClosed, onBlocked }: ConnectionEvents = {},
): Promise<Database> {
  let failure: unknown
  const database = await openDB<Tables>(name, steps.length, {
    async upgrade(database, from, _to, transaction) {
      // The browser would save a half-finished upgrade unless it is told to undo it.
      transaction.done.catch(() => {})
      try {
        for (const step of steps.slice(from)) await step(database, transaction)
      } catch (error) {
        failure = error
        transaction.abort()
      }
    },
    blocked: () => onBlocked?.(),
    blocking() {
      database.close()
      onClosed?.()
    },
    terminated: () => onClosed?.(),
  }).catch((error) => {
    throw failure ?? error
  })

  return {
    persistent: true,
    async run(tables, mode, work) {
      const transaction = database.transaction([...tables], mode)
      // Every table is used through one signature. Rows keeps the calls in store.ts typed.
      const open = (table: Table) =>
        transaction.objectStore(table) as unknown as IDBPObjectStore<
          Tables,
          ['events'],
          'events',
          'readwrite'
        >
      // The failure is reported by the work or by the last line, never as an unhandled rejection.
      transaction.done.catch(() => {})
      try {
        const result = await work({
          get: (table, key) => open(table).get(key as never) as Promise<never>,
          profiles: () => open('profiles').getAll() as Promise<never>,
          waitingFor: async () => [
            ...new Set((await open('waiting').getAll()).map(({ profile }) => profile)),
          ],
          owned: (table, profile, limit) =>
            open(table).index('profile').getAll(profile, limit) as Promise<never>,
          count: (table, profile) => open(table).index('profile').count(profile),
          put: async (table, row) => void (await open(table).put(row as Rows['events'])),
          remove: (table, key) => open(table).delete(key as never),
          removeBookmark: (profile, key) => open('bookmarks').delete([profile, key] as never),
          async removeEvents(profile, count) {
            // Several times faster than a cursor, which waits for each row.
            const events = open('events')
            const keys = await events.index('profile').getAllKeys(profile, count)
            await Promise.all(keys.map((key) => events.delete(key)))
          },
          async clear(table, profile) {
            for await (const cursor of open(table).index('profile').iterate(profile)) await cursor.delete()
          },
        })
        // Without this, the browser saves only after it has told the page that every request is done. A tab that is
        // closed in between loses them.
        if (mode === 'readwrite') {
          try {
            transaction.commit()
          } catch {
            // It has ended already, or the browser is too old for this. The next line knows how it went.
          }
        }
        await transaction.done
        return result
      } catch (error) {
        try {
          transaction.abort()
        } catch {
          // A failed request has already ended the transaction.
        }
        throw error
      }
    },
    close: () => database.close(),
  }
}

export function openMemoryDatabase(): Database {
  let tables: { [T in Table]: Map<string, Rows[T]> } = {
    profiles: new Map(),
    preferences: new Map(),
    mastery: new Map(),
    records: new Map(),
    events: new Map(),
    waiting: new Map(),
    summaries: new Map(),
    bookmarks: new Map(),
    settings: new Map(),
  }
  let sequence = 0
  const keys: { [T in Table]: (row: Rows[T]) => string } = {
    profiles: (row) => row.id,
    preferences: (row) => row.profile,
    mastery: (row) => JSON.stringify([row.profile, row.skill]),
    records: (row) => JSON.stringify([row.profile, row.name]),
    events: (row) => String(row.sequence),
    waiting: (row) => String(row.sequence),
    summaries: (row) =>
      JSON.stringify([row.profile, row.week, row.verb, row.course, row.skill, row.object]),
    bookmarks: (row) => JSON.stringify([row.profile, row.key]),
    settings: (row) => row.name,
  }
  const transaction: Transaction = {
    get: async (table, key) => structuredClone(tables[table].get(key)) as never,
    profiles: async () => structuredClone([...tables.profiles.values()]),
    waitingFor: async () => [...new Set([...tables.waiting.values()].map(({ profile }) => profile))],
    owned: async (table, profile, limit) =>
      structuredClone(
        [...tables[table].values()].filter((row) => row.profile === profile).slice(0, limit),
      ) as never,
    count: async (table, profile) =>
      [...tables[table].values()].filter((row) => row.profile === profile).length,
    async put(table, row) {
      const saved = structuredClone(row)
      if (table === 'events' || table === 'waiting') (saved as Rows['events']).sequence = ++sequence
      tables[table].set(keys[table](saved), saved)
    },
    async removeEvents(profile, count) {
      const own = [...tables.events].filter(([, row]) => row.profile === profile)
      for (const [key] of own.slice(0, count)) tables.events.delete(key)
    },
    remove: async (table, key) => void tables[table].delete(key),
    removeBookmark: async (profile, key) => void tables.bookmarks.delete(JSON.stringify([profile, key])),
    async clear(table, profile) {
      for (const [key, row] of tables[table]) if (row.profile === profile) tables[table].delete(key)
    },
  }
  // One at a time, as a browser does for transactions on the same tables.
  let queue: Promise<unknown> = Promise.resolve()
  return {
    persistent: false,
    run(_tables, mode, work) {
      const result = queue.then(async () => {
        if (mode === 'readonly') return work(transaction)
        const before = tables
        // Rows are never changed in place, so copying the maps is enough to undo.
        tables = Object.fromEntries(
          Object.entries(tables).map(([table, rows]) => [table, new Map<string, unknown>(rows)]),
        ) as typeof tables
        try {
          return await work(transaction)
        } catch (error) {
          tables = before
          throw error
        }
      })
      queue = result.catch(() => {})
      return result
    },
    close() {},
  }
}
