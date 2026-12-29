import { describe, expect, it } from 'vitest'
import model from '../../content/models/cotton-gin.json'
import {
  BRUSH,
  BRUSH_TURNS,
  brushAt,
  CYLINDER,
  cylinderAt,
  RIB,
  RIBS,
  SEED,
  seedAt,
  SEEDS,
  seedWay,
  STEP,
  TUFTS,
  tuftAt,
  tuftWay,
  TURNS,
} from '../../art/study/cotton-gin-motion'

const far = ([x, y]: readonly [number, number], from: { x: number; y: number }) =>
  Math.hypot(x - from.x, y - from.y)

describe('the cotton gin', () => {
  it('lets teeth and fiber through the slots, but no seed', () => {
    const slot = STEP - RIB
    expect(2 * SEED.wide).toBeGreaterThan(slot)
    expect(CYLINDER.tip).toBeGreaterThan(RIBS.outer)
    expect(CYLINDER.r).toBeLessThan(RIBS.inner)
  })

  it('turns the brush the other way, and its bristles run faster than the teeth', () => {
    expect(Math.sign(brushAt(0.1))).toBe(-Math.sign(cylinderAt(0.1)))
    expect(BRUSH_TURNS * BRUSH.r).toBeGreaterThan(TURNS * CYLINDER.tip)
    expect(BRUSH.x - CYLINDER.x).toBeLessThan(CYLINDER.tip + BRUSH.r)
    expect(BRUSH.x - CYLINDER.x).toBeGreaterThan(CYLINDER.r + BRUSH.r)
  })

  it('carries each tuft on the teeth, then on the brush, and drops it on the right', () => {
    for (const way of [0, 0.2, 0.44]) {
      expect(far(tuftAt(way).at, CYLINDER)).toBeGreaterThan(RIBS.outer)
      expect(far(tuftAt(way).at, CYLINDER)).toBeLessThan(CYLINDER.tip)
    }
    expect(far(tuftAt(0.55).at, BRUSH)).toBeCloseTo(BRUSH.r, 2)
    expect(tuftAt(0.9).at[0]).toBeGreaterThan(BRUSH.x)
  })

  it('moves the tufts as fast as the teeth that carry them', () => {
    const angle = (way: number) => {
      const [x, y] = tuftAt(way).at
      return Math.atan2(y - CYLINDER.y, x - CYLINDER.x)
    }
    // A quarter of a cycle takes a tuft all the way
    expect(angle(0.3) - angle(0.1)).toBeCloseTo(cylinderAt(0.075) - cylinderAt(0.025), 5)
  })

  it('keeps the seeds outside the ribs and drops them on the left', () => {
    for (let way = 0; way <= 1; way += 0.02)
      if (way < 0.56) expect(far(seedAt(way), CYLINDER)).toBeGreaterThan(RIBS.outer + SEED.wide)
    expect(seedAt(0.95)[0]).toBeLessThan(-RIBS.outer)
    expect(seedAt(0.95)[1]).toBeLessThan(0.03)
  })

  it('has fiber on the teeth and seeds on the ribs in every step', () => {
    for (const { at } of model.steps) {
      expect(Array.from({ length: TUFTS }, (_, i) => tuftWay(at, i)).some((way) => way < 0.4)).toBe(true)
      expect(Array.from({ length: SEEDS }, (_, i) => seedWay(at, i)).some((way) => way < 0.4)).toBe(true)
    }
  })

  it('ends the cycle as it began', () => {
    for (let i = 0; i < TUFTS; i++) expect(tuftWay(1, i)).toBeCloseTo(tuftWay(0, i), 9)
    for (let i = 0; i < SEEDS; i++) expect(seedWay(1, i)).toBeCloseTo(seedWay(0, i), 9)
    for (const turn of [cylinderAt, brushAt]) expect(Math.cos(turn(1))).toBeCloseTo(1, 9)
  })
})
