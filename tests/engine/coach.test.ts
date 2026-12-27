import { describe, expect, it } from 'vitest'
import { Coach, COACH, type CoachItem, type CoachOptions } from '../../src/engine/coach'
import { summarize, type LearningEvent } from '../../src/engine/events'
import { weigh } from '../../src/engine/evidence'
import type { BehaviorRecord, EngineState } from '../../src/engine/records'
import { SkillGraph, type SkillNode } from '../../src/engine/skill-graph'

type Answer = Extract<LearningEvent, { verb: 'answered' }>
interface Item extends CoachItem {
  id: string
  guess: number
}

const node = (id: string, prerequisites: string[] = []): SkillNode => ({
  id,
  name: id,
  grade: 5,
  prerequisites,
  standards: [{ framework: 'test', code: id }],
  aptitudes: { quantitative: 1 },
  baseline: true,
})
const graph = new SkillGraph([
  node('m.a.before'),
  node('m.a.also'),
  node('m.a.skill', ['m.a.before', 'm.a.also']),
  node('m.b.other'),
])
const SKILL = 'm.a.skill'
const item = (id: string, difficulty: number, over: Partial<Item> = {}): Item => ({
  id,
  difficulty,
  skills: [SKILL],
  guess: 0,
  hints: ['a hint'],
  ...over,
})
const mean = (sum: number) => ({ sum, weight: 25, events: 25, updated: 1 })

function coach(options: Partial<CoachOptions<Item>> = {}, behavior: BehaviorRecord = {}) {
  const state: EngineState = { mastery: [], records: { start: { grade: 5 }, behavior } }
  const made = new Coach<Item>({ graph, state, guessOf: ({ guess }) => guess, ...options })
  const answer = (score: number, over: Partial<Answer> = {}) =>
    made.observe({
      time: 1,
      verb: 'answered',
      type: 'lesson',
      activity: 'a',
      object: 'i',
      skills: [SKILL],
      difficulty: 0,
      guess: 0,
      score,
      hints: 0,
      attempt: 1,
      seconds: 9,
      readAloud: true,
      modality: 'read',
      ...over,
    })
  return { coach: made, answer }
}
/** With this run already behind the learner, so the estimates do not move. */
const withRun = (misses: number, streak = 0, behavior: BehaviorRecord = {}) =>
  coach({ run: { misses, streak } }, behavior).coach

describe('the wanted difficulty', () => {
  it('gives the target chance of success for every guessing chance', () => {
    for (const guess of [0, 0.25, 1 / 3, 0.5]) {
      const expected = (made: Coach<Item>) =>
        weigh(0, made.difficultyFor([SKILL], guess), guess, 0).expected
      expect(expected(coach().coach)).toBeCloseTo(COACH.target)
      expect(expected(coach({ track: 'stretch' }).coach)).toBeCloseTo(COACH.stretchTarget)
    }
  })

  it('is 0.7 lower after two misses in a row and 0.5 higher after four right', () => {
    const base = withRun(0).difficultyFor([SKILL], 0.5)
    expect(withRun(1).difficultyFor([SKILL], 0.5)).toBe(base)
    expect(withRun(2).difficultyFor([SKILL], 0.5)).toBeCloseTo(base - 0.7)
    expect(withRun(0, 3).difficultyFor([SKILL], 0.5)).toBe(base)
    expect(withRun(0, 4).difficultyFor([SKILL], 0.5)).toBeCloseTo(base + 0.5)
  })

  it('stays within reach of the skill, and is a number for items that are easy to guess', () => {
    const at = (grade: number) =>
      coach({ state: { mastery: [], records: { start: { grade } } } }).coach.difficultyFor([SKILL], 0)
    expect(at(0)).toBe(-1.5)
    expect(at(12)).toBeLessThanOrEqual(1.5)
    expect(withRun(0).difficultyFor([SKILL], 0.9)).toBe(1.5)
  })
})

describe('choosing an item', () => {
  const planned = item('planned', -1.2)
  const easy = item('easy', -2)
  const hard = item('hard', -0.4)

  it('keeps the planned one when it fits, also when another fits as well', () => {
    expect(withRun(0).choose(planned, [easy, hard])).toEqual({ item: planned, hint: false })
    const twin = item('twin', -1.2)
    expect(withRun(0).choose(planned, [twin]).item).toBe(planned)
  })

  it('goes easier with a hint after two misses, and harder after four right', () => {
    expect(withRun(2).choose(planned, [easy, hard])).toEqual({ item: easy, change: 'easier', hint: true })
    expect(withRun(0, 4).choose(planned, [easy, hard])).toEqual({
      item: hard,
      change: 'harder',
      hint: false,
    })
    expect(withRun(2).choose(item('bare', -2, { hints: undefined }), []).hint).toBe(false)
  })

  it('names the change by the chance of success, so formats can be compared', () => {
    const three = item('three', -1.9, { guess: 1 / 3 })
    const typed = item('typed', -2)
    expect(withRun(2).choose(three, [typed])).toMatchObject({ item: typed, change: 'harder' })
  })

  it('goes back to a prerequisite only after four misses, and never to another skill', () => {
    const back = item('back', 0, { skills: ['m.a.before'] })
    const stray = item('stray', -1.27, { skills: ['m.b.other'] })
    expect(withRun(3).choose(planned, [back, stray]).item).toBe(planned)
    expect(withRun(4).choose(planned, [back, stray])).toEqual({
      item: back,
      change: 'prerequisite',
      hint: true,
    })
    expect(withRun(4).choose(planned, [stray]).item).toBe(planned)
  })

  it('keeps the planned item when its skill is not in the graph', () => {
    const unknown = item('unknown', 3, { skills: ['x.y.z'] })
    expect(withRun(2).choose(unknown, [easy])).toEqual({ item: unknown, hint: true })
  })
})

describe('help after misses', () => {
  it('comes within three attempts and grows', () => {
    const { answer } = coach()
    expect([1, 2, 3, 4, 5].map(() => answer(0))).toEqual([undefined, 'hint', 'example', 'review', 'review'])
  })

  it('starts again after a right answer, also a second try or a mostly right one', () => {
    for (const right of [{ attempt: 2 }, { hints: 1 }]) {
      const { coach: made, answer } = coach()
      answer(0)
      answer(0)
      expect(answer(1, right)).toBeUndefined()
      expect(made.run).toEqual({ misses: 0, streak: 0 })
    }
    const row = coach({ run: { misses: 0, streak: 3 } })
    row.answer(0.75)
    row.answer(1, { attempt: 2 })
    expect(row.coach.run.streak).toBe(4)
    const { coach: made, answer } = coach()
    answer(0.6)
    expect(made.run.misses).toBe(1)
    answer(0.7)
    expect(made.run).toEqual({ misses: 0, streak: 1 })
    answer(1, { notLearned: true })
    expect(made.run).toEqual({ misses: 1, streak: 0 })
  })

  it('comes one miss sooner for a learner who rarely tries again, but the easier item does not', () => {
    const behavior = { persistence: mean(10) }
    const { answer } = coach({}, behavior)
    expect([1, 2, 3].map(() => answer(0))).toEqual(['hint', 'example', 'review'])
    expect(withRun(0, 0, behavior).choose(item('a', -1), []).hint).toBe(false)
    expect(withRun(1, 0, behavior).difficultyFor([SKILL], 0)).toBe(withRun(0).difficultyFor([SKILL], 0))
  })

  it('uses a worked example in place of hints that do not help', () => {
    const behavior = { hintSuccess: mean(5) }
    const { answer } = coach({}, behavior)
    expect([1, 2].map(() => answer(0))).toEqual([undefined, 'example'])
    expect(withRun(2, 0, behavior).choose(item('a', -1), []).hint).toBe(false)
  })

  it('puts the prerequisite the learner is least sure of first', () => {
    const { coach: made, answer } = coach()
    answer(0, { skills: ['m.a.also'] })
    expect(made.prerequisites([SKILL], 1)).toEqual(['m.a.also', 'm.a.before'])
    expect(made.prerequisites(['m.a.before', 'x.y.z'], 1)).toEqual([])
  })
})

it('lets answers move the estimate at once', () => {
  const { coach: made, answer } = coach()
  const before = made.difficultyFor([SKILL], 0)
  answer(1)
  expect(made.difficultyFor([SKILL], 0)).toBeGreaterThan(before)
})

it('keeps the kind of change in the weekly totals', () => {
  const event: LearningEvent = {
    time: 1,
    verb: 'adapted',
    type: 'lesson',
    activity: 'a',
    change: 'easier',
    object: 'i',
    skills: [SKILL],
  }
  expect(summarize([event, event], [])).toMatchObject([{ verb: 'adapted', object: 'easier', count: 2 }])
})
