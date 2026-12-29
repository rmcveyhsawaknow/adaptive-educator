import { describe, expect, it } from 'vitest'
import {
  ACROSS,
  BEDS,
  BEGIN,
  depthAt,
  dikeAt,
  dropAt,
  DROPS,
  faultAt,
  FLOOR,
  FRAMES,
  JUMPS,
  laidAt,
  middle,
  moved,
  sideOf,
  slipAt,
  type Spot,
  tiltAt,
  TODAY,
  WEAR,
  weightsAt,
  WELL,
  WIDE,
  WORN,
  wornAt,
  youngAt,
} from '../../art/study/tilted-layers-motion'
import model from '../../content/models/tilted-layers.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the block of tilted layers', () => {
  it('tells its history in order, one stage at a time', () => {
    expect(laidAt(3, at('laid'))).toBe(1)
    expect(tiltAt(at('laid'))).toBe(0)
    expect([tiltAt(at('tilt')), slipAt(at('tilt'))]).toEqual([1, 0])
    expect([slipAt(at('slip')), wornAt(at('slip'))]).toEqual([1, 0])
    expect(wornAt(at('melt'))).toBe(0)
    expect([wornAt(at('worn')), youngAt(1, at('worn'))]).toEqual([WEAR.length, 1])
  })

  it('looks the same at the start and at the end, and changes at once only on a frame', () => {
    expect(weightsAt(0)).toEqual(weightsAt(1))
    for (const jump of JUMPS) expect(jump * FRAMES).toBeCloseTo(Math.round(jump * FRAMES), 9)
    expect([JUMPS[0], JUMPS[1]]).toEqual([BEGIN, TODAY])
  })

  it('never mixes more than one whole shape', () => {
    for (let phase = 0; phase <= 1; phase += 0.005) {
      const weights = weightsAt(phase)
      for (const weight of weights) expect(weight).toBeGreaterThanOrEqual(0)
      expect(weights.reduce((sum, w) => sum + w, 0)).toBeLessThan(1.0001)
    }
  })

  it('lets the right side slip down, and the left side stay', () => {
    const [left, right]: Spot[] = [
      [-20, 0],
      [40, 0],
    ]
    expect(moved(left!, { slip: 1 })).toEqual(moved(left!, { slip: 0 }))
    expect(moved(right!, { slip: 1 })[1]).toBeLessThan(moved(right!, { slip: 0 })[1] - 12)
  })

  it('keeps each point on its side of the fault, and in the block', () => {
    for (const { from, to } of BEDS)
      for (const y of [from, to])
        for (let x = -WIDE; x <= WIDE; x += 4) {
          const side = sideOf([x, y])
          const [there, high] = moved([x, y], { worn: WORN })
          expect(side * (there - faultAt(high))).toBeGreaterThan(-0.001)
          expect(Math.abs(there)).toBeLessThanOrEqual(WIDE + 0.001)
          expect(high).toBeGreaterThan(FLOOR)
          expect(high).toBeLessThanOrEqual(WORN)
        }
  })

  it('shows the sandstone twice where the block was worn flat, once on each side of the fault', () => {
    const { from, to } = BEDS[2]
    const top = (x: number, y: number) => moved([x, y])[1]
    const isThere = (x: number) => top(x, from) < WORN && top(x, to) > WORN
    expect(isThere(-20)).toBe(true)
    expect(isThere(0)).toBe(false)
    expect(isThere(ACROSS + 4)).toBe(true)
  })

  it('has a dike that crosses the fault in the block', () => {
    expect(Math.sign(dikeAt(WORN) - faultAt(WORN))).toBe(1)
    expect(Math.sign(dikeAt(FLOOR) - faultAt(FLOOR))).toBe(-1)
  })

  it('has a well that ends in the sandstone, and water that goes down to it', () => {
    expect(Math.abs(WELL.to - middle(WELL.x))).toBeLessThan(3)
    for (let i = 0; i < DROPS; i++) {
      const [a, b] = [dropAt(i, 0.9), dropAt(i, 0.901)]
      if (a.size > 0 && b.x < a.x) expect(b.y).toBeLessThan(a.y)
      expect(dropAt(i, 0.4).size).toBe(0)
      expect(dropAt(i, 0).x).toBeCloseTo(dropAt(i, 1).x, 6)
    }
  })

  it('reads the depth that fits its tilt', () => {
    const [reading] = model.readings
    expect(depthAt(0)).toBe(reading!.from)
    expect(depthAt(200)).toBeCloseTo(reading!.to, 1)
  })
})
