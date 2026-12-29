import { describe, expect, it } from 'vitest'
import { buildIndex, readContentFolder } from '../../scripts/content-files'
import { catalogOf } from '../../src/app/engine'
import { Mastery } from '../../src/engine/mastery'
import { PLAN, Planner } from '../../src/engine/plan'
import type { EngineState, PlanItem } from '../../src/engine/records'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { SkillGraph } from '../../src/engine/skill-graph'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const graph = new SkillGraph([...library.skills.values()].flatMap((file) => file.skills))
const catalog = catalogOf(buildIndex(library, true))
const planner = new Planner(graph, catalog)
const DAY = 86_400_000
const NOW = new Date(2027, 0, 4, 12).getTime()

const startAt = (grade: number): EngineState => ({ mastery: [], records: { start: { grade } } })
/** Grades of the skills that core items are for, and mainly about. Safety aside. */
const coreGrades = (items: readonly PlanItem[]) =>
  items.flatMap(({ kind, skill, course, activity }) => {
    if (kind !== 'baseline' || skill!.startsWith(`${PLAN.safetyDomain}.`)) return []
    const main = catalog.courses
      .find(({ id }) => id === course)!
      .activities.find(({ id }) => id === activity)!.skills[0]!
    return [graph.get(skill!).grade, graph.get(main).grade]
  })

/** What issue 372 reported: a grade 3 lesson as core work on the first day of an older learner. */
describe.each([5, 8, 11])('a new grade %i learner', (grade) => {
  it('gets no core work far below their grade', () => {
    const { items } = planner.plan(startAt(grade), NOW)
    expect(items.length).toBeGreaterThan(7)
    expect(Math.min(...coreGrades(items))).toBeGreaterThanOrEqual(grade - PLAN.nearGrades)
  })

  it('gets the English check on day 1 and the math check on day 2', () => {
    const { day, items } = planner.plan(startAt(grade), NOW)
    const checks = items.filter(({ kind }) => kind === 'check')
    const on = (n: number) => checks.filter((item) => item.day === day + n).map(({ activity }) => activity)
    expect([on(0), on(1)]).toEqual([['placement-ela'], ['placement-math']])
  })

  it('sees first steps on every path', () => {
    for (const { id, skills } of catalog.pathways!)
      expect(planner.towards(startAt(grade), skills, NOW, 3), id).not.toEqual([])
  })

  // Sixty plans over all courses. The time grows with each course, and the CI machines are slow.
  it('has something to do for a month without taking a check', () => {
    let state = startAt(grade)
    for (let day = 0; day < 30; day++) {
      const time = NOW + day * DAY
      const first = planner.plan(state, time)
      const swap = first.items.filter(({ kind }) => kind === 'check')
      const records = { ...state.records, plan: first }
      const plan = planner.plan({ ...state, records }, time, { swap: swap.map(({ id }) => id) })
      const today = plan.items.filter((item) => item.day === plan.day)
      expect(today.length, `day ${day}`).toBeGreaterThan(0)
      state = { ...state, records: { ...state.records, plan } }
      for (const { course, activity } of today)
        state = {
          ...state,
          records: { ...state.records, ...planner.finish(state, course, activity, time) },
        }
    }
  }, 30_000)
})

it('does not send a grade 8 learner far back after a check that shows no gap', () => {
  const state = startAt(8)
  const mastery = new Mastery(graph, state)
  const ids = graph.skills.filter(({ id }) => id.startsWith('math.')).map(({ id }) => id)
  mastery.seed(ids, GRADE_LEVEL[8]!, 0.75, NOW - DAY)
  const math = { time: NOW - DAY, ability: GRADE_LEVEL[8]!, uncertainty: 0.75, items: 12, domains: {} }
  const { items } = planner.plan(
    {
      mastery: mastery.changes(),
      records: { ...state.records, placement: { running: {}, results: { math } } },
    },
    NOW,
  )
  const core = items.filter(({ kind, skill }) => kind === 'baseline' && skill!.startsWith('math.'))
  expect(core.length).toBeGreaterThan(0)
  // The check leaves doubt about grade 5 work, and hardly any about grade 4. Long division is a grade 4 skill
  // that the skill graph marks as harder, close to grade 5, so what counts is how hard a skill is.
  for (const { skill } of core) expect(graph.difficulty(skill!), skill).toBeGreaterThan(GRADE_LEVEL[4]!)
})
