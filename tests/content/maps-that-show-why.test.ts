import { expect, it } from 'vitest'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { library, play, studyIn } from './play'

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

it('moves no other building when a learner goes one square at a time', async () => {
  const { environment, ...request } = placeFor(
    { course, place: lab.place, materials: lab.materials, study: studyIn(lab.materials) },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const squares = () =>
    Object.fromEntries(
      ['home', 'school', 'mill']
        .filter((id) => world.placeOf(id).at === 'on')
        .map((id) => [id, [world.value(id, 'across'), world.value(id, 'down')]]),
    )
  for (const { action, target, check } of lab.stages[0]!.steps) {
    if (action === 'place') {
      world.perform(`pick-up:${target}`)
      world.perform('receive:town')
    }
    if (action !== 'set' || check.type !== 'equals') continue
    const goal = Number(check.value)
    while (world.value(target, check.property) !== goal) {
      const { [target]: _, ...others } = squares()
      const now = Number(world.value(target, check.property))
      world.pointAt(target)
      world.set(target, check.property, now + Math.sign(goal - now))
      expect(world.value(target, check.property)).not.toBe(now)
      expect(squares()).toMatchObject(others)
    }
  }
  expect(squares()).toEqual({ home: [2, 3], school: [2, 1], mill: [5, 3] })
})
