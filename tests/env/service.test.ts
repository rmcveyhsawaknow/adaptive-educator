import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { conveyor, moveHeat, PLATE, pressureAt, pumping } from '../../src/env/rigs/service'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (equipment: string, values?: Record<string, number>, id = equipment) => ({
  id,
  name: id,
  equipment,
  quantity: 1,
  values,
})
const shop = (bay: string, ...materials: ReturnType<typeof material>[]) => {
  const world = createWorld({ bay, materials })
  world.perform('travel:gear-wall')
  for (const gear of ['safety-glasses', 'work-gloves']) world.perform(`wear:${gear}`)
  world.perform(`travel:${bay}`)
  return world
}
const apply = (world: World, action: 'use' | 'measure', tool: string, target: string) => {
  expect(world.perform(`pick-up:${tool}`).done).toBe(true)
  const outcome = world.perform(`${action}:${target}`)
  world.perform(`put-back:${tool}`)
  return outcome
}
const put = (world: World, thing: string, on: string) => {
  world.perform(`pick-up:${thing}`)
  const outcome = world.perform(`receive:${on}`)
  if (!outcome.done) world.perform(`put-back:${thing}`)
  return outcome
}
const choose = (world: World, id: string, property: string, value: string) =>
  world.perform(`choose.${property}.${value}:${id}`)
const start = (world: World, id: string) => world.perform(`switch.on:${id}`)

const LOCK = [material('personal-lock'), material('multimeter')]
/** Everything up to an open machine that was found dead */
const isolate = (world: World, id: string) => {
  choose(world, id, 'disconnect', 'off')
  put(world, 'personal-lock', id)
  apply(world, 'measure', 'multimeter', id)
  return choose(world, id, 'cover', 'open')
}

describe('locking out', () => {
  it.each([
    ['motor-bay', 'conveyor-motor', 'motor-bearing'],
    ['heat-pump-bay', 'heat-pump', 'air-filter'],
    ['pump-bay', 'water-pump', 'pump-seal'],
  ])('keeps hands out of the machine in the %s until it is safe', (bay, id, part) => {
    const world = shop(
      bay,
      material(id, { running: 1 }),
      ...LOCK,
      material(part),
      material('bleed-resistor'),
    )
    const refused = { done: false, unsafe: true }
    expect(world.value(id, 'on')).toBe(true)
    expect(choose(world, id, 'cover', 'open')).toMatchObject(refused)
    expect(put(world, 'personal-lock', id).done).toBe(false)
    expect(choose(world, id, 'disconnect', 'off').done).toBe(false)
    start(world, id)
    expect(choose(world, id, 'disconnect', 'off').done).toBe(true)
    expect(choose(world, id, 'cover', 'open')).toMatchObject(refused)
    // Without a lock, a test proves nothing for later.
    expect(apply(world, 'measure', 'multimeter', id).message).toContain('no lock')
    expect(put(world, 'personal-lock', id).done).toBe(true)
    expect(choose(world, id, 'disconnect', 'on')).toMatchObject(refused)
    if (id === 'water-pump') {
      expect(choose(world, id, 'cover', 'open')).toMatchObject(refused)
      choose(world, id, 'suction-valve', 'closed')
      world.set(id, 'discharge-valve', 0)
      choose(world, id, 'drain', 'open')
    }
    expect(choose(world, id, 'cover', 'open').done).toBe(true)
    expect(put(world, part, id)).toMatchObject(refused)
    expect(start(world, id).message).toContain('Nothing moves')
    expect(world.value(id, 'on')).toBe(false)
    expect(world.value(id, 'tried')).toBe(true)
    apply(world, 'measure', 'multimeter', id)
    if (id === 'heat-pump') {
      expect(put(world, part, id)).toMatchObject(refused)
      apply(world, 'use', 'bleed-resistor', id)
      expect(put(world, part, id)).toMatchObject(refused)
      apply(world, 'measure', 'multimeter', id)
    }
    expect(world.value(id, 'safe-to-work')).toBe(true)
    expect(put(world, part, id).done).toBe(true)
    expect(world.perform('pick-up:personal-lock')).toMatchObject(refused)
    choose(world, id, 'cover', 'closed')
    expect(world.perform('pick-up:personal-lock').done).toBe(true)
    expect(world.value(id, 'safe-to-work')).toBe(false)
  })

  it('does not trust a meter that was not tried on the proving unit', () => {
    const world = shop('motor-bay', material('conveyor-motor'), ...LOCK, material('proving-unit'))
    choose(world, 'conveyor-motor', 'disconnect', 'off')
    put(world, 'personal-lock', 'conveyor-motor')
    expect(apply(world, 'measure', 'multimeter', 'conveyor-motor').message).toContain('broken meter')
    expect(world.value('conveyor-motor', 'safe-to-work')).toBe(false)
    apply(world, 'measure', 'multimeter', 'proving-unit')
    apply(world, 'measure', 'multimeter', 'conveyor-motor')
    expect(world.value('conveyor-motor', 'safe-to-work')).toBe(true)
  })
})

describe('an open machine', () => {
  it('asks for the glasses as long as it is open', () => {
    const world = shop('motor-bay', material('conveyor-motor'), ...LOCK)
    isolate(world, 'conveyor-motor')
    world.perform('travel:gear-wall')
    expect(world.perform('take-off:safety-glasses')).toMatchObject({ done: false, unsafe: true })
    world.perform('travel:motor-bay')
    choose(world, 'conveyor-motor', 'cover', 'closed')
    world.perform('travel:gear-wall')
    expect(world.perform('take-off:safety-glasses').done).toBe(true)
  })

  it('does not say that a locked machine is on', () => {
    const world = shop('pump-bay', material('water-pump'), ...LOCK)
    choose(world, 'water-pump', 'disconnect', 'off')
    expect(start(world, 'water-pump').message).toMatch(/^You press start\. Nothing moves/)
    expect(start(world, 'water-pump').message).not.toContain('is on.')
  })

  it('trusts each meter by itself, and only until the power is back', () => {
    const id = 'conveyor-motor'
    const world = shop(
      'motor-bay',
      material(id),
      ...LOCK,
      material('multimeter', {}, 'other'),
      material('proving-unit'),
    )
    const isDead = (meter: string) => {
      apply(world, 'measure', meter, id)
      return world.value(id, 'safe-to-work')
    }
    apply(world, 'measure', 'other', 'proving-unit')
    choose(world, id, 'disconnect', 'off')
    put(world, 'personal-lock', id)
    expect(isDead('multimeter')).toBe(false)
    expect(isDead('other')).toBe(true)
    world.perform('pick-up:personal-lock')
    world.perform('put-back:personal-lock')
    choose(world, id, 'disconnect', 'on')
    choose(world, id, 'disconnect', 'off')
    put(world, 'personal-lock', id)
    expect(world.value(id, 'safe-to-work')).toBe(false)
    expect(isDead('other')).toBe(false)
  })

  it('takes one lock from each person, and opens to nobody while one is on', () => {
    const world = shop('pump-bay', material('water-pump'), ...LOCK, material('personal-lock', {}, 'second'))
    choose(world, 'water-pump', 'disconnect', 'off')
    put(world, 'personal-lock', 'water-pump')
    expect(put(world, 'second', 'water-pump').done).toBe(true)
    world.perform('pick-up:second')
    world.perform('put-back:second')
    expect(choose(world, 'water-pump', 'disconnect', 'on').done).toBe(false)
  })

  it('keeps a drained pump empty when its drain is closed again', () => {
    const world = shop('pump-bay', material('water-pump', { 'worn-seal': 1 }), ...LOCK)
    const id = 'water-pump'
    expect(world.value(id, 'discharge-pressure')).toBe(2)
    choose(world, id, 'suction-valve', 'closed')
    world.set(id, 'discharge-valve', 0)
    expect(world.value(id, 'discharge-pressure')).toBe(2)
    choose(world, id, 'drain', 'open')
    choose(world, id, 'drain', 'closed')
    expect([world.value(id, 'discharge-pressure'), world.value(id, 'leak')]).toEqual([0, 0])
    choose(world, id, 'suction-valve', 'open')
    expect(world.value(id, 'discharge-pressure')).toBe(2)
  })

  it('warns of the capacitor after the wires are dead', () => {
    const world = shop('heat-pump-bay', material('heat-pump'), ...LOCK)
    isolate(world, 'heat-pump')
    expect(apply(world, 'measure', 'multimeter', 'heat-pump').message).toContain('still charged')
  })
})

describe('the conveyor motor', () => {
  it('draws the current on its plate at full load, and more with a bad bearing', () => {
    const fine = { wornBelt: false, badBearing: false }
    const usual = conveyor('right', fine)
    expect(usual.current).toBeLessThan(PLATE.amps)
    const worst = conveyor('too-tight', { ...fine, badBearing: true })
    expect(worst.current).toBeGreaterThan(PLATE.amps)
    expect(conveyor('right', { ...fine, badBearing: true })).toMatchObject({
      current: PLATE.amps,
      speed: PLATE.speed,
      bearing: 210,
    })
    expect(conveyor('right', { ...fine, wornBelt: true })['belt-speed']).toBe(60)
    expect(conveyor('slack', fine)['belt-speed']).toBe(70)
  })

  it('trips with a blown fuse, and shows full voltage on one pair of wires', () => {
    const world = shop(
      'motor-bay',
      material('conveyor-motor', { 'blown-fuse': 1 }),
      ...LOCK,
      material('motor-fuse'),
    )
    const id = 'conveyor-motor'
    expect(start(world, id).message).toContain('hums')
    expect(world.value(id, 'relay')).toBe('tripped')
    const live = apply(world, 'measure', 'multimeter', id)
    expect(live.readings!.map(({ value }) => value)).toEqual([0, 0, 480, 277])
    expect(live.message).toContain('is live')
    isolate(world, id)
    put(world, 'motor-fuse', id)
    choose(world, id, 'cover', 'closed')
    world.perform('pick-up:personal-lock')
    choose(world, id, 'disconnect', 'on')
    expect(start(world, id).message).toContain('has tripped')
    choose(world, id, 'relay', 'ready')
    start(world, id)
    expect(world.value(id, 'on')).toBe(true)
  })

  it('stops when the start button is let go, unless the holding contact is across it', () => {
    for (const [values, message] of [
      [{ 'loose-wires': 1 }, 'only while you hold'],
      [{ 'worn-contact': 1 }, 'only while you hold'],
    ] as const) {
      const world = shop('motor-bay', material('conveyor-motor', { ...values }), ...LOCK)
      expect(start(world, 'conveyor-motor').message).toContain(message)
      expect(world.value('conveyor-motor', 'on')).toBe(false)
    }
    const world = shop('motor-bay', material('conveyor-motor', { 'loose-wires': 1 }), ...LOCK)
    expect(choose(world, 'conveyor-motor', 'hold', 'across-start').done).toBe(false)
    isolate(world, 'conveyor-motor')
    choose(world, 'conveyor-motor', 'hold', 'across-stop')
    choose(world, 'conveyor-motor', 'cover', 'closed')
    world.perform('pick-up:personal-lock')
    choose(world, 'conveyor-motor', 'disconnect', 'on')
    expect(start(world, 'conveyor-motor').message).toContain('the stop button does nothing')
  })

  it('trips when the relay is set below the current', () => {
    const world = shop('motor-bay', material('conveyor-motor', { overload: 6 }), ...LOCK)
    const id = 'conveyor-motor'
    expect(start(world, id).message).toContain('the relay trips')
    expect(world.value(id, 'on')).toBe(false)
    // Its dial is inside.
    expect(world.set(id, 'overload', 7.6).done).toBe(false)
    // A tripped relay would keep it still anyway, so the try shows nothing.
    choose(world, id, 'disconnect', 'off')
    expect(start(world, id).message).toContain('shows nothing yet')
    expect(world.value(id, 'tried')).toBe(false)
    put(world, 'personal-lock', id)
    apply(world, 'measure', 'multimeter', id)
    choose(world, id, 'cover', 'open')
    expect(world.set(id, 'overload', 7.6).done).toBe(true)
  })

  it('takes a new belt only when it is slack', () => {
    const world = shop(
      'motor-bay',
      material('conveyor-motor', { 'worn-belt': 1 }),
      ...LOCK,
      material('drive-belt'),
    )
    isolate(world, 'conveyor-motor')
    expect(put(world, 'drive-belt', 'conveyor-motor').message).toContain('slack')
    choose(world, 'conveyor-motor', 'tension', 'slack')
    expect(put(world, 'drive-belt', 'conveyor-motor').done).toBe(true)
  })
})

describe('the pump', () => {
  const usual = { suction: true, discharge: 100, wornSeal: false, clogged: false }
  it('gives less water against a valve, and none without water', () => {
    const open = pumping(usual)
    expect(open.flow).toBeGreaterThan(55)
    const half = pumping({ ...usual, discharge: 50 })
    expect(half.flow).toBeLessThan(open.flow)
    expect(half['discharge-pressure']).toBeGreaterThan(open['discharge-pressure'])
    expect(pumping({ ...usual, discharge: 0 })).toMatchObject({ flow: 0, 'discharge-pressure': 50 })
    expect(pumping({ ...usual, suction: false })).toMatchObject({ flow: 0, 'discharge-pressure': 0 })
  })
  it('shows a clogged strainer on the dial before it, never below a vacuum', () => {
    const clogged = pumping({ ...usual, clogged: true })
    expect(clogged['suction-pressure']).toBeLessThan(-8)
    expect(clogged['suction-pressure']).toBeGreaterThan(-14.7)
    expect(clogged.flow).toBeLessThan(pumping(usual).flow)
  })
})

describe('the heat pump', () => {
  const usual = { mode: 'cool', outdoor: 95, dirtyFilter: false, lowCharge: false, slowFan: false }
  it('goes by the pressure table of its refrigerant', () => {
    expect([0, 40, 70, 100, 140].map(pressureAt)).toEqual([49, 118, 201, 317, 539])
    expect(pressureAt(45)).toBe(130)
  })
  it('gives each fault its own signs', () => {
    const fine = moveHeat(usual)
    const filter = moveHeat({ ...usual, dirtyFilter: true })
    const leak = moveHeat({ ...usual, lowCharge: true })
    const fan = moveHeat({ ...usual, slowFan: true })
    expect(fine).toMatchObject({ 'low-side': 118, 'high-side': 365, 'air-out': 54 })
    // Low on one side with colder air, low on both with warmer air, and high on the hot side
    expect(filter['low-side']).toBeLessThan(fine['low-side'])
    expect(filter['high-side']).toBe(fine['high-side'])
    expect(filter['air-out']).toBeLessThan(fine['air-out'] - 5)
    expect(leak['low-side']).toBeLessThan(fine['low-side'])
    expect(leak['high-side']).toBeLessThan(fine['high-side'])
    expect(leak['air-out']).toBeGreaterThan(fine['air-out'] + 5)
    expect(fan['high-side']).toBeGreaterThan(fine['high-side'] + 100)
    expect(fan['low-side']).toBe(fine['low-side'])
  })
  it('gives less heat for its power when it is colder outdoors, and keeps sensible numbers', () => {
    const cops = [0, 20, 45].map((outdoor) => moveHeat({ ...usual, mode: 'heat', outdoor }).cop)
    expect(cops[0]).toBeLessThan(cops[1]!)
    expect(cops[1]).toBeLessThan(cops[2]!)
    expect(cops[0]).toBeGreaterThan(1)
    for (const mode of ['cool', 'heat'])
      for (let outdoor = 0; outdoor <= 110; outdoor += 5)
        for (let faults = 0; faults < 8; faults++) {
          const now = moveHeat({
            mode,
            outdoor,
            dirtyFilter: !!(faults & 1),
            lowCharge: !!(faults & 2),
            slowFan: !!(faults & 4),
          })
          expect(now['low-side']).toBeLessThan(now['high-side'])
          expect(now['heat-moved']).toBeGreaterThan(5)
          expect(now.current).toBeLessThan(25)
        }
  })
})
