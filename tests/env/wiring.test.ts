import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { StepChecks } from '../../src/env/procedure/checks'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (id: string, equipment: string, values?: Record<string, number>) => ({
  id,
  name: id,
  equipment,
  quantity: 1,
  ...(values && { values }),
})
const PARTS = [
  material('board', 'practice-board'),
  material('panel', 'breaker'),
  material('feed', 'electrical-cable'),
  material('lamp', 'electrical-cable'),
  material('switch', 'light-switch'),
  material('socket', 'outlet'),
  material('driver', 'screwdriver'),
  material('meter', 'multimeter'),
  material('lock', 'breaker-lock'),
]
const bench = (materials = PARTS) => createWorld({ bay: 'electrical-bench', materials })

function connect(world: World, ...ids: string[]) {
  for (const id of ids) {
    world.perform(`pick-up:${id}`)
    expect(world.perform('receive:board').done, id).toBe(true)
  }
}
const choose = (world: World, id: string, property: string, value: string) =>
  world.perform(`choose.${property}.${value}:${id}`)
function tighten(world: World) {
  world.perform('pick-up:driver')
  world.perform('use:board')
}
const flip = (world: World, id = 'panel') => world.perform(`switch.on:${id}`)
function measure(world: World, target = 'board') {
  if (world.held !== 'meter') world.perform('pick-up:meter')
  const { readings = [], message } = world.perform(`measure:${target}`)
  return { message, volts: readings.map(({ property, value }) => [property, value]) }
}
/** The cable from the breaker is live whenever anything on the board is. */
const volts = (
  voltage: number,
  toGround: number,
  atFeed = Math.max(voltage, toGround),
  neutralToGround = 0,
) => [
  ['voltage', voltage],
  ['voltage-to-ground', toGround],
  ['voltage-neutral-to-ground', neutralToGround],
  ['voltage-at-feed', atFeed],
]

function lightCircuit(wire: string) {
  const world = bench()
  connect(world, 'feed', 'lamp', 'switch')
  choose(world, 'switch', 'wire', wire)
  tighten(world)
  return world
}
function outletCircuit(hot: string, neutral: string, ground: string) {
  const world = bench()
  connect(world, 'feed', 'socket')
  const wires = { 'hot-to': hot, 'neutral-to': neutral, 'ground-to': ground }
  for (const [wire, screw] of Object.entries(wires))
    if (screw !== 'none') choose(world, 'socket', wire, screw)
  tighten(world)
  return world
}

describe('a light and its switch', () => {
  it('lights the lamp when the switch is in the hot wire and on', () => {
    const world = lightCircuit('hot')
    expect(measure(world).volts).toEqual(volts(0, 0))
    flip(world)
    // The lamp is dark, but nobody may think that the board is dead.
    expect(measure(world)).toMatchObject({
      volts: volts(0, 0, 120),
      message: expect.stringContaining('The board is not dead'),
    })
    expect(world.value('board', 'lit')).toBe(false)
    flip(world, 'switch')
    expect(world.value('board', 'lit')).toBe(true)
    expect(world.value('switch', 'lit')).toBe(true)
    expect(world.value('panel', 'lit')).toBe(true)
    expect(world.noteOf('board')).toContain('the lamp is lit')
    expect(measure(world).volts).toEqual(volts(120, 120))
    flip(world)
    expect(world.value('board', 'lit')).toBe(false)
  })

  it('has no power before the cable from the breaker is there', () => {
    const world = bench()
    connect(world, 'switch')
    flip(world)
    expect(measure(world)).toMatchObject({
      volts: volts(0, 0),
      message: expect.stringContaining('No cable'),
    })
  })

  it('leaves the holder live when the switch is in the neutral wire', () => {
    const world = lightCircuit('neutral')
    flip(world)
    expect(measure(world)).toMatchObject({
      volts: volts(0, 120, 120, 120),
      message: expect.stringContaining('holder is still live'),
    })
    flip(world, 'switch')
    expect(world.value('board', 'lit')).toBe(true)
  })

  it('shows 0 to neutral and 120 to ground when the screws are loose', () => {
    const world = lightCircuit('hot')
    choose(world, 'switch', 'wire', 'neutral')
    choose(world, 'switch', 'wire', 'hot') // moving a wire loosens it
    flip(world, 'switch')
    flip(world)
    expect(measure(world)).toMatchObject({
      volts: volts(0, 120, 120, 120),
      message: expect.stringContaining('loose'),
    })
    expect(world.value('board', 'lit')).toBe(false)
  })

  it('trips the breaker when the switch joins hot and neutral', () => {
    const world = lightCircuit('across')
    expect(flip(world).message).not.toContain('trips')
    expect(measure(world).message).toContain('although its switch is off')
    const { message, done } = flip(world, 'switch')
    expect(done).toBe(true)
    expect(message).toMatch(/trips at once.*joins the black hot wire to the white neutral wire/)
    expect(world.value('panel', 'on')).toBe(false)
    expect(flip(world).message).toContain('trips at once')
    expect(world.value('panel', 'on')).toBe(false)
  })
})

describe('an outlet', () => {
  it.each([
    ['right', 'brass', 'silver', 'green', 120, 120, /right for an outlet/],
    ['with hot and neutral swapped', 'silver', 'brass', 'green', 120, 0, /should be safe is live/, 120],
    ['without a ground', 'brass', 'silver', 'none', 120, 0, /no ground wire/],
    ['with a neutral on the ground screw', 'brass', 'green', 'none', 0, 120, /not on the silver screw/],
    ['with a live ground screw', 'green', 'silver', 'none', 0, 0, /green screw is live.*not dead/, 120],
    ['without a hot wire', 'none', 'silver', 'green', 0, 0, /No black hot wire.*not dead/],
    [
      'with ground in place of neutral',
      'brass',
      'green',
      'silver',
      120,
      120,
      /ground wire is on the silver/,
    ],
    ['with ground as the only way back', 'brass', 'none', 'silver', 120, 0, /ground wire is on the silver/],
  ])('that is wired %s', (_, hot, neutral, ground, voltage, toGround, message, neutralToGround = 0) => {
    const world = outletCircuit(hot, neutral, ground)
    flip(world)
    for (const target of ['board', 'socket'])
      expect(measure(world, target)).toMatchObject({
        volts: volts(voltage, toGround, 120, neutralToGround),
        message: expect.stringMatching(message),
      })
  })

  it.each([
    ['neutral', 'brass', 'brass', 'green'],
    ['ground', 'brass', 'silver', 'brass'],
  ])('trips the breaker when hot touches %s', (wire, hot, neutral, ground) => {
    const world = outletCircuit(hot, neutral, ground)
    const { message } = flip(world)
    expect(message).toMatch(new RegExp(`trips at once.*${wire} wire share a screw`))
    expect(world.value('panel', 'on')).toBe(false)
    expect(measure(world).volts).toEqual(volts(0, 0))
  })

  it('is live although nothing runs when the neutral is loose', () => {
    const world = outletCircuit('brass', 'silver', 'green')
    choose(world, 'socket', 'ground-to', 'none')
    choose(world, 'socket', 'ground-to', 'green')
    flip(world)
    expect(measure(world).volts).toEqual(volts(0, 120))
  })

  it('can only be wired on the board, with the power off, and loses its wires when it is taken off', () => {
    const world = bench()
    expect(choose(world, 'socket', 'hot-to', 'brass')).toMatchObject({ done: false })
    connect(world, 'feed', 'socket')
    expect(choose(world, 'socket', 'hot-to', 'brass').done).toBe(true)
    flip(world)
    expect(choose(world, 'socket', 'hot-to', 'silver')).toMatchObject({ done: false, unsafe: true })
    flip(world)
    world.perform('disconnect:socket')
    expect(world.value('socket', 'hot-to')).toBe('none')
  })
})

it('lets a second switch trip the breaker too', () => {
  const world = bench([...PARTS, material('other', 'light-switch')])
  connect(world, 'feed', 'lamp', 'switch', 'other')
  choose(world, 'other', 'wire', 'across')
  flip(world, 'other')
  expect(flip(world).message).toContain('trips at once')
})

describe('proving a board dead', () => {
  it('starts wired when the lab says so', () => {
    const world = bench([
      material('board', 'practice-board', { wired: 1 }),
      material('panel', 'breaker'),
      material('meter', 'multimeter'),
    ])
    flip(world)
    expect(measure(world).volts).toEqual(volts(120, 120))
    flip(world)
    expect(measure(world)).toMatchObject({ volts: volts(0, 0), message: expect.stringContaining('dead') })
  })

  it('has a test outlet that is live whatever the breaker does', () => {
    const world = bench()
    expect(measure(world, 'test-point').volts).toEqual(
      volts(120, 120).filter(([property]) => property !== 'voltage-at-feed'),
    )
  })

  it.each([
    ['panel', 'lock'],
    ['kitchen-breaker', 'my-padlock'],
  ])('says whether the lock is on: %s, %s', (breaker, lock) => {
    const world = bench([
      material('board', 'practice-board'),
      material(breaker, 'breaker'),
      material(lock, 'breaker-lock'),
    ])
    expect(world.value(breaker, 'locked')).toBe(false)
    world.perform(`pick-up:${lock}`)
    expect(world.value(breaker, 'locked')).toBe(false)
    expect(world.perform(`receive:${breaker}`).done).toBe(true)
    expect(world.value(breaker, 'locked')).toBe(true)
    world.perform(`pick-up:${lock}`)
    expect(world.value(breaker, 'locked')).toBe(false)
  })

  it('keeps the breaker off while the lock is on it', () => {
    const world = bench()
    flip(world)
    world.perform('pick-up:lock')
    expect(world.perform('receive:panel')).toMatchObject({ done: false })
    flip(world)
    expect(world.perform('receive:panel').done).toBe(true)
    expect(flip(world)).toMatchObject({ done: false, message: expect.stringContaining('lock') })
    world.perform('pick-up:lock')
    expect(flip(world).done).toBe(true)
  })

  it('lets a safety rule ask for one measurement before another one like it', () => {
    const world = bench()
    const step = (id: string, min: number, max: number) => ({
      id,
      instruction: '',
      action: 'measure' as const,
      target: 'board',
      with: 'meter',
      check: { type: 'range' as const, property: 'voltage', min, max },
    })
    const checks = new StepChecks(world, [step('live', 110, 130), step('dead', 0, 1)])
    const hazard = {
      id: 'untested',
      name: '',
      severity: 'danger' as const,
      teaching: '',
      sources: [],
      rule: { type: 'require-before' as const, step: 'live', before: 'dead' },
    }
    const deed = { action: 'measure' as const, target: 'board', with: 'meter' }
    expect(checks.isUnsafe(hazard, deed, () => false)).toBe(false)
  })
})
