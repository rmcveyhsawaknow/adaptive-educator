import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { SIGNS } from '../../src/env/rigs/care'
import { taken } from '../../src/env/rigs/vitals'
import { createWorld } from '../../src/env/rooms/clinic.world'

const ready = (values?: Record<string, number>) => {
  const material = (equipment: string) => ({ id: equipment, name: equipment, equipment, quantity: 1 })
  const world = createWorld({
    bay: 'bed-one',
    materials: [
      { ...material('training-manikin'), values },
      ...['digital-thermometer', 'pulse-watch', 'pressure-cuff', 'finger-sensor'].map(material),
    ],
  })
  world.perform('travel:wash-station')
  world.set('hand-sink', 'seconds', 20)
  world.perform('travel:bed-one')
  return world
}
const measure = (world: World, tool: string) => {
  world.perform(`pick-up:${tool}`)
  const outcome = world.perform(`measure:training-manikin`)
  world.perform(`put-back:${tool}`)
  return Object.fromEntries((outcome.readings ?? []).map(({ property, value }) => [property, value]))
}

const choose = (world: World, id: string, property: string, value: string) =>
  world.perform(`choose.${property}.${value}:${id}`)

describe('vital signs', () => {
  it('stay within the usual differences, and repeat them for the same seed', () => {
    for (const [sign, { usual, spread }] of Object.entries(SIGNS))
      for (let seed = 1; seed < 40; seed++)
        for (let nth = 0; nth < 5; nth++) {
          const value = taken(sign, { seed }, nth)
          expect(Math.abs(value - usual)).toBeLessThanOrEqual(spread + 1e-9)
          expect(taken(sign, { seed }, nth)).toBe(value)
        }
  })

  it('show an odd reading until the learner marks it to repeat', () => {
    const world = ready({ oxygen: 97, 'odd-oxygen': 84 })
    // Marked before it was ever read, it means nothing.
    choose(world, 'bedside-record', 'repeat', 'oxygen')
    for (let i = 0; i < 3; i++) expect(measure(world, 'finger-sensor').oxygen).toBe(84)
    choose(world, 'bedside-record', 'repeat', 'pulse')
    expect(measure(world, 'finger-sensor').oxygen).toBe(84)
    choose(world, 'bedside-record', 'repeat', 'oxygen')
    expect(world.noteOf('bedside-record')).toContain('Marked to repeat: oxygen')
    for (let i = 0; i < 3; i++) expect(measure(world, 'finger-sensor').oxygen).toBeGreaterThanOrEqual(96)
  })

  it('come from counting whole beats and breaths, within the room that the guide gives', () => {
    const room = {
      'quarter-minute': [4, 3],
      'half-minute': [3, 2],
      'full-minute': [2, 1],
    }
    for (let seed = 1; seed <= 60; seed++) {
      const [pulse, breathing] = [66 + (seed % 13), 12 + (seed % 7)]
      const world = ready({ seed, pulse, breathing })
      for (const [time, [beats, breaths]] of Object.entries(room)) {
        if (world.value('pulse-watch', 'count-for') !== time)
          choose(world, 'pulse-watch', 'count-for', time)
        if (world.value('pulse-watch', 'counting') !== 'pulse')
          choose(world, 'pulse-watch', 'counting', 'pulse')
        const counted = measure(world, 'pulse-watch').pulse!
        expect(Number.isInteger(counted)).toBe(true)
        expect(Math.abs(counted - pulse)).toBeLessThanOrEqual(beats!)
        choose(world, 'pulse-watch', 'counting', 'breathing')
        expect(Math.abs(measure(world, 'pulse-watch').breathing! - breathing)).toBeLessThanOrEqual(breaths!)
      }
    }
  })

  it('keep the lower number of the blood pressure well below the upper one', () => {
    const given: Record<string, number>[] = [
      { systolic: 70 },
      { diastolic: 118 },
      { 'odd-systolic': 70 },
      { 'odd-diastolic': 120 },
      { systolic: 100, diastolic: 99 },
    ]
    for (const values of given) {
      const { systolic, diastolic } = measure(ready(values), 'pressure-cuff')
      expect(systolic! - diastolic!).toBeGreaterThanOrEqual(15)
    }
  })

  it('give a higher pressure while the arm hangs down', () => {
    const [hanging, resting] = [ready(), ready()]
    resting.perform('choose.arm.on-a-pillow:training-manikin')
    const [high, right] = [measure(hanging, 'pressure-cuff'), measure(resting, 'pressure-cuff')]
    expect(high.systolic! - right.systolic!).toBe(7)
    expect(high.diastolic! - right.diastolic!).toBe(4)
  })

  it('are kept on the record of their own bed', () => {
    const world = ready()
    const { temperature } = measure(world, 'digital-thermometer')
    expect(world.noteOf('bedside-record')).toContain(`temperature ${temperature!.toFixed(1)} °F`)
    expect(world.noteOf('second-record')).toContain('nothing is written')
  })

  it('need clean hands', () => {
    const world = createWorld({ bay: 'bed-one' })
    world.perform('pick-up:finger-sensor')
    expect(world.perform('measure:training-manikin')).toMatchObject({
      done: false,
      unsafe: true,
    })
  })
})
