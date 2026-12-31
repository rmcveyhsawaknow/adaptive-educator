import { describe, expect, it } from 'vitest'
import { library } from './play'

/** The points of the state evaluation for grades 9 to 12 (#1465). */
describe('the courses for grades 9 to 12 after the state evaluation', () => {
  it('do not let the task with a model fill a part of the check alone', () => {
    for (const [course, check, task] of [
      ['a-changing-world', 'changing-world-check', 'check-the-engine'],
      ['data-systems-and-society', 'data-systems-check', 'check-laptop'],
      ['heat-and-pull-at-a-distance', 'heat-and-pull-check', 'check-balance'],
      ['light-that-carries-and-harms', 'light-and-claims-check', 'check-tube'],
      ['money-for-life', 'money-for-life-check', 'check-the-ship'],
    ] as const) {
      const { items, parts } = library.courses.get(course)!.assessments.get(check)!
      const item = items.find(({ id }) => id === task)!
      const [skill] = item.skills
      const total = items
        .filter(({ skills }) => skills.includes(skill!))
        .reduce((sum, { points }) => sum + (points ?? 1), 0)
      const part = parts!.find(({ domains }) => domains?.includes(skill!))!
      expect((item.points ?? 1) / total, task).toBeLessThan(part.floor!)
    }
  })

  it('ask for no number that the model itself reads out', () => {
    for (const [course, check, task, property] of [
      ['earth-as-a-system', 'earth-check', 'check-the-sun', 'seconds'],
      ['physics-energy', 'energy-check', 'check-generator', 'crank-speed'],
      ['physics-motion', 'motion-check', 'check-helmet', 'hit-speed'],
    ] as const) {
      const item = library.courses
        .get(course)!
        .assessments.get(check)!
        .items.find(({ id }) => id === task)
      if (item?.type !== 'task') throw new Error(`${task} is not a task`)
      const read = item.stages.flatMap(({ steps }) =>
        steps.map(({ check }) => ('property' in check ? check.property : '')),
      )
      expect(read, task).not.toContain(property)
    }
  })

  it('do not send a wrong card to the place where it lies', () => {
    const steps = library.courses
      .get('functions-and-sequences')!
      .labs.get('stories-rules-graphs')!
      .stages.flatMap(({ steps }) => steps)
    for (const id of ['taxi-domain', 'hall-domain'])
      expect(steps.find((step) => step.id === id)?.feedback, id).not.toMatch(/this card belongs/i)
  })
})
