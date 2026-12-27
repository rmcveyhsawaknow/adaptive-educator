import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { loadCoach } from '../../src/app/engine'
import type { AppContext } from '../../src/app/screen'
import { dayOf } from '../../src/engine/mastery'
import type { EngineRecords, MasteryRecord } from '../../src/engine/records'

const SKILL = 'math.fractions.unit-fractions'
const NOW = new Date(2026, 5, 1, 12).getTime()
const place = { course: 'c', activity: 'a' }

function context(
  records: Partial<EngineRecords> = {},
  mastery: Partial<MasteryRecord>[] = [],
  learner = true,
) {
  return {
    content: {
      index: async () => ({ skills: ['math'] }),
      skills: async () => JSON.parse(readFileSync('content/skills/math.json', 'utf8')),
    },
    store: { mastery: async () => mastery, records: async () => records },
    learner: learner ? { profile: { id: 'me' } } : undefined,
  } as unknown as AppContext
}
const plan = (kind: string, day: number) =>
  ({ day, items: [{ kind, course: 'c', activity: 'a' }] }) as unknown as EngineRecords['plan']
const wanted = async (app: AppContext) => (await loadCoach(app, place)).difficultyFor([SKILL], 0.5)

beforeEach(() => void vi.useFakeTimers({ now: NOW }))
afterEach(() => void vi.useRealTimers())

it('starts from what is saved about the learner', async () => {
  const base = await wanted(context({}, [], false))
  expect(await wanted(context())).toBe(base)
  expect(await wanted(context({}, [{ skill: SKILL, ability: -0.8 }]))).toBeGreaterThan(base)
  const good = { sum: 10, weight: 25, events: 25, updated: 1 }
  const behavior = { modality: { listen: good, read: { ...good, sum: -10 } } }
  expect((await loadCoach(context({ behavior }), place)).form).toBe('listen')
})

it('aims higher in stretch work, when it is in the plan of today', async () => {
  const today = dayOf(NOW)
  const base = await wanted(context({ plan: plan('baseline', today) }))
  expect(await wanted(context({ plan: plan('stretch', today) }))).toBeGreaterThan(base)
  expect(await wanted(context({ plan: plan('stretch', today - 1) }))).toBe(base)
})

it('takes over the misses of an earlier sitting', async () => {
  const run = { misses: 2, streak: 0 }
  expect((await loadCoach(context(), { ...place, run })).run).toEqual(run)
})
