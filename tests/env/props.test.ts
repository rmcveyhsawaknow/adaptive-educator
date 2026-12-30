import { Box3 } from 'three'
import { describe, expect, it } from 'vitest'
import { buildBoard, loadBoards } from '../../src/env/equipment/board-models'
import { isProp, ON_PLACE, PROPS, PROP_TABLE } from '../../src/env/equipment/props'
import { stateOf } from '../../src/env/interaction/describe'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const still = { delta: 0, reducedMotion: true }
const groups = Object.values(PROPS)
const things = groups.flatMap((group) => Object.keys(group.things))
const places = groups.flatMap((group) => Object.keys(group.places))

describe('the small models of the work table', () => {
  it('are drawn, stand on the table and leave the plate with the words free', async () => {
    const world = createWorld({
      materials: things.map((equipment, i) => ({ id: `t-${i}`, name: `Box “${i}”`, equipment })),
    })
    await loadBoards(world)
    for (const [i, equipment] of things.entries()) {
      const { object } = buildBoard(world, `t-${i}`, equipment)
      const all = new Box3().setFromObject(object)
      expect(all.min.y, equipment).toBeGreaterThan(-0.002)
      const model = new Box3().setFromObject(object.children[1]!)
      expect(model.max.z, equipment).toBeLessThan(0.006)
      expect(model.max.y, equipment).toBeLessThan(0.14)
      expect(Math.max(-model.min.x, model.max.x), equipment).toBeLessThan(0.0925)
    }
  })

  it('go to every place, up to six on one, and each place says what it holds', async () => {
    const world = createWorld({
      materials: [
        ...places.map((equipment, i) => ({ id: `p-${i}`, name: `Place “${i}”`, equipment })),
        ...things
          .slice(0, ON_PLACE + 1)
          .map((equipment, i) => ({ id: `t-${i}`, name: `T ${i}`, equipment })),
      ],
    })
    await loadBoards(world)
    for (const [i, equipment] of places.entries()) {
      const model = buildBoard(world, `p-${i}`, equipment)
      expect(new Box3().setFromObject(model.object).min.y, equipment).toBeGreaterThan(-0.002)
      expect(model.slots).toHaveLength(ON_PLACE)
    }
    const first = buildBoard(world, 'p-0', places[0]!)
    for (let i = 0; i < ON_PLACE; i++) {
      world.perform(`pick-up:t-${i}`)
      world.perform('receive:p-0')
    }
    first.update(still)
    const xs = first.slots!.map(({ position }) => position.x)
    expect(new Set(xs).size).toBe(ON_PLACE)
    expect(stateOf(world, world.thing('p-0')).join(' ')).toContain('t 0')
    world.perform(`pick-up:t-${ON_PLACE}`)
    expect(world.actionsFor('p-0').some(({ id }) => id === 'receive:p-0')).toBe(false)
  })

  it('have a description that says nothing about being empty', () => {
    for (const [id, { about }] of Object.entries(PROP_TABLE)) {
      expect(isProp(id)).toBe(true)
      expect(about, id).not.toMatch(/empty|nothing/i)
    }
  })
})
