import { describe, expect, it } from 'vitest'
import { buildFields, buildIndex, readContentFolder } from '../../scripts/content-files'
import { catalogOf } from '../../src/app/engine'
import { fieldProfiles } from '../../src/engine/fit'
import { LabGuide, LABS, type LabTries } from '../../src/engine/labs'
import { Mastery } from '../../src/engine/mastery'
import { Planner } from '../../src/engine/plan'
import { SkillGraph } from '../../src/engine/skill-graph'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const graph = new SkillGraph([...library.skills.values()].flatMap((file) => file.skills))
const index = buildIndex(library, false)
const catalog = { ...catalogOf(index), fields: fieldProfiles(graph, buildFields(library), index) }
const planner = new Planner(graph, catalog)
const NOW = new Date(2027, 0, 4, 12).getTime()
const labs = catalog.courses.flatMap(({ id, activities }) =>
  activities.filter(({ type }) => type === 'lab').map((lab) => `${id}.${lab.id}`),
)
const stateAt = (grade: number) => ({ mastery: [], records: { start: { grade } } })
const guide = (grade: number, tries: LabTries = new Map()) =>
  new LabGuide(graph, catalog, planner, stateAt(grade), NOW, tries)

/** The rules of docs/adaptive/labs.md, over the published courses. */
describe.each([0, 2, 4, 7, 10, 12])('a new grade %i learner', (grade) => {
  it('gets three labs to start with that are safe and not far above them', () => {
    const steps = guide(grade).start()
    expect(steps).toHaveLength(LABS.count)
    const mastery = new Mastery(graph, stateAt(grade))
    for (const { course, activity, skill } of steps) {
      const offered = planner.find(course, activity)!
      expect(planner.missingSafety(offered, mastery, NOW)).toEqual([])
      expect(graph.difficulty(skill) - mastery.get(skill).ability).toBeLessThan(LABS.reach)
    }
  })

  it('gets enough other labs for Today, whatever is in the plan', () => {
    // Kindergarten has few labs in reach. All others have some to spare for those in the plan.
    const least = grade <= 2 ? LABS.count : LABS.today + 3
    const steps = guide(grade).start(LABS.today + 3)
    expect(steps.length).toBeGreaterThanOrEqual(least)
    expect(new Set(steps.map(({ course, activity }) => `${course}.${activity}`)).size).toBe(steps.length)
  })

  it('never calls a lab of the same subject one of the same field', () => {
    const subjects = new Map(catalog.courses.map(({ id, subject }) => [id, subject]))
    for (const key of labs)
      for (const { reason, subject } of guide(grade, new Map([[key, { time: 1, passed: true }]])).next(key))
        if (reason.includes('same field')) expect(subject, key).not.toBe(subjects.get(key.split('.')[0]!))
  })

  it('has a way back from every lab, and never into the same lab', () => {
    for (const key of labs) {
      const { steps } = guide(grade, new Map([[key, { time: 1, passed: false }]])).wayBack(key)
      expect(steps.length, key).toBeGreaterThan(0)
      expect(steps.length, key).toBeLessThanOrEqual(LABS.count)
      const mastery = new Mastery(graph, stateAt(grade))
      for (const { course, activity } of steps)
        expect(planner.missingSafety(planner.find(course, activity)!, mastery, NOW), key).toEqual([])
      expect(steps.map(({ course, activity }) => `${course}.${activity}`)).not.toContain(key)
    }
  })
})
