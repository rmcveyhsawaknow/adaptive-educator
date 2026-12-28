import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { colorAt, halfCell, inCup, metalOf, ROOM, saltOf, titrate } from '../../src/env/rigs/chemistry'
import { handError, induced, PEAK_AT, swing } from '../../src/env/rigs/fields'
import { copied, LADDER, moved, nanograms, pace, settled, yieldOf } from '../../src/env/rigs/life'
import { absorbs, fringe, landsAt, rawAbsorbance } from '../../src/env/rigs/light'
import { heightAt, launch, meet, readScope, signalOf } from '../../src/env/rigs/motion'
import { createWorld } from '../../src/env/rooms/research-lab.world'

const material = (equipment: string, values?: Record<string, number>, id = equipment) => ({
  id,
  name: id,
  equipment,
  values,
})
const setTo = (world: World, id: string, values: Record<string, number | string | boolean>) => {
  for (const [property, value] of Object.entries(values)) world.preset(id, property, value)
  world.changed()
}
const wear = (world: World) => {
  for (const gear of ['safety-goggles', 'lab-gloves']) {
    world.pointAt(gear)
    world.perform(`wear:${gear}`)
  }
}
const take = (world: World, id: string) => {
  if (world.held === id) return
  if (world.held) world.perform(`put-back:${world.held}`)
  world.pointAt(id)
  world.perform(`pick-up:${id}`)
}
const put = (world: World, id: string, on: string) => {
  take(world, id)
  world.pointAt(on)
  return world.perform(`receive:${on}`)
}
const use = (world: World, tool: string, on: string) => {
  take(world, tool)
  world.pointAt(on)
  return world.perform(world.actionsFor(on).find(({ deed }) => deed.with === tool)!.id)
}

describe('chemistry', () => {
  it('finds the pH of a strong and a weak acid along a titration', () => {
    const strong = { acid: 1 }
    expect(titrate(strong, 0)).toBeCloseTo(1, 2)
    // 25 mL of each at 0.1 mol/L cancel out.
    expect(titrate(strong, 25)).toBeCloseTo(7, 1)
    expect(titrate(strong, 50)).toBeCloseTo(12.52, 2)
    const weak = { acid: 2 }
    expect(titrate(weak, 0)).toBeCloseTo(2.88, 2)
    // Half way, the pH is the pKa.
    expect(titrate(weak, 12.5)).toBeCloseTo(4.76, 2)
    expect(titrate(weak, 25)).toBeCloseTo(8.73, 1)
    expect(titrate({ acid: 3 }, 25)).toBeCloseTo(4.7, 0)
    expect([5, 9, 12].map((ph) => colorAt('phenolphthalein', ph))).toEqual(['clear', 'pale pink', 'pink'])
  })

  it('warms and cools the cup by the heat of each salt', () => {
    const salt = saltOf({ salt: 2 })
    const peak = Math.max(
      ...Array.from({ length: 40 }, (_, i) => inCup({ salt, grams: 10 }, 100, 40, i / 4)),
    )
    // 10 g give 7.33 kJ to 110 g of solution and the cup.
    const full = 7326 / (110 * 4.18 + 40)
    expect(peak - ROOM).toBeLessThan(full)
    expect(peak - ROOM).toBeGreaterThan(0.95 * full)
    expect(inCup({ salt: saltOf({ salt: 1 }), grams: 10 }, 100, 40, 3)).toBeLessThan(ROOM)
    expect(inCup(undefined, 100, 40, 9)).toBe(ROOM)
    const [aluminum, lead] = [1, 4].map((metal) =>
      inCup({ heat: metalOf({ metal }).heat, grams: 100 }, 100, 40, 3),
    )
    expect(aluminum).toBeGreaterThan(lead!)
  })

  it('follows the Nernst equation', () => {
    expect(halfCell('copper', 0) - halfCell('zinc', 0)).toBeCloseTo(1.1, 9)
    expect(halfCell('copper', -2)).toBeCloseTo(0.34 - 0.05916, 9)
    expect(halfCell('silver', -2)).toBeCloseTo(0.8 - 0.11832, 9)
  })

  it('wants goggles before more base goes in', () => {
    const world = createWorld({ bay: 'chemistry' })
    world.pointAt('titrator')
    expect(world.set('titrator', 'added', 5)).toMatchObject({ done: false, unsafe: true })
    wear(world)
    world.pointAt('titrator')
    expect(world.set('titrator', 'added', 5).done).toBe(true)
    expect(world.noteOf('titrator')).toContain('clear')
  })
})

describe('light', () => {
  it('takes light in step with the concentration', () => {
    expect(absorbs({ dye: 1, concentration: 200 }, 525)).toBeCloseTo(0.47, 6)
    expect(absorbs({ dye: 1, concentration: 400 }, 525)).toBeCloseTo(0.94, 6)
    // Stray light holds a very dark one back.
    expect(rawAbsorbance({ dye: 2, concentration: 100 }, 630)).toBeLessThan(3.5)
  })

  it('needs a zero for each wavelength', () => {
    const world = createWorld({
      bay: 'light',
      materials: [
        material('spectrophotometer'),
        material('cuvette', undefined, 'water'),
        material('cuvette', { dye: 1, concentration: 200 }, 'dye'),
      ],
    })
    setTo(world, 'spectrophotometer', { wavelength: 525 })
    world.pointAt('spectrophotometer')
    const zero = () => world.actionsFor('spectrophotometer').find(({ deed }) => deed.value === 'set')!.id
    expect(world.perform(zero()).done).toBe(false)
    put(world, 'dye', 'spectrophotometer')
    expect(world.value('spectrophotometer', 'absorbance')).toBeGreaterThan(0.52)
    take(world, 'dye')
    put(world, 'water', 'spectrophotometer')
    setTo(world, 'spectrophotometer', { zero: 'set' })
    expect(world.value('spectrophotometer', 'absorbance')).toBe(0)
    take(world, 'water')
    put(world, 'dye', 'spectrophotometer')
    expect(world.value('spectrophotometer', 'absorbance')).toBeCloseTo(0.47, 2)
    setTo(world, 'spectrophotometer', { wavelength: 500 })
    expect(world.value('spectrophotometer', 'zero')).toBe('not-set')
    expect(world.noteOf('spectrophotometer')).toContain('has to be set again')
  })

  it('sends each wavelength to its place behind a grating', () => {
    const at = landsAt(656.3, 600, 1, 100)!
    // Back from the place to the wavelength, as a learner does it
    expect((Math.sin(Math.atan(at / 100)) / 600) * 1e6).toBeCloseTo(656.3, 6)
    expect(landsAt(700, 600, 3, 100)).toBeUndefined()
    expect(fringe(650, 0.25, 200)).toBeCloseTo(5.2, 9)
  })
})

describe('motion and signals', () => {
  it('keeps momentum in both kinds of crash, and energy only with springs', () => {
    for (const bumpers of ['springs', 'clay']) {
      const [a, b] = meet(0.2, 0.5, 0.4, -0.3, bumpers)
      // The carts lose a few percent on the way, which a learner should find.
      expect(0.2 * a! + 0.4 * b!).toBeCloseTo((0.2 * 0.5 - 0.4 * 0.3) * 0.985 ** 2, 9)
    }
    const [one, two] = meet(0.2, 0.5, 0.2, 0, 'clay')
    expect(one).toBeCloseTo(two!, 9)
    const [stops, goes] = meet(0.2, 0.5, 0.2, 0, 'springs')
    expect(Math.abs(stops!)).toBeLessThan(0.02)
    expect(goes).toBeGreaterThan(0.45)
  })

  it('reads a scope only when the signal fits', () => {
    const tone = signalOf({ signal: 1, hertz: 440, millivolts: 500 })
    expect(readScope(tone, 0.1, 0.5)).toMatchObject({
      isTooHigh: false,
      isTooLong: false,
      isTooClose: false,
    })
    expect(readScope(tone, 0.1, 0.5).time).toBeCloseTo(2.25, 9)
    expect(readScope(tone, 0.05, 0.5).isTooHigh).toBe(true)
    expect(readScope(tone, 0.1, 0.1).isTooLong).toBe(true)
    expect(readScope(tone, 0.1, 50).isTooClose).toBe(true)
    expect(heightAt(signalOf({ signal: 3, fall: 20 }), 20)).toBeCloseTo(0.3679, 4)
  })

  it('gives a heavier cart less speed at the same push', () => {
    expect(launch(5, 0.2)).toBeCloseTo(0.5, 9)
    expect(0.6 * launch(5, 0.6) ** 2).toBeCloseTo(0.2 * launch(5, 0.2) ** 2, 9)
  })

  it('gives no time for a cart that stands still', () => {
    const world = createWorld({ bay: 'motion' })
    expect(use(world, 'data-logger', 'air-track').done).toBe(false)
    setTo(world, 'air-track', { on: true, 'push-1': 5 })
    expect(world.value('air-track', 'before-1')).toBe(200)
    expect(world.value('air-track', 'before-2')).toBe('none')
    expect(world.value('air-track', 'way-2')).toBe('right')
  })
})

describe('pendulum and magnet', () => {
  it('scatters like a hand on a stopwatch', () => {
    expect(swing(100)).toBeCloseTo(2.006, 3)
    const errors = Array.from({ length: 200 }, (_, i) => handError(20 + (i % 10) * 5, 1 + (i % 20), i))
    const mean = errors.reduce((sum, one) => sum + one, 0) / errors.length
    const spread = Math.sqrt(errors.reduce((sum, one) => sum + one ** 2, 0) / errors.length)
    expect(Math.abs(mean)).toBeLessThan(0.02)
    expect(spread).toBeGreaterThan(0.07)
    expect(spread).toBeLessThan(0.13)
  })

  it('gives a voltage by turns and speed, highest just before and after the middle', () => {
    const top = induced(100, 1, PEAK_AT)
    expect(induced(200, 1, PEAK_AT)).toBeCloseTo(2 * top, 9)
    expect(induced(100, 2, PEAK_AT)).toBeCloseTo(2 * top, 9)
    expect(induced(100, 1, -PEAK_AT)).toBeCloseTo(-top, 9)
    expect(induced(100, 1, 0)).toBeCloseTo(0, 12)
    for (const at of [0.5, 0.9, 1.1, 2]) expect(induced(100, 1, at * PEAK_AT)).toBeLessThan(top)
  })
})

describe('DNA', () => {
  const good = { hot: 95, anneal: 56, extend: 60, cycles: 30 }
  it('copies only with a program that fits', () => {
    expect(yieldOf(good, 500, 60)).toBeCloseTo(0.95, 9)
    expect(yieldOf({ ...good, hot: 88 }, 500, 60)).toBe(0)
    expect(yieldOf({ ...good, anneal: 66 }, 500, 60)).toBe(0)
    expect(yieldOf({ ...good, extend: 10 }, 500, 60)).toBeLessThan(0.02)
    expect(copied(1000, 1, 3)).toBe(8000)
    expect(copied(1e6, 1, 40)).toBe(2e12)
    expect(nanograms(2e12, 500)).toBeCloseTo(1079.4, 0)
  })

  it('runs small pieces ahead of large ones at every setting', () => {
    for (const percent of [1, 1.5, 2]) {
      const places = LADDER.map((size) => moved(size, percent, 100, 60))
      expect([...places].sort((a, b) => b - a)).toEqual(places)
    }
  })

  it('goes from a tube to a band', () => {
    const world = createWorld({ bay: 'dna' })
    wear(world)
    put(world, 'sample-tube', 'thermal-cycler')
    setTo(world, 'thermal-cycler', good)
    setTo(world, 'thermal-cycler', { on: true })
    expect(world.value('sample-tube', 'nanograms')).toBeGreaterThan(100)
    expect(world.value('sample-tube', 'wrong-copies')).toBe(0)
    world.pointAt('sample-tube')
    expect(world.perform('pick-up:sample-tube').done).toBe(false)
    setTo(world, 'thermal-cycler', { on: false })
    put(world, 'dna-ladder', 'gel-box')
    put(world, 'sample-tube', 'gel-box')
    expect(world.value('gel-box', 'lane-2')).toBe('none')
    setTo(world, 'gel-box', { minutes: 60 })
    expect(world.value('gel-box', 'lane-2')).toBe(world.value('gel-box', 'ladder-500'))
    expect(world.noteOf('gel-box')).toMatch(/Lane 1.*500 base pairs at.*Lane 2/s)
    world.pointAt('sample-tube')
    expect(world.perform('pick-up:sample-tube')).toMatchObject({ done: false, unsafe: true })
  })

  it('copies a short piece when the time is too short for a long one', () => {
    const world = createWorld({
      bay: 'dna',
      materials: [
        material('thermal-cycler'),
        material('gel-box'),
        material('sample-tube', { size: 500, 'second-size': 2000 }),
      ],
    })
    wear(world)
    put(world, 'sample-tube', 'thermal-cycler')
    setTo(world, 'thermal-cycler', { ...good, extend: 30 })
    setTo(world, 'thermal-cycler', { on: true })
    setTo(world, 'thermal-cycler', { on: false })
    expect(put(world, 'sample-tube', 'gel-box').message).not.toContain('empty')
    setTo(world, 'gel-box', { minutes: 60 })
    expect(world.value('gel-box', 'lane-1')).toBeGreaterThan(50)
    expect(world.value('gel-box', 'lane-1-second')).toBe('none')
  })

  it('copies a wrong piece as well when the primers are too cold', () => {
    const world = createWorld({ bay: 'dna' })
    wear(world)
    put(world, 'sample-tube', 'thermal-cycler')
    setTo(world, 'thermal-cycler', { ...good, anneal: 45 })
    setTo(world, 'thermal-cycler', { on: true })
    setTo(world, 'thermal-cycler', { on: false })
    put(world, 'sample-tube', 'gel-box')
    setTo(world, 'gel-box', { minutes: 50 })
    expect(world.value('gel-box', 'lane-1-second')).toBeGreaterThan(
      Number(world.value('gel-box', 'lane-1')),
    )
  })
})

describe('plates', () => {
  const grow = (world: World, ...plates: string[]) => {
    for (const plate of plates) put(world, plate, 'incubator')
    setTo(world, 'incubator', { temperature: 37, hours: 24 })
  }
  const open = (values?: Record<string, number>) => {
    const world = createWorld({
      bay: 'microbes',
      materials: [
        material('gas-burner'),
        material('incubator'),
        material('wire-loop'),
        material('pipette'),
        material('culture-bottle', values),
        material('data-logger'),
        ...['one', 'two', 'three'].map((id) => material('culture-plate', undefined, id)),
      ],
    })
    world.pointAt('safety-goggles')
    world.perform('wear:safety-goggles')
    return world
  }

  it('counts what was in the bottle', () => {
    expect(Math.abs(settled(2e6, 3, 'plate') - 200)).toBeLessThan(15)
    expect(pace(37)).toBe(1)
    expect(pace(47)).toBe(0)
    expect(16 / pace(25)).toBeLessThan(48)
    const world = open()
    for (const [plate, dilution] of [
      ['one', 3],
      ['two', 1],
    ] as const) {
      use(world, 'pipette', 'culture-bottle')
      setTo(world, 'pipette', { dilution })
      expect(use(world, 'pipette', plate).done).toBe(true)
    }
    expect(world.value('one', 'colonies')).toBe(0)
    grow(world, 'one', 'two', 'three')
    expect(world.value('one', 'colonies')).toBeGreaterThan(185)
    expect(world.value('two', 'too-many')).toBe(true)
    expect(use(world, 'data-logger', 'two').done).toBe(false)
    expect(use(world, 'data-logger', 'one').message).toContain('colonies')
    // Nothing grows by itself.
    expect(world.value('three', 'other-colonies')).toBe(0)
  })

  it('keeps a used or shut plate shut', () => {
    const world = open()
    grow(world, 'one')
    use(world, 'pipette', 'culture-bottle')
    expect(use(world, 'pipette', 'one').message).toContain('out first')
    put(world, 'one', 'incubator')
    take(world, 'one')
    use(world, 'pipette', 'culture-bottle')
    expect(use(world, 'pipette', 'one').message).toContain('fresh one')
  })

  it('wants thin gloves off at the flame', () => {
    const world = createWorld({ bay: 'microbes' })
    wear(world)
    world.pointAt('gas-burner')
    expect(world.perform('switch.on:gas-burner')).toMatchObject({ done: false, unsafe: true })
  })

  it('stays clean when a loop goes twice into the same bottle', () => {
    const world = open()
    setTo(world, 'gas-burner', { on: true })
    use(world, 'wire-loop', 'gas-burner')
    use(world, 'wire-loop', 'culture-bottle')
    use(world, 'wire-loop', 'culture-bottle')
    use(world, 'wire-loop', 'one')
    grow(world, 'one')
    expect(world.value('one', 'other-colonies')).toBe(0)
  })

  it('carries germs along on a loop that skipped the flame', () => {
    const world = open()
    expect(use(world, 'wire-loop', 'gas-burner').done).toBe(false)
    setTo(world, 'gas-burner', { on: true })
    use(world, 'wire-loop', 'gas-burner')
    use(world, 'wire-loop', 'culture-bottle')
    use(world, 'wire-loop', 'one')
    use(world, 'wire-loop', 'culture-bottle')
    use(world, 'wire-loop', 'two')
    expect(use(world, 'wire-loop', 'three').done).toBe(false)
    grow(world, 'one', 'two')
    expect(world.value('one', 'other-colonies')).toBe(0)
    expect(world.value('two', 'other-colonies')).toBeGreaterThan(0)
  })
})

it('works with whatever a course sets', () => {
  const own = [
    ...['titrator', 'calorimeter', 'salt-jar', 'metal-block', 'cuvette', 'light-source', 'sensor'],
    ...['sample-tube', 'culture-bottle', 'culture-plate', 'spectrophotometer', 'optical-bench'],
    ...['oscilloscope', 'gel-box', 'thermal-cycler', 'incubator'],
  ]
  const names = [
    ...['acid', 'concentration', 'volume', 'base-concentration', 'cup-heat', 'salt', 'metal', 'mass'],
    ...['dye', 'source', 'wavelength', 'signal', 'hertz', 'millivolts', 'fall', 'template', 'size'],
    ...['second-size', 'melting', 'ready', 'per-ml', 'contaminated'],
  ]
  for (const size of [0, -400, 1e12]) {
    const values = Object.fromEntries(names.map((name) => [name, size]))
    const world = createWorld({ materials: own.map((kind) => material(kind, values)) })
    wear(world)
    for (const [thing, on] of [
      ['salt-jar', 'calorimeter'],
      ['cuvette', 'spectrophotometer'],
      ['light-source', 'optical-bench'],
      ['sensor', 'oscilloscope'],
      ['sample-tube', 'gel-box'],
      ['culture-plate', 'incubator'],
    ] as const)
      put(world, thing, on)
    setTo(world, 'calorimeter', { minutes: 5 })
    setTo(world, 'gel-box', { minutes: 40 })
    for (const { id } of world.things)
      expect(`${world.thing(id).about} ${world.noteOf(id)}`, `${id} with ${size}`).not.toMatch(
        /NaN|Infinity|undefined/,
      )
  }
})
