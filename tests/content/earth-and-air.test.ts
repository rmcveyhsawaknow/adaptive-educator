import { describe, expect, it } from 'vitest'
import { isBack, kept, LAYERS, R, RAYS, WAYS } from '../../art/study/earth-and-air-motion'
import { FRAMES, headAt, JUMPS, LAPS, stepAt, weightsAt, type Way } from '../../art/study/flow'
import model from '../../content/models/earth-and-air.json'

const radius = ({ x, y }: { x: number; y: number }) => Math.hypot(x, y)
const latitude = ({ x, y }: { x: number; y: number }) => (Math.atan2(y, x) * 180) / Math.PI
/** Pairs of places a little apart, all along a way. */
const moves = (way: Way) =>
  Array.from({ length: 60 }, (_, i) => [
    headAt({ ...way, heads: 60 }, i, 0.2),
    headAt({ ...way, heads: 60 }, i, 0.6),
  ])

describe('the Earth and its air', () => {
  it('counts ten rays: five for the ground, two for the air, three that go back', () => {
    expect(RAYS).toHaveLength(10)
    expect(RAYS.filter((kind) => kind === 'ground')).toHaveLength(5)
    expect(RAYS.filter((kind) => kind === 'air')).toHaveLength(2)
    expect(RAYS.filter(isBack)).toHaveLength(3)
    expect(WAYS.sunlight).toHaveLength(10)
    expect(WAYS.reflected).toHaveLength(3)
    // As much goes out as comes in
    expect(WAYS.reflected!.length + WAYS['heat-out']!.length).toBe(WAYS.sunlight!.length)
  })

  it('lets sunlight fall in, and heat leave to space', () => {
    const goesOut = (way: Way) => radius(headAt(way, way.heads - 1, 0.9)) > radius(headAt(way, 0, 0))
    expect(WAYS.sunlight!.some(goesOut)).toBe(false)
    for (const part of ['reflected', 'heat-up', 'heat-out'])
      expect([part, WAYS[part]!.every(goesOut)]).toEqual([part, true])
    expect(WAYS['heat-back']!.some(goesOut)).toBe(false)
  })

  it('turns the air the right way in every cell', () => {
    const near = R + 0.017
    for (const [part, toEquator] of [
      ['tropical-cells', true],
      ['middle-cells', false],
      ['polar-cells', true],
    ] as const)
      for (const way of WAYS[part]!) {
        let low = 0
        for (const [a, b] of moves(way)) {
          const change = Math.abs(latitude(b!)) - Math.abs(latitude(a!))
          if (Math.abs(change) < 0.05 || Math.abs(radius(b!) - radius(a!)) > 1e-4) continue
          low += Number(radius(a!) < near)
          expect(change < 0).toBe(radius(a!) < near ? toEquator : !toEquator)
        }
        expect(low).toBeGreaterThan(5)
      }
  })

  it('moves warm water north on top, and cold water south below', () => {
    const [warm, cold] = [WAYS['warm-water']![0]!, WAYS['cold-water']![0]!]
    for (const [a, b] of moves(warm)) expect(latitude(b!)).toBeGreaterThan(latitude(a!))
    for (const [a, b] of moves(cold)) expect(latitude(b!)).toBeLessThan(latitude(a!) + 1e-9)
    expect(radius(headAt(cold, 5, 0))).toBeLessThan(radius(headAt(warm, 3, 0)))
  })

  it('stacks the layers without a gap', () => {
    const all = Object.values(LAYERS)
    for (let i = 1; i < all.length; i++) {
      expect(all[i]!.from).toBe(all[i - 1]!.to)
      expect(all[i]!.km[0]).toBe(all[i - 1]!.km[1])
    }
  })

  it('goes round without a jump that can be seen', () => {
    for (const jump of JUMPS) expect(jump * FRAMES).toBeCloseTo(Math.round(jump * FRAMES), 9)
    expect(weightsAt(0)).toEqual(weightsAt(5 / LAPS))
    // Just before a jump, each arrowhead is where the next one starts
    for (const ways of Object.values(WAYS))
      for (const way of ways)
        for (let i = 0; i + 1 < way.heads; i++) {
          const [a, b] = [headAt(way, i, 1), headAt(way, i + 1, 0)]
          expect([a.x, a.y, a.size]).toEqual([b.x, b.y, b.size].map((v) => expect.closeTo(v, 9)))
        }
    // The steps stop with the arrowheads on their way
    for (const { at } of model.steps) expect(stepAt(at)).toBeCloseTo(0.45, 2)
  })

  it('works out the sunlight that stays', () => {
    const [reading] = model.readings
    expect([kept(20), kept(40)]).toEqual([reading!.from, reading!.to])
  })
})
