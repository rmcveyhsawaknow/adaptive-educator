import { describe, expect, it } from 'vitest'
import model from '../../content/models/circuit-breaker.json'
import {
  arcAt,
  bendAt,
  currentAt,
  DOTS,
  handleAt,
  heatAt,
  movedAt,
  openAt,
  pushAt,
} from '../../art/study/circuit-breaker-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 1001 }, (_, i) => i / 1000)

describe('the circuit breaker', () => {
  it('ends a cycle as it began, closed and on', () => {
    for (const phase of [0, 1]) {
      expect(openAt(phase)).toBeCloseTo(0, 9)
      expect(bendAt(phase)).toBeCloseTo(0, 9)
      expect(handleAt(phase)).toBeCloseTo(1, 9)
      expect(arcAt(phase)).toBe(0)
    }
    expect((movedAt(1) - movedAt(0)) * DOTS).toBeCloseTo(12, 9)
  })

  it('moves the arm past the hook only when the hook is to the side', () => {
    for (const phase of phases) {
      const open = openAt(phase)
      if (open > 0.02 && open < 0.45) expect(bendAt(phase), `at ${phase}`).toBeGreaterThan(0.85)
    }
  })

  it('lets current flow only when the contacts touch', () => {
    for (const phase of phases) expect(currentAt(phase) > 0).toBe(openAt(phase) === 0)
  })

  it('bends the strip by heat before the first trip, and does not open yet', () => {
    expect(heatAt(at('normal'))).toBe(0)
    expect(bendAt(at('warm'))).toBeGreaterThan(0.8)
    expect(openAt(at('warm'))).toBe(0)
    expect(currentAt(at('warm'))).toBeGreaterThan(1.3)
  })

  it('opens with an arc, and the handle goes to the middle', () => {
    expect(openAt(at('open'))).toBe(1)
    expect(arcAt(at('open'))).toBe(1)
    expect(handleAt(at('open'))).toBeCloseTo(0, 6)
  })

  it('has a cold strip and a handle at off before it is switched on again', () => {
    expect(handleAt(at('off'))).toBe(-1)
    expect(bendAt(at('off'))).toBe(0)
    expect(openAt(at('off'))).toBe(1)
  })

  it('opens in a short circuit by the magnet, while the strip is cold', () => {
    expect(heatAt(at('magnet'))).toBe(0)
    expect(pushAt(at('magnet'))).toBe(1)
    expect(openAt(at('magnet'))).toBeGreaterThan(0.9)
    expect(arcAt(at('magnet'))).toBe(1)
  })
})
