import { describe, expect, it } from 'vitest'
import { engineRecordsSchema, masterySchema } from '../../src/app/storage/schema'
import { BEHAVIOR, describeBehavior } from '../../src/engine/behavior'
import type { LearningEvent } from '../../src/engine/events'
import { createLearn, replan, resetStrengths } from '../../src/engine/learn'
import { Planner } from '../../src/engine/plan'
import type { BehaviorRecord, EngineState } from '../../src/engine/records'
import { DIMENSIONS, SkillGraph, type SkillNode } from '../../src/engine/skill-graph'
import { rankStrengths } from '../../src/engine/strengths'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { Rng } from './sim/rng'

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

  it('keeps placement answers as evidence, without counting them as practice', () => {
    const [record] = learn(start, [answer({ type: 'placement' }), left]).mastery!
    expect(record).toMatchObject({ skill: 's.quantitative.a', attempts: 0, ability: 0, information: 0.25 })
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

  it('match the regression worked by hand, at any grade', () => {
    // One skill of one dimension: y = G + A, with the priors of the specification.
    for (const grade of [2, 5, 9]) {
      const { mastery } = after(times(5))
      const { information, weighted } = mastery.find((r) => r.skill === 's.quantitative.a')!
      const above = weighted / information - GRADE_LEVEL[grade]!
      const gain = 0.64 / (1.44 + 0.64 + 1 / information + 0.25)
      const top = rankStrengths(graph, mastery, grade).find((s) => s.dimension === 'quantitative')!
      expect(top.score).toBeCloseTo((7 / 8) * gain * above)
      const variance = 0.64 * (1 - gain)
      expect(top.uncertainty ** 2).toBeCloseTo((49 * variance + 7 * 0.64) / 64)
    }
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

describe('strength history at other grades and over years', () => {
  it('uses the grade of the learner', () => {
    const state = after(times(6), { mastery: [], records: { start: { grade: 9 } } })
    const top = rankStrengths(graph, state.mastery, 9)[0]!
    expect(state.records.strengthHistory![0]!.scores[top.dimension]).toBeCloseTo(top.score, 3)
  })

  it('keeps five years', () => {
    const { strengthHistory } = after(
      Array.from({ length: 270 }, (_, i) => answer({ time: noon(7 * i) })),
    ).records
    expect(strengthHistory).toHaveLength(260)
    expect(strengthHistory!.at(-1)!.week - strengthHistory![0]!.week).toBe(259)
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

  it('rarely names a form when all work equally well', () => {
    const rng = new Rng(1)
    let named = 0
    for (let learner = 0; learner < 3000; learner++) {
      const record: BehaviorRecord = { modality: {} }
      for (const form of ['read', 'watch'] as const) {
        const right = Array.from({ length: 30 }, () => (rng.chance(0.5) ? 0.5 : -0.5))
        record.modality![form] = {
          sum: right.reduce((a, b) => a + b, 0),
          weight: 30,
          events: 30,
          updated: 1,
        }
      }
      if (describeBehavior(record).modality) named++
    }
    expect(named / 3000).toBeLessThan(0.12)
  })

  it('compares hands-on work with book work, on the same day', () => {
    const mean = (value: number, weight: number, day: number) => ({
      sum: value * weight,
      weight,
      events: 100,
      updated: noon(day),
    })
    const lead = (interact: number) =>
      describeBehavior({
        modality: {
          interact: mean(0.3, 100, interact),
          'hands-on': mean(-0.2, 30, 365),
          read: mean(0.1, 50, 365),
        },
      })
    expect(lead(0).handsOnLead).toBeCloseTo(-0.3, 1)
    expect(lead(0).modality).not.toBe('interact')
    expect(lead(365).handsOnLead).toBeCloseTo((30 - 6) / 130 - 0.1)
  })

  it('leaves out answers that are not a fair measure of the form', () => {
    const form = (events: LearningEvent[]) => after(events).records.behavior?.modality
    const third = times(3, { attempt: 3, score: 0 })
    expect(after(third).records.behavior).toBeUndefined()
    expect(form(times(3, { hints: 1 }))).toBeUndefined()
    // Text a weak reader may not have been able to read.
    const weak = after(times(8, { skills: ['s.verbal.a'], score: 0 }))
    const blocked = times(5, { skills: ['s.mechanical.a'], score: 0, readAloud: false, modality: 'watch' })
    expect(after(blocked, weak).records.behavior!.modality!.watch).toBeUndefined()
    const unknown = after([answer({ notLearned: true, score: 1 })]).records.behavior!
    expect(unknown.modality!.read!.sum).toBeLessThan(0)
    expect(unknown.pace).toBeUndefined()
  })

  it('says nothing again after a long break', () => {
    const habits = times(200)
    expect(behavior([...habits, answer({ hints: 4, time: noon(300) })]).hintUse).toBeUndefined()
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

it('makes the plan new after a decision only when today already has one', () => {
  const planner = new Planner(graph, { subjects: [], courses: [] })
  const plan = planner.plan({ mastery: [], records: {} }, noon(0))
  expect(replan(planner, { mastery: [], records: {} }, noon(0))).toBeUndefined()
  expect(replan(planner, { mastery: [], records: { plan } }, noon(1))).toBeUndefined()
  expect(replan(planner, { mastery: [], records: { plan } }, noon(0))!.plan!.day).toBe(plan.day)
  // Without the evidence for strengths, Today makes its plan again.
  expect(resetStrengths({ mastery: [], records: { plan } }).records!.plan!.day).toBe(plan.day - 1)
})
