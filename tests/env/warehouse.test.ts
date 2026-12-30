import { Box3, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { create } from '../../src/env/rooms/workshop'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (id: string, equipment = id, values?: Record<string, number>) => ({
  id,
  name: id.replaceAll('-', ' '),
  equipment,
  values,
})
const warehouse = (...materials: ReturnType<typeof material>[]) =>
  createWorld({
    bay: 'warehouse-corner',
    materials: [material('light', 'carton'), material('heavy', 'carton', { weight: 60 }), ...materials],
  })
const put = (world: World, thing: string, on: string) => {
  world.perform(`pick-up:${thing}`)
  return world.perform(`receive:${on}`)
}
const choose = (world: World, thing: string, setting: string) => world.perform(`choose.${setting}:${thing}`)
/** The jack is in the hand, with the pallet on its raised forks. */
const lift = (world: World) => {
  world.perform('pick-up:pallet-jack')
  world.perform('use:pallet')
  choose(world, 'pallet-jack', 'forks.up')
}

describe('the pallet', () => {
  it('moves only on the raised forks of the jack, and stays where they let it down', () => {
    const world = warehouse()
    expect(world.perform('pick-up:pallet')).toMatchObject({ done: false })
    world.perform('pick-up:pallet-jack')
    expect(world.perform('use:pallet').message).toContain('still stands on the floor')
    expect(world.perform('receive:rack-bottom')).toMatchObject({ done: false })
    choose(world, 'pallet-jack', 'forks.up')
    expect(world.perform('receive:rack-bottom').done).toBe(true)
    expect(world.value('rack-bottom', 'arrived')).toBe('still-raised')
    choose(world, 'pallet-jack', 'forks.down')
    expect(world.value('rack-bottom', 'arrived')).toBe('safe')
    expect(world.perform('pick-up:pallet-jack').message).toContain('The pallet stays where it is.')
    world.perform('put-back:pallet-jack')
    expect(world.placeOf('pallet')).toMatchObject({ at: 'on', id: 'rack-bottom' })
    expect(world.value('rack-bottom', 'load')).toBe(40)
  })

  it('stays where it was when the jack goes back before it was raised', () => {
    const world = warehouse()
    world.perform('pick-up:pallet-jack')
    world.perform('use:pallet')
    world.perform('put-back:pallet-jack')
    expect(world.placeOf('pallet').at).toBe('home')
    lift(world)
    world.perform('receive:rack-bottom')
    choose(world, 'pallet-jack', 'forks.down')
    world.perform('pick-up:pallet-jack')
    world.perform('use:pallet')
    // Picking up something else puts the jack back as well.
    world.perform('pick-up:light')
    expect(world.placeOf('pallet')).toMatchObject({ at: 'on', id: 'rack-bottom' })
    expect(world.held).toBe('light')
  })

  it('needs its cartons wrapped on the way, and gives none away then', () => {
    const world = warehouse()
    expect(choose(world, 'pallet', 'wrapped.yes').done).toBe(false)
    put(world, 'heavy', 'pallet')
    expect(world.value('pallet', 'weight')).toBe(100)
    lift(world)
    expect(world.value('pallet-jack', 'forks')).toBe('down')
    world.perform('put-back:pallet-jack')
    choose(world, 'pallet', 'wrapped.yes')
    expect(world.perform('pick-up:heavy').done).toBe(false)
    expect(put(world, 'light', 'pallet').done).toBe(false)
    lift(world)
    expect(world.perform('receive:rack-bottom').done).toBe(true)
    expect(world.value('rack-bottom', 'load')).toBe(100)
    // A raised pallet does not set off with loose cartons either.
    choose(world, 'pallet', 'wrapped.no')
    expect(world.perform('pick-up:pallet-jack').message).toContain('loose')
  })

  it('never goes back to a place that it has left', () => {
    const world = warehouse()
    choose(world, 'loading-dock', 'blocks.set')
    put(world, 'dock-plate', 'loading-dock')
    lift(world)
    world.perform('receive:loading-dock')
    expect(world.noteOf('loading-dock')).toContain(
      'in the trailer stands the pallet, still on raised forks',
    )
    expect(world.perform('pick-up:pallet-jack').done).toBe(true)
    expect(world.perform('put-back:pallet-jack').message).toContain('The pallet came along')
    choose(world, 'pallet-jack', 'forks.down')
    world.perform('pick-up:pallet-jack')
    world.perform('put-back:pallet-jack')
    expect(world.placeOf('pallet').at).toBe('home')
    expect(world.value('loading-dock', 'arrived')).toBe('nothing')
  })

  it('in the rack counts as the rack, for what is put on it', () => {
    const world = warehouse()
    lift(world)
    world.perform('receive:rack-bottom')
    choose(world, 'pallet-jack', 'forks.down')
    world.perform('pick-up:pallet-jack')
    world.perform('use:pallet')
    expect(world.value('rack-bottom', 'load')).toBe(40)
    world.perform('put-back:pallet-jack')
    expect(put(world, 'heavy', 'pallet')).toMatchObject({ done: false, unsafe: true })
    put(world, 'barrier', 'pallet-rack')
    expect(put(world, 'light', 'pallet').message).toContain('closed off by the barrier')
  })

  it('has one jack at a time, and a jack has one pallet', () => {
    const world = warehouse(
      material('pallet'),
      material('other', 'pallet'),
      material('pallet-jack'),
      material('second', 'pallet-jack'),
    )
    world.perform('pick-up:second')
    world.perform('use:pallet')
    expect(world.perform('use:other').done).toBe(false)
    choose(world, 'second', 'forks.up')
    world.perform('put-back:second')
    world.perform('pick-up:pallet-jack')
    expect(world.perform('use:pallet').done).toBe(false)
  })
})

it('compares the levels of the rack, and leaves the judging to the learner', () => {
  const world = warehouse(material('rack-top', 'rack-top', { limit: 20 }))
  expect(world.value('pallet-rack', 'most-weight')).toBe('nowhere')
  expect(put(world, 'heavy', 'rack-middle')).toMatchObject({ done: false, unsafe: true })
  expect(put(world, 'light', 'rack-top').message).toContain('more than the 20 lb')
  expect(world.value('pallet-rack', 'most-weight')).toBe('top')
  expect(world.value('pallet-rack', 'over-limit')).toBe(true)
  put(world, 'light', 'rack-bottom')
  expect(world.value('pallet-rack', 'most-weight')).toBe('bottom')
  expect(world.value('pallet-rack', 'over-limit')).toBe(false)
})

it('lets nobody load a rack with a bent post, and closes a rack off', () => {
  const world = warehouse(material('rack', 'pallet-rack', { 'bent-post': 1 }))
  expect(world.noteOf('rack')).not.toContain('bent')
  expect(world.perform('inspect:rack').message).toContain('One of the front posts is bent')
  expect(put(world, 'light', 'rack-bottom')).toMatchObject({ done: false, unsafe: true })
  expect(put(world, 'barrier', 'rack').done).toBe(true)
  expect(world.value('rack', 'closed-off')).toBe(true)

  const sound = warehouse()
  put(sound, 'barrier', 'pallet-rack')
  expect(put(sound, 'light', 'rack-bottom')).toMatchObject({ done: false })
})

it('wants the walkway clear before something is brought along it', () => {
  const world = warehouse()
  expect(put(world, 'light', 'walkway')).toMatchObject({ done: false, unsafe: true })
  choose(world, 'walkway', 'cleared.yes')
  world.perform('receive:walkway')
  expect(world.value('walkway', 'arrived')).toBe('safe')
})

describe('the loading dock', () => {
  it('is ready with blocks at the wheels and the plate over the gap, and is taken apart in one order', () => {
    const world = warehouse()
    const dock = (property: string) => world.value('loading-dock', property)
    expect(put(world, 'dock-plate', 'loading-dock')).toMatchObject({ done: false, unsafe: true })
    choose(world, 'loading-dock', 'blocks.set')
    lift(world)
    expect(world.perform('receive:loading-dock').message).toContain('gap')
    expect(put(world, 'dock-plate', 'loading-dock').done).toBe(true)
    expect(dock('ready')).toBe(true)
    expect(put(world, 'pallet-jack', 'loading-dock').done).toBe(true)
    expect(world.perform('pick-up:dock-plate').message).toContain('still in the trailer')
    choose(world, 'pallet-jack', 'forks.down')
    put(world, 'barrier', 'loading-dock')
    expect(world.perform('pick-up:pallet-jack').message).toContain('closed off')
    world.perform('pick-up:barrier')
    world.perform('pick-up:pallet-jack')
    world.perform('put-back:pallet-jack')
    expect(dock('arrived')).toBe('safe')
    expect(choose(world, 'loading-dock', 'blocks.away')).toMatchObject({ done: false, unsafe: true })
    expect(choose(world, 'loading-dock', 'door.closed').done).toBe(false)
    world.perform('pick-up:dock-plate')
    expect(choose(world, 'loading-dock', 'blocks.away').done).toBe(false)
    choose(world, 'loading-dock', 'door.closed')
    expect(dock('can-leave')).toBe(false)
    choose(world, 'loading-dock', 'blocks.away')
    expect(dock('can-leave')).toBe(true)
  })

  it('without a trailer is a hole in the wall, which a barrier or the door closes', () => {
    const make = () => warehouse(material('loading-dock', 'loading-dock', { 'no-trailer': 1 }))
    const world = make()
    expect(world.perform('inspect:loading-dock').message).toContain('No trailer')
    expect(put(world, 'dock-plate', 'loading-dock')).toMatchObject({ done: false, unsafe: true })
    put(world, 'barrier', 'loading-dock')
    expect(world.value('loading-dock', 'closed-off')).toBe(true)
    const other = make()
    choose(other, 'loading-dock', 'door.closed')
    expect(other.value('loading-dock', 'closed-off')).toBe(true)
    expect(other.value('loading-dock', 'can-leave')).toBe(false)
    expect(choose(other, 'loading-dock', 'door.open')).toMatchObject({ done: false, unsafe: true })
  })
})

it('draws the pallet on the raised forks, and the plate at the gap in front of the trailer', async () => {
  const world = warehouse()
  const { update, interaction } = await create(
    {} as Parameters<typeof create>[0],
    { bay: 'warehouse-corner' },
    world,
  )
  const draw = () =>
    update!({ delta: 0, elapsed: 0, reducedMotion: true } as Parameters<NonNullable<typeof update>>[0])
  const { objects, slots } = interaction
  for (const id of ['pallet', 'pallet-jack', 'barrier', 'loading-dock', 'light'])
    expect(objects[id]!.name, id).not.toBe('plain-box')
  const forks = () => slots!['pallet-jack']![0]!.position.y
  draw()
  expect(forks()).toBe(0)
  choose(world, 'pallet-jack', 'forks.up')
  draw()
  expect(forks()).toBeGreaterThan(0.03)
  choose(world, 'loading-dock', 'blocks.set')
  put(world, 'dock-plate', 'loading-dock')
  draw()
  const inWorld = (object: Object3D) => new Box3().setFromObject(object)
  const plate = slots!['loading-dock']![0]!
  expect(plate.position.z).toBeLessThan(-1.75)
  expect(inWorld(objects['loading-dock']!).min.z).toBeLessThan(-2.5)
})
