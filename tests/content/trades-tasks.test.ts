import { describe, expect, it } from 'vitest'
import { scoreItem } from '../../src/app/assessment/score'
import type { Item } from '../../src/schema/content'
import { library, play } from './play'

// An assessment gives no hints, and a setting counts only once the learner goes on to something else. So the right
// work has to give full points here, and nobody should pass a trades test without the work of their hands.
const COURSES = [
  'safe-on-the-site',
  'floors-roofs-and-stairs',
  'concrete-windows-and-doors',
  'shape-metal',
  'cut-and-choose-metals',
  'under-the-car',
  'conduit-and-the-code',
  'sinks-toilets-water-heaters',
  'heat-the-house',
  'measure-to-a-thousandth',
  'find-the-fault',
  'frame-a-wall',
  'plan-and-wire-a-room',
  'weld-a-square-frame',
  'look-after-a-car',
  'pipes-that-hold',
  'pipes-and-water-systems',
  'run-a-job',
  'heat-and-cool-a-room',
  'heating-and-cooling-systems',
  'electrical-work-after-the-first-circuit',
  'line-work-and-substations',
  'maintenance-step-by-step',
  'motors-and-controls',
  'work-safely-on-energy-equipment',
  'lift-load-and-store',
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

  it.each(tests)('cannot be passed without the main task: $id', ({ test }) => {
    const sum = (items: readonly Item[]) => items.reduce((all, { points = 1 }) => all + points, 0)
    const [main] = test.items
      .filter((item) => item.type === 'task')
      .sort((a, b) => (b.points ?? 1) - (a.points ?? 1))
    // A critical step that is missing fails the whole test, whatever the score. It has to prove the finished work,
    // such as the last measurement. A critical step at the beginning would not be enough.
    const steps = main!.stages.flatMap(({ steps }) => steps)
    const proof = steps.slice(Math.ceil(steps.length / 2)).some(({ critical }) => critical)
    if (!proof)
      expect((sum(test.items) - (main!.points ?? 1)) / sum(test.items)).toBeLessThan(test.passScore)
  })
})
