import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  migrations,
  openIndexedDatabase,
  openMemoryDatabase,
  type Migration,
} from '../../src/app/storage/database'
import type { LearningEvent } from '../../src/engine/events'
import type { PlanRecord } from '../../src/engine/records'
import { readProgressFile } from '../../src/app/storage/progress-file'
import {
  learnerSchema,
  preferencesSchema,
  profileSchema,
  type Bookmark,
} from '../../src/app/storage/schema'
import { defaultPreferences, EVENTS_KEPT, LearnerStore, openStore } from '../../src/app/storage/store'

const mastery = {
  skill: 'math.fractions.unit-fractions',
  ability: 0.4,
  uncertainty: 0.7,
  halfLife: 3,
  attempts: 5,
  lastSeen: 1000,
  startAbility: 0,
  startUncertainty: 1.6,
  updated: 1000,
  successDays: 1,
  lastSuccess: 1000,
  information: 0.9,
  weighted: 0.3,
}
const plan: PlanRecord = {
  created: 1000,
  day: 0,
  minutes: 25,
  credit: { baseline: 0.3, stretch: -0.3, exploration: 0 },
  skipped: [],
  items: [
    {
      id: '0.fractions.one-part',
      day: 0,
      kind: 'baseline',
      type: 'lesson',
      course: 'fractions',
      activity: 'one-part',
      subject: 'math',
      skill: 'math.fractions.unit-fractions',
      minutes: 10,
      reason: 'Next in math',
      done: false,
    },
  ],
}
const place = { course: 'fractions', type: 'lesson', activity: 'one-part' } as const
const bookmark: Bookmark = {
  ...place,
  time: 1000,
  state: {
    kind: 'lesson',
    step: 'quick-check',
    checks: {
      'quick-check': {
        response: { type: 'choice', picked: 'b' },
        misses: 1,
        hints: 0,
        seconds: 4,
        settled: false,
      },
    },
  },
}
const events: LearningEvent[] = [
  {
    time: 1,
    verb: 'answered',
    ...place,
    object: 'one-of-eight',
    skills: ['math.fractions.unit-fractions'],
    score: 1,
    seconds: 12.5,
    hints: 0,
    attempt: 1,
    difficulty: 2.5,
    guess: 0.25,
    readAloud: false,
    modality: 'read',
  },
  { time: 2, verb: 'completed', ...place, seconds: 300 },
]

/** A learner with something in every table. */
async function fill(store: LearnerStore, nickname = 'Comet') {
  const { id } = await store.createProfile({ nickname, avatar: 'fox', ageBand: '3-5', goals: ['catch-up'] })
  await store.setPreferences(id, { space: 'shared', narration: true })
  await store.saveEngine(id, { mastery: [mastery] })
  await store.saveEngine(id, { records: { plan } })
  await store.addEvents(id, events)
  await store.setBookmark(id, bookmark)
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
    expect(await store.records(id)).toEqual({ plan })
    expect(await store.events(id)).toEqual(events)
  })

  it('moves a bookmark, and does not bring back one that was removed', async () => {
    const id = await fill(store)
    const later = { ...bookmark, time: 2000 }
    await store.setBookmark(id, later, { onlyIfOpen: true })
    expect(await store.bookmarks(id)).toEqual([later])
    await store.removeBookmark(id, place)
    await store.setBookmark(id, later, { onlyIfOpen: true })
    expect(await store.bookmarks(id)).toEqual([])
    await store.setBookmark(id, later)
    expect(await store.bookmarks(id)).toEqual([later])
  })

  it('updates one skill without touching the others', async () => {
    const id = await fill(store)
    await store.saveEngine(id, { mastery: [{ ...mastery, skill: 'math.shapes' }] })
    await store.saveEngine(id, { mastery: [{ ...mastery, ability: 1 }] })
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
    expect(await store.records(id)).toEqual({})
  })

  it('keeps every change made at the same time', async () => {
    const id = await fill(store)
    await Promise.all([
      store.setPreferences(id, { flatView: true }),
      store.setPreferences(id, { look: 'adult' }),
      store.updateProfile(id, { nickname: 'Maple' }),
      store.updateProfile(id, { avatar: 'owl' }),
    ])
    expect(await store.preferences(id)).toMatchObject({ flatView: true, look: 'adult', space: 'shared' })
    expect(await store.activeProfile()).toMatchObject({ nickname: 'Maple', avatar: 'owl' })
  })

  it('refuses data that a progress file could not hold, and saves none of it', async () => {
    const id = await fill(store)
    const before = await contents(store)
    const attempts = [
      () => store.updateProfile(id, { nickname: 'x'.repeat(25) }),
      () => store.addEvents(id, [events[0], { ...events[0], time: 1.5 }]),
      () =>
        store.addEvents(id, [
          { time: 1, verb: 'chose', among: 'course', object: 'My name is Bob', offered: [] },
        ]),
      () => store.addEvents(id, [{ ...events[0], email: 'x' } as never]),
      () =>
        store.saveEngine(id, {
          mastery: [
            { ...mastery, ability: 9 },
            { ...mastery, uncertainty: Infinity },
          ],
        }),
    ]
    for (const attempt of attempts) await expect(attempt()).rejects.toThrow()
    await store.updateProfile(id, { nickname: undefined })
    expect(await contents(store)).toEqual(before)
  })

  it('saves all of an import or none of it', async () => {
    await fill(store)
    const file = await store.exportProgress()
    const before = await contents(store)
    const learner = structuredClone(file.learners[0])
    // Functions cannot be stored, so the last write fails.
    learner.events.push((() => {}) as never, { ...events[0], time: (() => {}) as never })
    await expect(
      store.importProgress({ ...file, learners: [learner] }, { replace: true }),
    ).rejects.toThrow()
    expect(await contents(store)).toEqual(before)
  })

  it('gives a nickname that is taken a number, inside the limit and without cutting an emoji', async () => {
    const long = `${'a'.repeat(21)}\u{1F98A}x` // 24 units, with the fox across the cut
    await fill(store, long)
    const { learners, ...file } = await store.exportProgress()
    const other = { ...learners[0], profile: { ...learners[0].profile, id: 'someone-else' } }
    const [added] = await store.importProgress({ ...file, learners: [other] })
    expect(added).toMatchObject({ id: 'someone-else', nickname: `${'a'.repeat(21)} 2` })
  })

  it('changes the estimates from what they are, together with answers saved at the same moment', async () => {
    const id = await fill(store)
    await Promise.all([
      store.changeEngine(id, ({ mastery }) => ({
        mastery: mastery.map((row) => ({ ...row, weighted: 0 })),
      })),
      store.saveEngine(id, { mastery: [{ ...mastery, skill: 'math.shapes' }] }),
    ])
    expect(await store.mastery(id)).toEqual([
      { ...mastery, weighted: 0 },
      { ...mastery, skill: 'math.shapes' },
    ])
  })

  it('forgets the estimates and keeps the rest on a reset', async () => {
    const id = await fill(store)
    await store.resetEngine(id)
    expect(await contents(store)).toMatchObject([
      { profile: { id }, mastery: [], records: {}, events, summaries: [] },
    ])
  })

  it('does not share objects with the caller', async () => {
    const id = await fill(store)
    ;(await store.records(id)).plan!.items[0].done = true
    expect((await store.records(id)).plan!.items[0].done).toBe(false)
  })

  it('restores the same state from a progress file in a clean browser', async () => {
    await fill(store, 'Comet')
    await fill(store, 'Maple')
    const text = JSON.stringify(await store.exportProgress())
    const clean = new LearnerStore(openMemoryDatabase())
    await clean.importProgress(readProgressFile(text))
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
    await store.saveEngine(id, { mastery: [{ ...mastery, ability: 2 }] })
    const [copy] = await store.importProgress(file)
    expect(copy.id).not.toBe(id)
    expect(copy.nickname).toBe('Comet 2')
    expect((await store.importProgress(file))[0].nickname).toBe('Comet 3')
    expect((await store.mastery(id))[0].ability).toBe(2)
    expect((await store.mastery(copy.id))[0].ability).toBe(0.4)
    expect((await store.activeProfile())?.id).toBe(id)
  })

  it('replaces the learner when asked, leaving nothing behind', async () => {
    const id = await fill(store)
    const file = await store.exportProgress()
    await store.saveEngine(id, { mastery: [{ ...mastery, skill: 'math.shapes' }] })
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
      const records = transaction.objectStore('records')
      for (const row of await records.getAll())
        if (row.name === 'plan')
          await records.put({ ...row, value: { ...row.value, created: row.value.created + 1 } })
    }
    const second = new LearnerStore(await openIndexedDatabase(name, [...migrations, next]))
    expect(await contents(second)).toEqual([
      { ...before[0], records: { plan: { ...plan, created: 1001 } } },
    ])
    second.close()
  })

  it('steps aside when another tab upgrades', async () => {
    const onClosed = vi.fn()
    await openStore({ name, onClosed })
    const next = await openIndexedDatabase(name, [...migrations, () => {}])
    expect(onClosed).toHaveBeenCalledOnce()
    next.close()
  })

  it('does not hide data saved by a newer version', async () => {
    ;(await openIndexedDatabase(name, [...migrations, () => {}])).close()
    await expect(openStore({ name })).rejects.toMatchObject({ name: 'VersionError' })
  })

  it('undoes an upgrade that fails, so the data is not lost', async () => {
    const first = await openStore({ name })
    await fill(first)
    const before = await contents(first)
    first.close()
    const broken: Migration = async (_, transaction) => {
      await transaction.objectStore('mastery').clear()
      throw new Error('mistake in a step')
    }
    await expect(openIndexedDatabase(name, [...migrations, broken])).rejects.toThrow('mistake in a step')
    const second = await openStore({ name })
    expect(await contents(second)).toEqual(before)
    second.close()
  })

  it('reports a failure instead of showing an empty store', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('Disk error', 'UnknownError')
    })
    await expect(openStore({ name })).rejects.toThrow('Disk error')
  })

  it('does not bring back a learner deleted from another tab', async () => {
    const [one, two] = [await openStore({ name }), await openStore({ name })]
    const id = await fill(one)
    await Promise.allSettled([
      one.deleteProfile(id),
      two.updateProfile(id, { nickname: 'Maple' }),
      two.addEvents(id, events),
      two.setPreferences(id, { narration: false }),
    ])
    expect(await contents(two)).toEqual([])
    expect(await two.events(id)).toEqual([])
    one.close()
    two.close()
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
  it('takes in a very long history', async () => {
    const store = new LearnerStore(openMemoryDatabase())
    await fill(store)
    const file = await store.exportProgress()
    file.learners[0].events = Array.from({ length: 200_000 }, (_, time) => ({ ...events[0], time }))
    const [copy] = await store.importProgress(file)
    expect(await store.events(copy.id)).toHaveLength(EVENTS_KEPT)
    const total = (await store.eventSummaries(copy.id)).reduce((sum, row) => sum + row.count, 0)
    expect(total).toBe(200_000 - EVENTS_KEPT)
  })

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
    const contents = await text()
    expect(() => readProgressFile(contents)).toThrow(expect.objectContaining({ problem }))
  })
})

it('reads preferences from before the rooms had sound', () => {
  const { sound, captions, ...older } = defaultPreferences
  expect(preferencesSchema.parse(older)).toEqual({
    ...older,
    sound: 'off',
    captions: true,
    fieldsAs: 'map',
    ageGroup: null,
  })
  expect([sound, captions]).toEqual(['off', true])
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
    'sound',
    'captions',
    'background',
    'fieldsAs',
    'ageGroup',
    'reducedMotion',
    'theme',
    'contrast',
    'room',
  ])
  expect(Object.keys(learnerSchema.shape)).toEqual([
    'profile',
    'preferences',
    'mastery',
    'records',
    'events',
    'summaries',
    'bookmarks',
  ])
})
