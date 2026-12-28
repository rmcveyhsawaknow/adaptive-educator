import { Box3, Group, Mesh, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { SOLIDS } from '../../src/env/equipment/math-table'
import { labelsOf, written } from '../../src/env/equipment/numbers'
import { buildMath } from '../../src/env/equipment/math-models'
import { ProcedureSession, type Step } from '../../src/env/procedure/session'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const material = (id: string, equipment: string, values?: Record<string, number>, quantity = 1) => ({
  id,
  name: id,
  equipment,
  quantity,
  values,
})
const room = (...materials: ReturnType<typeof material>[]) => createWorld({ materials })
type Room = ReturnType<typeof room>
const lay = (world: Room, id: string, on: string) => {
  world.perform(`pick-up:${id}`)
  expect(world.perform(`receive:${on}`).done).toBe(true)
}

describe('blocks and money', () => {
  it('adds up what lies on a mat or in a tray', () => {
    const world = room(
      material('mat', 'mat'),
      material('tray', 'tray'),
      material('flat', 'base-ten', { cubes: 100 }),
      material('rod', 'base-ten', { cubes: 10 }, 2),
      material('dime', 'coin', { cents: 10 }),
      material('dollar', 'bill', { cents: 100 }),
    )
    expect(world.value('mat', 'total')).toBe(0)
    for (const id of ['flat', 'rod', 'rod-2']) lay(world, id, 'mat')
    expect([world.value('mat', 'total'), world.value('mat', 'cents')]).toEqual([120, 0])
    for (const id of ['dime', 'dollar']) lay(world, id, 'tray')
    expect([world.value('tray', 'total'), world.value('tray', 'cents')]).toEqual([0, 110])
    world.perform('pick-up:rod')
    expect(world.value('mat', 'total')).toBe(110)
  })

  it('adds tenths without crumbs', () => {
    const world = room(material('mat', 'mat'), material('rod', 'base-ten', { cubes: 10, value: 0.1 }, 3))
    for (const id of ['rod', 'rod-2', 'rod-3']) lay(world, id, 'mat')
    expect(world.value('mat', 'total')).toBe(0.3)
  })

  it('lets a lab ask for a number, one kind of block at a time', () => {
    const materials = [
      material('mat', 'mat'),
      material('rods', 'base-ten', { cubes: 10 }, 4),
      material('ones', 'base-ten', { cubes: 1 }, 5),
    ]
    const world = room(...materials)
    const step = (target: string, total: number): Step => ({
      id: target,
      instruction: target,
      action: 'place',
      target,
      to: 'mat',
      check: { type: 'range', property: 'total', min: total, max: total },
      feedback: 'Count again.',
    })
    const session = new ProcedureSession({
      procedure: {
        goal: 'Make 32.',
        materials,
        hazards: [],
        stages: [{ id: 's', title: 'S', ordered: true, steps: [step('rods', 30), step('ones', 32)] }],
      },
      place: { course: 'c', type: 'lab', activity: 'l' },
      skills: ['s'],
      difficulty: 0,
      rubric: { weights: { accuracy: 0.4, order: 0.2, safety: 0.2, time: 0.2 }, passScore: 0.7 },
      guidance: 'guided',
      now: () => 0,
      record: () => {},
    })
    session.attach(world)
    session.begin()
    for (const id of ['rods', 'rods-2', 'rods-3', 'ones', 'ones-2']) lay(world, id, 'mat')
    expect(session.result).toMatchObject({ accuracy: 1, missed: [] })
  })
})

describe('tiles, line, clock and balance', () => {
  it('gives the area, the perimeter and the volume', () => {
    const world = room(material('grid', 'tile-grid', { layers: 3 }), material('tiles', 'tile-grid'))
    world.set('grid', 'rows', 3)
    world.set('grid', 'columns', 4)
    world.set('grid', 'high', 2)
    expect(['area', 'perimeter', 'volume'].map((property) => world.value('grid', property))).toEqual([
      12, 14, 24,
    ])
    expect(world.noteOf('grid')).toBe('3 rows of 4, 2 layers')
    expect(world.thing('tiles').controls).toHaveLength(2)
    expect(world.noteOf('tiles')).toBe('1 row of 1')
  })

  it('writes at most 11 numbers on a line', () => {
    expect(labelsOf()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(labelsOf({ from: 0, to: 1, step: 0.1 })).toContain(0.3)
    expect(labelsOf({ to: 100 })).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100])
    expect(labelsOf({ to: 1000, step: 10 }).slice(-2)).toEqual([900, 1000])
    expect(labelsOf({ to: 30 })).toEqual([0, 5, 10, 15, 20, 25, 30])
    expect(labelsOf({ to: 24 }).at(-1)).toBe(24)
    for (const to of [1, 13, 47, 365, 98765]) expect(labelsOf({ to }).length).toBeLessThanOrEqual(11)
    expect(labelsOf({ from: -10, to: 10, step: 1, 'label-every': 5 })).toEqual([-10, -5, 0, 5, 10])
  })

  it('starts the marker where the lab says', () => {
    const world = room(material('line', 'number-line', { from: -5, to: 5, start: 0 }))
    expect(world.noteOf('line')).toBe('the marker is at 0')
    world.set('line', 'at', -3)
    expect(world.noteOf('line')).toBe('the marker is at −3')
  })

  it('keeps to its steps, and writes thirds as fractions', () => {
    const world = room(
      material('uneven', 'number-line', { to: 10, step: 3, start: 2.5 }),
      material('thirds', 'number-line', { to: 2, parts: 3 }),
    )
    expect(world.thing('uneven').controls).toMatchObject([{ max: 9, value: 3 }])
    world.set('thirds', 'at', 1.6667)
    expect(world.noteOf('thirds')).toBe('the marker is at 1 2/3')
    world.set('thirds', 'at', 1)
    expect(world.value('thirds', 'at')).toBe(1)
    expect(labelsOf({ to: 1, parts: 3 }).map((value) => written(value, { parts: 3 }))).toEqual([
      '0',
      '1/3',
      '2/3',
      '1',
    ])
  })

  it('stops the minutes at 55 when they go in fives, and starts at a real hour', () => {
    const world = room(material('clock', 'clock', { 'start-hour': 13 }))
    for (let i = 0; i < 11; i++) world.perform('raise.minute:clock')
    expect(world.noteOf('clock')).toBe('the clock shows 12:55')
    expect(world.actionsFor('clock').map(({ id }) => id)).not.toContain('raise.minute:clock')
  })

  it('tells the time and moves the hour hand on with the minutes', () => {
    const world = room(material('clock', 'clock'))
    world.set('clock', 'hour', 3)
    world.set('clock', 'minute', 30)
    expect(world.noteOf('clock')).toBe('the clock shows 3:30')
    const { object, follow } = buildMath('clock')
    follow!((property) => Number(world.value('clock', property)))
    const [hours, minutes] = object.children.slice(-2)
    // Clockwise from above: half past three is 105 and 180 degrees.
    expect(hours!.rotation.y).toBeCloseTo((-105 / 180) * Math.PI)
    expect(minutes!.rotation.y).toBeCloseTo(-Math.PI)
  })

  it('balances equal weights, and says which side is lower', () => {
    const world = room(
      material('scale', 'pan-balance', {
        bag: 3,
        'start-left-bags': 2,
        'start-left-ones': 3,
        'start-right-ones': 9,
      }),
    )
    expect(world.value('scale', 'balanced')).toBe(true)
    expect(world.set('scale', 'left-ones', 0)).toMatchObject({
      message: expect.stringContaining('The right pan is lower.'),
    })
    expect(world.value('scale', 'balanced')).toBe(false)
    expect(world.set('scale', 'right-ones', 6)).toMatchObject({
      message: expect.stringContaining('The pans are level.'),
    })
    expect(world.value('scale', 'balanced')).toBe(true)
  })

  it('does not say what a bag weighs', () => {
    const world = room(material('scale', 'pan-balance', { bag: 7 }))
    const { about, controls } = world.thing('scale')
    expect(JSON.stringify([about, controls, world.noteOf('scale')])).not.toContain('7')
  })
})

describe('solids', () => {
  const corners = (equipment: string, fold: number) => {
    const { object, follow } = buildMath(equipment)
    follow!(() => fold)
    object.updateMatrixWorld(true)
    const points = new Set<string>()
    object.traverse((part) => {
      if (!(part instanceof Mesh && part.userData.resizes)) return
      const position = part.geometry.getAttribute('position')
      for (let i = 0; i < position.count; i++) {
        const point = new Vector3().fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld)
        points.add(
          point
            .toArray()
            .map((value) => Math.round(value * 1000))
            .join(),
        )
      }
    })
    return points
  }
  const flatFaced = Object.keys(SOLIDS).filter((id) => SOLIDS[id]!.counts)

  it.each(flatFaced)('closes the net of a %s without a gap, and lays it flat', (id) => {
    const { faces, edges, corners: count } = SOLIDS[id]!.counts!
    expect(faces - edges + count).toBe(2)
    // Faces that meet share their corners.
    expect(corners(id, 100).size).toBe(count)
    expect(new Set([...corners(id, 0)].map((point) => point.split(',')[1])).size).toBe(1)
    let drawn = 0
    buildMath(id).object.traverse(
      (part) => void (drawn += part instanceof Mesh && part.userData.resizes ? 1 : 0),
    )
    expect(drawn).toBe(faces)
  })

  it('describes the net without telling the totals', () => {
    const world = room(...flatFaced.map((id) => material(id, id)))
    for (const id of flatFaced) {
      const told = [world.thing(id).about, world.noteOf(id)]
      world.set(id, 'fold', 0)
      told.push(world.noteOf(id))
      expect(told[2]).toContain('laid flat')
      expect(told.join(' ')).not.toMatch(/\b(five|six|eight|nine|twelve|\d+)\b/)
    }
  })

  it('stands on the table', () => {
    for (const id of Object.keys(SOLIDS)) {
      const { object, follow } = buildMath(id)
      follow?.(() => 100)
      expect(object).toBeInstanceOf(Group)
      expect(new Box3().setFromObject(object).min.y, id).toBeGreaterThanOrEqual(-0.001)
    }
  })
})
