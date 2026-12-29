import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { clicks, count, errorOf, photonsOf, shareKey, type Setup } from '../../src/env/rigs/photons'
import { createWorld } from '../../src/env/rooms/research-lab.world'

const bench: Setup = {
  source: 'single-photons',
  first: true,
  second: true,
  phase: 0,
  extra: 0,
  halfWave: 0,
  marker: false,
  polarizer: 'none',
  block: 'none',
  overlap: 1,
}
const at = (change: Partial<Setup>) =>
  clicks({ ...bench, ...change }).map((chance) => Number(chance.toFixed(4)))

describe('the photon bench', () => {
  it('sends each photon where the two paths agree', () => {
    expect(at({})).toEqual([1, 0])
    expect(at({ phase: 90 })).toEqual([0.5, 0.5])
    expect(at({ phase: 180 })).toEqual([0, 1])
    expect(at({ phase: 60 })).toEqual([0.75, 0.25])
    // Half a wave more path does the same as half a turn, and the screw takes it away.
    expect(at({ extra: 400 })).toEqual([0, 1])
    expect(at({ phase: 180, extra: 400 })).toEqual([1, 0])
    expect(at({ overlap: 0.8 })).toEqual([0.9, 0.1])
  })

  it('has no stripes with one path or one splitter', () => {
    for (const phase of [0, 90, 180]) {
      expect(at({ phase, second: false })).toEqual([0.5, 0.5])
      expect(at({ phase, first: false })).toEqual([0.5, 0.5])
      expect(at({ phase, block: 'upper' })).toEqual([0.25, 0.25])
      expect(at({ phase, block: 'lower' })).toEqual([0.25, 0.25])
    }
    expect(at({ first: false, second: false })).toEqual([0, 1])
    expect(at({ first: false, block: 'lower' })).toEqual([0, 0])
  })

  it('loses the stripes with a marked path, and polarizers bring them back', () => {
    const marker = true
    expect(at({ marker, phase: 0 })).toEqual([0.5, 0.5])
    expect(at({ marker, phase: 180 })).toEqual([0.5, 0.5])
    expect(at({ marker, polarizer: 'at-45', phase: 0 })).toEqual([0.5, 0])
    expect(at({ marker, polarizer: 'at-135', phase: 0 })).toEqual([0, 0.5])
    expect(at({ marker, polarizer: 'at-0', phase: 0 })).toEqual([0.25, 0.25])
    // Light at 45° is not changed by the marker.
    expect(at({ marker, halfWave: 22.5 })).toEqual([1, 0])
    expect(at({ halfWave: 45, polarizer: 'at-0' })).toEqual([0, 0])
  })

  it('never splits a photon, while laser pulses click on both sides at times', () => {
    const single = count('single-photons', [0.5, 0.5], 10000, 1)
    expect(single.both).toBe(0)
    expect(single['detector-1'] + single['detector-2']).toBe(10000)
    expect(Math.abs(single['detector-1'] - 5000)).toBeLessThan(200)
    const laser = count('dim-laser', [0.5, 0.5], 10000, 1)
    // (1 - 1/√e)² of the pulses
    expect(laser.both).toBeGreaterThan(1400)
    expect(laser.both).toBeLessThan(1700)
  })

  it('knows the way back to the right length', () => {
    expect([0, 100, -390, 450, 800, -100 + 100].map(errorOf)).toEqual([0, 100, -390, -350, 0, 0])
  })

  it('needs goggles for this light, and counts anew each time', () => {
    const world = createWorld({ bay: 'entrance' })
    const on = () => {
      if (world.station !== 'photons') world.perform('travel:photons')
      world.pointAt('photon-bench')
      return world.perform(
        world.actionsFor('photon-bench').find(({ deed }) => deed.action.startsWith('switch'))!.id,
      )
    }
    expect(on().done).toBe(false)
    world.perform('travel:entrance')
    world.pointAt('laser-goggles')
    world.perform('wear:laser-goggles')
    expect(on().done).toBe(true)
    world.preset('photon-bench', 'phase', 90)
    world.changed()
    const first = world.value('photon-bench', 'detector-1')
    // Each reading counts a new second.
    world.perform('travel:entrance')
    world.pointAt('data-logger')
    world.perform('pick-up:data-logger')
    world.perform('travel:photons')
    const counted = [1, 2, 3].map(() => {
      world.pointAt('photon-bench')
      const read = world.actionsFor('photon-bench').find(({ deed }) => deed.action === 'measure')!
      const value = world.perform(read.id).readings![0]!.value
      expect(world.value('photon-bench', 'detector-1')).toBe(value)
      return value
    })
    expect(new Set(counted).size).toBeGreaterThan(1)
    on()
    expect(world.value('photon-bench', 'detector-1')).toBe('none')
    on()
    expect(world.value('photon-bench', 'detector-1')).not.toBe(first)
    expect(world.noteOf('photon-bench')).toContain('phase 90°')
  })
})

const link = {
  photons: 4000,
  sender: 'random',
  receiver: 'random',
  listener: 'none',
  compare: 50,
  noise: 0,
  seed: 1000,
}
const rateOf = (change: Partial<typeof link>) => {
  const kept = shareKey({ ...link, ...change }).filter(({ isKept }) => isKept)
  return { kept: kept.length, rate: kept.filter(({ bit, got }) => bit !== got).length / kept.length }
}

describe('the key bench', () => {
  it('keeps half of the bits, and a listener spoils a quarter of them', () => {
    const quiet = rateOf({})
    expect(quiet.rate).toBe(0)
    expect(quiet.kept / 4000).toBeCloseTo(0.5, 1)
    expect(Math.abs(rateOf({ listener: 'random' }).rate - 0.25)).toBeLessThan(0.04)
    expect(Math.abs(rateOf({ listener: 'upright' }).rate - 0.25)).toBeLessThan(0.04)
    expect(Math.abs(rateOf({ noise: 5 }).rate - 0.05)).toBeLessThan(0.02)
  })

  it('does not see a listener when everyone uses one direction', () => {
    const same = { sender: 'upright', receiver: 'upright' }
    expect(rateOf({ ...same, listener: 'upright' })).toEqual({ kept: 4000, rate: 0 })
    expect(rateOf({ sender: 'upright', receiver: 'diagonal' }).kept).toBe(0)
  })

  const start = (values?: Record<string, number>): World => {
    const world = createWorld({
      bay: 'photons',
      materials: [{ id: 'link', name: 'link', equipment: 'key-bench', values }],
    })
    world.preset('link', 'on', true)
    world.changed()
    return world
  }
  it('never tells of a hidden listener', () => {
    const world = start({ listener: 1 })
    world.pointAt('link')
    expect(world.actionsFor('link').some(({ id }) => id.includes('listener'))).toBe(false)
    expect(world.noteOf('link')).not.toContain('listen')
    expect(Number(world.value('link', 'error-rate'))).toBeGreaterThan(11)
    expect(photonsOf(world.value('link', 'first'))).toHaveLength(6)
  })

  it('asks for a new decision about each key', () => {
    const world = start()
    world.pointAt('link')
    expect(world.perform('choose.decision.use-it:link').done).toBe(true)
    expect(world.value('link', 'decision')).toBe('use-it')
    expect(world.perform('choose.listener.random:link').message).toContain('decision has to be made again')
    expect(world.noteOf('link')).toContain('listener random')
    expect(world.value('link', 'decision')).toBe('not-made-yet')
    world.preset('link', 'sender-basis', 'upright')
    world.preset('link', 'receiver-basis', 'diagonal')
    world.changed()
    expect(world.value('link', 'error-rate')).toBe('none')
    world.pointAt('link')
    expect(world.perform('choose.decision.use-it:link').done).toBe(false)
  })
})
