import { Box3, Group, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { bend, coilStrength, collide, cooled, FORCES, image, pitch, push } from '../../src/env/lab/forces'
import { BRING_FORCES } from '../../src/env/lab/forces-models'
import { createWorld } from '../../src/env/rooms/science-lab.world'

const material = (equipment: string, values?: Record<string, number>, id = equipment) => ({
  id,
  name: id,
  equipment,
  quantity: 1,
  values,
})
const table = (...materials: ReturnType<typeof material>[]) =>
  createWorld({ bay: 'physics-table', materials })

describe('the formulas of the physics table', () => {
  it('bends light as in the tables, and keeps it inside at a flat angle', () => {
    expect(bend('mirror', 40, 'air')).toEqual({ 'out-angle': 40, path: 'reflected' })
    expect(bend('glass', 30, 'air')).toEqual({ 'out-angle': 19.5, path: 'refracted' })
    expect(bend('water', 60, 'air')['out-angle']).toBeCloseTo(40.6, 1)
    // The critical angles are 41.8 degrees for glass and 48.8 degrees for water.
    expect(bend('glass', 40, 'inside').path).toBe('refracted')
    expect(bend('glass', 45, 'inside').path).toBe('reflected')
    expect(bend('water', 45, 'inside').path).toBe('refracted')
    expect(bend('water', 50, 'inside').path).toBe('reflected')
  })

  it('finds the picture of a lens', () => {
    expect(image(30, 10)).toEqual({ image: 'real', 'image-distance': 15, size: 0.5 })
    expect(image(20, 10)).toEqual({ image: 'real', 'image-distance': 20, size: 1 })
    expect(image(5, 10)).toEqual({ image: 'virtual', 'image-distance': 10, size: 2 })
    expect(image(10, 10).image).toBe('none')
    expect(image(30, -15)).toEqual({ image: 'virtual', 'image-distance': 10, size: 0.33 })
  })

  it('keeps momentum in every collision, and energy only with springs', () => {
    for (const mass1 of [0.5, 2])
      for (const mass2 of [1, 1.5])
        for (const speed2 of [-2, 0, 0.5])
          for (const sticky of [true, false]) {
            const after = collide(mass1, 1.5, mass2, speed2, sticky)
            expect(mass1 * after['after-1'] + mass2 * after['after-2']).toBeCloseTo(after.momentum, 1)
            if (sticky) expect(after['energy-after']).toBeLessThan(after['energy-before'])
            else expect(after['energy-after']).toBeCloseTo(after['energy-before'], 2)
            // Nobody goes through the other.
            expect(after['after-2']).toBeGreaterThanOrEqual(after['after-1'])
          }
    expect(collide(1, 0.5, 1, 1, false)).toMatchObject({ meet: false, 'after-1': 0.5, 'after-2': 1 })
  })

  it('has a coil, a string, a cup and a box that act as real ones', () => {
    expect(coilStrength(200, 2, false)).toBeCloseTo(5.03, 2)
    expect(pitch(20, 4)).toBe(2 * pitch(40, 4))
    expect(pitch(40, 4)).toBe(2 * pitch(40, 1))
    expect(cooled(0, 'none')).toBe(80)
    expect(cooled(20, 'none')).toBeLessThan(cooled(20, 'foam'))
    expect(cooled(20, 'foam')).toBeLessThan(cooled(20, 'foam-and-a-lid'))
    expect(push(5, 2, 'rough-wood')).toEqual({ net: 0, acceleration: 0, moves: 'no' })
    expect(push(2, 8, 'rough-wood')).toEqual({ net: -3, acceleration: -1.5, moves: 'left' })
    expect(push(5, 2, 'ice')).toEqual({ net: 3, acceleration: 1.5, moves: 'right' })
  })
})

describe('the physics table', () => {
  it('tests samples one after the other', () => {
    const world = table(
      material('sample-tester'),
      material('material-sample', { material: 3 }, 'copper'),
      material('material-sample', { material: 1 }, 'iron'),
    )
    const read = () => ['lit', 'clings'].map((property) => world.value('sample-tester', property))
    expect(read()).toEqual([false, false])
    world.perform('pick-up:copper')
    expect(world.perform('receive:sample-tester').message).toContain(
      'The lamp is lit, and the magnet hangs still',
    )
    expect(read()).toEqual([true, false])
    world.perform('pick-up:copper')
    expect(read()).toEqual([false, false])
    world.perform('put-back:copper')
    world.perform('pick-up:iron')
    world.perform('receive:sample-tester')
    expect(read()).toEqual([true, true])
  })

  it('says what a person would see after each change', () => {
    const world = table(
      material('collision-track'),
      material('light-box'),
      material('lens-bench', { focal: -10 }),
    )
    world.set('collision-track', 'speed-1', 2)
    expect(world.perform('choose.bumpers.clay:collision-track').message).toContain(
      'the carts stick together, and the pair goes 1 m/s to the right',
    )
    world.perform('choose.piece.glass:light-box')
    expect(world.perform('choose.from.inside:light-box').message).toContain(
      'out of the glass at 48.6 degrees',
    )
    expect(world.noteOf('lens-bench')).toContain('nothing is sharp on the screen')
  })

  it('lets the blue cart go either way', () => {
    const world = table(material('collision-track'))
    world.perform('choose.bumpers.clay:collision-track')
    expect(world.set('collision-track', 'speed-2', 1).message).toContain('the pair stands still')
    expect(world.perform('choose.way-2.right:collision-track').message).toContain('do not meet')
  })

  it('says so when a picture falls past the end of the rail', () => {
    const world = table(material('lens-bench', { focal: 14 }))
    world.set('lens-bench', 'distance', 15)
    expect(world.value('lens-bench', 'image')).toBe('real')
    expect(world.noteOf('lens-bench')).toContain('not even at the far end of the rail')
  })

  it('brings the magnet to the sample that it clings to', () => {
    const tester = new Group()
    const read = (property: string) => property === 'clings'
    BRING_FORCES['sample-tester']!(tester, { read, on: () => ({}), everyFrame: () => {} })()
    tester.updateMatrixWorld(true)
    const magnet = tester.children.at(-1)!.children.at(-1)!
    const box = new Box3().setFromObject(magnet)
    // The sample is 10 cm long and lies over the gap, so its end is at 5 cm.
    expect(box.min.x).toBeCloseTo(0.05, 2)
    expect(box.min.y).toBeLessThan(0.065)
    expect(box.max.y).toBeGreaterThan(0.065)
  })

  it('plucks the string after each change, and lets it rest without motion', () => {
    const world = table(material('string-box'))
    const object = new Group()
    let move = (_delta: number, _still: boolean) => {}
    const draw = BRING_FORCES['string-box']!(object, {
      read: (property) => world.value('string-box', property),
      on: () => undefined,
      everyFrame: (step) => (move = step),
    })
    /** How often it goes from one side to the other in two seconds. */
    const turns = (length: number, still = false) => {
      world.set('string-box', 'length', length)
      draw()
      const bends = Array.from({ length: 200 }, () => {
        move(0.01, still)
        let bend = 0
        object.traverse((part) => {
          if (part instanceof Mesh && part.morphTargetInfluences) bend = part.morphTargetInfluences[0]!
        })
        return bend
      })
      return bends.filter((bend, i) => i > 0 && bend * bends[i - 1]! < 0).length
    }
    draw()
    expect(turns(20)).toBeGreaterThan(2 * turns(60))
    expect(turns(60)).toBeGreaterThan(4)
    expect(turns(25, true)).toBe(0)
  })

  it('never keeps a result under the name of a setting, and draws from end to end', () => {
    const world = table(...Object.keys(FORCES).map((equipment) => material(equipment)))
    for (const [equipment, bring] of Object.entries(BRING_FORCES)) {
      const { controls = [] } = world.thing(equipment)
      const object = new Group()
      const draw = bring(object, {
        read: (property) => world.value(equipment, property),
        on: () => ({}),
        everyFrame: () => {},
      })
      for (const end of ['min', 'max'] as const) {
        for (const control of controls) {
          if (control.type !== 'number') continue
          world.set(equipment, control.property, control[end])
          expect(world.value(equipment, control.property)).toBe(control[end])
        }
        draw()
      }
      expect(world.noteOf(equipment)).not.toMatch(/NaN|undefined|Infinity/)
      object.updateMatrixWorld(true)
      object.traverse(({ matrixWorld }) => expect(matrixWorld.elements.every(Number.isFinite)).toBe(true))
    }
  })
})
