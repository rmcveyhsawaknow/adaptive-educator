import { Box3, BoxGeometry, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { buildBoard, loadBoards } from '../../src/env/equipment/board-models'
import { isProp, ON_PLACE, PROP_ABOUT, PROP_TABLE, PROPS } from '../../src/env/equipment/props'
import { stateOf } from '../../src/env/interaction/describe'
import { openWorld, ROOMS } from '../../src/env/registry'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const still = { delta: 0, reducedMotion: true }
const groups = Object.values(PROPS)
const things = groups.flatMap((group) => group.things.map((id) => `thing-${id}`))
const places = groups.flatMap((group) => group.places.map((id) => `place-${id}`))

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

  it('react to what a lab wants there, and lay the rest askew', async () => {
    const world = createWorld({
      materials: [
        ...places.map((equipment, i) => ({ id: `p-${i}`, name: `Place “${i}”`, equipment })),
        { id: 'right', name: 'Right', equipment: things[0]! },
        { id: 'wrong', name: 'Wrong', equipment: things[1]! },
      ],
    })
    world.expect(new Map([['right', new Set(places.map((_, i) => `p-${i}`))]]))
    await loadBoards(world)
    const poses = (model: ReturnType<typeof buildBoard>) =>
      model.object.children[0]!.children[1]!.children.map(({ matrix }, i, all) => {
        all[i]!.updateMatrix()
        return matrix.toArray().join()
      })
    for (const [i, equipment] of places.entries()) {
      const model = buildBoard(world, `p-${i}`, equipment)
      const after = (id: string) => {
        world.perform(`pick-up:${id}`)
        world.perform(`receive:p-${i}`)
        model.update(still)
        const at = world.placeOf(id)
        const turn = model.slots![at.at === 'on' ? at.slot : -1]!.rotation.y
        const pose = poses(model)
        world.perform(`pick-up:${id}`)
        world.perform(`put-back:${id}`)
        model.update(still)
        return { turn, pose }
      }
      // A part that moves or lights up must not take the highlight with it.
      const outlined: unknown[] = []
      model.object.children[0]!.traverse((node) => {
        if (node instanceof Mesh && !node.userData.resizes) outlined.push(node.userData.rim)
      })
      expect(outlined, equipment).toEqual([expect.any(BoxGeometry)])
      model.update(still)
      const before = poses(model)
      expect(after('wrong'), equipment).toEqual({ turn: 0.3, pose: before })
      const { turn, pose } = after('right')
      expect(turn).toBe(0)
      expect(pose, equipment).not.toEqual(before)
      expect(poses(model), equipment).toEqual(before)
    }
  })

  it('have a description that comes with a lab that uses one, and says nothing about being empty', async () => {
    const world = await openWorld(ROOMS['study-nook'], {
      materials: [{ id: 'cave', name: 'Cave “Coldest”', equipment: 'place-ice-cave' }],
    })
    expect(world.thing('cave').about).toBe('A dark cave in a wall of blue ice.')
    expect(Object.keys(PROP_ABOUT).sort()).toEqual([...things, ...places].sort())
    for (const id of Object.keys(PROP_TABLE)) {
      expect(isProp(id)).toBe(true)
      const about = PROP_ABOUT[id]
      expect(typeof about === 'function' ? about() : about, id).not.toMatch(/empty|nothing/i)
    }
  })

  it('say in words what a setting changes in the picture', async () => {
    const place = (id: string, equipment: string, values?: Record<string, number>) => ({
      ...{ id, name: `Place “${id}”`, equipment },
      ...(values && { values }),
    })
    const world = await openWorld(ROOMS['study-nook'], {
      materials: [
        place('whole', 'place-stream'),
        place('broken', 'place-stream', { broken: 1 }),
        place('up', 'place-price'),
        place('down', 'place-price', { down: 1 }),
        place('final', 'place-inspector', { ticks: 2 }),
      ],
    })
    expect(world.thing('whole').about).toContain('whole bridge')
    expect(world.thing('broken').about).toContain('is broken')
    expect(world.thing('up').about).toContain('points up')
    expect(world.thing('down').about).toContain('points down')
    expect(world.thing('final').about).toContain('Both boxes are ticked')
  })
})
