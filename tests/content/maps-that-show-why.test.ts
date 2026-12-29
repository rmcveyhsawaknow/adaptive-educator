import { expect, it } from 'vitest'
import { library, play } from './play'

const { course, labs } = library.courses.get('maps-that-show-why')!
const lab = labs.get('a-town-and-the-world')!

it.each(['home-across', 'home-down', 'school-across', 'mill-down', 'mill-across', 'cover'])(
  'the lab does not end while a setting was changed after its step: %s',
  async (step) => {
    const { noticed, problems } = await play(course, lab, lab.place, 'private', step)
    expect(noticed).toBe(true)
    expect(problems).toEqual([])
  },
)
