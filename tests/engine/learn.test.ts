import { describe, expect, it } from 'vitest'
import { engineRecordsSchema, masterySchema } from '../../src/app/storage/schema'
import { BEHAVIOR, describeBehavior } from '../../src/engine/behavior'
import type { LearningEvent } from '../../src/engine/events'
import { createLearn, resetStrengths } from '../../src/engine/learn'
import type { EngineState } from '../../src/engine/records'
import { DIMENSIONS, SkillGraph, type SkillNode } from '../../src/engine/skill-graph'
import { rankStrengths } from '../../src/engine/strengths'

type Answer = Extract<LearningEvent, { verb: 'answered' }>

const noon = (day: number) => new Date(2026, 0, 5 + day, 12).getTime()

/** Three skills for each dimension, plus one that mixes two. */
const node = (id: string, aptitudes: SkillNode['aptitudes']): SkillNode => ({
  id,
  name: id,
  grade: 5,
  prerequisites: [],
  standards: [{ framework: 'test', code: id }],
  aptitudes,
  baseline: true,
})
const graph = new SkillGraph([
  ...DIMENSIONS.flatMap((d) => ['a', 'b', 'c'].map((k) => node(`s.${d}.${k}`, { [d]: 1 }))),
  node('s.mixed.a', { mechanical: 0.5, spatial: 0.5 }),
])
const start: EngineState = { mastery: [], records: { start: { grade: 5 } } }
const learn = createLearn(graph)

const answer = (over: Partial<Answer> = {}): Answer => ({
  time: noon(0),
  verb: 'answered',
  type: 'lesson',
  activity: 'a',
  object: 'i',
  skills: ['s.quantitative.a'],
  difficulty: 0,
  guess: 0,
  score: 1,
  hints: 0,
  attempt: 1,
  seconds: 20,
  readAloud: true,
  modality: 'read',
  ...over,
})
const times = (count: number, over: Partial<Answer> = {}) =>
  Array.from({ length: count }, () => answer(over))

/** What is saved after these events, one save each. */
function after(events: readonly LearningEvent[], from = start): EngineState {
  let state = from
  for (const event of events) {
    const { mastery = [], records } = learn(state, [event])
    const rows = new Map(state.mastery.map((row) => [row.skill, row]))
    for (const row of mastery) rows.set(row.skill, row)
    state = { mastery: [...rows.values()], records: { ...state.records, ...records } }
  }
  return state
}
const rank = (state: EngineState) => rankStrengths(graph, state.mastery, 5)
const all = (score: (dimension: string) => number, count = 4) =>
  DIMENSIONS.flatMap((d) =>
    ['a', 'b', 'c'].flatMap((k) => times(count, { skills: [`s.${d}.${k}`], score: score(d) })),
  )

describe('learning from events', () => {
  const left: LearningEvent = { time: noon(0), verb: 'left', type: 'lesson', activity: 'a', seconds: 3 }

  it('returns only what changed and leaves the saved state alone', () => {
    const first = learn(start, [answer({ skills: ['s.mechanical.a'] })]).mastery!
    const saved = structuredClone(first)
    const next = learn({ ...start, mastery: first }, [left, answer({ skills: ['s.verbal.a'] })]).mastery!
    expect(first).toEqual(saved)
    expect(next.map((r) => r.skill)).toEqual(['s.verbal.a'])
  })

  it('gives the same result in one batch or many', () => {
    const events = [answer(), answer({ score: 0, time: noon(1) }), answer({ time: noon(3) })]
    let state = start
    for (const event of events) {
      const rows = new Map(state.mastery.map((r) => [r.skill, r]))
      for (const row of learn(state, [event]).mastery!) rows.set(row.skill, row)
      state = { ...state, mastery: [...rows.values()] }
    }
    const byId = (a: { skill: string }, b: { skill: string }) => a.skill.localeCompare(b.skill)
    expect([...state.mastery].sort(byId)).toEqual([...learn(start, events).mastery!].sort(byId))
  })

  it('leaves placement items to the placement engine', () => {
    expect(learn(start, [answer({ type: 'placement' }), left]).mastery).toEqual([])
  })
})

describe('ranked strengths', () => {
  it('are all unknown before there is evidence', () => {
    for (const strength of rank(start)) {
      expect(strength).toMatchObject({ status: 'unsure', skills: [] })
      expect(strength.score).toBeCloseTo(0)
      expect(strength.confidence).toBeCloseTo(0.5)
      expect(strength.uncertainty).toBeCloseTo(0.8 * Math.sqrt(7 / 8))
    }
  })

  it('put the true strength first and name the skills behind it', () => {
    const [first, ...rest] = rank(after(all((d) => (d === 'spatial' ? 1 : 0))))
    expect(first).toMatchObject({ dimension: 'spatial', status: 'strength' })
    expect([...first!.skills].sort()).toEqual(['s.spatial.a', 's.spatial.b', 's.spatial.c'])
    expect(rest.every((s) => s.status !== 'strength')).toBe(true)
  })

  it('compare the learner with their own average, not with others', () => {
    expect(rank(after(all(() => 1))).some((s) => s.status === 'strength')).toBe(false)
    expect(rank(after(all(() => 0))).some((s) => s.status === 'growing')).toBe(false)
  })

  it('stay unsure about a dimension without evidence, however good the others are', () => {
    const strengths = rank(
      after(all((d) => (d === 'verbal' ? 1 : 0)).filter((e) => !e.skills[0]!.includes('social'))),
    )
    const of = (d: string) => strengths.find((s) => s.dimension === d)!
    expect(of('social').status).toBe('unsure')
    expect(of('social').uncertainty).toBeGreaterThan(1.3 * of('verbal').uncertainty)
  })

  it('split a mixed skill by what the other skills say', () => {
    const mixed = times(8, { skills: ['s.mixed.a'], difficulty: 1 })
    const spatial = ['a', 'b', 'c'].flatMap((k) => times(8, { skills: [`s.spatial.${k}`], score: 0 }))
    const strengths = rank(after([...mixed, ...spatial]))
    const score = (d: string) => strengths.find((s) => s.dimension === d)!.score
    expect(score('mechanical')).toBeGreaterThan(score('verbal'))
    expect(score('spatial')).toBeLessThan(score('verbal'))
  })
})

describe('strength history', () => {
  it('keeps one entry a week and replaces the current one', () => {
    const { strengthHistory } = after([0, 1, 2, 7, 8].map((day) => answer({ time: noon(day) }))).records
    expect(strengthHistory).toHaveLength(2)
    expect(strengthHistory![1]!.week).toBe(strengthHistory![0]!.week + 1)
    expect(strengthHistory![1]!.scores.quantitative).toBeGreaterThan(
      strengthHistory![0]!.scores.quantitative,
    )
  })
})

describe('behavior', () => {
  const behavior = (events: readonly LearningEvent[]) =>
    describeBehavior(after(events).records.behavior ?? {})
  const enough = BEHAVIOR.minEvents
  const place = { type: 'lesson', activity: 'a', seconds: 60 } as const
  const ending = (verb: 'completed' | 'left'): LearningEvent => ({ time: noon(0), verb, ...place })

  it('says nothing before there are enough events', () => {
    expect(behavior(times(enough - 1))).toEqual({})
    expect(behavior(times(enough))).toMatchObject({ hintUse: 0 })
  })

  it('measures persistence from second tries and finished activities', () => {
    const miss = answer({ score: 0 })
    const again = answer({ attempt: 2 })
    const half = Array.from({ length: enough }, (_, i) => (i % 2 ? [miss] : [miss, again])).flat()
    expect(behavior(half).persistence).toBeCloseTo(0.5)
    expect(
      behavior([...Array(15).fill(ending('completed')), ...Array(5).fill(ending('left'))]).persistence,
    ).toBeCloseTo(0.75)
    expect(behavior(times(enough, { score: 0, type: 'assessment' })).persistence).toBeUndefined()
  })

  it('takes pace from right answers and leaves out breaks', () => {
    const slow = times(5, { seconds: 5000 })
    const wrong = times(5, { score: 0, seconds: 1 })
    expect(behavior([...times(enough, { seconds: 30 }), ...slow, ...wrong]).pace).toBeCloseTo(30)
  })

  it('measures hints and what follows them', () => {
    const helped = Array.from({ length: enough }, (_, i) => answer({ hints: 2, score: i % 4 ? 1 : 0 }))
    expect(behavior(helped)).toMatchObject({ hintUse: 2, hintSuccess: 0.75 })
  })

  it('names a form of presentation only when it clearly works better', () => {
    // Different skills, so the estimate of one form does not follow the other.
    const form = (modality: Answer['modality'], skill: string, share: number) =>
      Array.from({ length: 30 }, (_, i) =>
        answer({ modality, skills: [skill], score: i % 10 < share * 10 ? 1 : 0 }),
      )
    const mixed = (doing: number) => [
      ...form('read', 's.verbal.a', 0.5),
      ...form('hands-on', 's.mechanical.a', doing),
    ]
    expect(behavior(mixed(0.5)).modality).toBeUndefined()
    const surprise = [
      ...form('read', 's.verbal.a', 0.5),
      ...Array.from({ length: 30 }, (_, i) =>
        answer({ modality: 'hands-on', skills: [`s.${DIMENSIONS[i % 8]}.${'abc'[i % 3]}`] }),
      ),
    ]
    expect(behavior(surprise).modality).toBe('hands-on')
    expect(behavior(surprise).handsOnLead).toBeGreaterThan(0)
  })

  it('lets old habits fade', () => {
    const old = times(40, { hints: 1 })
    const recent = times(40, { time: noon(90) })
    expect(behavior([...old, ...recent]).hintUse).toBeLessThan(0.15)
  })

  it('never changes a strength', () => {
    const scores = (seconds: number) =>
      rank(after(times(10, { seconds, modality: seconds > 50 ? 'read' : 'watch' })))
    expect(scores(10)).toEqual(scores(100))
  })
})

describe('what is saved', () => {
  it('fits the storage schema', () => {
    const state = after([...all(() => 1, 1), answer({ hints: 1 }), answer({ score: 0, time: noon(9) })])
    for (const row of state.mastery) expect(masterySchema.safeParse(row).error).toBeUndefined()
    expect(engineRecordsSchema.safeParse(state.records).error).toBeUndefined()
  })

  it('can forget strengths and behavior without forgetting what was learned', () => {
    const state = after(all((d) => (d === 'spatial' ? 1 : 0)))
    const reset = resetStrengths(state)
    expect(rank({ ...state, mastery: reset.mastery! }).every((s) => s.status === 'unsure')).toBe(true)
    expect(reset.mastery!.map((r) => r.ability)).toEqual(state.mastery.map((r) => r.ability))
    expect(engineRecordsSchema.safeParse(reset.records).error).toBeUndefined()
  })
})
