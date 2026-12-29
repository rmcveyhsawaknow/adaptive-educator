import { describe, expect, it } from 'vitest'
import model from '../../content/models/soil-profile.json'
import {
  BURROW,
  DEEP,
  ENDS,
  endOf,
  FAST,
  fastAt,
  isRaining,
  type Layer,
  MOIST,
  moistAt,
  runs,
  SLOW,
  slowAt,
  WAY,
  WIDE,
} from '../../art/study/soil-profile-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const drops = SLOW.map((_, i) => i)
/** How deep a drop is, in centimeters of real soil. */
const deepOf = (drop: number, phase: number) => -slowAt(drop, phase).at[1] / DEEP
const there = (phase: number) => drops.filter((i) => slowAt(i, phase).size > 0.3)

describe('the soil profile', () => {
  it('has water move more slowly in the clay than just above and just below it', () => {
    const speeds = WAY.slice(1).map(([when, depth], i) => (depth - WAY[i]![1]) / (when - WAY[i]![0]))
    const clay = WAY.findIndex(([, depth]) => depth === ENDS.subsoil) - 1
    expect(speeds[clay]).toBeLessThan(speeds[clay - 1]!)
    expect(speeds[clay]).toBeLessThan(speeds[clay + 1]!)
  })

  it('has its layers in order, and none of them crosses the next one', () => {
    const order: Layer[] = ['litter', 'topsoil', 'subsoil', 'wet', 'parent', 'rock']
    order.slice(1).forEach((layer, i) => {
      expect(ENDS[layer]).toBeGreaterThan(ENDS[order[i]!])
      for (let x = -WIDE; x <= WIDE; x += 3)
        for (const z of [-40, 0, 40]) expect(endOf(layer, x, z)).toBeLessThan(endOf(order[i]!, x, z) - 3)
    })
  })

  it('rains while water soaks in and runs off, and not when the text says that the rain is over', () => {
    for (const step of ['soaks', 'fast', 'off']) expect(isRaining(at(step))).toBe(true)
    for (const step of ['held', 'clay', 'deep']) expect(isRaining(at(step))).toBe(false)
    expect(moistAt(at('soaks'))).toBeGreaterThan(0.2)
    expect(moistAt(at('soaks'))).toBeLessThan(0.8)
    expect(runs(at('off'))).toBe(1)
    for (const step of ['soaks', 'fast', 'held']) expect(runs(at(step))).toBe(0)
  })

  it('takes water down the burrow while the water in the soil is still near the ground', () => {
    const fast = Array.from({ length: FAST }, (_, i) => fastAt(i, at('fast')))
    expect(fast.some((way) => way > 0.6 && way < 1)).toBe(true)
    for (const i of there(at('fast'))) expect(deepOf(i, at('fast'))).toBeLessThan(15)
    expect(-BURROW.at(-1)![1] / DEEP).toBeLessThan(ENDS.subsoil)
  })

  it('has roots take up some drops in the topsoil, and never lower', () => {
    expect(moistAt(at('held'))).toBe(1)
    for (const i of drops.filter((i) => SLOW[i]!.drunk)) {
      for (let phase = 0; phase <= 1; phase += 0.01) expect(deepOf(i, phase)).toBeLessThan(ENDS.topsoil)
      expect(slowAt(i, at('clay') + 0.1).size).toBe(0)
    }
    expect(drops.some((i) => SLOW[i]!.drunk && slowAt(i, at('held')).size > 0)).toBe(true)
  })

  it('has drops in the subsoil, and later some in the groundwater', () => {
    for (const i of there(at('clay')).filter((i) => !SLOW[i]!.drunk)) {
      expect(deepOf(i, at('clay'))).toBeGreaterThan(ENDS.topsoil)
      expect(deepOf(i, at('clay'))).toBeLessThan(ENDS.subsoil)
    }
    expect(there(at('deep')).some((i) => deepOf(i, at('deep')) > ENDS.wet)).toBe(true)
  })

  it('ends as it began', () => {
    expect(moistAt(1)).toBe(moistAt(0))
    for (const i of drops) expect(slowAt(i, 1).size).toBe(slowAt(i, 0).size)
  })

  it('shows the depth that its reading gives at the start', () => {
    const [rain, depth] = [model.settings[0]!, model.readings[0]!]
    const share = (rain.value - rain.min) / (rain.max - rain.min)
    expect(depth.from + share * (depth.to - depth.from)).toBe(MOIST)
    // 2.4 inches of water in a foot of soil: a fifth of its volume
    for (const [mm, cm] of [
      [rain.min, depth.from],
      [rain.max, depth.to],
    ])
      // prettier-ignore
      expect(mm! / 10 / (2.4 / 12)).toBeCloseTo(cm!, 6)
  })
})
