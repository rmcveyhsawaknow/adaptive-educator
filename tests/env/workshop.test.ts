import { globSync, readFileSync } from 'node:fs'
import { Box3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { Equipment } from '../../src/env/equipment/outfit'
import type { World } from '../../src/env/interaction/world'
import { createWorld, WORKSHOP_EQUIPMENT } from '../../src/env/rooms/workshop.world'
import { create } from '../../src/env/rooms/workshop'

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

  it('uses the names of a lab in every action', () => {
    const world = createWorld({
      bay: 'woodworking-bench',
      materials: [
        { id: 'oak', name: 'Oak board', equipment: 'pine-board' },
        { id: 'pine', name: 'Pine board', equipment: 'pine-board' },
        { id: 'marker', name: 'Red pencil', equipment: 'pencil' },
      ],
    })
    world.perform('pick-up:marker')
    const labels = ['oak', 'pine'].map((id) => world.actionsFor(id)[0].label)
    expect(labels).toEqual(['Mark a cut line on the oak board', 'Mark a cut line on the pine board'])
    expect(
      createWorld({})
        .things.flatMap(({ accepts = [] }) => accepts.map(({ label }) => label))
        .join(),
    ).not.toContain('{')
  })

  it('keeps a lab id that is also the name of something fixed in the shop', () => {
    const materials = [material('vise', 'clamp'), material('room-vise', 'clamp')]
    const world = createWorld({ bay: 'woodworking-bench', materials })
    expect(world.thing('vise').equipment).toBe('clamp')
    expect(world.thing('room-room-vise').equipment).toBe('vise')
  })
})

/** The boxes around everything in the shop, as it is set out at the start. */
async function boxes(world: World) {
  const { interaction } = await create({} as Parameters<typeof create>[0], {}, world)
  return Object.entries(interaction.objects).map(([id, object]) => {
    object.updateWorldMatrix(true, true)
    return { id, name: object.name, box: new Box3().setFromObject(object) }
  })
}

function overlaps(list: Awaited<ReturnType<typeof boxes>>) {
  return list.flatMap((one, i) =>
    list
      .slice(i + 1)
      .filter((other) => one.box.clone().expandByScalar(-0.001).intersectsBox(other.box))
      .map((other) => `${one.id} and ${other.id}`),
  )
}

const material = (id: string, equipment: string) => ({ id, name: id, equipment })

describe('setting out', () => {
  const movable = (world: World) => (entry: { id: string }) => world.thing(entry.id).movable

  it('has a model for all equipment, and keeps the usual tools apart', async () => {
    const world = createWorld({})
    const all = await boxes(world)
    expect(all.map(({ id }) => id).sort()).toEqual(world.things.map(({ id }) => id).sort())
    expect(all.filter(({ name }) => name === 'plain-box')).toEqual([])
    expect(overlaps(all.filter(movable(world)))).toEqual([])
  })

  it.each(['gear-wall', 'welding-booth', 'electrical-bench', 'woodworking-bench', 'automotive-bay'])(
    'keeps a large set for a lab apart and on something at the %s',
    async (bay) => {
      const kinds = ['pine-board', 'drain-pan', 'hand-saw', 'pencil', 'steel-plate', 'hammer', 'pine-board']
      const world = createWorld({ bay, materials: kinds.map((kind, i) => material(`item-${i}`, kind)) })
      // Without what always stands in a bay and can be moved, such as the pallet
      const tools = (await boxes(world)).filter(({ id }) => world.thing(id).material)
      expect(tools).toHaveLength(kinds.length)
      expect(overlaps(tools)).toEqual([])
      const [low, high] = bay === 'gear-wall' ? [0.47, 0.48] : [0.9, 0.905]
      for (const { id, box } of tools) {
        const lies = box.min.y > low - 0.001 && box.min.y < high
        const hangs = box.min.y > 1.1
        const stands = box.min.y >= 0 && box.min.y < 0.01 && box.min.z > -1.2
        expect(lies || hangs || stands, `${id} at ${box.min.y}`).toBe(true)
      }
    },
  )

  it('works for the materials of every lab there is', () => {
    for (const file of globSync('content/courses/*/labs/*.json')) {
      const { materials } = JSON.parse(readFileSync(file, 'utf8'))
      expect(() => createWorld({ materials }), file).not.toThrow()
    }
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
    world.setHidden('safety-glasses', true) // takes them off
    expect(world.perform('switch.on:band-saw')).toMatchObject({
      done: true,
      deed: { action: 'switch-off' },
    })
  })

  it('is still needed when a lab hides it, and a hidden machine never keeps it on', () => {
    const world = createWorld({ bay: 'woodworking-bench' })
    wear(world, 'safety-glasses', 'ear-defenders')
    world.perform('switch.on:band-saw')
    world.setHidden('band-saw', true)
    expect(world.perform('take-off:ear-defenders').done).toBe(true)
    world.setHidden('safety-glasses', true)
    expect(world.perform('pick-up:hammer').done).toBe(false)
  })

  it('allows work on wires only with the breaker off, and measuring at any time', () => {
    const world = createWorld({ bay: 'electrical-bench' })
    world.perform('pick-up:outlet')
    world.perform('switch.on:breaker')
    expect(world.perform('receive:practice-board').message).toMatch(/^Switch off the breaker first/)
    world.perform('switch.on:breaker')
    expect(world.perform('receive:practice-board').done).toBe(true)
    world.perform('pick-up:electrical-cable')
    world.perform('receive:practice-board')
    world.perform('switch.on:breaker')
    expect(world.perform('disconnect:outlet').done).toBe(false)
    world.perform('pick-up:wire-strippers')
    expect(world.perform('use:electrical-cable').message).toMatch(/^Switch off the breaker first/)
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
    // A box takes four boards, which only a lab brings.
    const usual = known.filter((id) => id !== 'box-base')
    const there = new Set(world.things.map(({ equipment }) => equipment))
    expect([...there].sort()).toEqual(usual.sort())
  })

  it('is in the guide for course authors', () => {
    const guide = readFileSync('docs/environments/workshop.md', 'utf8')
    for (const id of [...Object.keys(WORKSHOP_EQUIPMENT), ...world.stations.map((station) => station.id)])
      expect(guide).toContain(`\`${id}\``)
  })
})
