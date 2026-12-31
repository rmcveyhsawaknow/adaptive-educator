import { describe, expect, it } from 'vitest'
import { library, play } from './play'

describe('the two graphs at the end of "Show it and guess what comes next"', () => {
  const { course, assessments, labs } = library.courses.get('show-it-and-guess')!
  const test = assessments.get('show-and-guess-check')!
  const task = test.items.find(({ id }) => id === 't-dots')!
  if (task.type !== 'task') throw new Error('t-dots is not a task')

  it('counts every step when both graphs tell the same', async () => {
    expect((await play(course, task, test.place, 'shared')).problems).toEqual([])
  })

  it.each(['dots-fish', 'dots-cat', 'bar-fish'])(
    'looks again in the lab when %s is undone',
    async (step) => {
      const lab = labs.get('the-pet-show')!
      const { problems, noticed } = await play(course, lab, lab.place, 'shared', step)
      expect(noticed).toBe(true)
      expect(problems).toEqual([])
    },
  )
})
