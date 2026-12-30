import { expect, it } from 'vitest'
import { goToWork } from '../../src/app/lab/start'
import { STUDY_STAND } from '../../src/env/equipment/order'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { library } from './play'

/** The rule of docs/environments/labs.md, over every lab that has a study model. */
it('every lab with a model opens there, and Start leads to the first thing it needs', async () => {
  let labs = 0
  for (const { course, labs: own } of library.courses.values())
    for (const lab of own.values()) {
      const shown = lab.materials.find(({ model }) => model !== undefined)
      if (!shown) continue
      labs++
      const { id, name } = shown
      const study = { id, name, model: library.models.get(shown.model!)!, media: (file: string) => file }
      const place = placeFor(
        { course, place: lab.place, materials: lab.materials, study, modelFirst: true },
        { space: 'shared' },
      )
      const world = await openWorld(roomFor(place.environment).room, place)
      const key = `${course.id}.${lab.id}`
      expect(world.station, key).toBe(STUDY_STAND)
      goToWork(world, lab, 'guided')
      const step = lab.stages[0]!.steps[0]!
      if (step.find) continue
      const needed = step.with ?? step.target
      const things = world.things.filter((thing) => thing.id === needed || thing.material === needed)
      if (things.length)
        expect(
          things.map((thing) => world.stationOf(thing.id)),
          key,
        ).toContain(world.station)
    }
  expect(labs).toBeGreaterThan(150)
})

it('no lab opens where there is nothing to work with', async () => {
  for (const { course, labs } of library.courses.values())
    for (const { id, place: at, materials } of labs.values()) {
      if (materials.some(({ model }) => model !== undefined)) continue
      const place = placeFor({ course, place: at, materials, modelFirst: true }, { space: 'shared' })
      const world = await openWorld(roomFor(place.environment).room, place)
      const own = world.things.filter((thing) =>
        materials.some(({ id }) => id === (thing.material ?? thing.id)),
      )
      const stations = own.map(({ id }) => world.stationOf(id))
      if (stations.some((station) => station !== null))
        expect(stations, `${course.id}.${id}`).toContain(world.station)
    }
})
