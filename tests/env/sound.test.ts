import { describe, expect, it } from 'vitest'
import { ROOMS } from '../../src/env/registry'
import { createWorld as science } from '../../src/env/rooms/science-lab.world'
import { createWorld as workshop } from '../../src/env/rooms/workshop.world'
import { AMBIENCE, effectOf, EFFECTS, stringOf, type Effect } from '../../src/env/sound/recipes'

describe('the sound of the rooms', () => {
  it('has an ambience for every room', () => {
    for (const id of Object.keys(ROOMS))
      expect(AMBIENCE[id as keyof typeof AMBIENCE].layers.length, id).toBeGreaterThan(0)
  })

  it('keeps every sound short and at a level that does no harm', () => {
    for (const [id, { bursts }] of Object.entries(EFFECTS) as [string, Effect][])
      for (const { at, gain, attack, decay } of bursts) {
        expect(gain, id).toBeLessThanOrEqual(0.5)
        expect(at + attack + decay, id).toBeLessThan(3)
      }
  })

  it('goes with what the learner does', () => {
    const world = workshop({ bay: 'gear-wall' })
    expect(effectOf(world, world.perform('wear:safety-glasses'))).toBe('rustle')
    expect(effectOf(world, world.perform('travel:woodworking-bench'))).toBe('steps')
    expect(effectOf(world, world.perform('pick-up:pine-board'))).toBe('lift')
    expect(effectOf(world, world.perform('receive:vise'))).toBe('knock')
    world.perform('pick-up:pencil')
    expect(effectOf(world, world.perform('mark:pine-board'))).toBe('pencil')
    world.perform('pick-up:hand-saw')
    expect(effectOf(world, world.perform('use:pine-board'))).toBe('saw')
    expect(effectOf(world, world.perform('inspect:pine-board'))).toBeUndefined()
  })

  it('warns with a soft tone when something is dangerous, and is silent for a plain refusal', () => {
    const world = workshop({ bay: 'welding-booth' })
    expect(effectOf(world, world.perform('pick-up:welding-gun'))).toBe('stop')
    expect(
      effectOf(world, { deed: { action: 'place', target: 'x' }, done: false, message: '' }),
    ).toBeUndefined()
  })

  it('fizzes when vinegar and baking soda meet, and only then', () => {
    const world = science({ bay: 'safety-station' })
    world.perform('wear:safety-goggles')
    world.perform('travel:chemistry-bench')
    const beaker = world.things.find(({ equipment, id }) => (equipment ?? id) === 'beaker')!.id
    world.perform('pick-up:vinegar')
    expect(effectOf(world, world.perform(`use:${beaker}`))).toBe('pour')
    world.perform('pick-up:baking-soda')
    expect(effectOf(world, world.perform(`use:${beaker}`))).toBe('fizz')
    // Once the vinegar is used up, more of it is quiet.
    world.perform(`use:${beaker}`)
    expect(effectOf(world, world.perform(`use:${beaker}`))).toBeUndefined()
  })

  it('plucks a string at the pitch that its length gives', () => {
    const world = science({
      materials: [{ id: 'strings', name: 'String box', equipment: 'string-box', quantity: 1 }],
    })
    const short = stringOf(world, world.set('strings', 'length', 20))!
    const long = stringOf(world, world.set('strings', 'length', 60))!
    expect(short.caption).toBe('The string sounds high')
    expect(long.caption).toBe('The string sounds low')
    expect(short.bursts[0]!.hz).toBeCloseTo(3 * long.bursts[0]!.hz, -1)
    for (const { at, gain, attack, decay } of short.bursts) {
      expect(gain).toBeLessThanOrEqual(0.5)
      expect(at + attack + decay).toBeLessThan(3)
    }
  })

  it('is silent while a slider moves', () => {
    const world = science({ bay: 'circuit-bench' })
    expect(effectOf(world, world.set('power-supply', 'voltage', 9))).toBeUndefined()
    expect(effectOf(world, world.perform('switch.on:power-supply'))).toBe('click')
  })
})
