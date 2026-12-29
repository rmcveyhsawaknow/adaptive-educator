import { describe, expect, it } from 'vitest'
import { Mastery } from '../../src/engine/mastery.ts'
import { Planner } from '../../src/engine/plan.ts'
import type { EngineState, MasteryRecord, PlanItem, PlanRecord } from '../../src/engine/records.ts'
import { DIMENSIONS, SkillGraph, type SkillNode } from '../../src/engine/skill-graph.ts'
import type { Strength } from '../../src/engine/strengths.ts'
import { catalogOf } from '../../src/app/engine.ts'
import {
  basicsBySubject,
  changesSince,
  estimateOf,
  habitsOf,
  rankingOf,
  sureOf,
  trendOf,
} from '../../src/app/screens/dashboard/facts.ts'

const NOW = Date.UTC(2026, 11, 27, 12)

const skill = (id: string, grade: number): SkillNode => ({
  id,
  name: id,
  grade,
  prerequisites: [],
  standards: [{ framework: 'ccss-math', code: '1.A' }],
  aptitudes: { quantitative: 1 },
  baseline: true,
})
const known = (id: string): MasteryRecord => ({
  skill: id,
  ability: 4,
  uncertainty: 0.2,
  startAbility: 0,
  startUncertainty: 1,
  halfLife: 100,
  attempts: 20,
  lastSeen: NOW,
  updated: NOW,
  successDays: 3,
  lastSuccess: NOW,
  information: 9,
  weighted: 9,
})

it('counts the basics by subject up to the grade, and says when nothing is known', () => {
  const graph = new SkillGraph([
    skill('math.a.one', 1),
    skill('math.a.two', 2),
    skill('math.a.nine', 9),
    skill('science.a.one', 1),
  ])
  const state: EngineState = { mastery: [known('math.a.one')], records: { start: { grade: 2 } } }
  const planner = new Planner(graph, { subjects: [], courses: [] })
  const basics = basicsBySubject(planner, new Mastery(graph, state), state, NOW)
  expect(basics).toMatchObject([
    { subject: 'math', secure: 1, needed: 2, assumed: 0, checked: true },
    { subject: 'science', needed: 1, checked: false },
  ])
  // Well above both skills by grade alone, so one of them rests on the grade.
  const older = { ...state, records: { start: { grade: 8 } } }
  expect(basicsBySubject(planner, new Mastery(graph, older), older, NOW)[0]).toMatchObject({
    secure: 2,
    assumed: 1,
  })
})

describe('strengths', () => {
  const strength = (more: Partial<Strength>): Strength => ({
    dimension: 'verbal',
    score: 0.5,
    uncertainty: 0.3,
    confidence: 0.95,
    status: 'strength',
    skills: ['a.b.c'],
    ...more,
  })

  it('leaves out what has no evidence or was refused', () => {
    const ranking = rankingOf(
      [
        strength({ dimension: 'verbal' }),
        strength({ dimension: 'spatial', status: 'unsure' }),
        strength({ dimension: 'social', skills: [] }),
        strength({ dimension: 'creative' }),
      ],
      ['creative'],
    )
    expect(ranking.strong.map(({ dimension }) => dimension)).toEqual(['verbal'])
    expect(ranking.unsure.map(({ dimension }) => dimension)).toEqual(['spatial'])
    expect(ranking.growing).toEqual([])
    expect(ranking.dismissed).toEqual(['creative'])
  })

  it('stays on the bar and never calls an unsure one sure', () => {
    expect(estimateOf(strength({ score: 0, uncertainty: 1 }))).toEqual({
      low: 0.25,
      value: 0.5,
      high: 0.75,
    })
    expect(estimateOf(strength({ score: 9 }))).toEqual({ low: 1, value: 1, high: 1 })
    expect(sureOf(strength({ status: 'unsure', confidence: 0.6 }))).toBe('Not sure yet')
    expect(sureOf(strength({ confidence: 0.85 }))).toBe('Fairly sure')
    expect(sureOf(strength({ status: 'growing', confidence: 0.02 }))).toBe('Sure')
  })

  it('tells a change only after four weeks', () => {
    const week = (week: number, verbal: number) => ({
      week,
      scores: {
        ...(Object.fromEntries(DIMENSIONS.map((name) => [name, 0])) as Record<
          Strength['dimension'],
          number
        >),
        verbal,
      },
    })
    expect(trendOf([week(100, 0), week(102, 1)], 'verbal')).toBeUndefined()
    expect(trendOf([week(100, 0), week(105, 1)], 'verbal')).toMatch(/^Up over the last 5 weeks/)
    expect(trendOf([week(100, 0), week(105, 0.1)], 'verbal')).toMatch(/^About the same/)
    // Older than half a year does not count.
    expect(trendOf([week(10, 5), week(100, 0), week(105, 1)], 'verbal')).toMatch(/^Up/)
  })
})

it('describes habits only when they are known', () => {
  expect(habitsOf({})).toEqual([])
  expect(habitsOf({ persistence: 0.9, modality: 'hands-on' })).toEqual([
    'You stick with it. You mostly try again after a miss.',
    'So far you do a bit better in hands-on work.',
  ])
  expect(habitsOf({ persistence: 0.5 })).toEqual([])
})

it('tells what is new today, and nothing on a new day', () => {
  const item = (id: string, day = 5, done = false) => ({ id, day, done }) as PlanItem
  const plan = (day: number, ...items: PlanItem[]) => ({ day, items }) as PlanRecord
  const before = plan(5, item('a'), item('b'))
  const now = plan(5, item('a', 5, true), item('c'), item('d', 6), item('e', 5, true))
  expect(changesSince(before, now).map(({ id }) => id)).toEqual(['c'])
  expect(changesSince(plan(4, item('a')), now)).toEqual([])
  expect(changesSince(undefined, now)).toEqual([])
})

it('checks reading first and math second', () => {
  const subject = (id: string) => ({ id, title: id, summary: '' })
  const { subjects } = catalogOf({
    subjects: ['art', 'math', 'music', 'ela'].map(subject),
    placements: [],
    courses: [],
    pathways: [],
  } as unknown as Parameters<typeof catalogOf>[0])
  expect(subjects.map(({ id }) => id)).toEqual(['ela', 'math', 'art', 'music'])
})

it('names subjects as they are read inside a sentence, and marks trades', () => {
  const subject = { summary: '', id: 'x' }
  const card = { subject: 'x', environment: { kind: 'trade' }, activities: [] }
  const { subjects, courses } = catalogOf({
    subjects: [
      { ...subject, title: 'Math' },
      { ...subject, title: 'English language arts' },
    ],
    placements: [],
    courses: [{ ...card, id: 'c' }],
    pathways: [],
  } as unknown as Parameters<typeof catalogOf>[0])
  expect(subjects.map(({ name }) => name)).toEqual(['math', 'English language arts'])
  expect(courses[0]!.trade).toBe(true)
})
