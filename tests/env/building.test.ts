import { Box3, Vector3, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import { leans, SHEET } from '../../src/env/equipment/building'
import type { World } from '../../src/env/interaction/world'
import { create } from '../../src/env/rooms/workshop'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (id: string, equipment = id, values?: Record<string, number>) => ({
  id,
  name: id.replaceAll('-', ' '),
  equipment,
  values,
})
const site = (...materials: ReturnType<typeof material>[]) =>
  createWorld({ bay: 'site-corner', materials: materials.length ? materials : undefined })
const put = (world: World, thing: string, on: string) => {
  world.perform(`pick-up:${thing}`)
  return world.perform(`receive:${on}`)
}
const choose = (world: World, thing: string, setting: string) => world.perform(`choose.${setting}:${thing}`)

describe('the ladder', () => {
  it('is steady with its foot a quarter of its length away and its locks closed', () => {
    expect([3.4, 3.5, 4, 4.5, 4.6].map(leans)).toEqual(['too-flat', 'right', 'right', 'right', 'too-steep'])
    const world = site(material('ladder', 'extension-ladder', { 'working-length': 22 }))
    const of = (property: string) => world.value('ladder', property)
    expect([of('working-length'), of('pitch'), of('steady')]).toEqual([22, 11, false])
    expect(world.set('ladder', 'foot-out', 5.5)).toMatchObject({ done: false, unsafe: true })
    world.perform('wear:hard-hat')
    world.set('ladder', 'foot-out', 5.5)
    expect([of('pitch'), of('steady')]).toEqual([4, false])
    choose(world, 'ladder', 'locks.locked')
    expect(of('steady')).toBe(true)
    expect(world.set('ladder', 'foot-out', 8).message).toContain('could slide away')
    expect(of('steady')).toBe(false)
  })

  it('tells about a bent rung only to someone who looks closely', () => {
    const world = site(
      material('good', 'extension-ladder'),
      material('bad', 'extension-ladder', { 'bent-rung': 1 }),
    )
    world.perform('wear:hard-hat')
    expect(world.set('bad', 'foot-out', 4).message).not.toContain('bent')
    choose(world, 'bad', 'locks.locked')
    expect(world.value('bad', 'steady')).toBe(false)
    expect(world.perform('inspect:good').message).not.toContain('bent')
    expect(world.perform('inspect:bad').message).toContain('One rung in the lower part is bent')
  })

  it('stays as it is while a tag hangs on it', () => {
    const world = site()
    expect(put(world, 'do-not-use-tag', 'extension-ladder')).toMatchObject({ done: false, unsafe: true })
    world.perform('put-back:do-not-use-tag')
    world.perform('wear:hard-hat')
    expect(put(world, 'do-not-use-tag', 'extension-ladder').done).toBe(true)
    expect(world.value('extension-ladder', 'tagged')).toBe(true)
    expect(world.set('extension-ladder', 'foot-out', 4)).toMatchObject({ done: false, unsafe: true })
    world.perform('pick-up:do-not-use-tag')
    expect(world.value('extension-ladder', 'tagged')).toBe(false)
    expect(world.set('extension-ladder', 'foot-out', 4).done).toBe(true)
  })
})

it('makes the scaffold ready only with a rail at the right height, no gaps and locked wheels', () => {
  const world = site()
  expect(choose(world, 'scaffold', 'planks.full')).toMatchObject({ done: false, unsafe: true })
  world.perform('wear:hard-hat')
  choose(world, 'scaffold', 'planks.full')
  choose(world, 'scaffold', 'wheels.locked')
  const ready = [32, 37, 38, 45, 46].map((rail) => {
    world.set('scaffold', 'top-rail', rail)
    return world.value('scaffold', 'ready')
  })
  expect(ready).toEqual([false, false, true, true, false])
  choose(world, 'scaffold', 'planks.gaps')
  world.set('scaffold', 'top-rail', 42)
  expect(world.value('scaffold', 'ready')).toBe(false)
  choose(world, 'scaffold', 'planks.full')
  choose(world, 'scaffold', 'wheels.free')
  expect(world.value('scaffold', 'ready')).toBe(false)
})

it('reads out each of the 16 sections of the data sheet, and says that the glue is made up', () => {
  const world = site()
  expect(SHEET).toHaveLength(16)
  expect(world.set('data-sheet', 'section', 8).message).toContain('Wear safety goggles.')
  for (const [i, [name, text]] of SHEET.entries()) {
    world.set('data-sheet', 'section', i + 1)
    const { message } = world.perform('inspect:data-sheet')
    expect(message).toContain('made up')
    expect(message).toContain(`${name}, is open. It says: ${text}.`)
    expect(message).not.toContain('..')
  }
})

describe('bringing a crate in', () => {
  const open = () =>
    site(
      material('crate', 'crate', { weight: 85 }),
      material('light', 'crate', { weight: 30 }),
      material('scale', 'floor-scale'),
      material('truck', 'hand-truck'),
    )

  it('weighs it', () => {
    const world = open()
    world.perform('pick-up:scale')
    expect(world.perform('measure:crate').readings).toMatchObject([{ value: 85, text: '85 lb' }])
  })

  it('takes a clear path, and a truck when it is heavy', () => {
    const world = open()
    expect(put(world, 'light', 'site-path')).toMatchObject({ done: false, unsafe: true })
    choose(world, 'site-path', 'cleared.yes')
    expect(world.perform('receive:site-path').done).toBe(true)
    expect(world.value('site-path', 'arrived')).toBe('safe')
    expect(put(world, 'crate', 'site-path')).toMatchObject({ done: false, unsafe: true })
    expect(world.perform('receive:truck').done).toBe(true)
  })

  it('loses a load without a strap, and lets the learner try again', () => {
    const world = open()
    choose(world, 'site-path', 'cleared.yes')
    expect(choose(world, 'truck', 'strapped.yes').done).toBe(false)
    put(world, 'crate', 'truck')
    expect(put(world, 'truck', 'site-path').message).toContain('slid off')
    expect(world.value('site-path', 'arrived')).toBe('slid-off')
    world.perform('pick-up:truck')
    world.perform('put-back:truck')
    choose(world, 'truck', 'strapped.yes')
    expect(world.perform('pick-up:crate')).toMatchObject({ done: false })
    expect(put(world, 'truck', 'site-path').message).toContain('arrives safely')
    expect(world.value('site-path', 'arrived')).toBe('safe')
    choose(world, 'truck', 'strapped.no')
    expect(world.value('site-path', 'arrived')).toBe('safe')
  })

  it('unloads a heavy crate at the end, and frees the truck for the next one', () => {
    const world = open()
    choose(world, 'site-path', 'cleared.yes')
    put(world, 'truck', 'site-path')
    expect(world.value('site-path', 'arrived')).toBe('nothing')
    // Nobody carries it to a truck that is already there.
    expect(put(world, 'crate', 'truck').done).toBe(false)
    world.perform('put-back:crate')
    world.perform('pick-up:truck')
    world.perform('put-back:truck')
    put(world, 'crate', 'truck')
    choose(world, 'truck', 'strapped.yes')
    put(world, 'truck', 'site-path')
    choose(world, 'truck', 'strapped.no')
    expect(put(world, 'crate', 'site-path').done).toBe(true)
    world.perform('pick-up:truck')
    world.perform('put-back:truck')
    expect(world.value('site-path', 'arrived')).toBe('safe')
    // Back at the start it is as heavy as before.
    world.perform('pick-up:crate')
    world.perform('put-back:crate')
    expect(world.value('site-path', 'arrived')).toBe('nothing')
    expect(put(world, 'crate', 'site-path')).toMatchObject({ done: false, unsafe: true })
  })

  it('says that a load lies on the ground, also when another one arrives safely', () => {
    const world = open()
    choose(world, 'site-path', 'cleared.yes')
    put(world, 'crate', 'truck')
    put(world, 'truck', 'site-path')
    expect(world.perform('inspect:truck').message).toContain('slid off it and lies on the ground')
    expect(choose(world, 'truck', 'strapped.yes').done).toBe(false)
    put(world, 'light', 'site-path')
    expect(world.value('site-path', 'arrived')).toBe('slid-off')
  })
})

describe('the picture', () => {
  it('leans both ladders on the roof edge, whatever their settings', async () => {
    const world = site(
      material('one', 'extension-ladder', { 'working-length': 22 }),
      material('two', 'extension-ladder', { 'bent-rung': 1 }),
    )
    const { update, interaction } = await create(
      {} as Parameters<typeof create>[0],
      { bay: 'site-corner' },
      world,
    )
    world.perform('wear:hard-hat')
    const top = (object: Object3D) => {
      object.updateWorldMatrix(true, true)
      return new Box3().setFromObject(object).getSize(new Vector3())
    }
    const { one, two } = interaction.objects
    expect(one!.name).not.toBe('plain-box')
    expect(two!.name).not.toBe('plain-box')
    update!({ delta: 0, elapsed: 0, reducedMotion: true } as Parameters<NonNullable<typeof update>>[0])
    const before = [top(one!), top(two!)]
    for (const id of ['one', 'two']) world.set(id, 'foot-out', 8)
    update!({ delta: 0, elapsed: 0, reducedMotion: true } as Parameters<NonNullable<typeof update>>[0])
    const after = [top(one!), top(two!)]
    // The first one leans sideways, the second one toward the learner.
    expect(after[0]!.x).toBeGreaterThan(before[0]!.x + 0.3)
    expect(after[1]!.z).toBeGreaterThan(before[1]!.z + 0.3)
    for (const { y } of [...before, ...after]) expect(y).toBeGreaterThan(2.1)
  })
})

it('counts any hard hat, and puts a second ladder at the house wherever a lab starts', () => {
  const hats = { ...material('hat', 'hard-hat'), quantity: 2 }
  const world = createWorld({
    bay: 'welding-booth',
    materials: [hats, material('one', 'extension-ladder'), material('two', 'extension-ladder')],
  })
  expect(world.stationOf('two')).toBe('site-corner')
  world.perform('wear:hat-2')
  world.perform('travel:site-corner')
  expect(world.set('two', 'foot-out', 4).done).toBe(true)
})
