import { describe, expect, it } from 'vitest'
import { scoreItem } from '../../src/app/assessment/score'
import type { Item } from '../../src/schema/content'
import { library, play } from './play'

// An assessment gives no hints, and a setting counts only once the learner goes on to something else. So the right
// work has to give full points here, and nobody should pass a trades test without the work of their hands.
const COURSES = [
  'measure-to-a-thousandth',
  'find-the-fault',
  'frame-a-wall',
  'plan-and-wire-a-room',
  'weld-a-square-frame',
]
const tests = COURSES.flatMap((id) => {
  const content = library.courses.get(id)!
  return [...content.assessments.values()].map((test) => ({ id, course: content.course, test }))
})
const tasks = tests.flatMap(({ id, course, test }) =>
  test.items.flatMap((item) =>
    item.type === 'task' ? [{ name: `${id} ${item.id}`, course, test, item }] : [],
  ),
)

describe('the practical tasks of the trades courses', () => {
  it.each(tasks)('gives full points for the right work: $name', async ({ course, test, item }) => {
    const { problems, passed } = await play(course, item, test.place, 'shared')
    expect(problems).toEqual([])
    const steps = item.stages.flatMap(({ steps }) => steps.map(({ id }) => id))
    expect(passed).toEqual(steps)
    expect(scoreItem(item, { type: 'task', passed })).toBe(1)
  })

  // The first two passed their review before this rule. Their points change with the next edit of the course.
  const EARLIER = ['measure-to-a-thousandth', 'find-the-fault']
  it.each(tests.filter(({ id }) => !EARLIER.includes(id)))(
    'cannot be passed without the main task: $id',
    ({ test }) => {
      const sum = (items: readonly Item[]) => items.reduce((all, { points = 1 }) => all + points, 0)
      const main = Math.max(...test.items.map(({ type, points = 1 }) => (type === 'task' ? points : 0)))
      expect((sum(test.items) - main) / sum(test.items)).toBeLessThan(test.passScore)
    },
  )
})
