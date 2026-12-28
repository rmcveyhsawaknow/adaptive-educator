import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { FACES, sighting, SOILS } from '../../src/env/field/ground'
import { meadowOf, plantsAt, PLOT, SPECIES, totalOf } from '../../src/env/field/meadow'
import { causeOf, waterAt } from '../../src/env/field/water'
import { createWorld } from '../../src/env/rooms/field-station.world'

const material = (equipment: string, values?: Record<string, number>, id = equipment) => ({
  id,
  name: id,
  equipment,
  values,
})
/** Takes a tool to a thing and does what they can do together. */
function act(world: World, tool: string, thing: string) {
  if (world.held !== tool) {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.pointAt(tool)
    world.perform(`pick-up:${tool}`)
  }
  world.pointAt(thing)
  const found = world.actionsFor(thing).find(({ deed }) => deed.with === tool)
  return world.perform(found!.id)
}

describe('the meadow', () => {
  const field = (values?: Record<string, number>) =>
    createWorld({
      bay: 'meadow',
      materials: ['quadrat', 'transect-tape', 'random-numbers', 'field-notebook', 'beetle-traps']
        .map((kind) => material(kind))
        .concat(material('meadow-plot', values)),
    })
  const lay = (world: World, id: string) => {
    world.perform(`pick-up:${id}`)
    return world.perform('receive:meadow-plot')
  }

  it('always holds the same plants, close to what is said about each kind', () => {
    expect(plantsAt(1, 3, 4)).toEqual(plantsAt(1, 3, 4))
    for (const [i, meadow] of [1, 2, 3].entries())
      for (const { id, means } of SPECIES) {
        const mean = totalOf(meadow, id) / (PLOT.along * PLOT.across)
        expect(Math.abs(mean - means[i]!), `${id} in ${meadow}`).toBeLessThan(0.15 + means[i]! * 0.2)
      }
    // More buttercups near the ditch, and more plantain on the path
    const sum = (id: string, alongs: number[], acrosses: number[]) =>
      alongs
        .flatMap((along) => acrosses.map((across) => plantsAt(2, along, across)[id]!))
        .reduce((a, b) => a + b)
    const [rows, ends] = [[...Array(10).keys()], [0, 1, 2, 3]]
    expect(
      sum(
        'buttercup',
        ends.map((n) => 19 - n),
        rows,
      ),
    ).toBeGreaterThan(3 * sum('buttercup', ends, rows))
    const columns = [...Array(20).keys()]
    expect(sum('plantain', columns, [0])).toBeGreaterThan(2 * sum('plantain', columns, [5]))
    expect(meadowOf({ meadow: 9 })).toBe(3)
  })

  it('adds up what is counted, and counts a place once', () => {
    const world = field({ meadow: 2 })
    world.perform('pick-up:field-notebook')
    expect(world.actionsFor('quadrat').find(({ deed }) => deed.action === 'measure')).toBeDefined()
    expect(act(world, 'field-notebook', 'quadrat')).toMatchObject({ done: false })
    world.perform('put-back:field-notebook')
    lay(world, 'quadrat')
    world.set('quadrat', 'along', 7)
    world.set('quadrat', 'across', 3)
    const { readings } = act(world, 'field-notebook', 'quadrat')
    const here = plantsAt(2, 7, 3)
    expect(readings!.map(({ property, value }) => [property, value])).toEqual(
      Object.entries(here).filter(([, count]) => count),
    )
    expect(act(world, 'field-notebook', 'quadrat').message).toContain('counted this place before')
    world.set('quadrat', 'along', 8)
    act(world, 'field-notebook', 'quadrat')
    const read = (property: string) => world.value('meadow-plot', property)
    expect(read('samples')).toBe(2)
    expect(read('random-samples')).toBe(0)
    expect(read('mean-knapweed')).toBe((here.knapweed! + plantsAt(2, 8, 3).knapweed!) / 2)
    act(world, 'random-numbers', 'quadrat')
    act(world, 'field-notebook', 'quadrat')
    expect([read('samples'), read('random-samples')]).toEqual([3, 1])
  })

  it('knows which counts lie along the tape', () => {
    const world = field()
    lay(world, 'transect-tape')
    lay(world, 'quadrat')
    world.set('quadrat', 'across', 4)
    act(world, 'field-notebook', 'quadrat')
    world.set('quadrat', 'across', 5)
    act(world, 'field-notebook', 'quadrat')
    const along = () => world.value('meadow-plot', 'tape-samples')
    expect(along()).toBe(1)
    // The tape can move after the count.
    world.set('transect-tape', 'across', 9)
    expect(along()).toBe(0)
    world.set('transect-tape', 'across', 5)
    expect(along()).toBe(1)
    world.perform('put-back:field-notebook')
    world.perform('pick-up:transect-tape')
    expect(along()).toBe(0)
  })

  it('gives a fair estimate from marked beetles', () => {
    for (const beetles of [100, 200, 400]) {
      const estimates = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
        const world = createWorld({ materials: [material('beetle-traps', { beetles, seed })] })
        world.pointAt('beetle-traps')
        world.set('beetle-traps', 'night', 2)
        const [first, second, again] = ['first', 'second', 'marked-again'].map((property) =>
          Number(world.value('beetle-traps', property)),
        )
        expect(again).toBeGreaterThan(0)
        return (first! * second!) / again!
      })
      const mean = estimates.reduce((a, b) => a + b) / estimates.length
      expect(Math.abs(mean - beetles) / beetles).toBeLessThan(0.2)
    }
  })
})

describe('the stream', () => {
  const bank = (cause: number) => {
    const world = createWorld({
      bay: 'stream-bank',
      materials: [
        material('stream', { cause }),
        ...['sample-bottle', 'water-test-kit', 'kick-net'].map((kind) => material(kind)),
      ],
    })
    return world
  }
  it('wants boots, and a full bottle for a test', () => {
    const world = bank(1)
    expect(act(world, 'sample-bottle', 'stream')).toMatchObject({ done: false, unsafe: true })
    expect(act(world, 'water-test-kit', 'sample-bottle').message).toContain('is empty')
    world.pointAt('rubber-boots')
    world.perform('put-back:water-test-kit')
    world.perform('wear:rubber-boots')
    expect(act(world, 'sample-bottle', 'stream').done).toBe(true)
    // The bottle keeps the water of its place, wherever the learner goes then.
    world.preset('stream', 'place', 'at-the-drain')
    world.preset('water-test-kit', 'test', 'ammonium')
    world.changed()
    expect(act(world, 'water-test-kit', 'sample-bottle').readings).toMatchObject([
      { property: 'ammonium', value: 0.05, text: '0.05 mg/L', setup: 'above the drain' },
    ])
  })

  it('forgets the results of water that was poured out, and a catch from another place', () => {
    const world = bank(1)
    world.pointAt('rubber-boots')
    world.perform('wear:rubber-boots')
    act(world, 'sample-bottle', 'stream')
    act(world, 'water-test-kit', 'sample-bottle')
    expect(world.value('sample-bottle', 'ph')).toBe(7.6)
    act(world, 'kick-net', 'stream')
    expect(world.value('stream', 'mayflies')).toBe(34)
    world.preset('stream', 'place', 'below-the-drain')
    world.changed()
    expect(world.value('stream', 'mayflies')).toBe('none')
    act(world, 'sample-bottle', 'stream')
    expect(world.value('sample-bottle', 'ph')).toBe('none')
  })

  it('shows a different sign for each cause', () => {
    expect(waterAt(1, 2).oxygen).toBeLessThan(4)
    expect(waterAt(2, 1).nitrate).toBeGreaterThan(10)
    expect(waterAt(3, 1).ph).toBeLessThan(5)
    expect(waterAt(0, 1)).toEqual(waterAt(1, 0))
    expect(causeOf({ cause: 12 })).toBe(3)
  })
})

describe('soil, rocks and corners', () => {
  it('has soils that add up, and rocks that can be told apart', () => {
    for (const { layers } of SOILS) {
      expect(layers.at(-1)!.to).toBe(120)
      for (const { sand, clay } of layers) expect(sand + clay).toBeLessThanOrEqual(100)
    }
    for (const { beds } of FACES) {
      expect(beds).toHaveLength(4)
      expect(beds.filter(({ fizzes }) => fizzes).map(({ rock }) => rock)).toEqual(['limestone'])
    }
  })

  it('brings up the soil of the depth that is set', () => {
    const world = createWorld({
      bay: 'field-edge',
      materials: [material('soil-plot', { soil: 2 }), material('soil-auger')],
    })
    world.set('soil-auger', 'depth', 60)
    expect(act(world, 'soil-auger', 'soil-plot').message).toContain('90 % sand, 6 % silt and 4 % clay')
    world.set('soil-auger', 'depth', 10)
    act(world, 'soil-auger', 'soil-plot')
    expect(['horizon', 'reached', 'depth'].map((property) => world.value('soil-plot', property))).toEqual([
      'a',
      60,
      10,
    ])
  })

  it('forgets what was measured on another layer', () => {
    const world = createWorld({ bay: 'outcrop', materials: [material('rock-face'), material('hand-lens')] })
    expect(act.bind(null, world, 'hand-lens', 'rock-face')).toThrow() // no hard hat
    world.pointAt('hard-hat')
    world.perform('wear:hard-hat')
    act(world, 'hand-lens', 'rock-face')
    expect(world.value('rock-face', 'grain')).toBe(25)
    world.set('rock-face', 'layer', 2)
    expect(world.value('rock-face', 'grain')).toBe('none')
  })

  it('sees a peg in the right direction', () => {
    expect(sighting({ east: 30, north: 40 })).toEqual({ bearing: 36.87, distance: 50, height: 0 })
    expect(sighting({ east: -10, north: 0, up: 1.5 })).toEqual({ bearing: 270, distance: 10, height: 1.5 })
    expect(sighting({ east: 0, north: -5 }).bearing).toBe(180)
    expect(sighting({ east: 30 })).toEqual({ bearing: 90, distance: 30, height: 0 })
    expect(sighting().distance).toBe(10)
  })
})
