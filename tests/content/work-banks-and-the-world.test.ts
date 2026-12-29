import { expect, it } from 'vitest'
import { library, play } from './play'

const { course, labs } = library.courses.get('work-banks-and-the-world')!
const lab = labs.get('a-day-at-the-port')!

it.each(['set-boxes'])('the lab does not end while the ship has another load: %s', async (step) => {
  const { noticed, problems } = await play(course, lab, lab.place, 'private', step)
  expect(noticed).toBe(true)
  expect(problems).toEqual([])
})
