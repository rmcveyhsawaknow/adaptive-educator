import { describe, expect, it } from 'vitest'
import { gasCut, millFinish, plasmaCut, spotsOn } from '../../src/env/equipment/metal'
import type { World } from '../../src/env/interaction/world'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (id: string, equipment = id, values?: Record<string, number>) => ({
  id,
  name: id.replaceAll('-', ' '),
  equipment,
  values,
})
const wear = (world: World, ...gear: string[]) => {
  const back = world.station
  world.perform('travel:gear-wall')
  for (const id of gear) world.perform(`wear:${id}`)
  world.perform(`travel:${back}`)
}
const choose = (world: World, thing: string, setting: string) => world.perform(`choose.${setting}:${thing}`)
const toggle = (world: World, thing: string) => world.perform(`switch.on:${thing}`)
/** Picks a tool up, uses it, and puts it back. */
const use = (world: World, tool: string, target: string, action = 'use') => {
  const taken = world.perform(`pick-up:${tool}`)
  if (!taken.done) return taken
  const outcome = world.perform(`${action}:${target}`)
  world.perform(`put-back:${tool}`)
  return outcome
}
const put = (world: World, thing: string, on: string) => {
  world.perform(`pick-up:${thing}`)
  return world.perform(`receive:${on}`)
}
const NO = { done: false }
const UNSAFE = { done: false, unsafe: true }

describe('the drill press', () => {
  const shop = () => {
    const world = createWorld({ bay: 'metal-shop' })
    wear(world, 'safety-glasses')
    return world
  }
  const drill = (world: World, bit: string, speed: number) => {
    put(world, 'metal-plate', 'drill-press')
    for (const setting of ['held.in-vise', 'guard.down'])
      if (world.actionsFor('drill-press').some(({ id }) => id === `choose.${setting}:drill-press`))
        choose(world, 'drill-press', setting)
    if (world.value('drill-press', 'bit') !== bit) choose(world, 'drill-press', `bit.${bit}`)
    world.set('drill-press', 'speed', speed)
    toggle(world, 'drill-press')
    const outcome = choose(world, 'drill-press', 'lever.down')
    choose(world, 'drill-press', 'lever.up')
    toggle(world, 'drill-press')
    return outcome
  }
  const mark = (world: World, x: number, punch = true) => {
    world.set('metal-plate', 'mark-x', x)
    use(world, 'scriber', 'metal-plate')
    if (punch) use(world, 'center-punch', 'metal-plate')
  }

  it('starts only with a held plate, the guard down and no gloves', () => {
    const world = shop()
    put(world, 'metal-plate', 'drill-press')
    expect(toggle(world, 'drill-press')).toMatchObject(UNSAFE)
    choose(world, 'drill-press', 'guard.down')
    expect(toggle(world, 'drill-press').message).toContain('Put it in the vise first')
    choose(world, 'drill-press', 'held.in-vise')
    expect(choose(world, 'drill-press', 'lever.down').message).toContain('Switch on')
    wear(world, 'work-gloves')
    expect(toggle(world, 'drill-press').message).toContain('Take off the work gloves')
    world.perform('take-off:work-gloves')
    expect(toggle(world, 'drill-press').done).toBe(true)
    expect(choose(world, 'drill-press', 'lever.down').message).toContain('no mark')
    expect(choose(world, 'drill-press', 'held.by-hand')).toMatchObject(UNSAFE)
    expect(world.perform('pick-up:metal-plate')).toMatchObject(UNSAFE)
  })

  it('drills two holes where they were marked, and lets go of the plate', () => {
    const world = shop()
    mark(world, 0.75)
    expect(drill(world, 'for-thread', 1900).message).toContain('the hole is clean')
    world.perform('pick-up:metal-plate')
    expect(world.value('drill-press', 'held')).toBe('by-hand')
    world.perform('put-back:metal-plate')
    mark(world, 3)
    expect(world.value('metal-plate', 'holes')).toBe(1)
    expect(drill(world, 'for-thread', 3500).message).toContain('too fast')
    const of = (property: string) => world.value('metal-plate', property)
    expect([of('holes'), of('hole-1-x'), of('hole-2-x'), of('hole-2-size'), of('burrs')]).toEqual([
      2,
      0.75,
      3,
      0.201,
      true,
    ])
  })

  it('slides without a dent, and the place moves along', () => {
    const world = shop()
    mark(world, 1, false)
    expect(drill(world, 'small', 3000).message).toContain('slides 1/16 inch')
    expect(world.value('metal-plate', 'hole-1-x')).toBe(1.0625)
    expect(world.value('metal-plate', 'mark-x')).toBe(1)
    // At the right end it slides the other way.
    mark(world, 3.5, false)
    drill(world, 'small', 3000)
    expect(world.value('metal-plate', 'hole-2-x')).toBe(3.4375)
    choose(world, 'metal-plate', 'piece.new-one')
    const of = (property: string) => world.value('metal-plate', property)
    expect([of('holes'), of('marked'), of('burrs'), of('piece')]).toEqual([0, false, false, 'this-one'])
  })

  it('keeps everything in place while the bit is down', () => {
    const world = shop()
    mark(world, 1)
    drill(world, 'small', 3000)
    toggle(world, 'drill-press')
    choose(world, 'drill-press', 'lever.down')
    toggle(world, 'drill-press')
    expect(choose(world, 'drill-press', 'bit.quarter-inch').message).toContain('still down')
    expect(world.set('metal-plate', 'mark-x', 2).message).toContain('still down')
    expect(world.perform('pick-up:metal-plate')).toMatchObject(NO)
    choose(world, 'drill-press', 'lever.up')
    expect(world.perform('pick-up:metal-plate').done).toBe(true)
  })

  it('takes a thread only in a hole of the right size, and with turns back', () => {
    const world = shop()
    mark(world, 1)
    expect(use(world, 'hand-tap', 'metal-plate')).toMatchObject(NO)
    drill(world, 'small', 3000)
    expect(use(world, 'hand-tap', 'metal-plate').message).toContain('would break')
    expect(drill(world, 'for-thread', 1900).message).toContain('the hole is clean')
    expect(use(world, 'hand-tap', 'metal-plate').message).toContain('chips jam')
    expect(world.value('metal-plate', 'tapped')).toBe(0)
    choose(world, 'hand-tap', 'turn-back.yes')
    expect(use(world, 'hand-tap', 'metal-plate').message).toContain('clean thread')
    expect(world.value('metal-plate', 'tapped')).toBe(1)
    // A wider bit takes the thread away again.
    drill(world, 'quarter-inch', 1500)
    expect(world.value('metal-plate', 'tapped')).toBe(0)
    expect(use(world, 'hand-tap', 'metal-plate').message).toContain('too wide')
    expect(spotsOn(world, 'metal-plate')).toHaveLength(1)
  })
})

it('starts the grinder only with narrow gaps, and leaves the burrs to a file', () => {
  const world = createWorld({ bay: 'metal-shop' })
  wear(world, 'safety-glasses')
  world.set('bench-grinder', 'rest-gap', 0.125)
  expect(toggle(world, 'bench-grinder')).toMatchObject(UNSAFE)
  world.set('bench-grinder', 'tongue-gap', 0.25)
  expect(world.value('bench-grinder', 'safe-gaps')).toBe(true)
  expect(use(world, 'metal-plate', 'bench-grinder').message).toContain('Switch on')
  toggle(world, 'bench-grinder')
  expect(world.set('bench-grinder', 'rest-gap', 0.0625)).toMatchObject(UNSAFE)
  expect(use(world, 'metal-plate', 'bench-grinder').done).toBe(true)
  expect(world.value('metal-plate', 'sharp-edges')).toBe(false)
})

describe('the mill', () => {
  it('leaves a smooth face only with the right speed, feed and depth', () => {
    expect(millFinish(800, 6, 0.1)).toBe('smooth')
    expect(millFinish(2500, 20, 0.1)).toBe('burned')
    expect(millFinish(300, 3, 0.1)).toBe('torn')
    expect(millFinish(800, 20, 0.1)).toBe('torn')
    expect(millFinish(800, 1, 0.1)).toBe('burned')
    expect(millFinish(800, 6, 0.15)).toBe('wavy')
  })

  it('takes a layer off a clamped plate, and never all of it', () => {
    const world = createWorld({ bay: 'metal-shop' })
    wear(world, 'safety-glasses')
    put(world, 'metal-plate', 'mill')
    expect(toggle(world, 'mill')).toMatchObject(UNSAFE)
    choose(world, 'mill', 'clamped.yes')
    world.set('mill', 'speed', 800)
    world.set('mill', 'feed', 6)
    world.set('mill', 'depth', 0.1)
    toggle(world, 'mill')
    choose(world, 'mill', 'table.past-the-cutter')
    expect(world.value('metal-plate', 'thickness')).toBe(0.15)
    choose(world, 'mill', 'table.at-the-start')
    choose(world, 'mill', 'table.past-the-cutter')
    expect(world.value('metal-plate', 'thickness')).toBe(0.05)
    choose(world, 'mill', 'table.at-the-start')
    expect(choose(world, 'mill', 'table.past-the-cutter')).toMatchObject(NO)
  })
})

describe('cutting', () => {
  const bay = (values?: Record<string, number>) => {
    const world = createWorld({
      bay: 'cutting-bay',
      materials: [
        material('set', 'gas-cutting-set', values),
        material('spray', 'leak-spray'),
        material('lighter', 'spark-lighter'),
      ],
    })
    wear(world, 'welding-gloves', 'welding-jacket')
    return world
  }
  const open = (world: World) => {
    for (const valve of ['oxygen-valve', 'fuel-valve']) choose(world, 'set', `${valve}.open`)
  }

  it('does not light with loose cylinders, untested joints or a leak', () => {
    const world = bay({ 'loose-joint': 1 })
    expect(use(world, 'lighter', 'set').message).toContain('cutting bay')
    world.perform('wear:cutting-goggles')
    open(world)
    expect(use(world, 'lighter', 'set').message).toContain('Chain the cylinders')
    choose(world, 'set', 'cylinders.chained')
    expect(use(world, 'lighter', 'set').message).toContain('Test them')
    expect(use(world, 'spray', 'set').message).toContain('Bubbles')
    expect(use(world, 'lighter', 'set').message).toContain('leaks out')
    expect(choose(world, 'set', 'joints.tightened')).toMatchObject(UNSAFE)
    for (const valve of ['oxygen-valve', 'fuel-valve']) choose(world, 'set', `${valve}.closed`)
    choose(world, 'set', 'joints.tightened')
    expect(world.value('set', 'leak')).toBe('untested')
    expect(use(world, 'spray', 'set')).toMatchObject(NO)
    open(world)
    expect(use(world, 'spray', 'set').message).toContain('No bubbles')
    expect(use(world, 'lighter', 'set').done).toBe(true)
    expect(world.value('set', 'flame')).toBe('sooty')
    // The gear stays on while it burns.
    expect(world.perform('take-off:cutting-goggles')).toMatchObject(UNSAFE)
    choose(world, 'set', 'fuel-valve.closed')
    expect(world.value('set', 'flame')).toBe('off')
    expect(world.perform('take-off:cutting-goggles').done).toBe(true)
  })

  it('has a flame that follows the gas, and lets go of the lever when it goes out', () => {
    const world = bay({ aluminum: 1 })
    world.perform('wear:cutting-goggles')
    choose(world, 'set', 'cylinders.chained')
    open(world)
    world.set('set', 'fuel-pressure', 0)
    expect(use(world, 'spray', 'set')).toMatchObject(NO)
    world.set('set', 'fuel-pressure', 4)
    use(world, 'spray', 'set')
    use(world, 'lighter', 'set')
    world.set('set', 'oxygen-pressure', 0)
    expect(choose(world, 'set', 'flame.neutral')).toMatchObject(NO)
    world.set('set', 'oxygen-pressure', 30)
    choose(world, 'set', 'flame.neutral')
    expect(world.value('set', 'cut-quality')).toBe('untried')
    const { message } = choose(world, 'set', 'cutting-lever.pressed')
    expect(message).toContain('does not change color')
    expect(message).not.toContain('glows')
    expect(world.value('set', 'cut-quality')).toBe('no-cut')
    expect(world.set('set', 'oxygen-pressure', 40)).toMatchObject(NO)
    choose(world, 'set', 'fuel-valve.closed')
    expect([world.value('set', 'flame'), world.value('set', 'cutting-lever')]).toEqual(['off', 'released'])
  })

  it('keeps acetylene at 15 psi or less, and lights no flame without the lighter', () => {
    const world = bay()
    expect(world.set('set', 'fuel-pressure', 16)).toMatchObject(UNSAFE)
    expect(world.set('set', 'fuel-pressure', 15).done).toBe(true)
    expect(choose(world, 'set', 'flame.neutral')).toMatchObject(NO)
    expect(choose(world, 'set', 'cutting-lever.pressed')).toMatchObject(NO)
  })

  it('judges a cut by its flame, its pressures and its metal', () => {
    const good = { oxygen: 30, fuel: 3, flame: 'neutral', metal: 'mild steel' }
    const of = (change: Partial<typeof good>) => gasCut({ ...good, ...change }).quality
    expect([of({}), of({ oxygen: 20 }), of({ oxygen: 45 }), of({ fuel: 8 }), of({ fuel: 2 })]).toEqual([
      'clean',
      'ragged',
      'wide',
      'ragged',
      'no-cut',
    ])
    expect([of({ flame: 'sooty' }), of({ flame: 'sharp' }), of({ metal: 'aluminum' })]).toEqual([
      'no-cut',
      'ragged',
      'no-cut',
    ])
    expect(
      [
        [45, 50, 90],
        [20, 50, 90],
        [45, 100, 90],
        [45, 20, 90],
        [60, 50, 90],
        [45, 50, 60],
        [45, 50, 110],
      ].map(([amperage, speed, air]) => plasmaCut(amperage!, speed!, air!).quality),
    ).toEqual(['clean', 'not-through', 'not-through', 'slag', 'wide', 'ragged', 'ragged'])
    // Where the sparks go tells the speed: they slant back at the right one, and fall straight down when it is too slow.
    expect(plasmaCut(45, 50, 90).message).toMatch(/slant back a little/)
    expect(plasmaCut(45, 20, 90).message).toMatch(/straight down.*too slowly/)
    expect(plasmaCut(45, 100, 90).message).toMatch(/blow back at you.*too fast/)
  })

  it('opens no cylinder beside a burning plasma arc, and says why', () => {
    const world = createWorld({ bay: 'cutting-bay' })
    wear(world, 'welding-helmet', 'welding-gloves', 'welding-jacket')
    toggle(world, 'plasma-cutter')
    choose(world, 'plasma-cutter', 'trigger.pressed')
    for (const [valve, why] of [
      ['oxygen-valve', 'In air with too much oxygen'],
      ['fuel-valve', 'The arc would light it'],
    ] as const) {
      const refused = choose(world, 'gas-cutting-set', `${valve}.open`)
      expect(refused).toMatchObject(UNSAFE)
      expect(refused.message).toContain(why)
      expect(refused.message).toContain('Switch off the plasma cutter first.')
      expect(world.value('gas-cutting-set', valve)).toBe('closed')
    }
    // What the message asks for is enough.
    expect(toggle(world, 'plasma-cutter').done).toBe(true)
    expect(choose(world, 'gas-cutting-set', 'fuel-valve.open').done).toBe(true)
  })

  it('cuts with plasma behind a helmet, and changes nothing while the trigger is pressed', () => {
    const world = createWorld({ bay: 'cutting-bay' })
    expect(toggle(world, 'plasma-cutter')).toMatchObject(UNSAFE)
    wear(world, 'welding-helmet', 'welding-gloves', 'welding-jacket')
    expect(choose(world, 'plasma-cutter', 'trigger.pressed')).toMatchObject(NO)
    toggle(world, 'plasma-cutter')
    choose(world, 'plasma-cutter', 'trigger.pressed')
    expect(world.value('plasma-cutter', 'cut-quality')).toBe('ragged')
    expect(world.set('plasma-cutter', 'amperage', 45)).toMatchObject(NO)
    expect(toggle(world, 'plasma-cutter').done).toBe(true)
  })
})
