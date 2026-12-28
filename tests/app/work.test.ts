import { summarize } from '../../src/engine/events'
import { describe, expect, it } from 'vitest'
import { activitiesOf, percent, projectParts, resultsOf } from '../../src/app/screens/dashboard/work'
import { openMemoryDatabase } from '../../src/app/storage/database'
import { LearnerStore } from '../../src/app/storage/store'
import type { CourseCard } from '../../src/schema/content-index'

const lab = (id: string) =>
  ({ type: 'lab', id, title: id, minutes: 15, skills: [], passScore: 0.7 }) as const
const activities = activitiesOf([
  { id: 'shop', activities: [lab('sort'), lab('box')] } as unknown as CourseCard,
])
const PARTS = ['shop.sort', 'shop.box']

async function played(...scores: [activity: string, score: number][]) {
  const store = new LearnerStore(openMemoryDatabase())
  const { id } = await store.createProfile({ nickname: 'Comet', avatar: 'fox', ageBand: '6-8' })
  await store.addEvents(
    id,
    scores.map(([activity, score], time) => ({
      time,
      verb: 'completed',
      course: 'shop',
      type: 'lab',
      activity,
      seconds: 60,
      score,
    })),
  )
  return { store, id }
}

describe('results', () => {
  it('keep the best try', async () => {
    const { store, id } = await played(['sort', 0.4], ['sort', 0.8], ['sort', 0.5])
    expect(await resultsOf(store, id)).toEqual(new Map([['shop.sort', 0.8]]))
  })

  it('are the same once old events are weekly totals', async () => {
    const { store, id } = await played(['sort', 0.8], ['sort', 0.1])
    const filler = Array.from({ length: 6000 }, (_, i) => ({
      time: 1e6 + i,
      verb: 'started' as const,
      course: 'shop',
      type: 'lab' as const,
      activity: 'box',
    }))
    await store.addEvents(id, filler)
    await store.compactEvents(id)
    expect((await store.events(id)).some(({ verb }) => verb === 'completed')).toBe(false)
    expect((await resultsOf(store, id)).get('shop.sort')).toBe(0.8)
  })

  it('leave out a try that missed a floor, also as a weekly total', async () => {
    const { store, id } = await played(['sort', 0.75])
    const capstone = { course: 'shop', type: 'assessment', activity: 'capstone', seconds: 60 } as const
    await store.addEvents(id, [
      { ...capstone, time: 5, verb: 'completed', score: 0.9, floorMissed: true },
      { ...capstone, time: 6, verb: 'completed', score: 0.72 },
      { ...capstone, activity: 'other', time: 7, verb: 'completed', score: 0.9, floorMissed: true },
    ])
    const expected = new Map([
      ['shop.sort', 0.75],
      ['shop.capstone', 0.72],
    ])
    expect(await resultsOf(store, id)).toEqual(expected)
    const totals = summarize(await store.events(id), [])
    expect(totals.find(({ object }) => object === 'assessment.capstone')!.best).toBe(0.72)
    expect(totals.find(({ object }) => object === 'assessment.other')!.best).toBeUndefined()
  })

  it('never round up to a pass', () => {
    expect([0.699, 0.29].map((share) => percent(share, false))).toEqual(['69%', '29%'])
    expect([0.7, 0.876, 1].map((share) => percent(share))).toEqual(['70%', '88%', '100%'])
  })
})

describe('a project', () => {
  const passed = (results: [string, number][]) =>
    projectParts(PARTS, activities, new Map(results)).map(({ passed }) => passed)

  it('is done part by part, at the pass score of each lab', () => {
    expect(passed([])).toEqual([false, false])
    expect(passed([['shop.sort', 0.69]])).toEqual([false, false])
    expect(
      passed([
        ['shop.sort', 0.7],
        ['shop.box', 1],
      ]),
    ).toEqual([true, true])
  })
})
