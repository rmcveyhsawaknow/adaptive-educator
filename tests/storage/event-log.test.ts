import 'fake-indexeddb/auto'
import { afterEach, expect, it, describe, vi } from 'vitest'
import { openIndexedDatabase, openMemoryDatabase } from '../../src/app/storage/database'
import { EventLog, type NewEvent } from '../../src/app/storage/event-log'
import { eventSchema } from '../../src/app/storage/schema'
import { readProgressFile } from '../../src/app/storage/progress-file'
import { EVENTS_CEILING, EVENTS_KEPT, LearnerStore } from '../../src/app/storage/store'
import { summarize, weekOf, type LearningEvent } from '../../src/engine/events'
import type { Learn } from '../../src/engine/records'

const answered = (over: Partial<Extract<LearningEvent, { verb: 'answered' }>> = {}): NewEvent => ({
  verb: 'answered',
  course: 'fractions',
  type: 'lesson',
  activity: 'one-part',
  object: 'one-of-eight',
  skills: ['math.fractions.unit-fractions'],
  score: 0.75,
  seconds: 14.2,
  hints: 1,
  attempt: 1,
  difficulty: 2.5,
  guess: 0.25,
  readAloud: false,
  modality: 'read',
  ...over,
})
const DAY = 86_400_000

async function open() {
  const store = new LearnerStore(openMemoryDatabase())
  const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' })
  return { store, id, log: new EventLog(store) }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('recording', () => {
  it('saves events with the time, then tells subscribers in order', async () => {
    vi.useFakeTimers({ now: 5000, toFake: ['Date'] })
    const { store, id, log } = await open()
    const seen: string[] = []
    const stop = log.subscribe((profile, events) =>
      seen.push(...events.map((event) => `${profile === id} ${event.verb} ${event.time}`)),
    )
    await log.record(id, answered(), {
      verb: 'chose',
      among: 'pathway',
      object: 'welding',
      offered: ['welding', 'nursing'],
    })
    stop()
    await log.record(id, answered())
    expect(seen).toEqual(['true answered 5000', 'true chose 5000'])
    expect((await store.events(id)).map((event) => event.verb)).toEqual(['answered', 'chose', 'answered'])
  })

  it('tells no one when saving fails', async () => {
    const { store, id, log } = await open()
    const listener = vi.fn()
    log.subscribe(listener)
    await expect(log.record(id, answered({ score: 2 }))).rejects.toThrow()
    await expect(log.record('nobody', answered())).rejects.toThrow()
    expect(listener).not.toHaveBeenCalled()
    expect(await store.events(id)).toEqual([])
  })

  it('still tells the others when one subscriber fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { id, log } = await open()
    const listener = vi.fn()
    log.subscribe(() => {
      throw new Error('fault')
    })
    log.subscribe(listener)
    await log.record(id, answered())
    expect(listener).toHaveBeenCalledOnce()
    expect(error).toHaveBeenCalledOnce()
  })
})

describe('learning', () => {
  const estimate = {
    ability: 1,
    uncertainty: 1,
    halfLife: 7,
    lastSeen: 0,
    startAbility: 1,
    startUncertainty: 1,
    updated: 0,
    successDays: 0,
    lastSuccess: 0,
    information: 0,
    weighted: 0,
  }
  /** Counts answers per skill. */
  const learn: Learn = ({ mastery }, events) => {
    const attempts = new Map(mastery.map((row) => [row.skill, row.attempts]))
    for (const event of events)
      if (event.verb === 'answered')
        for (const skill of event.skills) attempts.set(skill, (attempts.get(skill) ?? 0) + 1)
    return { mastery: [...attempts].map(([skill, count]) => ({ ...estimate, skill, attempts: count })) }
  }

  it('counts every answer once when two tabs record at the same time', async () => {
    const tabs = [
      new LearnerStore(await openIndexedDatabase('tabs')),
      new LearnerStore(await openIndexedDatabase('tabs')),
    ]
    const { id } = await tabs[0].createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '3-5' })
    const logs = tabs.map((store) => new EventLog(store, async () => learn))
    await Promise.all(Array.from({ length: 20 }, (_, i) => logs[i % 2].record(id, answered())))
    expect(await tabs[0].mastery(id)).toMatchObject([{ attempts: 20 }])
    tabs.forEach((store) => store.close())
  })

  it('has saved the estimates before subscribers are told', async () => {
    const { store, id } = await open()
    const log = new EventLog(store, async () => learn)
    let seen: Promise<unknown> | undefined
    log.subscribe(() => (seen = store.mastery(id)))
    await log.record(id, answered())
    expect(await seen).toMatchObject([{ attempts: 1 }])
  })

  it('keeps the answer when the engine fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { store, id } = await open()
    const broken = [
      () => {
        throw new Error('fault')
      },
      () => ({ mastery: [{ ...estimate, skill: 'a.b', attempts: NaN }] }),
    ]
    for (const learn of broken) await new EventLog(store, async () => learn).record(id, answered())
    expect(await store.events(id)).toHaveLength(2)
    expect(await store.mastery(id)).toEqual([])
    expect(error).toHaveBeenCalledTimes(2)
  })
})

describe('before the engine has loaded', () => {
  const never = () => new Promise<Learn>(() => {})
  const counted: Learn = () => ({})

  it('has saved the events, and counts them once in the next tab', async () => {
    const { store, id } = await open()
    void new EventLog(store, never).record(id, answered(), answered())
    await vi.waitFor(async () => expect(await store.waitingFor()).toEqual([id]))
    expect(await store.events(id)).toHaveLength(2)
    expect((await store.exportProgress()).learners[0].events).toHaveLength(2)

    const learn = vi.fn(counted)
    const next = new EventLog(store, async () => learn)
    await Promise.all([next.recover(), next.recover()])
    await next.recover()
    expect(await store.events(id)).toHaveLength(2)
    expect(await store.waitingFor()).toEqual([])
    expect(learn).toHaveBeenCalledOnce()
    expect(learn.mock.calls[0][1]).toHaveLength(2)
  })

  it('leaves nothing of a learner who was erased', async () => {
    const { store, id } = await open()
    void new EventLog(store, never).record(id, answered())
    await vi.waitFor(async () => expect(await store.waitingFor()).toEqual([id]))
    await store.deleteProfile(id)
    expect(await store.waitingFor()).toEqual([])

    await store.holdEvents(id, [{ ...answered(), time: 1 } as LearningEvent])
    await new EventLog(store).recover()
    expect(await store.waitingFor()).toEqual([])
  })

  it('keeps the answer when the engine cannot load, and learns from it with the next one', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { store, id } = await open()
    const learn = vi.fn(counted)
    const load = vi.fn(async () => learn).mockRejectedValueOnce(new Error('offline'))
    const log = new EventLog(store, load)
    await log.record(id, answered())
    expect(await store.events(id)).toHaveLength(1)
    await log.record(id, answered())
    await log.record(id, answered())
    expect(await store.events(id)).toHaveLength(3)
    expect(await store.waitingFor()).toEqual([])
    expect(load).toHaveBeenCalledTimes(2)
    expect(learn.mock.calls.map(([, events]) => events.length)).toEqual([2, 1])
    expect(error).toHaveBeenCalledOnce()
  })
})

describe('weekly totals', () => {
  it('counts each skill and adds to earlier totals', () => {
    const event = { ...answered({ skills: ['a.b', 'a.c'] }), time: 10 * DAY } as LearningEvent
    const first = summarize([event, event], [])
    expect(first.map((row) => [row.skill, row.count, row.score, row.hints])).toEqual([
      ['a.b', 2, 1.5, 2],
      ['a.c', 2, 1.5, 2],
    ])
    const later = summarize([{ ...event, skills: ['a.c'] } as LearningEvent], first)
    expect(later).toEqual([{ ...first[1], count: 3, scored: 3, score: 2.25, seconds: 14.2 * 3, hints: 3 }])
  })

  it('remembers what was finished, chosen and set off', () => {
    const at = { time: 10 * DAY, course: 'c', type: 'lab', activity: 'bead' } as const
    const rows = summarize(
      [
        { ...at, verb: 'completed', seconds: 60, score: 0.9 },
        { ...at, verb: 'completed', type: 'lesson', activity: 'safety', seconds: 60 },
        { ...at, verb: 'endangered', object: 'no-helmet' },
        { ...at, verb: 'explored', model: 'engine', what: 'part', object: 'piston' },
        { time: 1, verb: 'tried', course: 'c', example: 'two-crews', industry: 'energy' },
        { time: 1, verb: 'chose', among: 'pathway', object: 'welding', offered: ['welding'] },
      ],
      [],
    )
    expect(rows.map((row) => [row.object, row.scored])).toEqual([
      ['lab.bead', 1],
      ['lesson.safety', 0],
      ['bead.no-helmet', 0],
      ['engine.part', 0],
      ['energy.two-crews', 0],
      ['pathway.welding', 0],
    ])
  })

  it('keeps the best score, so a bad day cannot take a pass away', () => {
    const lab = (score: number, time = 10 * DAY) =>
      ({ time, verb: 'completed', course: 'c', type: 'lab', activity: 'bead', seconds: 60, score }) as const
    const first = summarize([lab(0.9), lab(0.2)], [])
    expect(first).toMatchObject([{ best: 0.9, scored: 2 }])
    expect(summarize([lab(0.4)], first)).toMatchObject([{ best: 0.9, scored: 3 }])
  })

  it('starts weeks on Monday in the time zone of the device', () => {
    const monday = weekOf(new Date(2026, 5, 1, 0, 1).getTime())
    expect(weekOf(new Date(2026, 5, 7, 23, 59).getTime())).toBe(monday)
    expect(weekOf(new Date(2026, 5, 8, 0, 1).getTime())).toBe(monday + 1)
    expect(weekOf(new Date(2026, 4, 31, 23, 59).getTime())).toBe(monday - 1)
  })
})

describe('compaction', () => {
  const total = (rows: { count: number }[]) => rows.reduce((sum, row) => sum + row.count, 0)

  // It saves 109,500 events, which takes over 5 seconds on a busy CI machine.
  it(
    'stays within 5 MB after a year of heavy daily use and loses no counts',
    { timeout: 30_000 },
    async () => {
      const { store, id } = await open()
      const perDay = 300
      const start = new Date(2026, 0, 1, 9).getTime()
      for (let day = 0; day < 365; day++) {
        const events = Array.from({ length: perDay }, (_, i) => ({
          ...answered({
            skills: [0, 1, 2].map((n) => `subject-${i % 4}.topic-${day % 50}.skill-${(i + n) % 12}`),
            object: `item-${i}`,
          }),
          time: start + day * DAY + i * 20_000,
        }))
        if ((await store.addEvents(id, events as LearningEvent[])) > EVENTS_CEILING)
          await store.compactEvents(id)
      }
      const events = await store.events(id)
      expect(events.length).toBeGreaterThanOrEqual(EVENTS_KEPT)
      expect(events.length).toBeLessThanOrEqual(EVENTS_CEILING)
      // Every answer has three skills, and counts once for each.
      expect(total(await store.eventSummaries(id)) / 3 + events.length).toBe(365 * perDay)
      // The newest are the ones kept.
      expect(events.at(-1)!.time).toBe(start + 364 * DAY + (perDay - 1) * 20_000)
      expect(JSON.stringify(await store.exportProgress()).length).toBeLessThan(5_000_000)
    },
  )

  it('runs by itself after a save, in IndexedDB, and leaves other learners alone', async () => {
    const store = new LearnerStore(await openIndexedDatabase('compaction'))
    const input = { nickname: 'Comet', avatar: 'fox', ageBand: '3-5' } as const
    const [one, two] = [await store.createProfile(input), await store.createProfile(input)]
    const make = (count: number, time: number) =>
      Array.from({ length: count }, (_, i) => ({ ...answered(), time: time + i }) as LearningEvent)
    await store.addEvents(two.id, make(5, 0))
    await store.addEvents(one.id, make(EVENTS_CEILING, 0))
    const log = new EventLog(store)
    await log.record(one.id, answered({ object: 'last' }))
    await vi.waitFor(async () => expect(await store.events(one.id)).toHaveLength(EVENTS_KEPT))
    const folded = EVENTS_CEILING + 1 - EVENTS_KEPT
    const events = await store.events(one.id)
    expect(events[0].time).toBe(folded)
    expect(events.at(-1)).toMatchObject({ object: 'last' })
    expect(total(await store.eventSummaries(one.id))).toBe(folded)
    expect(await store.events(two.id)).toHaveLength(5)
    store.close()
  })

  it('can export totals from a device whose clock was reset', async () => {
    const { store, id } = await open()
    const early = Array.from({ length: EVENTS_CEILING + 1 }, () => ({ ...answered(), time: 0 }))
    await store.addEvents(id, early as LearningEvent[])
    await store.compactEvents(id)
    const file = await store.exportProgress()
    expect(readProgressFile(JSON.stringify(file))).toEqual(file)
  })
})

// docs/privacy.md, P3 and P4.
it('has no event field that could hold free text', () => {
  const sentence = 'My name is Bob'
  const base = { time: 1, ...answered() }
  const samples: Record<string, unknown>[] = [
    base,
    { ...base, verb: 'performed', guess: undefined },
    { time: 1, verb: 'started', course: 'c', type: 'lab', activity: 'a' },
    {
      time: 1,
      verb: 'completed',
      course: 'c',
      type: 'lab',
      activity: 'a',
      seconds: 1,
      score: 1,
      modality: 'read',
    },
    {
      time: 1,
      verb: 'skipped',
      course: 'c',
      type: 'lab',
      activity: 'a',
      object: 'h',
      skills: ['a'],
      seconds: 1,
    },
    {
      time: 1,
      verb: 'adapted',
      course: 'c',
      type: 'lesson',
      activity: 'a',
      change: 'hint',
      object: 'i',
      skills: ['a'],
    },
    { time: 1, verb: 'left', course: 'c', type: 'lab', activity: 'a', seconds: 1 },
    { time: 1, verb: 'endangered', course: 'c', type: 'lab', activity: 'a', object: 'h' },
    {
      time: 1,
      verb: 'explored',
      course: 'c',
      type: 'lesson',
      activity: 'a',
      model: 'm',
      what: 'part',
      object: 'p',
    },
    { time: 1, verb: 'tried', course: 'c', example: 'e', industry: 'i' },
    { time: 1, verb: 'chose', among: 'course', object: 'c', offered: ['c'] },
  ].map((sample) => JSON.parse(JSON.stringify(sample)))
  // One sample for every verb, so a new verb has to be added here.
  expect(new Set(samples.map((sample) => sample.verb)).size).toBe(eventSchema.def.options.length)
  for (const sample of samples) {
    expect(eventSchema.safeParse(sample).success, JSON.stringify(sample)).toBe(true)
    for (const [key, value] of Object.entries(sample)) {
      const changed = { ...sample, [key]: Array.isArray(value) ? [sentence] : sentence }
      expect(eventSchema.safeParse(changed).success, `${sample.verb}.${key}`).toBe(false)
    }
    expect(eventSchema.safeParse({ ...sample, note: 'x' }).success).toBe(false)
  }
})
