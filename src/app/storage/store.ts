// Everything the app remembers about its learners. It never leaves the device (docs/privacy.md, P2).
import type { MasteryRecord, PlanRecord } from '../../engine/records.ts'
import {
  openIndexedDatabase,
  openMemoryDatabase,
  type Change,
  type Database,
  type OwnedTable,
} from './database.ts'
import type { Learner, LearningEvent, Preferences, Profile, ProgressFile } from './schema.ts'

export type NewProfile = Pick<Profile, 'nickname' | 'avatar' | 'ageBand'> &
  Partial<Pick<Profile, 'goals' | 'interests'>>

/** Private study is the calmer room, so it is used until the learner chooses (docs/design/flows.md). */
export const defaultPreferences: Preferences = {
  space: 'private',
  look: null,
  narration: null,
  flatView: false,
  reducedMotion: false,
}

const ownedTables: readonly OwnedTable[] = ['preferences', 'mastery', 'plans', 'events']

/** crypto.randomUUID is missing on plain http, such as a school server. */
function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function withoutOwner<T extends { profile: string }>(row: T): Omit<T, 'profile'> {
  const { profile: _, ...rest } = row
  return rest
}

export interface OpenOptions {
  name?: string
  /** Called when another tab has a newer version of the app and this one must reload. */
  onOutdated?: () => void
}

/** Opens the store. When the browser blocks storage it still works, but only until the page closes. */
export async function openStore({
  name = 'adaptive-educator',
  onOutdated,
}: OpenOptions = {}): Promise<LearnerStore> {
  try {
    return new LearnerStore(await openIndexedDatabase(name, undefined, onOutdated))
  } catch (error) {
    // Data saved by a newer version of the app is still there. Do not hide it behind an empty store.
    if (error instanceof DOMException && error.name === 'VersionError') throw error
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
    return (await this.#database.profiles()).sort((a, b) => a.created - b.created)
  }

  /** Creates a learner and makes it the active one. */
  async createProfile(input: NewProfile): Promise<Profile> {
    const profile: Profile = {
      id: createId(),
      nickname: input.nickname,
      avatar: input.avatar,
      ageBand: input.ageBand,
      goals: input.goals ?? [],
      interests: input.interests ?? [],
      created: Date.now(),
    }
    await this.#database.write([
      { put: 'profiles', row: profile },
      { put: 'settings', row: { name: 'active-profile', value: profile.id } },
    ])
    return profile
  }

  async updateProfile(id: string, changes: Partial<NewProfile>): Promise<Profile> {
    const profile = { ...(await this.#require(id)), ...changes }
    await this.#database.write([{ put: 'profiles', row: profile }])
    return profile
  }

  /** Erases a learner and everything stored about them. */
  async deleteProfile(id: string): Promise<void> {
    const active = await this.#database.get('settings', 'active-profile')
    await this.#database.write([
      ...ownedTables.map((table): Change => ({ clear: table, profile: id })),
      { remove: 'profiles', key: id },
      ...(active?.value === id ? [{ remove: 'settings', key: 'active-profile' } as const] : []),
    ])
  }

  async activeProfile(): Promise<Profile | undefined> {
    const active = await this.#database.get('settings', 'active-profile')
    return active && this.#database.get('profiles', active.value)
  }

  async setActiveProfile(id: string): Promise<void> {
    await this.#require(id)
    await this.#database.write([{ put: 'settings', row: { name: 'active-profile', value: id } }])
  }

  // --- What belongs to one learner ---

  async preferences(profile: string): Promise<Preferences> {
    const row = await this.#database.get('preferences', profile)
    return { ...defaultPreferences, ...(row && withoutOwner(row)) }
  }

  async setPreferences(profile: string, changes: Partial<Preferences>): Promise<Preferences> {
    await this.#require(profile)
    const preferences = { ...(await this.preferences(profile)), ...changes }
    await this.#database.write([{ put: 'preferences', row: { ...preferences, profile } }])
    return preferences
  }

  async mastery(profile: string): Promise<MasteryRecord[]> {
    return (await this.#database.owned('mastery', profile)).map(withoutOwner)
  }

  /** Saves these skills and leaves the others as they are. */
  async saveMastery(profile: string, records: readonly MasteryRecord[]): Promise<void> {
    await this.#require(profile)
    await this.#database.write(records.map((record) => ({ put: 'mastery', row: { ...record, profile } })))
  }

  async plan(profile: string): Promise<PlanRecord | undefined> {
    const row = await this.#database.get('plans', profile)
    return row && withoutOwner(row)
  }

  async savePlan(profile: string, plan: PlanRecord): Promise<void> {
    await this.#require(profile)
    await this.#database.write([{ put: 'plans', row: { ...plan, profile } }])
  }

  /** In the order they were added. */
  async events(profile: string): Promise<LearningEvent[]> {
    const rows = await this.#database.owned('events', profile)
    return rows.map(({ sequence: _, ...row }) => withoutOwner(row))
  }

  async addEvents(profile: string, events: readonly LearningEvent[]): Promise<void> {
    await this.#require(profile)
    await this.#database.write(events.map((event) => ({ put: 'events', row: { ...event, profile } })))
  }

  // --- Progress files ---

  /** Everything about these learners, or about all of them, ready to save as one JSON file. */
  async exportProgress(ids?: readonly string[]): Promise<ProgressFile> {
    const profiles = ids ? await Promise.all(ids.map((id) => this.#require(id))) : await this.listProfiles()
    const learners = await Promise.all(
      profiles.map(async (profile): Promise<Learner> => ({
        profile,
        preferences: await this.preferences(profile.id),
        mastery: await this.mastery(profile.id),
        plan: (await this.plan(profile.id)) ?? null,
        events: await this.events(profile.id),
      })),
    )
    return { app: 'adaptive-educator', version: 1, exported: Date.now(), learners }
  }

  /**
   * Saves the learners from a file read with readProgressFile. A learner who is already on this device is
   * kept, and the one from the file is added beside them, unless `replace` is set.
   */
  async importProgress(file: ProgressFile, { replace = false } = {}): Promise<Profile[]> {
    const present = new Set((await this.listProfiles()).map((profile) => profile.id))
    const changes: Change[] = []
    const imported = file.learners.map((learner) => {
      const exists = present.has(learner.profile.id)
      const profile = exists && !replace ? { ...learner.profile, id: createId() } : learner.profile
      const owner = { profile: profile.id }
      if (exists && replace)
        changes.push(...ownedTables.map((table): Change => ({ clear: table, profile: profile.id })))
      changes.push(
        { put: 'profiles', row: profile },
        { put: 'preferences', row: { ...learner.preferences, ...owner } },
        ...learner.mastery.map((row): Change => ({ put: 'mastery', row: { ...row, ...owner } })),
        ...learner.events.map((row): Change => ({ put: 'events', row: { ...row, ...owner } })),
      )
      if (learner.plan) changes.push({ put: 'plans', row: { ...learner.plan, ...owner } })
      return profile
    })
    if (!(await this.activeProfile()))
      changes.push({ put: 'settings', row: { name: 'active-profile', value: imported[0].id } })
    await this.#database.write(changes)
    return imported
  }

  async #require(id: string): Promise<Profile> {
    const profile = await this.#database.get('profiles', id)
    if (!profile) throw new Error(`There is no profile ${id}`)
    return profile
  }
}
