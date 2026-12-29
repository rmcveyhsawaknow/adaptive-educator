import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { breaksAt, dissolves, GOWN, weigh, type Batch } from '../../src/env/rigs/tablets'
import { createWorld } from '../../src/env/rooms/cleanroom.world'

const GARMENTS = Object.keys(GOWN)
const wear = (world: World, id: string) => {
  world.pointAt(id)
  return world.perform(`wear:${id}`)
}
const wash = (world: World, seconds = 20) => {
  world.pointAt('hand-sink')
  return world.set('hand-sink', 'seconds', seconds)
}
const dress = (world: World) => {
  for (const id of GARMENTS) {
    if (id === 'face-mask') wash(world)
    expect(wear(world, id).done).toBe(true)
  }
}
const switchOn = (world: World) => {
  world.pointAt('tablet-press')
  const { id } = world.actionsFor('tablet-press').find(({ deed }) => deed.action === 'switch-on')!
  return world.perform(id)
}
const good: Batch = { fill: 10, force: 10, speed: 40 }

describe('dressing', () => {
  it('goes in one order, with clean hands', () => {
    const world = createWorld({ bay: 'gowning-room' })
    expect(wear(world, 'coverall')).toMatchObject({ done: false })
    expect(wash(world).done).toBe(false)
    wear(world, 'shoe-covers')
    wear(world, 'hair-net')
    expect(wear(world, 'face-mask').message).toContain('20 seconds')
    wash(world, 10)
    expect(wear(world, 'face-mask').done).toBe(false)
    wash(world, 30)
    expect(wear(world, 'face-mask').done).toBe(true)
    expect(wear(world, 'clean-gloves').message).toContain('coverall')
    // No water over clean clothes
    expect(wash(world, 60).done).toBe(false)
  })

  it('asks for clean hands again after shoes or hair, and never washes over clean clothes', () => {
    const world = createWorld({ bay: 'gowning-room' })
    wear(world, 'shoe-covers')
    wear(world, 'hair-net')
    wash(world)
    const { id } = world.actionsFor('hair-net').find(({ deed }) => deed.action === 'place')!
    world.perform(id)
    expect(world.value('hand-sink', 'seconds')).toBe(0)
    wear(world, 'hair-net')
    expect(wear(world, 'face-mask').done).toBe(false)
    wash(world)
    wear(world, 'face-mask')
    expect(wash(world, 0).done).toBe(false)
  })

  it('comes off the other way round', () => {
    const world = createWorld({ bay: 'gowning-room' })
    dress(world)
    const off = (id: string) => {
      const action = world.actionsFor(id).find(({ deed }) => deed.action === 'place')
      return world.perform(action!.id)
    }
    expect(off('hair-net').done).toBe(false)
    for (const id of GARMENTS.toReversed()) expect(off(id).done).toBe(true)
  })

  it('is asked for at the press', () => {
    const world = createWorld({ bay: 'production-room' })
    world.pointAt('tablet-press')
    expect(switchOn(world)).toMatchObject({ done: false, unsafe: true })
  })
})

describe('tablets', () => {
  it('weigh what the hole holds, and differ more at high speed', () => {
    const [slow, fast] = [good, { ...good, speed: 80 }].map((batch) => {
      const weights = weigh(batch)
      const average = weights.reduce((sum, weight) => sum + weight, 0) / 20
      return { average, outside: weights.filter((weight) => Math.abs(weight / average - 1) > 0.05).length }
    })
    expect(slow!.average).toBeGreaterThan(490)
    expect(slow!.average).toBeLessThan(510)
    expect(slow!.outside).toBe(0)
    expect(weigh(good)).toEqual(weigh(good))
    // Over many samples, the fast press fails and the slow one passes.
    expect(
      weigh({ ...good, speed: 80 }).filter((weight) => Math.abs(weight / 500 - 1) > 0.05).length,
    ).toBeGreaterThan(2)
    const failed = (speed: number) =>
      Array.from({ length: 100 }, (_, i) => {
        const weights = weigh({ ...good, speed }, { seed: i + 1 })
        const average = weights.reduce((sum, weight) => sum + weight, 0) / 20
        return weights.filter((weight) => Math.abs(weight / average - 1) > 0.05).length > 2
      }).filter(Boolean).length
    expect(failed(40)).toBe(0)
    expect(failed(80)).toBeGreaterThan(60)
    expect(fast!.average).toBeGreaterThan(480)
  })

  it('pass every test within the range that the guide names', () => {
    for (const fill of [9.6, 10.4])
      for (const force of [7, 12])
        for (let seed = 1; seed <= 100; seed++) {
          const batch = { fill, force, speed: 50 }
          const weights = weigh(batch, { seed })
          const average = weights.reduce((sum, weight) => sum + weight, 0) / 20
          expect(Math.abs(average - 500)).toBeLessThanOrEqual(25)
          const off = weights.map((weight) => Math.abs(weight / average - 1))
          expect(off.filter((share) => share > 0.05).length).toBeLessThanOrEqual(2)
          expect(Math.max(...off)).toBeLessThan(0.1)
          expect(breaksAt(batch)).toBeGreaterThanOrEqual(70)
          expect(breaksAt(batch)).toBeLessThanOrEqual(120)
          expect(0.96 * dissolves(batch, 30)).toBeGreaterThanOrEqual(80)
        }
  })

  it('dissolve more slowly when they are pressed harder', () => {
    expect(breaksAt({ ...good, force: 10 })).toBeCloseTo(97.3, 1)
    expect(dissolves({ ...good, force: 10 }, 30)).toBeGreaterThan(88)
    expect(dissolves({ ...good, force: 20 }, 30)).toBeLessThan(70)
    expect(dissolves(good, 60)).toBeGreaterThan(dissolves(good, 30))
  })

  it('are judged by the sample that was taken, not by the press as it is now', () => {
    const world = createWorld({ bay: 'gowning-room' })
    dress(world)
    const use = (on: string) => {
      world.pointAt(on)
      return world.perform(world.actionsFor(on).find(({ deed }) => deed.with === 'sample-tray')!.id)
    }
    world.perform('travel:production-room')
    world.pointAt('sample-tray')
    world.perform('pick-up:sample-tray')
    expect(use('tablet-press').done).toBe(false)
    switchOn(world)
    expect(use('tablet-press').done).toBe(true)
    world.set('tablet-press', 'fill', 12)
    world.perform('travel:quality-bench')
    const { readings } = use('tablet-scale')
    expect(readings!.find(({ property }) => property === 'average')!.value).toBeLessThan(470)
    expect(world.noteOf('tablet-scale')).toContain('the last test, of the sample tray, pressed at 9 mm')
    world.pointAt('batch-record')
    world.perform('choose.decision.release:batch-record')
    // A new sample clears the results of the old one.
    world.perform('travel:production-room')
    use('tablet-press')
    expect(world.value('tablet-scale', 'average')).toBe('none')
    expect(world.value('batch-record', 'decision')).toBe('not-made-yet')
  })
})
