import { describe, expect, it } from 'vitest'
import model from '../../content/models/tablet-and-capsule.json'
import {
  apartAt,
  CAPSULE,
  capShiftAt,
  coatAt,
  coreGoneAt,
  dotAt,
  DOTS,
  FLOOR,
  LUMPS,
  PELLET,
  pelletAt,
  PELLETS,
  pelletSizeAt,
  swellAt,
  TABLET,
  TIME,
  VESSEL,
  WALL,
  waterAt,
  wholeAt,
} from '../../art/study/tablet-and-capsule-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const pellets = Array.from({ length: PELLETS }, (_, i) => i)
const dots = Array.from({ length: DOTS }, (_, i) => i)
const phases = Array.from({ length: 501 }, (_, i) => i / 500)

describe('the tablet and the capsule', () => {
  it('ends its cycle where it began', () => {
    expect(wholeAt(1, TIME.film)).toBe(1)
    expect(apartAt(1)).toBe(apartAt(0))
    expect(swellAt(1)).toBe(swellAt(0))
    expect(coreGoneAt(1)).toBe(0)
    expect(capShiftAt(1)).toBeCloseTo(0)
    for (const i of pellets) expect(pelletAt(1, i)).toEqual(pelletAt(0, i))
    for (const i of dots) expect([dotAt(0, i).size, dotAt(1, i).size]).toEqual([0, 0])
  })

  it('lets water in before the core comes apart', () => {
    const { in: into, small } = waterAt(at('wet'))
    expect(into).toBeGreaterThan(0.3)
    expect(small).toBe(0)
    expect(swellAt(at('wet'))).toBeGreaterThan(0)
    expect(wholeAt(at('wet'), TIME.film)).toBe(1)
    expect(apartAt(at('wet'))).toBe(0)
    expect(apartAt(at('open'))).toBe(1)
    expect(wholeAt(at('open'), TIME.film)).toBe(0)
  })

  it('takes the cap clear of the body and of the tablet', () => {
    const shift = capShiftAt(at('open'))
    expect(CAPSULE.lid + shift).toBeLessThan(CAPSULE.mouth - 5)
    // The mouth of the body lies inside the round end of the cap
    const round = CAPSULE.left + CAPSULE.cap - CAPSULE.mouth
    expect(Math.hypot(CAPSULE.body, round)).toBeLessThan(CAPSULE.cap - 0.9)
    for (const {
      at: [x],
      away,
    } of LUMPS)
      expect(TABLET.x + x + 6.25 + away[0]).toBeLessThan(CAPSULE.left + shift - 0.3)
  })

  it('dissolves drug from the tablet while the pellets are still closed in the stomach', () => {
    const phase = at('dissolve')
    expect(coreGoneAt(phase)).toBeGreaterThan(0.3)
    expect(coreGoneAt(phase)).toBeLessThan(0.8)
    expect(dots.slice(0, 5).some((i) => dotAt(phase, i).size === 1)).toBe(true)
    expect(dots.slice(5).every((i) => dotAt(phase, i).size === 0)).toBe(true)
    for (const i of pellets) expect(pelletAt(phase, i)[1]).toBeGreaterThan(FLOOR.top)
    expect(coatAt(phase)).toBe(1)
  })

  it('opens the pellets only on the wall of the intestine', () => {
    for (const phase of phases.filter((n) => n < 0.9))
      if (coatAt(phase) < 1)
        for (const i of pellets) {
          const y = pelletAt(phase, i)[1]
          expect(y).toBeGreaterThan(WALL.top)
          expect(y).toBeLessThan(FLOOR.bottom)
        }
    expect(coatAt(at('intestine')) * PELLET.coat).toBeLessThan(PELLET.core)
    expect(pelletSizeAt(at('intestine'))).toBeGreaterThan(0.5)
    expect(dots.slice(5).some((i) => dotAt(at('intestine'), i).size > 0.5)).toBe(true)
  })

  it('keeps pellets and drug clear of the floor of the stomach', () => {
    for (const phase of phases) {
      const things = [
        ...pellets.map((i) => ({ at: pelletAt(phase, i), r: PELLET.coat })),
        ...dots.map((i) => ({ at: dotAt(phase, i).at, r: 1.7 })),
      ]
      for (const {
        at: [x, y],
        r,
      } of things)
        if (y < FLOOR.top + r && y > FLOOR.bottom - r)
          expect(Math.abs(x) + r).toBeLessThanOrEqual(FLOOR.slot + 0.01)
    }
  })

  it('keeps the pellets apart and inside the shell while it is there', () => {
    for (const phase of phases) {
      if (phase > 0.74 && phase < 0.98) continue
      for (const i of pellets.slice(1)) {
        const [a, b] = [pelletAt(phase, i - 1), pelletAt(phase, i)]
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(
          2 * (phase < TIME.coats[0] ? PELLET.coat : PELLET.core),
        )
      }
    }
    expect(CAPSULE.y - CAPSULE.inner).toBeLessThanOrEqual(PELLET.y - PELLET.coat)
  })

  it('has drug in the wall and in the blood at the last step', () => {
    const now = dots.map((i) => dotAt(at('blood'), i)).filter(({ size }) => size > 0.5)
    expect(now.some(({ at: [, y] }) => y === VESSEL.y)).toBe(true)
    expect(now.some(({ at: [, y] }) => y > WALL.bottom && y < WALL.top)).toBe(true)
  })
})
