import { Group, type Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { barsAt, fills, lastStep, rafterFor, volumeOf } from '../../src/env/equipment/carpentry'
import type { World } from '../../src/env/interaction/world'
import { create } from '../../src/env/rooms/workshop'
import { CARPENTRY_VIEWS } from '../../src/env/rooms/workshop-carpentry'
import { createWorld } from '../../src/env/rooms/workshop.world'

const material = (id: string, values?: Record<string, number>, equipment = id) => ({
  id,
  name: id.replaceAll('-', ' '),
  equipment,
  values,
})
const at = (bay: string, ...materials: ReturnType<typeof material>[]) => createWorld({ bay, materials })
const choose = (world: World, thing: string, setting: string) => world.perform(`choose.${setting}:${thing}`)
const measure = (world: World, thing: string, tool: string) => {
  world.perform(`pick-up:${tool}`)
  const outcome = world.perform(`measure:${thing}`)
  world.perform(`put-back:${tool}`)
  return outcome
}

describe('the stairs', () => {
  it('have a last step that takes what is left of the height', () => {
    expect([lastStep(105, 14, 7.5), lastStep(105, 12, 8), lastStep(105, 14, 8)]).toEqual([0, 9, -7])
    const world = at(
      'house-frame',
      material('stair-frame', { 'total-rise': 100 }),
      material('tape-measure'),
    )
    const of = (property: string) => world.value('stair-frame', property)
    expect([of('last-step'), of('even'), of('within-limits')]).toEqual([4, false, false])
    expect(measure(world, 'stair-frame', 'tape-measure').message).toContain('8 ft 4 in, or 100 in')
    world.set('stair-frame', 'risers', 14)
    world.set('stair-frame', 'run', 10)
    expect(world.set('stair-frame', 'rise', 7.125).message).toContain(
      '1/4 in higher than the others, which is still',
    )
    expect([of('last-step'), of('even'), of('within-limits'), of('total-run')]).toEqual([
      0.25,
      true,
      true,
      130,
    ])
  })

  it('tell about steps that are too high, too short or past the floor', () => {
    const world = at('house-frame', material('stair-frame'))
    world.set('stair-frame', 'risers', 13)
    // 13 steps of 8 1/16 in are even enough, but too high.
    expect(world.set('stair-frame', 'rise', 8.0625).message).toContain(
      'the most that is allowed in a house',
    )
    expect(world.value('stair-frame', 'even')).toBe(true)
    expect(world.value('stair-frame', 'within-limits')).toBe(false)
    expect(world.set('stair-frame', 'risers', 16).message).toContain('past the upper floor')
    world.set('stair-frame', 'run', 10)
    world.set('stair-frame', 'risers', 20)
    expect(world.set('stair-frame', 'rise', 7).message).not.toContain('no step')
    expect(world.value('stair-frame', 'within-limits')).toBe(false)
  })
})

it('has rafters that fit when they are as long as the slope', () => {
  expect(rafterFor(12, 6)).toBeCloseTo(80.498, 3)
  const world = at('house-frame', material('roof-frame', { span: 16 }), material('tape-measure'))
  const fits = () => world.value('roof-frame', 'fits')
  expect(measure(world, 'roof-frame', 'tape-measure').message).toContain('16 ft')
  world.set('roof-frame', 'pitch', 9)
  // 6, 8, 10: half of 16 ft, and 6 ft up
  expect(world.value('roof-frame', 'ridge-height')).toBe(72)
  expect(world.set('roof-frame', 'rafter', 96).message).toContain('too short')
  expect(fits()).toBe(false)
  expect(world.set('roof-frame', 'rafter', 120).message).toContain('fit between')
  expect(fits()).toBe(true)
  expect(world.set('roof-frame', 'rafter', 120.25).message).toContain('too long')
})

it('carries the end of a panel at 12, 16, 19.2 and 24 inches, once the missing joist is in', () => {
  const world = at('house-frame', material('floor-frame'), material('joist'))
  const of = (property: string) => world.value('floor-frame', property)
  world.set('floor-frame', 'spacing', 16)
  expect(of('panel-fits')).toBe(false)
  world.perform('pick-up:joist')
  expect(world.perform('receive:floor-frame').message).toContain('will sag')
  expect([of('panel-fits'), of('flat')]).toEqual([true, false])
  choose(world, 'joist', 'crown.up')
  expect(of('flat')).toBe(true)
  const good = Array.from({ length: 16 }, (_, i) => Number((12 + i * 0.8).toFixed(1))).filter((spacing) => {
    world.set('floor-frame', 'spacing', spacing)
    return of('panel-fits')
  })
  expect(good).toEqual([12, 16, 19.2, 24])
})

describe('the slab', () => {
  it('needs a little more concrete than it holds', () => {
    const volume = volumeOf(16, 12, 4)
    expect(volume).toBeCloseTo(2.37, 2)
    expect([2.25, 2.5, 2.75, 3].map((order) => fills(order, volume))).toEqual([
      'short',
      'right',
      'right',
      'too-much',
    ])
    // The slider has a right order for every form of up to 11 cubic yards.
    const orders = Array.from({ length: 49 }, (_, i) => i / 4)
    for (let volume = 0.2; volume <= 11; volume += 0.05)
      expect(orders.some((order) => fills(order, volume) === 'right')).toBe(true)
  })

  it('has its bars from the middle up, well covered', () => {
    expect([0, 1.5, 2, 2.5, 3].map((up) => barsAt(up, 4))).toEqual([
      'too-low',
      'too-low',
      'right',
      'right',
      'too-high',
    ])
    const world = at(
      'slab-and-window',
      material('slab-form', { length: 9, width: 9 }),
      material('tape-measure'),
    )
    const of = (property: string) => world.value('slab-form', property)
    expect(measure(world, 'slab-form', 'tape-measure').message).toContain('9 ft long and 9 ft wide')
    world.set('slab-form', 'depth', 4)
    world.set('slab-form', 'bars-up', 2)
    expect([of('bars'), of('ready'), of('filled')]).toEqual(['right', false, 'nothing'])
    choose(world, 'slab-form', 'ground.packed')
    world.perform('wear:waterproof-gloves')
    world.perform('travel:gear-wall')
    world.perform('wear:safety-glasses')
    world.perform('travel:slab-and-window')
    expect(choose(world, 'slab-form', 'pour.poured').message).toContain('No concrete is ordered')
    // Exactly one cubic yard goes in, and that leaves nothing to spare.
    world.set('slab-form', 'order', 1)
    expect(of('filled')).toBe('nothing')
    expect(choose(world, 'slab-form', 'curing.damp-sheet')).toMatchObject({ done: false })
    expect(choose(world, 'slab-form', 'pour.poured').message).toContain('some was lost')
    expect(of('filled')).toBe('short')
    expect(world.set('slab-form', 'order', 1.25).message).toContain('To start again')
    choose(world, 'slab-form', 'pour.not-yet')
    world.set('slab-form', 'order', 1.25)
    choose(world, 'slab-form', 'pour.poured')
    expect([of('ready'), of('filled')]).toEqual([true, 'right'])
    expect(choose(world, 'slab-form', 'curing.damp-sheet').message).toContain('stays wet')
  })

  it('is poured only with waterproof gloves and glasses on', () => {
    const world = at(
      'slab-and-window',
      ...['slab-form', 'waterproof-gloves', 'safety-glasses'].map((id) => material(id)),
    )
    world.set('slab-form', 'order', 1)
    expect(choose(world, 'slab-form', 'pour.poured')).toMatchObject({ done: false, unsafe: true })
    world.perform('wear:waterproof-gloves')
    expect(choose(world, 'slab-form', 'pour.poured').message).toContain('Put on the safety glasses first')
    world.perform('travel:gear-wall')
    world.perform('wear:safety-glasses')
    world.perform('travel:slab-and-window')
    expect(choose(world, 'slab-form', 'pour.poured').done).toBe(true)
  })
})

describe('the window', () => {
  it('tells only a tool whether it is level and square', () => {
    const world = at(
      'slab-and-window',
      material('window-unit', { 'low-left': 3, skew: 2 }),
      material('spirit-level'),
      material('tape-measure'),
    )
    const of = (property: string) => world.value('window-unit', property)
    expect([of('level'), of('square'), of('dry')]).toEqual([false, false, false])
    expect(measure(world, 'window-unit', 'spirit-level').message).toContain('right side is 3/16 in higher')
    world.set('window-unit', 'shim-left', 4)
    expect(measure(world, 'window-unit', 'spirit-level').message).toContain('left side is 1/16 in higher')
    world.set('window-unit', 'shim-right', 1)
    expect(of('level')).toBe(true)
    expect(measure(world, 'window-unit', 'spirit-level').message).toContain('is level')
    expect(of('difference')).toBeGreaterThan(0)
    // One sixteenth can be seen on the tape too.
    world.set('window-unit', 'lean', 1)
    expect(of('diagonal-2')).toBeGreaterThan(Number(of('diagonal-1')))
    expect(world.set('window-unit', 'lean', 2).message).toContain('takes a tool to tell')
    expect([of('diagonal-1'), of('diagonal-2'), of('square')]).toEqual([60, 60, true])
    expect(measure(world, 'window-unit', 'tape-measure').message).toContain('it is 60 in. From')
  })

  it('stays where it is under its tape, and is dry with the tape from the bottom up and a way out below', () => {
    const world = at('slab-and-window', material('window-unit'))
    choose(world, 'window-unit', 'caulk.sides-and-top')
    expect(choose(world, 'window-unit', 'tape.top-down').message).toContain('gets behind')
    expect(world.value('window-unit', 'dry')).toBe(false)
    expect(world.set('window-unit', 'lean', 1)).toMatchObject({ done: false })
    choose(world, 'window-unit', 'tape.bottom-up')
    expect(world.value('window-unit', 'dry')).toBe(true)
    choose(world, 'window-unit', 'tape.none')
    expect(world.set('window-unit', 'lean', 1).done).toBe(true)
    expect(choose(world, 'window-unit', 'caulk.all-around').message).toContain('cannot run out')
    choose(world, 'window-unit', 'tape.bottom-up')
    expect(world.value('window-unit', 'dry')).toBe(false)
  })
})

it('tells what is wrong with a trench, and offers no way in', () => {
  const world = at(
    'trench-site',
    material('good', { depth: 7, box: 1, ladder: 1, soil: 3 }, 'trench'),
    material('bad', { depth: 6, water: 1 }, 'trench'),
  )
  expect(world.perform('inspect:good').message).toMatch(/7 ft deep.*steel box.*3 ft from.*dry.*A ladder/)
  expect(world.perform('inspect:bad').message).toMatch(/Nothing holds.*1 ft from.*Water stands.*no ladder/)
  expect(choose(world, 'bad', 'barrier.closed').message).toContain('nobody can fall in')
  const offers = world.actionsFor('bad').map(({ label }) => label)
  expect(offers.some((label) => /go in|enter|climb/i.test(label))).toBe(false)
})

it('has the numbers that the course on floors, roofs and stairs asks for', () => {
  const world = at(
    'house-frame',
    material('stair-frame', { 'total-rise': 57 }),
    material('roof-frame', { span: 28 }),
    material('floor-frame'),
  )
  world.set('stair-frame', 'risers', 8)
  world.set('stair-frame', 'run', 10)
  world.set('stair-frame', 'rise', 7.125)
  expect(world.value('stair-frame', 'within-limits')).toBe(true)
  world.set('roof-frame', 'pitch', 5)
  world.set('roof-frame', 'rafter', 182)
  expect(world.value('roof-frame', 'fits')).toBe(true)
  expect(world.noteOf('floor-frame')).toContain('someone could fall')
  expect(choose(world, 'floor-frame', 'opening.loose-board').message).toContain('can slide away')
  expect(choose(world, 'floor-frame', 'opening.marked-cover').message).toContain('screwed down')
})

it('reads the sizes of a course from the drawings', () => {
  const world = at('house-frame', material('drawing-set', { 'total-rise': 112, span: 20, pitch: 5 }))
  expect(world.noteOf('drawing-set')).toContain('16 ft long and 12 ft wide')
  expect(choose(world, 'drawing-set', 'sheet.stair-detail').message).toContain('9 ft 4 in, or 112 in')
  expect(choose(world, 'drawing-set', 'sheet.roof-detail').message).toContain('goes up 5 in')
  expect(world.noteOf('drawing-set')).toContain('20 ft from the outside')
  expect(choose(world, 'drawing-set', 'sheet.section').message).toContain('16 in apart')
})

it('has a mark on the joist that points to its crown, on both faces', async () => {
  const world = createWorld({ bay: 'house-frame' })
  // Each stroke leans toward the middle on top.
  const strokes: number[][] = []
  const model = new Group()
  CARPENTRY_VIEWS.joist!({ object: model, slots: [], parts: () => [], read: () => 'up' }, world)
  model.traverse((part) => {
    const places = (part as Mesh).geometry?.getAttribute('position')
    if (!places) return
    for (let i = 0; i < places.count; i++) strokes.push([places.getX(i), places.getY(i), places.getZ(i)])
  })
  const [top, bottom] = [Math.max(...strokes.map(([, y]) => y!)), Math.min(...strokes.map(([, y]) => y!))]
  const spread = (level: number) =>
    Math.max(...strokes.filter(([, y]) => Math.abs(y! - level) < 0.005).map(([x]) => Math.abs(x!)))
  expect(spread(top)).toBeLessThan(spread(bottom))
  expect(new Set(strokes.map(([, , z]) => Math.sign(z!))).size).toBe(2)
})

it('draws every setting at its ends', async () => {
  for (const bay of ['house-frame', 'slab-and-window', 'trench-site']) {
    const world = createWorld({ bay })
    const scene = await create({} as never, { bay }, world)
    const draw = () => scene.update!({ delta: 0.1, time: 0, reducedMotion: true } as never)
    for (const { id } of world.things.filter(({ station }) => station === bay))
      for (const control of world.thing(id).controls ?? []) {
        const values =
          control.type === 'number'
            ? [control.min, control.max]
            : control.type === 'choice'
              ? control.options.map(({ value }) => value)
              : []
        for (const value of values) {
          // Tape and concrete hold some settings, and that is all right here.
          if (typeof value === 'number') world.set(id, control.property, value)
          else if (world.value(id, control.property) !== value)
            world.perform(`choose.${control.property}.${value}:${id}`)
          expect(draw).not.toThrow()
        }
      }
  }
})
