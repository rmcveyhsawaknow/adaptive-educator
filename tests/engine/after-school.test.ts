import { describe, expect, it } from 'vitest'
import type { Catalog, CatalogCourse } from '../../src/engine/catalog'
import type { LearningEvent } from '../../src/engine/events'
import { Mastery } from '../../src/engine/mastery'
import { Planner } from '../../src/engine/plan'
import type { EngineState } from '../../src/engine/records'
import { GRADE_LEVEL } from '../../src/engine/scale'
import { bandOf, checkSkills, SkillGraph, type SkillNode } from '../../src/engine/skill-graph'

const NOW = new Date(2027, 0, 4, 12).getTime()
const skill = (id: string, grade: number, prerequisites: string[] = [], more: Partial<SkillNode> = {}) => ({
  id,
  name: id,
  grade,
  prerequisites,
  standards: [{ framework: 'test', code: id }],
  aptitudes: { scientific: 1 },
  baseline: grade <= 12,
  ...more,
})
const school = Array.from({ length: 13 }, (_, grade) =>
  skill(`science.matter.g${grade}`, grade, grade ? [`science.matter.g${grade - 1}`] : []),
)
const graph = new SkillGraph([
  ...school,
  skill('engineering.fluids.flow', 13, ['science.matter.g12']),
  skill('engineering.fluids.pumps', 14, ['engineering.fluids.flow']),
])
const course = (id: string, subject: string, skills: string[]): CatalogCourse => ({
  id,
  subject,
  trade: false,
  activities: skills.flatMap((each) =>
    ['a', 'b', 'c'].map((part) => ({
      type: 'lesson' as const,
      id: `${each.split('.')[2]}-${part}`,
      skills: [each],
      minutes: 10,
    })),
  ),
})
const catalog: Catalog = {
  subjects: [
    { id: 'science', name: 'science' },
    { id: 'engineering', name: 'engineering', placement: { id: 'placement-engineering', minutes: 10 } },
  ],
  courses: [
    course(
      'matter',
      'science',
      school.map(({ id }) => id),
    ),
    course('fluids', 'engineering', ['engineering.fluids.flow', 'engineering.fluids.pumps']),
  ],
}
const planner = new Planner(graph, catalog)

/** A learner whose level in science was measured. */
const measured = (grade: number, level: number): EngineState => {
  const start = { records: { start: { grade } }, mastery: [] }
  const mastery = new Mastery(graph, start)
  mastery.seed(
    school.map(({ id }) => id),
    level,
    0.7,
    NOW,
  )
  return { ...start, mastery: mastery.changes() }
}
const later = (state: EngineState, days = 7) =>
  planner.plan(state, NOW, { days }).items.filter((item) => [item, ...(item.offer ?? [])].some(isLater))
const isLater = ({ subject, course: from }: { subject?: string; course?: string }) =>
  subject === 'engineering' || from === 'fluids'

const answered = (skills: string[], score: number): Extract<LearningEvent, { verb: 'answered' }> => ({
  type: 'lesson',
  verb: 'answered',
  object: 'i',
  activity: 'x',
  time: NOW,
  skills,
  difficulty: 2.6,
  guess: 0,
  score,
  hints: 0,
  attempt: 1,
  seconds: 9,
  readAloud: true,
  modality: 'read',
})

describe('a skill after grade 12', () => {
  it('has a band of its own and carries the scale on', () => {
    expect([12, 13, 16].map(bandOf)).toEqual(['9-12', 'college-career', 'college-career'])
    expect(graph.difficulty('engineering.fluids.flow')).toBe(GRADE_LEVEL[13])
  })

  it('is never required, and always has a way down to school skills', () => {
    const problems = checkSkills([skill('engineering.a.b', 13, [], { baseline: true })])
    expect(problems.map(({ field }) => field)).toEqual(['baseline', 'prerequisites'])
    expect(planner.required({ start: { grade: 12 } }).some(({ grade }) => grade > 12)).toBe(false)
  })

  it('starts from what it builds on, however the learner’s grade was given', () => {
    // An adult starts at grade 8, but this one was measured at the level of college work.
    const mastery = new Mastery(graph, measured(8, 3.6))
    expect(mastery.get('engineering.fluids.pumps').ability).toBeCloseTo(3.6)
    mastery.answer(answered(['science.matter.g12'], 0))
    const { ability } = mastery.get('science.matter.g12')
    expect(ability).toBeLessThan(3.5)
    expect(mastery.get('engineering.fluids.pumps').ability).toBeCloseTo(ability)
  })

  it('keeps following what it builds on after a check of its own', () => {
    const mastery = new Mastery(graph, measured(8, GRADE_LEVEL[8]!))
    // An early check in engineering went badly.
    mastery.seed(['engineering.fluids.flow', 'engineering.fluids.pumps'], 0.5, 0.7, NOW)
    const before = mastery.get('science.matter.g12').ability
    for (let i = 0; i < 12; i++) mastery.answer(answered(['science.matter.g12'], 1))
    const gained = mastery.get('science.matter.g12').ability - before
    expect(gained).toBeGreaterThan(1)
    expect(mastery.get('engineering.fluids.flow').ability).toBeCloseTo(0.5 + gained)
    expect(mastery.get('engineering.fluids.pumps').ability).toBeCloseTo(0.5 + gained)
  })

  it('counts an answer once when the item also asks for the skill below', () => {
    const both = ['science.matter.g12', 'engineering.fluids.flow']
    const after = (skills: string[]) => {
      const mastery = new Mastery(graph, { mastery: [], records: { start: { grade: 12 } } })
      mastery.answer(answered(skills, 1))
      return both.map((id) => mastery.get(id).ability)
    }
    const [school, college] = after(both)
    expect(college).toBeCloseTo(school!)
    expect(after([...both].reverse())).toEqual([school, college])
  })
})

describe('the plan', () => {
  it('leaves work after grade 12 out until the learner is ready for it', () => {
    for (const [grade, level] of [
      [4, GRADE_LEVEL[4]!],
      [8, GRADE_LEVEL[8]!],
    ] as const)
      expect(later(measured(grade, level)), `grade ${grade}`).toEqual([])
    // The forecast may take the last school skill as learned later in the week.
    expect(later(measured(12, GRADE_LEVEL[12]!), 1)).toEqual([])
    expect(later({ mastery: [], records: { start: { grade: 12 } } }, 1)).toEqual([])
  })

  it('offers it, with its check, to anyone who is, whatever their grade', () => {
    for (const grade of [8, 10, 12]) {
      const items = later(measured(grade, 3.8))
      expect(items[0], `grade ${grade}`).toMatchObject({ kind: 'check', subject: 'engineering' })
      expect(items.some(({ skill }) => skill === 'engineering.fluids.flow')).toBe(true)
    }
  })

  it('does not ask young learners to take the check of a subject that starts after grade 12', () => {
    expect(planner.offersCheck(measured(2, GRADE_LEVEL[2]!), 'engineering', NOW)).toBe(false)
    expect(planner.offersCheck(measured(2, GRADE_LEVEL[2]!), 'science', NOW)).toBe(true)
    expect(planner.offersCheck(measured(12, 3.8), 'engineering', NOW)).toBe(true)
  })

  it('shows a learner who asks for it the way there', () => {
    const [first] = planner.towards(measured(9, GRADE_LEVEL[6]!), ['engineering.fluids.flow'], NOW, 1)
    expect(first).toMatchObject({ towards: 'engineering.fluids.flow', course: 'matter' })
  })
})
