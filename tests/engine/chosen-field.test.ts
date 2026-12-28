import { describe, expect, it } from 'vitest'
import { engineRecordsSchema } from '../../src/app/storage/schema'
import type { Catalog, CatalogCourse, CatalogField } from '../../src/engine/catalog'
import { chooseField, makePlan } from '../../src/engine/learn'
import { dayOf, Mastery } from '../../src/engine/mastery'
import { Planner } from '../../src/engine/plan'
import type { EngineState, PlanItem } from '../../src/engine/records'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { SkillGraph, type SkillNode } from '../../src/engine/skill-graph'

const NOON = new Date(2026, 11, 28, 12).getTime()
const node = (id: string, grade: number, baseline: boolean, ...prerequisites: string[]): SkillNode => ({
  id,
  name: id,
  grade,
  prerequisites,
  standards: [{ framework: 'test', code: id }],
  aptitudes: id.startsWith('math') ? { quantitative: 1 } : { verbal: 1 },
  baseline,
})
const chain = (domain: string, grades: number[], baseline: boolean, ...first: string[]) =>
  grades.map((grade, i) =>
    node(`${domain}.g${grade}`, grade, baseline, ...(i ? [`${domain}.g${grades[i - 1]}`] : first)),
  )
const school = [3, 4, 5, 6, 7, 8, 9, 10]
const graph = new SkillGraph([
  ...chain('math.number', school, true),
  ...chain('math.shape', school, true),
  ...chain('ela.reading', school, true),
  // Starts in high school and goes on after it. Builds on math.
  ...chain('power.grid', [9, 11, 13], false, 'math.number.g8'),
  ...chain('law.court', [9, 11, 13], false, 'ela.reading.g8'),
])
const courseOf = (domain: string): CatalogCourse => ({
  id: domain.replace('.', '-'),
  subject: domain.split('.')[0]!,
  trade: false,
  activities: graph.skills
    .filter(({ id }) => id.startsWith(domain))
    .flatMap(({ id, grade }) =>
      ['a', 'b', 'c'].map((part) => ({
        type: 'lesson' as const,
        id: `g${grade}-${part}`,
        skills: [id],
        minutes: 10,
      })),
    ),
})
const energy: CatalogField = {
  id: 'industry.energy',
  kind: 'industry',
  title: 'Energy',
  skills: ['power.grid.g9', 'power.grid.g11', 'power.grid.g13'],
}
const law: CatalogField = {
  id: 'law',
  kind: 'field',
  title: 'Law',
  skills: ['law.court.g9', 'law.court.g11'],
}
const catalog: Catalog = {
  subjects: ['ela', 'math', 'power', 'law'].map((id) => ({ id, name: id })),
  courses: ['math.number', 'math.shape', 'ela.reading', 'power.grid', 'law.court'].map(courseOf),
  fields: [energy, law],
}
const planner = new Planner(graph, catalog)

/** Has everything up to the grade before, and is at grade level. */
function learner(grade: number): EngineState {
  const state: EngineState = { mastery: [], records: { start: { grade, minutes: 60 } } }
  const mastery = new Mastery(graph, state)
  const below = graph.skills.filter((skill) => skill.baseline)
  for (const skill of below)
    mastery.seed(
      [skill.id],
      skill.grade < grade ? GRADE_LEVEL[grade]! + 1.5 : GRADE_LEVEL[grade]!,
      0.3,
      NOON,
    )
  return { ...state, mastery: mastery.changes() }
}
const choose = (state: EngineState, id: string): EngineState => ({
  ...state,
  records: { ...state.records, ...chooseField(planner, state, id, 'followed', NOON).records },
})
const plan = (state: EngineState) => planner.plan(state, NOON).items
const gradeOf = ({ skill }: PlanItem) => graph.get(skill!).grade
const led = (items: readonly PlanItem[]) => items.filter(({ field }) => field)

describe('a chosen field or industry', () => {
  it('starts a grade 7 learner at grade 7 work', () => {
    const items = plan(choose(learner(7), 'industry.energy'))
    const core = items.filter(({ kind }) => kind === 'baseline')
    expect(core.length).toBeGreaterThan(0)
    expect(core[0]).toMatchObject({
      skill: 'math.number.g7',
      field: 'industry.energy',
      reason: 'This leads to an industry you chose: Energy.',
    })
    for (const item of led(items)) expect([7, 8, 9]).toContain(gradeOf(item))
    expect(items.some((item) => gradeOf(item) > 12)).toBe(false)
  })

  it('leads the harder work, towards that field and no other', () => {
    const stretch = (id: string) => plan(choose(learner(7), id)).filter(({ kind }) => kind === 'stretch')
    expect(stretch('industry.energy')[0]!.skill).toMatch(/^(math\.number|power)/)
    expect(stretch('law')[0]!.skill).toMatch(/^(ela|law)/)
    for (const id of ['industry.energy', 'law'])
      expect(stretch(id)[0]).toMatchObject({ field: id, reason: expect.stringContaining('you chose') })
  })

  it('says when the work is part of the field itself', () => {
    const reasons = plan(choose(learner(10), 'law')).map(({ reason }) => reason)
    expect(reasons).toContain('This is part of a field you chose: Law.')
  })

  it('takes nothing away from the baseline', () => {
    const count = (state: EngineState) => plan(state).filter(({ kind }) => kind === 'baseline').length
    const grades = (state: EngineState) =>
      new Set(
        plan(state)
          .filter(({ kind }) => kind === 'baseline')
          .map((item) => item.subject),
      )
    for (const grade of [5, 7, 9]) {
      const state = learner(grade)
      expect(count(choose(state, 'industry.energy'))).toBeGreaterThanOrEqual(count(state))
      expect(grades(choose(state, 'industry.energy'))).toEqual(grades(state))
    }
  })

  it('shows the way from the present level', () => {
    const [step] = planner.towards(learner(7), energy.skills, NOON, 3)
    expect(step).toMatchObject({ skill: 'math.number.g7', towards: 'power.grid.g9' })
  })
})

describe('changing the choice', () => {
  const planned = (state: EngineState): EngineState => ({
    ...state,
    records: { ...state.records, ...makePlan(planner, state, NOON).records },
  })

  it('comes with a new plan when today has one', () => {
    const state = learner(7)
    expect(chooseField(planner, state, 'law', 'followed', NOON)).toEqual({
      records: { fields: { law: { choice: 'followed' } } },
    })
    const { records } = chooseField(planner, planned(state), 'law', 'followed', NOON)
    expect(records.plan!.day).toBe(dayOf(NOON))
    expect(led(records.plan!.items).length).toBeGreaterThan(0)
    expect(engineRecordsSchema.parse(records)).toEqual(records)
  })

  it('leaves nothing in the plan that names what was turned down', () => {
    const state = planned(choose(learner(7), 'law'))
    expect(led(state.records.plan!.items).length).toBeGreaterThan(0)
    for (const choice of ['dismissed', undefined] as const) {
      const { records } = chooseField(planner, state, 'law', choice, NOON)
      expect(records.fields).toEqual(choice ? { law: { choice } } : {})
      expect(records.plan!.items.some(({ field, reason }) => field || reason.includes('you chose'))).toBe(
        false,
      )
    }
  })

  it('is not undone by putting an earlier plan back', () => {
    const state = planned(choose(learner(7), 'law'))
    const { plan: earlier } = state.records
    const { records } = chooseField(planner, state, 'law', undefined, NOON)
    const now = { ...state, records: { ...state.records, ...records } }
    expect(led(planner.restore(state, earlier!).items).length).toBeGreaterThan(0)
    expect(led(planner.restore(now, earlier!).items)).toEqual([])
  })

  it('leaves other choices alone', () => {
    const state = choose(learner(7), 'law')
    expect(chooseField(planner, state, 'industry.energy', 'followed', NOON).records.fields).toEqual({
      law: { choice: 'followed' },
      'industry.energy': { choice: 'followed' },
    })
  })
})
