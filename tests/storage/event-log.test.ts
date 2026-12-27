import 'fake-indexeddb/auto'
import { afterEach, expect, it, describe, vi } from 'vitest'
import { openIndexedDatabase, openMemoryDatabase } from '../../src/app/storage/database'
import { EventLog, type NewEvent } from '../../src/app/storage/event-log'
import { eventSchema } from '../../src/app/storage/schema'
import { EVENTS_CEILING, EVENTS_KEPT, LearnerStore } from '../../src/app/storage/store'
import { dayOf, summarize, type LearningEvent } from '../../src/engine/events'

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
  difficulty: -1,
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
    await log.record(id, answered(), { verb: 'chose', among: 'pathway', object: 'welding' })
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

describe('daily totals', () => {
  it('counts each skill and adds to earlier totals', () => {
    const event = { ...answered({ skills: ['a.b', 'a.c'] }), time: 10 * DAY } as LearningEvent
    const first = summarize([event, event], [])
    expect(first.map((row) => [row.skill, row.count, row.score, row.hints])).toEqual([
      ['a.b', 2, 1.5, 2],
      ['a.c', 2, 1.5, 2],
    ])
    const later = summarize([{ ...event, skills: ['a.c'] } as LearningEvent], first)
    expect(later).toEqual([{ ...first[1], count: 3, score: 2.25, seconds: 14.2 * 3, hints: 3 }])
  })

  it('uses the day of the device', () => {
    const noon = new Date(2026, 5, 1, 12).getTime()
    expect(dayOf(new Date(2026, 5, 1, 0, 1).getTime())).toBe(dayOf(noon))
    expect(dayOf(new Date(2026, 5, 1, 23, 59).getTime())).toBe(dayOf(noon))
    expect(dayOf(new Date(2026, 5, 2, 0, 1).getTime())).toBe(dayOf(noon) + 1)
  })
})

describe('compaction', () => {
  it('stays within 5 MB after a year of heavy daily use and loses no counts', async () => {
    const { store, id } = await open()
    const perDay = 300
    const start = new Date(2026, 0, 1, 9).getTime()
    for (let day = 0; day < 365; day++) {
      const events = Array.from({ length: perDay }, (_, i) => ({
        ...answered({
          skills: [`subject-${i % 4}.topic-${day % 50}.skill-${i % 12}`],
          object: `item-${i}`,
        }),
        time: start + day * DAY + i * 20_000,
      }))
      await store.addEvents(id, events as LearningEvent[])
    }
    const events = await store.events(id)
    const summaries = await store.eventSummaries(id)
    expect(events.length).toBeGreaterThanOrEqual(EVENTS_KEPT)
    expect(events.length).toBeLessThanOrEqual(EVENTS_CEILING)
    expect(summaries.reduce((sum, row) => sum + row.count, events.length)).toBe(365 * perDay)
    // The newest are the ones kept.
    expect(events.at(-1)!.time).toBe(start + 364 * DAY + (perDay - 1) * 20_000)
    expect(JSON.stringify(await store.exportProgress()).length).toBeLessThan(5_000_000)
  })

  it('works in IndexedDB and leaves other learners alone', async () => {
    const store = new LearnerStore(await openIndexedDatabase('compaction'))
    const input = { nickname: 'Comet', avatar: 'fox', ageBand: '3-5' } as const
    const [one, two] = [await store.createProfile(input), await store.createProfile(input)]
    const make = (count: number, time: number) =>
      Array.from({ length: count }, (_, i) => ({ ...answered(), time: time + i }) as LearningEvent)
    await store.addEvents(two.id, make(5, 0))
    await store.addEvents(one.id, make(EVENTS_CEILING, 0))
    expect(await store.eventSummaries(one.id)).toEqual([])
    await store.addEvents(one.id, make(1, 50_000))
    const events = await store.events(one.id)
    expect(events).toHaveLength(EVENTS_KEPT)
    expect(events[0].time).toBe(EVENTS_CEILING + 1 - EVENTS_KEPT)
    expect(events.at(-1)!.time).toBe(50_000)
    expect(await store.eventSummaries(one.id)).toMatchObject([{ count: EVENTS_CEILING + 1 - EVENTS_KEPT }])
    expect(await store.events(two.id)).toHaveLength(5)
    store.close()
  })
})

// docs/privacy.md, P3 and P4.
it('has no event field that could hold free text', () => {
  const sentence = 'My name is Bob'
  const base = { time: 1, ...answered() }
  const samples: Record<string, unknown>[] = [
    base,
    { ...base, verb: 'performed', difficulty: undefined },
    { time: 1, verb: 'started', course: 'c', type: 'lab', activity: 'a' },
    { time: 1, verb: 'completed', course: 'c', type: 'lab', activity: 'a', seconds: 1 },
    { time: 1, verb: 'left', course: 'c', type: 'lab', activity: 'a', seconds: 1 },
    { time: 1, verb: 'endangered', course: 'c', type: 'lab', activity: 'a', object: 'h' },
    { time: 1, verb: 'chose', among: 'course', object: 'c' },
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
