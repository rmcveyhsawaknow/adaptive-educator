import { Box3 } from 'three'
import { describe, expect, it } from 'vitest'
import { stateOf } from '../../src/env/interaction/describe'
import { buildTown } from '../../src/env/equipment/town-models'
import { side, TOWN_TABLE } from '../../src/env/equipment/town'
import { ProcedureSession } from '../../src/env/procedure/session'
import { createWorld } from '../../src/env/rooms/classroom.world'
import type { World } from '../../src/env/interaction/world'

const one = (id: string, equipment: string, values?: Record<string, number>) => ({
  id,
  name: id,
  equipment,
  quantity: 1,
  values,
})
const MATERIALS = [
  one('map', 'town-map', { river: 3 }),
  one('home', 'town-house'),
  one('flats', 'town-apartments'),
  one('school', 'town-school'),
  one('park', 'town-park'),
]
const town = () => createWorld({ materials: MATERIALS })
const put = (world: World, id: string) => {
  world.perform(`pick-up:${id}`)
  return world.perform('receive:map').message
}
const move = (world: World, id: string, column: number, row: number) => {
  world.set(id, 'down', row)
  return world.set(id, 'across', column).message
}
const at = (world: World, id: string) => ['across', 'down'].map((property) => world.value(id, property))

describe('the town map', () => {
  it('lays each piece on a free square, and never in the river', () => {
    const world = town()
    for (const id of ['home', 'flats', 'school']) put(world, id)
    expect(['home', 'flats', 'school'].map((id) => at(world, id))).toEqual([
      [1, 1],
      [2, 1],
      [4, 1],
    ])
    // Over the river, in both directions
    expect(world.actions.find(({ id }) => id === 'raise.across:flats')!.label).toBe('Move it to the east')
    expect(world.perform('raise.across:flats').message).toMatch(
      /^The flats is on D1\. It changed places with the school, which is now on B1\./,
    )
    expect(at(world, 'school')).toEqual([2, 1])
    world.perform('lower.across:flats')
    expect(at(world, 'flats')).toEqual([2, 1])
    world.set('flats', 'across', 3)
    expect(at(world, 'flats')).toEqual([4, 1])
  })

  it('tells where a piece is, what is beside it and how far the homes are', () => {
    const world = town()
    for (const id of ['home', 'school', 'park']) put(world, id)
    expect(move(world, 'school', 1, 2)).toContain('The school is on A2. Beside it: the home to the north.')
    expect(move(world, 'park', 6, 4)).toContain('The park is on F4. The nearest home is 8 blocks away.')
    expect(world.value('map', 'farthest-park')).toBe(8)
    expect(world.value('map', 'nearest-park')).toBe(8)
    expect(world.value('map', 'school-from-park')).toBe('northwest')
    expect(world.value('map', 'park-from-house')).toBe('southeast')
    expect(stateOf(world, world.thing('map')).join()).toContain('A1: home; A2: school; F4: park')
  })

  it('keeps two maps apart', () => {
    const world = createWorld({ materials: [...MATERIALS, one('other', 'town-map')] })
    put(world, 'home')
    world.perform('pick-up:park')
    expect(world.perform('receive:other').message).toMatch(/The park is on A1\.$/)
    expect(['map', 'other'].map((id) => world.value(id, 'pieces'))).toEqual([1, 1])
  })

  it('has no distance to what is not there', () => {
    const world = town()
    expect(['farthest-park', 'nearest-park', 'pieces'].map((p) => world.value('map', p))).toEqual([
      99, 0, 0,
    ])
    put(world, 'home')
    put(world, 'park')
    expect(world.value('map', 'farthest-park')).toBe(1)
    put(world, 'flats')
    expect(world.value('map', 'farthest-park')).toBe(2)
    world.perform('pick-up:park')
    expect(world.value('map', 'farthest-park')).toBe(99)
    expect(at(world, 'park')).toEqual([0, 0])
  })

  it('names directions with north at the top', () => {
    const middle = { column: 3, row: 3 }
    expect(
      [
        [3, 1],
        [5, 3],
        [1, 4],
      ].map(([column, row]) => side({ column: column!, row: row! }, middle)),
    ).toEqual(['north', 'east', 'southwest'])
  })

  it('is played and scored in a lab', () => {
    const world = town()
    const session = new ProcedureSession({
      procedure: {
        goal: 'Every home has a park nearby.',
        materials: MATERIALS,
        stages: [
          {
            id: 'plan',
            title: 'Plan',
            ordered: true,
            steps: [
              {
                id: 'near',
                instruction: 'Lay out the town so that no home is more than 2 blocks from the park.',
                action: 'set',
                target: 'map',
                check: { type: 'range', property: 'farthest-park', min: 1, max: 2 },
              },
            ],
          },
        ],
        hazards: [],
      },
      place: { course: 'cities', type: 'lab', activity: 'plan' },
      skills: [],
      difficulty: 0,
      guidance: 'guided',
      now: () => 0,
    })
    session.attach(world)
    session.begin()
    for (const id of ['home', 'flats', 'park']) put(world, id)
    session.check()
    expect(session.feedback?.kind).toBe('miss')
    move(world, 'park', 1, 2)
    session.check()
    expect(session.result).toBeTruthy()
  })
})

it('has a model for each piece that fits on its square', () => {
  const world = town()
  for (const equipment of Object.keys(TOWN_TABLE).filter((id) => id !== 'town-map')) {
    const { min, max } = new Box3().setFromObject(buildTown(world, 'home', equipment).object)
    expect(Math.max(max.x - min.x, max.z - min.z), equipment).toBeLessThan(0.1)
    expect(min.y, equipment).toBeGreaterThan(-0.002)
  }
})
