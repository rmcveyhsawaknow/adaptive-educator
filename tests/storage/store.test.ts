import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  migrations,
  openIndexedDatabase,
  openMemoryDatabase,
  type Migration,
} from '../../src/app/storage/database'
import { readProgressFile } from '../../src/app/storage/progress-file'
import { eventSchema, learnerSchema, preferencesSchema, profileSchema } from '../../src/app/storage/schema'
import { defaultPreferences, LearnerStore, openStore } from '../../src/app/storage/store'

const mastery = {
  skill: 'math.fractions.unit-fractions',
  ability: 0.4,
  uncertainty: 0.7,
  halfLife: 3,
  attempts: 5,
  lastSeen: 1000,
}
const plan = {
  created: 1000,
  items: [{ id: 'a', kind: 'baseline' as const, course: 'fractions', reason: 'Next in math', done: false }],
}
const events = [
  { time: 1, verb: 'answered', object: 'fractions.one-part.one-of-eight', value: 1 },
  { time: 2, verb: 'completed', object: 'fractions.one-part' },
]

/** A learner with something in every table. */
async function fill(store: LearnerStore, nickname = 'Comet') {
  const { id } = await store.createProfile({ nickname, avatar: 'fox', ageBand: '3-5', goals: ['catch-up'] })
  await store.setPreferences(id, { space: 'shared', narration: true })
  await store.saveMastery(id, [mastery])
  await store.savePlan(id, plan)
  await store.addEvents(id, events)
  return id
}

const contents = async (store: LearnerStore) => (await store.exportProgress()).learners

let name: string
let count = 0
beforeEach(() => {
  name = `test-${++count}`
})
afterEach(() => vi.restoreAllMocks())

describe.each([
  ['IndexedDB', () => openIndexedDatabase(name)],
  ['memory', async () => openMemoryDatabase()],
])('the learner store in %s', (_, open) => {
  let store: LearnerStore
  beforeEach(async () => {
    store = new LearnerStore(await open())
  })
  afterEach(() => store.close())

  it('returns what was saved', async () => {
    const id = await fill(store)
    expect(await store.activeProfile()).toMatchObject({ id, nickname: 'Comet', goals: ['catch-up'] })
    expect(await store.preferences(id)).toEqual({ ...defaultPreferences, space: 'shared', narration: true })
    expect(await store.mastery(id)).toEqual([mastery])
    expect(await store.plan(id)).toEqual(plan)
    expect(await store.events(id)).toEqual(events)
  })

  it('updates one skill without touching the others', async () => {
    const id = await fill(store)
    await store.saveMastery(id, [{ ...mastery, skill: 'math.shapes' }])
    await store.saveMastery(id, [{ ...mastery, ability: 1 }])
    expect((await store.mastery(id)).map(({ skill, ability }) => [skill, ability])).toEqual([
      ['math.fractions.unit-fractions', 1],
      ['math.shapes', 0.4],
    ])
  })

  it('keeps learners apart and erases one completely', async () => {
    const first = await fill(store, 'Comet')
    const second = await fill(store, 'Maple')
    const before = (await contents(store)).find((learner) => learner.profile.id === first)
    await store.deleteProfile(second)
    expect(await contents(store)).toEqual([before])
    expect(await store.activeProfile()).toBeUndefined()
    expect(await store.events(second)).toEqual([])
    await store.setActiveProfile(first)
    expect((await store.activeProfile())?.id).toBe(first)
  })

  it('refuses to save for a learner who does not exist', async () => {
    await expect(store.addEvents('nobody', events)).rejects.toThrow('no profile')
    await expect(store.setActiveProfile('nobody')).rejects.toThrow('no profile')
  })

  it('starts with defaults', async () => {
    const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: 'k-2' })
    expect(await store.preferences(id)).toEqual(defaultPreferences)
    expect(await store.plan(id)).toBeUndefined()
  })

  it('does not share objects with the caller', async () => {
    const id = await fill(store)
    ;(await store.plan(id))!.items[0].done = true
    expect((await store.plan(id))!.items[0].done).toBe(false)
  })

  it('restores the same state from a progress file in a clean browser', async () => {
    await fill(store, 'Comet')
    await fill(store, 'Maple')
    const text = JSON.stringify(await store.exportProgress())
    const clean = new LearnerStore(openMemoryDatabase())
    await clean.importProgress(await readProgressFile(text))
    expect(await contents(clean)).toEqual(await contents(store))
    expect(await clean.activeProfile()).toEqual((await clean.listProfiles())[0])
  })

  it('exports only the learner asked for', async () => {
    await fill(store, 'Comet')
    const id = await fill(store, 'Maple')
    expect((await store.exportProgress([id])).learners.map(({ profile }) => profile.nickname)).toEqual([
      'Maple',
    ])
  })

  it('keeps both learners when the file holds one who is already here', async () => {
    const id = await fill(store)
    const file = await store.exportProgress()
    await store.saveMastery(id, [{ ...mastery, ability: 2 }])
    const [copy] = await store.importProgress(file)
    expect(copy.id).not.toBe(id)
    expect((await store.mastery(id))[0].ability).toBe(2)
    expect((await store.mastery(copy.id))[0].ability).toBe(0.4)
    expect((await store.activeProfile())?.id).toBe(id)
  })

  it('replaces the learner when asked, leaving nothing behind', async () => {
    const id = await fill(store)
    const file = await store.exportProgress()
    await store.saveMastery(id, [{ ...mastery, skill: 'math.shapes' }])
    await store.addEvents(id, events)
    await store.importProgress(file, { replace: true })
    expect(await contents(store)).toEqual(file.learners)
  })
})

describe('IndexedDB', () => {
  it('survives a reload', async () => {
    const first = await openStore({ name })
    expect(first.persistent).toBe(true)
    await fill(first)
    const before = await contents(first)
    first.close()
    const second = await openStore({ name })
    expect(await contents(second)).toEqual(before)
    second.close()
  })

  it('survives a schema upgrade', async () => {
    const first = new LearnerStore(await openIndexedDatabase(name))
    await fill(first)
    const before = await contents(first)
    first.close()
    // A later version that adds a table and rewrites every plan.
    const next: Migration = async (database, transaction) => {
      database.createObjectStore('extra' as 'settings', { keyPath: 'name' })
      const plans = transaction.objectStore('plans')
      for (const row of await plans.getAll()) await plans.put({ ...row, created: row.created + 1 })
    }
    const second = new LearnerStore(await openIndexedDatabase(name, [...migrations, next]))
    expect(await contents(second)).toEqual([{ ...before[0], plan: { ...plan, created: 1001 } }])
    second.close()
  })

  it('steps aside when another tab upgrades', async () => {
    const onOutdated = vi.fn()
    await openStore({ name, onOutdated })
    const next = await openIndexedDatabase(name, [...migrations, () => {}])
    expect(onOutdated).toHaveBeenCalledOnce()
    next.close()
  })

  it('does not hide data saved by a newer version', async () => {
    ;(await openIndexedDatabase(name, [...migrations, () => {}])).close()
    await expect(openStore({ name })).rejects.toMatchObject({ name: 'VersionError' })
  })

  it('saves all of a change or none of it', async () => {
    const store = await openStore({ name })
    const id = await fill(store)
    const unsavable = { ...mastery, skill: undefined as unknown as string }
    await expect(store.saveMastery(id, [{ ...mastery, ability: 9 }, unsavable])).rejects.toThrow()
    expect(await store.mastery(id)).toEqual([mastery])
    store.close()
  })

  it('falls back to memory when storage is blocked', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    const store = await openStore({ name })
    expect(store.persistent).toBe(false)
    const id = await fill(store)
    expect(await store.events(id)).toEqual(events)
  })
})

describe('reading a progress file', () => {
  const file = async (edit: (data: any) => void = () => {}) => {
    const store = new LearnerStore(openMemoryDatabase())
    await fill(store)
    const data = await store.exportProgress()
    edit(data)
    return JSON.stringify(data)
  }

  it.each<[string, () => Promise<string>, string]>([
    ['text', async () => 'hello', 'not-a-progress-file'],
    ['other JSON', async () => '[1]', 'not-a-progress-file'],
    ['null', async () => 'null', 'not-a-progress-file'],
    ['a file from a newer app', () => file((data) => (data.version = 2)), 'newer-version'],
    ['an extra field', () => file((data) => (data.learners[0].profile.email = 'x')), 'damaged'],
    ['a link as avatar', () => file((data) => (data.learners[0].profile.avatar = 'https://x')), 'damaged'],
    ['a missing part', () => file((data) => delete data.learners[0].mastery), 'damaged'],
    ['the same learner twice', () => file((data) => data.learners.push(data.learners[0])), 'damaged'],
  ])('refuses %s', async (_, text, problem) => {
    await expect(readProgressFile(await text())).rejects.toMatchObject({ problem })
  })
})

// docs/privacy.md, P3. A new field here needs a check against that rule, and against privacy.html (P12).
it('has no personal data fields', () => {
  expect(Object.keys(profileSchema.shape)).toEqual([
    'id',
    'nickname',
    'avatar',
    'ageBand',
    'goals',
    'interests',
    'created',
  ])
  expect(Object.keys(preferencesSchema.shape)).toEqual([
    'space',
    'look',
    'narration',
    'flatView',
    'reducedMotion',
  ])
  expect(Object.keys(learnerSchema.shape)).toEqual(['profile', 'preferences', 'mastery', 'plan', 'events'])
  expect(Object.keys(eventSchema.shape)).toEqual(['time', 'verb', 'object', 'value'])
})
