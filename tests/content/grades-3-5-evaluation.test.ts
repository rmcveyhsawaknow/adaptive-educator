import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { library } from './play'

const FILES = 'content/courses'
const picture = (course: string, name: string) =>
  readFileSync(`${FILES}/${course}/media/${name}.svg`, 'utf8')

/** The points of the state evaluation for grades 3 to 5 (#1465). */
describe('the courses for grades 3 to 5 after the state evaluation', () => {
  it('give no point for a setting of a small model', () => {
    for (const [course, task] of [
      ['changing-earth', 'check-hill'],
      ['first-circuits', 'check-flashlight'],
      ['forces-and-magnets', 'check-compass'],
      ['how-computers-follow-orders', 'check-laptop'],
      ['light-and-waves', 'check-eye'],
      ['living-things-work', 'check-bean'],
      ['matter-in-pieces', 'pump-task'],
      ['measure-the-room', 'check-open-box'],
    ] as const) {
      const item = [...library.courses.get(course)!.assessments.values()]
        .flatMap(({ items }) => items)
        .find(({ id }) => id === task)
      if (item?.type !== 'task') throw new Error(`${task} is not a task`)
      const checks = item.stages.flatMap(({ steps }) => steps.map(({ check }) => check))
      expect(checks.length, task).toBeGreaterThan(1)
      expect(
        checks.filter((check) => 'property' in check && check.property === 'view'),
        task,
      ).toEqual([])
    }
  })

  it('put commas and periods inside the closing quotation marks', () => {
    for (const id of ['look-closer-at-facts', 'look-closer-at-stories', 'write-to-tell']) {
      const { lessons, labs, assessments } = library.courses.get(id)!
      const text = JSON.stringify([...lessons.values(), ...labs.values(), ...assessments.values()])
      expect(text.match(/.{0,30}”[.,](?!\d)/g) ?? [], id).toEqual([])
    }
  })

  it('show as many particles after salt dissolves as before', () => {
    const [before, after] = picture('matter-in-pieces', 'salt-model').split('<rect x="360"')
    for (const color of ['#7fb2e0', '#e8a33d']) {
      const dots = (part: string) => part.match(new RegExp(`r="\\d+" fill="${color}"`, 'g'))
      expect(dots(after!), color).toEqual(dots(before!))
    }
  })
})
