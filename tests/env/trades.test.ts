import { describe, expect, it } from 'vitest'
import {
  cooling,
  finishAt,
  flowAt,
  panelFits,
  squareness,
  starting,
  surfaceSpeed,
} from '../../src/env/equipment/trades'
import type { World } from '../../src/env/interaction/world'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (equipment: string, values?: Record<string, number>, id = equipment) => ({
  id,
  name: id,
  equipment,
  quantity: 1,
  values,
})
type Material = ReturnType<typeof material>
const shop = (bay: string, ...materials: Material[]) => createWorld({ bay, materials })
const wear = (world: World, ...gear: string[]) => {
  const back = world.station
  world.perform('travel:gear-wall')
  for (const id of gear) world.perform(`wear:${id}`)
  world.perform(`travel:${back}`)
}
/** Picks a tool up, works on a thing, and puts the tool back. */
const apply = (world: World, action: 'use' | 'measure', tool: string, target: string) => {
  world.perform(`pick-up:${tool}`)
  const outcome = world.perform(`${action}:${target}`)
  world.perform(`put-back:${tool}`)
  return outcome
}
const put = (world: World, thing: string, on: string) => {
  world.perform(`pick-up:${thing}`)
  return world.perform(`receive:${on}`)
}

// A switch goes on and off with the same action, `switch.on`.
describe('plumbing', () => {
  const bench = () =>
    shop(
      'plumbing-bench',
      material('water-pipe', {}, 'left'),
      material('water-pipe', {}, 'right'),
      material('water-pipe', {}, 'third'),
      material('pipe-fitting'),
      material('pipe-cutter'),
      material('reamer'),
      material('pressure-gauge'),
      material('spirit-level'),
    )

  it('holds pressure only with smooth pipes that go in all the way', () => {
    const world = bench()
    wear(world, 'safety-glasses')
    world.set('left', 'cut-at', 18)
    expect(apply(world, 'use', 'pipe-cutter', 'left').message).toContain('It is now 18 in long')
    expect(world.value('left', 'length')).toBe(18)
    expect(world.perform('switch.on:water-valve')).toMatchObject({ done: false })

    world.set('right', 'push-in', 1)
    for (const part of ['left', 'right']) expect(put(world, part, 'test-rig').done).toBe(true)
    expect(put(world, 'third', 'test-rig').done).toBe(false)
    world.perform('put-back:third')
    expect(put(world, 'pipe-fitting', 'test-rig').done).toBe(true)

    const test = () => {
      world.perform('switch.on:water-valve')
      const { readings } = apply(world, 'measure', 'pressure-gauge', 'test-rig')
      const leak = world.value('water-valve', 'leak')
      return [leak, ...readings!.map(({ value }) => value)]
    }
    expect(test()).toEqual(['spray', 20, 0])
    // Nothing can be changed under pressure.
    expect(world.set('left', 'push-in', 1)).toMatchObject({ done: false, unsafe: true })
    world.perform('switch.on:water-valve')
    expect(world.value('test-rig', 'leak')).toBe('untested')
    world.set('left', 'push-in', 1)
    expect(test()).toEqual(['drip', 60, 45])
    world.perform('switch.on:water-valve')
    apply(world, 'use', 'reamer', 'left')
    expect(test()).toEqual(['none', 60, 60])
  })

  it('clears a drain from 1/4 to 1/2 inch on each foot', () => {
    expect([0, 0.1875, 0.25, 0.5, 0.5625].map(flowAt)).toEqual([
      'too-slow',
      'too-slow',
      'clears',
      'clears',
      'too-fast',
    ])
    const world = bench()
    expect(world.set('drain-pipe', 'fall', 0.25).message).toContain('takes the scraps along')
    expect(apply(world, 'measure', 'spirit-level', 'drain-pipe').message).toContain('1/4 in')
    // That the water runs away from the scraps in a steep drain is a myth (#1076).
    expect(world.set('drain-pipe', 'fall', 1).message).toContain('takes the scraps along, but')
  })
})

describe('the lathe', () => {
  it('turns a bar to size, and only with the guard down', () => {
    const world = shop(
      'machining-bench',
      material('round-bar'),
      material('turning-tool'),
      material('caliper'),
      material('work-gloves'),
    )
    wear(world, 'safety-glasses')
    put(world, 'round-bar', 'lathe')
    expect(world.perform('switch.on:lathe')).toMatchObject({ done: false, unsafe: true })
    world.perform('choose.guard.down:lathe')
    world.set('lathe', 'spindle-speed', 400)
    const off = apply(world, 'use', 'turning-tool', 'round-bar')
    expect(off).toMatchObject({ done: false, message: 'Switch on the lathe first.' })
    expect(world.perform('switch.on:lathe').done).toBe(true)
    expect(world.perform('choose.guard.up:lathe')).toMatchObject({ done: false, unsafe: true })

    world.set('turning-tool', 'depth', 0.025)
    expect(apply(world, 'use', 'turning-tool', 'round-bar').message).toContain('bright and smooth')
    expect(world.value('round-bar', 'diameter')).toBe(0.95)
    world.perform('pick-up:caliper')
    expect(world.perform('measure:round-bar')).toMatchObject({ done: false, unsafe: true })
    world.perform('switch.on:lathe')
    expect(world.perform('measure:round-bar').readings).toMatchObject([{ value: 0.95, text: '0.950 in' }])
  })

  it('goes by the lathe that the bar is in', () => {
    const lathes = [material('lathe', {}, 'one'), material('lathe', {}, 'two')]
    const world = shop('machining-bench', ...lathes, material('round-bar'), material('turning-tool'))
    wear(world, 'safety-glasses')
    put(world, 'round-bar', 'two')
    for (const id of ['one', 'two']) world.perform(`choose.guard.down:${id}`)
    world.set('two', 'spindle-speed', 400)
    world.perform('switch.on:one')
    expect(apply(world, 'use', 'turning-tool', 'round-bar').message).toBe('Switch on the two first.')
    world.perform('switch.on:two')
    expect(apply(world, 'use', 'turning-tool', 'round-bar').message).toContain('smooth')
  })

  it('wants fewer turns for a wider bar', () => {
    expect(surfaceSpeed(382, 1)).toBeCloseTo(100, 0)
    expect(finishAt(surfaceSpeed(1200, 1))).toBe('burned')
    expect(finishAt(surfaceSpeed(1200, 0.3))).toBe('smooth')
    expect(finishAt(surfaceSpeed(100, 1))).toBe('torn')
  })

  it('has instruments that read as finely as real ones', () => {
    const world = shop(
      'machining-bench',
      material('gauge-part', { diameter: 0.6247 }),
      material('caliper'),
      material('micrometer'),
      material('tape-measure'),
    )
    const read = (tool: string) => apply(world, 'measure', tool, 'gauge-part').readings![0]!.value
    expect(['tape-measure', 'caliper', 'micrometer'].map(read)).toEqual([0.625, 0.625, 0.6247])
  })
})

describe('the bays as they are without a lab', () => {
  it('have all that their jobs need', () => {
    const world = createWorld({ bay: 'plumbing-bench' })
    for (const part of ['water-pipe', 'water-pipe-2', 'pipe-fitting']) put(world, part, 'test-rig')
    expect(world.perform('switch.on:water-valve').message).toContain('sprays')
    world.setHidden('water-valve', true)
    expect(world.value('test-rig', 'leak')).toBe('spray')
    world.perform('disconnect:water-pipe')
    expect(world.value('test-rig', 'leak')).toBe('untested')
    world.perform('travel:woodworking-bench')
    world.perform('put-back:water-pipe')
    for (const stud of ['stud', 'stud-2', 'stud-3', 'stud-4'])
      expect(put(world, stud, 'wall-frame').done).toBe(true)
    expect(world.thing('stud-2').name).toBe('stud 2')
  })
})

describe('cooling', () => {
  const bench = (outdoor: Record<string, number>, indoor: Record<string, number> = {}) => {
    const world = shop(
      'climate-bench',
      material('condenser', outdoor),
      material('air-handler', indoor),
      ...['gauge-set', 'air-thermometer', 'coil-brush', 'air-filter'].map((id) => material(id)),
    )
    wear(world, 'safety-glasses', 'work-gloves')
    const values = (tool: string, target: string) =>
      apply(world, 'measure', tool, target).readings!.map(({ value }) => value)
    return {
      world,
      pressures: () => values('gauge-set', 'condenser'),
      air: () => values('air-thermometer', 'air-handler'),
    }
  }

  it('shows each fault in the measurements, and goes back to normal when it is fixed', () => {
    const { world, pressures, air } = bench({ 'dirty-coil': 1 }, { 'blocked-filter': 1 })
    expect(pressures()).toEqual([110, 420])
    expect(air()).toEqual([80, 58])
    put(world, 'air-filter', 'air-handler')
    expect(pressures()).toEqual([135, 460])
    world.perform('pick-up:coil-brush')
    expect(world.perform('use:condenser')).toMatchObject({ done: false, unsafe: true })
    world.perform('switch.on:cut-off')
    expect(world.perform('use:condenser').done).toBe(true)
    world.perform('put-back:coil-brush')
    expect(pressures()).toEqual([230, 230])
    world.perform('switch.on:cut-off')
    expect(pressures()).toEqual([120, 340])
    expect(air()).toEqual([80, 60])
  })

  it('gives every fault a pattern of its own', () => {
    const none = { dirtyCoil: false, blockedFilter: false, lowCharge: false }
    const patterns = ['dirtyCoil', 'blockedFilter', 'lowCharge'].map((fault) => {
      const [normal, now] = [cooling(none), cooling({ ...none, [fault]: true })]
      return (['low', 'high', 'drop'] as const).map((key) => Math.sign(now[key] - normal[key])).join()
    })
    expect(new Set(patterns).size).toBe(3)
  })

  it('rests when the thermostat is set higher than the room', () => {
    const { world, air } = bench({})
    world.set('thermostat', 'cool-to', 80)
    expect(air()).toEqual([80, 80])
  })
})

describe('a wall frame', () => {
  it('is square when both diagonals are the same', () => {
    const square = squareness(16, 0)
    expect(square).toMatchObject({ angle: 90 })
    expect(square['diagonal-1']).toBe(square['diagonal-2'])
    expect(squareness(16, 1)['diagonal-1']).toBeGreaterThan(squareness(16, 1)['diagonal-2'])
    expect([12, 16, 19, 19.5, 24].filter(panelFits)).toEqual([16, 24])
  })

  it('is fastened with four studs in it, and then stays as it is', () => {
    const studs = ['a', 'b', 'c', 'd'].map((id) => material('stud', {}, id))
    const world = shop('woodworking-bench', material('wall-frame'), ...studs, material('drill'))
    wear(world, 'safety-glasses')
    world.set('wall-frame', 'spacing', 16)
    expect(world.value('wall-frame', 'panel-fits')).toBe(true)
    expect(world.noteOf('wall-frame')).toContain('at 0, 16, 32 and 48 inches')
    expect(apply(world, 'use', 'drill', 'wall-frame').done).toBe(false)
    for (const { id } of studs) put(world, id, 'wall-frame')
    expect(apply(world, 'use', 'drill', 'wall-frame').done).toBe(true)
    expect(world.value('wall-frame', 'fastened')).toBe(true)
    expect(world.set('wall-frame', 'lean', 0).done).toBe(false)
    expect(world.perform('pick-up:a').done).toBe(false)
    apply(world, 'use', 'drill', 'wall-frame')
    expect(world.set('wall-frame', 'lean', 0).done).toBe(true)
  })
})

describe('starting and gears', () => {
  it('has the voltages that the guide gives', () => {
    expect(starting(1, false, false, false).battery).toBe(12.6)
    expect(starting(0.75, false, false, false).battery).toBe(12.4)
    expect(starting(1, false, false, true)).toEqual({ battery: 10.8, starter: 10.5, crank: 'fast' })
    expect(starting(0.75, false, false, true).crank).toBe('fast')
    expect(starting(0.5, false, false, true)).toEqual({ battery: 8.4, starter: 8.1, crank: 'slow' })
    expect(starting(0.25, false, false, true)).toEqual({ battery: 6.2, starter: 5.9, crank: 'click' })
    expect(starting(1, true, false, true)).toEqual({ battery: 12.2, starter: 6.7, crank: 'click' })
    expect(starting(1, false, true, true)).toEqual({ battery: 9, starter: 8.7, crank: 'slow' })
  })

  it('starts once the fault is fixed, with the key off meanwhile', () => {
    const world = shop(
      'automotive-bay',
      material('car-battery', { corroded: 1 }),
      ...['starter', 'ignition-key', 'wire-brush', 'multimeter'].map((id) => material(id)),
    )
    wear(world, 'safety-glasses')
    expect(world.perform('switch.on:ignition-key').message).toContain('It only clicks')
    expect(apply(world, 'measure', 'multimeter', 'starter').readings).toMatchObject([{ value: 6.7 }])
    expect(apply(world, 'use', 'wire-brush', 'car-battery')).toMatchObject({ done: false, unsafe: true })
    world.perform('switch.on:ignition-key')
    apply(world, 'use', 'wire-brush', 'car-battery')
    world.perform('switch.on:ignition-key')
    expect(world.value('ignition-key', 'starts')).toBe(true)
  })

  it('keeps two batteries apart', () => {
    const world = shop(
      'automotive-bay',
      material('car-battery', {}, 'good'),
      material('car-battery', { charge: 25, corroded: 1 }, 'weak'),
      material('multimeter'),
    )
    const volts = (id: string) => apply(world, 'measure', 'multimeter', id).readings![0]!.value
    expect([volts('good'), volts('weak')]).toEqual([12.6, 12])
    expect(world.noteOf('good')).toBe('the posts are clean')
    // It says what a person sees, and leaves the fault to the meter.
    expect(world.noteOf('weak')).toBe('something white sits on the posts')
  })

  it('turns the other gear by the teeth', () => {
    const world = shop('automotive-bay', material('gear-set'))
    expect(world.set('gear-set', 'turns', 6).message).toContain('made 2 turns, the other way')
    world.perform('choose.between.one:gear-set')
    expect(world.value('gear-set', 'driven-turns')).toBe(2)
    expect(world.value('gear-set', 'same-way')).toBe(true)
  })
})
