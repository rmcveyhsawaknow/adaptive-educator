import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Equipment } from '../../src/env/equipment/outfit'
import type { World } from '../../src/env/interaction/world'
import { createWorld, WORKSHOP_EQUIPMENT } from '../../src/env/rooms/workshop.world'
import { hasModel } from '../../src/env/rooms/workshop-tools'

const go = (world: World, station: string) =>
  world.station === station ? null : world.perform(`travel:${station}`)
function wear(world: World, ...gear: string[]) {
  const back = world.station
  go(world, 'gear-wall')
  for (const id of gear) world.perform(`wear:${id}`)
  go(world, back)
}

describe('the workshop', () => {
  it('starts at the bay a course asks for, with the tools of that trade', () => {
    const world = createWorld({ bay: 'woodworking-bench' })
    expect(world.station).toBe('woodworking-bench')
    expect(world.reachable.map(({ id }) => id)).toEqual(expect.arrayContaining(['band-saw', 'hand-saw']))
    expect(createWorld({ bay: 'no-such-bay' }).station).toBe('gear-wall')
  })

  it('sets out the materials of a lab instead, under the names the lab gives them', () => {
    const world = createWorld({
      bay: 'welding-booth',
      materials: [
        { id: 'machine', name: 'MIG machine', equipment: 'welder' },
        { id: 'coupon', name: 'Practice plates', equipment: 'steel-plate' },
        { id: 'spare', name: 'Spare plates', equipment: 'steel-plate' },
        { id: 'gun', name: 'Welding gun', equipment: 'welding-gun' },
        { id: 'jig', name: 'Magnet jig', equipment: 'not-in-the-catalog' },
      ],
    })
    expect(world.reachable.map(({ id }) => id)).toEqual([
      'machine',
      'fume-hood',
      'fire-extinguisher',
      'coupon',
      'spare',
      'gun',
      'jig',
    ])
    expect(world.thing('machine').name).toBe('MIG machine')
    expect(world.thing('coupon').name).toBe('practice plates')
    wear(world, 'welding-helmet', 'welding-gloves', 'welding-jacket')
    world.perform('pick-up:gun')
    expect(world.perform('use:spare').message).toBe('Switch on the MIG machine first.')
    world.perform('switch.on:machine')
    expect(world.perform('use:spare')).toMatchObject({
      done: true,
      deed: { action: 'use', target: 'spare', with: 'gun' },
    })
  })

  it('keeps a lab id that is also the name of something fixed in the shop', () => {
    const materials = [{ id: 'vise', name: 'Small vise', equipment: 'clamp' }]
    const world = createWorld({ bay: 'woodworking-bench', materials })
    expect(world.thing('vise').equipment).toBe('clamp')
    expect(world.thing('room-vise').equipment).toBe('vise')
  })
})

describe('safety gear', () => {
  it('blocks a hazardous tool until the gear is on, and says why', () => {
    const world = createWorld({ bay: 'welding-booth' })
    const refused = world.perform('pick-up:welding-gun')
    expect(refused.done).toBe(false)
    expect(refused.message).toBe(
      'Put on the welding helmet, the welding gloves and the welding jacket first. ' +
        'The arc burns bare eyes and skin within seconds. Safety gear is at the gear wall.',
    )
    expect(world.held).toBeNull()
    wear(world, 'welding-helmet', 'welding-jacket')
    expect(world.perform('pick-up:welding-gun').message).toMatch(/^Put on the welding gloves first/)
    wear(world, 'welding-gloves')
    expect(world.perform('pick-up:welding-gun').done).toBe(true)
  })

  it('stays on while a tool that needs it is in use', () => {
    const world = createWorld({ bay: 'woodworking-bench' })
    wear(world, 'safety-glasses', 'ear-defenders')
    world.perform('switch.on:band-saw')
    expect(world.perform('take-off:ear-defenders').message).toMatch(/^Switch off the band saw before/)
    world.perform('switch.on:band-saw')
    expect(world.perform('take-off:ear-defenders').done).toBe(true)
    world.perform('pick-up:hammer')
    expect(world.perform('take-off:safety-glasses').message).toMatch(/^Put the hammer back before/)
  })

  it('keeps gloves away from a moving blade', () => {
    const world = createWorld({ bay: 'woodworking-bench' })
    wear(world, 'safety-glasses', 'ear-defenders', 'work-gloves')
    expect(world.perform('switch.on:band-saw').message).toMatch(/^Take off the work gloves first/)
    world.perform('take-off:work-gloves')
    expect(world.perform('switch.on:band-saw').done).toBe(true)
    go(world, 'gear-wall')
    expect(world.perform('wear:work-gloves').done).toBe(false)
  })

  it('never stops anyone from switching a machine off', () => {
    const world = createWorld({ bay: 'woodworking-bench' })
    wear(world, 'safety-glasses', 'ear-defenders')
    world.perform('switch.on:band-saw')
    world.setHidden('safety-glasses', true)
    expect(world.perform('switch.on:band-saw')).toMatchObject({
      done: true,
      deed: { action: 'switch-off' },
    })
  })

  it('allows work on wires only with the breaker off, and measuring at any time', () => {
    const world = createWorld({ bay: 'electrical-bench' })
    world.perform('pick-up:outlet')
    world.perform('switch.on:breaker')
    expect(world.perform('receive:practice-board').message).toMatch(/^Switch off the breaker first/)
    world.perform('switch.on:breaker')
    expect(world.perform('receive:practice-board').done).toBe(true)
    world.perform('switch.on:breaker')
    expect(world.perform('disconnect:outlet').done).toBe(false)
    world.perform('pick-up:multimeter')
    expect(world.perform('measure:practice-board').done).toBe(true)
  })
})

describe('the equipment list', () => {
  const world = createWorld({})

  it('names only equipment that exists', () => {
    const known = Object.keys(WORKSHOP_EQUIPMENT)
    for (const [id, kind] of Object.entries(WORKSHOP_EQUIPMENT)) {
      const { accepts, holds, needs, bars, isolatedBy, runsOn } = kind as Equipment
      const named = [
        ...(accepts ?? []).map((entry) => entry.with),
        ...(holds?.only ?? []),
        ...(needs?.gear ?? []),
        ...(bars?.gear ?? []),
        ...(isolatedBy ? [isolatedBy.source] : []),
        ...(runsOn ? [runsOn] : []),
      ]
      expect(known, id).toEqual(expect.arrayContaining(named))
    }
    expect(world.things.map(({ equipment }) => equipment).sort()).toEqual(known.sort())
  })

  it('has a model for everything a learner can hold, so nothing shows as a plain box', () => {
    for (const { id, movable, wearable } of world.things)
      if (movable || wearable) expect(hasModel(id), id).toBe(true)
  })

  it('is in the guide for course authors', () => {
    const guide = readFileSync('docs/environments/workshop.md', 'utf8')
    for (const id of [...Object.keys(WORKSHOP_EQUIPMENT), ...world.stations.map((station) => station.id)])
      expect(guide).toContain(`\`${id}\``)
  })
})
