import { describe, expect, it } from 'vitest'
import { scoreItem } from '../../src/app/assessment/score'
import { library, play } from './play'

// The health courses. In each task, a learner who does every step right gets every point.
const COURSES = [
  'health-team-rules',
  'vital-signs',
  'stop-the-infection',
  'move-people-safely',
  'dose-arithmetic',
  'read-and-share-records',
  'paths-into-care',
]
const tasks = COURSES.flatMap((id) => {
  const { course, assessments } = library.courses.get(id)!
  return [...assessments.values()].flatMap(({ items, place }) =>
    items.flatMap((item) =>
      item.type === 'task' ? [{ name: `${id} ${item.id}`, course, place, item }] : [],
    ),
  )
})

describe('the practical tasks of the health courses', () => {
  it('are there', () => {
    expect(tasks.length).toBeGreaterThanOrEqual(3)
  })

  it.each(tasks)('give full points for the right work: $name', async ({ course, place, item }) => {
    const { problems, passed } = await play(course, item, place, 'shared')
    expect(problems).toEqual([])
    expect(passed).toEqual(item.stages.flatMap(({ steps }) => steps.map(({ id }) => id)))
    expect(scoreItem(item, { type: 'task', passed })).toBe(1)
  })
})
