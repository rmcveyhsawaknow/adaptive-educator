// Everything the app remembers about its learners. It never leaves the device (docs/privacy.md, P2).
import { summarize, type EventPlace, type EventSummary, type LearningEvent } from '../../engine/events.ts'
import type {
  EngineChanges,
  EngineRecords,
  EngineState,
  Learn,
  MasteryRecord,
} from '../../engine/records.ts'
import {
  openIndexedDatabase,
  openMemoryDatabase,
  type ConnectionEvents,
  type Database,
  type OwnedTable,
  type Rows,
  type Transaction,
} from './database.ts'
import {
  bookmarkSchema,
  NICKNAME_LENGTH,
  engineRecordsSchema,
  eventSchema,
  masterySchema,
  preferencesSchema,
  profileSchema,
  type Bookmark,
  type Learner,
  type Preferences,
  type Profile,
  type ProgressFile,
} from './schema.ts'

export type NewProfile = Pick<Profile, 'nickname' | 'avatar' | 'ageBand'> &
  Partial<Pick<Profile, 'goals' | 'interests'>>

/**
 * Events kept one by one for each learner. Past the ceiling, the oldest are folded into weekly totals until
 * only this many are left. Folding in batches keeps most saves quick.
 */
export const EVENTS_KEPT = 5_000
export const EVENTS_CEILING = 6_000

/** Private study is the calmer room, so it is used until the learner chooses (docs/design/flows.md). */
export const defaultPreferences: Preferences = {
  space: 'private',
  look: null,
  narration: null,
  flatView: false,
  sound: 'off',
  captions: true,
  background: true,
  fieldsAs: 'map',
  ageGroup: null,
  reducedMotion: false,
  theme: 'auto',
  contrast: 'auto',
  room: {},
}

const ownedTables: readonly OwnedTable[] = [
  'preferences',
  'mastery',
  'records',
  'events',
  'waiting',
  'summaries',
  'bookmarks',
]
const everyTable = ['profiles', 'settings', ...ownedTables] as const

/** crypto.randomUUID is missing on plain http, such as a school server. */
function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Applied to each member of a union, so the kinds of event stay apart. */
type WithoutOwner<T> = T extends unknown ? Omit<T, 'profile' | 'sequence'> : never

function withoutOwner<T extends { profile: string; sequence?: number }>(row: T): WithoutOwner<T> {
  const { profile: _profile, sequence: _sequence, ...rest } = row
  return rest as WithoutOwner<T>
}

/** Changes set to undefined are left out, so they never erase a value. */
function withoutUndefined<T extends object>(changes: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  ) as Partial<T>
}

/** The browser gives these when it has no storage to offer, for example with cookies blocked. */
const isUnavailable = (error: unknown) =>
  typeof indexedDB === 'undefined' ||
  (error instanceof DOMException && ['SecurityError', 'InvalidStateError'].includes(error.name))

export interface OpenOptions extends ConnectionEvents {
  name?: string
}

/**
 * Opens the store. When the browser offers no storage it still works, but only until the page closes.
 * Any other failure is thrown, because saved progress may still be there and an empty store would hide it.
 */
export async function openStore({
  name = 'adaptive-educator',
  ...events
}: OpenOptions = {}): Promise<LearnerStore> {
  try {
    return new LearnerStore(await openIndexedDatabase(name, undefined, events))
  } catch (error) {
    if (!isUnavailable(error)) throw error
    console.warn('Storage is blocked, so progress lasts until this page closes.', error)
    return new LearnerStore(openMemoryDatabase())
  }
}

export class LearnerStore {
  readonly #database: Database

  constructor(database: Database) {
    this.#database = database
  }

  /** False when progress is lost once the page closes. */
  get persistent(): boolean {
    return this.#database.persistent
  }

  close(): void {
    this.#database.close()
  }

  // --- Profiles ---

  /** Oldest first. */
  async listProfiles(): Promise<Profile[]> {
    return this.#database.run(['profiles'], 'readonly', sortedProfiles)
  }

  /** Creates a learner and makes it the active one. */
  async createProfile(input: NewProfile): Promise<Profile> {
    const profile = profileSchema.parse({
      goals: [],
      interests: [],
      ...withoutUndefined(input),
      id: createId(),
      created: Date.now(),
    })
    await this.#database.run(['profiles', 'settings'], 'readwrite', async (transaction) => {
      await transaction.put('profiles', profile)
      await transaction.put('settings', { name: 'active-profile', value: profile.id })
    })
    return profile
  }

  async updateProfile(id: string, changes: Partial<NewProfile>): Promise<Profile> {
    return this.#database.run(['profiles'], 'readwrite', async (transaction) => {
      const current = await requireProfile(transaction, id)
      const profile = profileSchema.parse({ ...current, ...withoutUndefined(changes) })
      await transaction.put('profiles', profile)
      return profile
    })
  }

  /** Erases a learner and everything stored about them. */
  async deleteProfile(id: string): Promise<void> {
    await this.#database.run(everyTable, 'readwrite', async (transaction) => {
      for (const table of ownedTables) await transaction.clear(table, id)
      await transaction.remove('profiles', id)
      const active = await transaction.get('settings', 'active-profile')
      if (active?.value === id) await transaction.remove('settings', 'active-profile')
    })
  }

  async activeProfile(): Promise<Profile | undefined> {
    return this.#database.run(['profiles', 'settings'], 'readonly', readActive)
  }

  async setActiveProfile(id: string): Promise<void> {
    await this.#database.run(['profiles', 'settings'], 'readwrite', async (transaction) => {
      await requireProfile(transaction, id)
      await transaction.put('settings', { name: 'active-profile', value: id })
    })
  }

  // --- What belongs to one learner ---

  async preferences(profile: string): Promise<Preferences> {
    return this.#database.run(['preferences'], 'readonly', (transaction) =>
      readPreferences(transaction, profile),
    )
  }

  async setPreferences(profile: string, changes: Partial<Preferences>): Promise<Preferences> {
    return this.#database.run(['profiles', 'preferences'], 'readwrite', async (transaction) => {
      await requireProfile(transaction, profile)
      const current = await readPreferences(transaction, profile)
      const preferences = preferencesSchema.parse({ ...current, ...withoutUndefined(changes) })
      await transaction.put('preferences', { ...preferences, profile })
      return preferences
    })
  }

  async mastery(profile: string): Promise<MasteryRecord[]> {
    return this.#database.run(['mastery'], 'readonly', (transaction) => readMastery(transaction, profile))
  }

  async records(profile: string): Promise<Partial<EngineRecords>> {
    return this.#database.run(['records'], 'readonly', (transaction) => readRecords(transaction, profile))
  }

  async saveEngine(profile: string, changes: EngineChanges): Promise<void> {
    const { mastery, records } = checkChanges(changes)
    await this.#database.run(['profiles', 'mastery', 'records'], 'readwrite', async (transaction) => {
      await requireProfile(transaction, profile)
      await putEngine(transaction, profile, mastery, records)
    })
  }

  /** Changes the estimates from what they are now, so an answer saved at the same moment is not lost. */
  async changeEngine(profile: string, change: (state: EngineState) => EngineChanges): Promise<void> {
    await this.#database.run(['profiles', 'mastery', 'records'], 'readwrite', async (transaction) => {
      await requireProfile(transaction, profile)
      const [mastery, records] = await Promise.all([
        readMastery(transaction, profile),
        readRecords(transaction, profile),
      ])
      const changes = checkChanges(change({ mastery, records }))
      await putEngine(transaction, profile, changes.mastery, changes.records)
    })
  }

  /** Forgets every estimate, so the engine starts again. Profile, preferences and events stay. */
  async resetEngine(profile: string): Promise<void> {
    await this.#database.run(['mastery', 'records'], 'readwrite', async (transaction) => {
      await transaction.clear('mastery', profile)
      await transaction.clear('records', profile)
    })
  }

  /** The most recent events, in the order they were added, also those the engine has yet to learn from. Older ones
   * are in the summaries. */
  async events(profile: string): Promise<LearningEvent[]> {
    return this.#database.run(['events', 'waiting'], 'readonly', (transaction) =>
      readEvents(transaction, profile),
    )
  }

  /** Weekly totals of the events that are no longer kept one by one, oldest first. */
  async eventSummaries(profile: string): Promise<EventSummary[]> {
    return this.#database.run(['summaries'], 'readonly', (transaction) =>
      readSummaries(transaction, profile),
    )
  }

  /**
   * Saves events, and what the engine learns from them, together. The app uses EventLog.record, which keeps them
   * safe while the engine loads. Returns how many events are kept one by one.
   */
  async addEvents(profile: string, events: readonly LearningEvent[], learn?: Learn): Promise<number> {
    const checked = events.map((event) => eventSchema.parse(event))
    const tables = ['profiles', 'events', ...(learn ? (['mastery', 'records'] as const) : [])] as const
    return this.#database.run(tables, 'readwrite', async (transaction) => {
      await requireProfile(transaction, profile)
      return putEvents(transaction, profile, checked, learn)
    })
  }

  /**
   * Saves events at once, before the engine knows of them. They count after settleEvents. The save is on its way
   * when this returns, so it holds even if the tab closes next.
   */
  async holdEvents(profile: string, events: readonly LearningEvent[]): Promise<void> {
    const checked = events.map((event) => eventSchema.parse(event))
    let failure: unknown
    await this.#database.run(['waiting'], 'readwrite', async (transaction) => {
      // Not awaited, so that the browser can finish without the page.
      for (const event of checked)
        transaction.put('waiting', { ...event, profile }).catch((error: unknown) => (failure ??= error))
    })
    if (failure) throw failure
  }

  /** The learners with events that were held and never settled, for example because the tab was closed. */
  async waitingFor(): Promise<string[]> {
    return this.#database.run(['waiting'], 'readonly', (transaction) => transaction.waitingFor())
  }

  /**
   * Counts the held events of one learner, with what the engine learns from them. All of it happens or nothing, so
   * no event counts twice, also with two tabs. Returns the events and how many are kept one by one, or nothing
   * when the learner was erased in the meantime.
   */
  async settleEvents(
    profile: string,
    learn?: Learn,
  ): Promise<{ events: LearningEvent[]; kept: number } | undefined> {
    const tables = ['profiles', 'waiting', 'events', 'mastery', 'records'] as const
    return this.#database.run(tables, 'readwrite', async (transaction) => {
      const events = (await transaction.owned('waiting', profile)).map(withoutOwner)
      if (events.length > 0) await transaction.clear('waiting', profile)
      // Nothing about an erased learner may stay.
      if (!(await transaction.get('profiles', profile))) return undefined
      if (events.length === 0) return { events, kept: 0 }
      return { events, kept: await putEvents(transaction, profile, events, learn) }
    })
  }

  /** Folds the oldest events into weekly totals once there are more than the ceiling. */
  async compactEvents(profile: string): Promise<void> {
    await this.#database.run(['events', 'summaries'], 'readwrite', (transaction) =>
      compactEvents(transaction, profile),
    )
  }

  // --- Where the learner stopped ---

  /** Every activity the learner has open, the most recent first. */
  async bookmarks(profile: string): Promise<Bookmark[]> {
    return this.#database.run(['bookmarks'], 'readonly', (transaction) =>
      readBookmarks(transaction, profile),
    )
  }

  /**
   * Saves where the learner stopped. With `onlyIfOpen` it changes a bookmark but never makes one, so a tab that
   * was left open cannot bring back an activity that was finished in another tab.
   */
  async setBookmark(profile: string, bookmark: Bookmark, { onlyIfOpen = false } = {}): Promise<void> {
    const checked = bookmarkSchema.parse(bookmark)
    await this.#database.run(['profiles', 'bookmarks'], 'readwrite', async (transaction) => {
      await requireProfile(transaction, profile)
      const key = bookmarkKey(checked)
      if (onlyIfOpen && !(await transaction.owned('bookmarks', profile)).some((row) => row.key === key))
        return
      await transaction.put('bookmarks', { ...checked, profile, key })
    })
  }

  async removeBookmark(profile: string, place: EventPlace): Promise<void> {
    await this.#database.run(['bookmarks'], 'readwrite', (transaction) =>
      transaction.removeBookmark(profile, bookmarkKey(place)),
    )
  }

  // --- Progress files ---

  /** Everything about these learners, or about all of them, ready to save as one JSON file. */
  async exportProgress(ids?: readonly string[]): Promise<ProgressFile> {
    const learners = await this.#database.run(everyTable, 'readonly', async (transaction) => {
      const profiles = ids
        ? await Promise.all(ids.map((id) => requireProfile(transaction, id)))
        : await sortedProfiles(transaction)
      return Promise.all(
        profiles.map(async (profile): Promise<Learner> => {
          const [preferences, mastery, records, events, summaries, bookmarks] = await Promise.all([
            readPreferences(transaction, profile.id),
            readMastery(transaction, profile.id),
            readRecords(transaction, profile.id),
            readEvents(transaction, profile.id),
            readSummaries(transaction, profile.id),
            readBookmarks(transaction, profile.id),
          ])
          return {
            profile,
            preferences,
            mastery,
            records,
            events,
            summaries,
            bookmarks,
          }
        }),
      )
    })
    return { app: 'adaptive-educator', version: 1, exported: Date.now(), learners }
  }

  /**
   * Saves the learners from a file read with readProgressFile. A learner who is already on this device is
   * kept, and the one from the file is added beside them, unless `replace` is set. A nickname that someone else
   * has gets a number.
   */
  async importProgress(file: ProgressFile, { replace = false } = {}): Promise<Profile[]> {
    return this.#database.run(everyTable, 'readwrite', async (transaction) => {
      const imported: Profile[] = []
      for (const learner of file.learners) {
        const exists = await transaction.get('profiles', learner.profile.id)
        const profileId = exists && !replace ? createId() : learner.profile.id
        const others = (await sortedProfiles(transaction)).filter(({ id }) => id !== profileId)
        const profile = {
          ...learner.profile,
          id: profileId,
          nickname: freeNickname(learner.profile.nickname, others),
        }
        if (exists && replace) for (const table of ownedTables) await transaction.clear(table, profile.id)
        await transaction.put('profiles', profile)
        await transaction.put('preferences', { ...learner.preferences, profile: profile.id })
        await putEngine(transaction, profile.id, learner.mastery, learner.records)
        await Promise.all(
          learner.events.map((event) => transaction.put('events', { ...event, profile: profile.id })),
        )
        await Promise.all(
          learner.summaries.map((row) => transaction.put('summaries', { ...row, profile: profile.id })),
        )
        await Promise.all(
          learner.bookmarks.map((row) =>
            transaction.put('bookmarks', { ...row, profile: profile.id, key: bookmarkKey(row) }),
          ),
        )
        await compactEvents(transaction, profile.id)
        imported.push(profile)
      }
      if (!(await readActive(transaction)))
        await transaction.put('settings', { name: 'active-profile', value: imported[0].id })
      return imported
    })
  }
}

/** Two learners in the list need names that can be told apart. */
function freeNickname(nickname: string, profiles: readonly Profile[]): string {
  const taken = new Set(profiles.map((profile) => profile.nickname))
  let name = nickname
  for (let number = 2; taken.has(name); number++) {
    const end = ` ${number}`
    // Whole characters, so an emoji is never cut in half.
    let start = nickname
    while (start.length + end.length > NICKNAME_LENGTH) start = Array.from(start).slice(0, -1).join('')
    name = start + end
  }
  return name
}

function checkChanges(changes: EngineChanges) {
  return {
    mastery: (changes.mastery ?? []).map((record) => masterySchema.parse(record)),
    records: engineRecordsSchema.parse(withoutUndefined(changes.records ?? {})),
  }
}

/** A fault in the engine must not cost the learner their answer, so the events are saved without it. */
function tryToLearn(learn: Learn, state: Parameters<Learn>[0], events: readonly LearningEvent[]) {
  try {
    return checkChanges(learn(state, events))
  } catch (error) {
    console.error('The engine could not learn from these events.', error)
    return { mastery: [], records: {} }
  }
}

async function requireProfile(transaction: Transaction, id: string): Promise<Profile> {
  const profile = await transaction.get('profiles', id)
  if (!profile) throw new Error(`There is no profile ${id}`)
  return profile
}

async function sortedProfiles(transaction: Transaction): Promise<Profile[]> {
  return (await transaction.profiles()).sort((a, b) => a.created - b.created)
}

async function readActive(transaction: Transaction): Promise<Profile | undefined> {
  const active = await transaction.get('settings', 'active-profile')
  return active && transaction.get('profiles', active.value)
}

async function readPreferences(transaction: Transaction, profile: string): Promise<Preferences> {
  const row = await transaction.get('preferences', profile)
  return { ...defaultPreferences, ...(row && withoutOwner(row)) }
}

async function readMastery(transaction: Transaction, profile: string): Promise<MasteryRecord[]> {
  return (await transaction.owned('mastery', profile)).map(withoutOwner)
}

async function readRecords(transaction: Transaction, profile: string): Promise<Partial<EngineRecords>> {
  const rows = await transaction.owned('records', profile)
  return Object.fromEntries(rows.map(({ name, value }) => [name, value]))
}

/** Returns how many events are kept one by one. */
async function putEvents(
  transaction: Transaction,
  profile: string,
  events: readonly LearningEvent[],
  learn?: Learn,
): Promise<number> {
  await Promise.all(events.map((event) => transaction.put('events', { ...event, profile })))
  if (learn) {
    const mastery = await readMastery(transaction, profile)
    const records = await readRecords(transaction, profile)
    const changes = tryToLearn(learn, { mastery, records }, events)
    await putEngine(transaction, profile, changes.mastery, changes.records)
  }
  return transaction.count('events', profile)
}

async function readEvents(transaction: Transaction, profile: string): Promise<LearningEvent[]> {
  const [counted, waiting] = await Promise.all([
    transaction.owned('events', profile),
    transaction.owned('waiting', profile),
  ])
  return [...counted, ...waiting].map(withoutOwner)
}

async function readSummaries(transaction: Transaction, profile: string): Promise<EventSummary[]> {
  const rows = (await transaction.owned('summaries', profile)).map(withoutOwner)
  return rows.sort((a, b) => a.week - b.week)
}

const bookmarkKey = ({ course = '', type, activity }: EventPlace) => `${course}/${type}/${activity}`

async function readBookmarks(transaction: Transaction, profile: string): Promise<Bookmark[]> {
  const rows = await transaction.owned('bookmarks', profile)
  return rows
    .map((row) => {
      const { key: _key, ...bookmark } = withoutOwner(row)
      return bookmark
    })
    .sort((a, b) => b.time - a.time)
}

async function compactEvents(transaction: Transaction, profile: string): Promise<void> {
  const count = await transaction.count('events', profile)
  if (count <= EVENTS_CEILING) return
  const old = await transaction.owned('events', profile, count - EVENTS_KEPT)
  const changed = summarize(old, await transaction.owned('summaries', profile))
  await Promise.all(changed.map((row) => transaction.put('summaries', { ...row, profile })))
  await transaction.removeEvents(profile, old.length)
}

async function putEngine(
  transaction: Transaction,
  profile: string,
  mastery: readonly MasteryRecord[],
  records: Partial<EngineRecords>,
): Promise<void> {
  await Promise.all([
    ...mastery.map((record) => transaction.put('mastery', { ...record, profile })),
    ...Object.entries(records).map(([name, value]) =>
      transaction.put('records', { name, value, profile } as Rows['records']),
    ),
  ])
}
