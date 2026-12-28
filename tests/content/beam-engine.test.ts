import { describe, expect, it } from 'vitest'
import model from '../../content/models/beam-engine.json'
import { balanceValveAt, belowAt, liftAt, steamValveAt, tiltAt } from '../../art/study/beam-engine-motion'

const moments = Array.from({ length: 201 }, (_, i) => i / 200)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the steam engine of James Watt', () => {
  it('ends a cycle where it began', () => {
    for (const of of [liftAt, tiltAt, steamValveAt, balanceValveAt, belowAt])
      expect(of(1)).toBeCloseTo(of(0), 6)
  })

  it('never opens the balance valve together with the other two', () => {
    for (const phase of moments)
      expect(Math.min(balanceValveAt(phase), steamValveAt(phase))).toBeLessThan(0.01)
  })

  it('pushes the piston down only while there is no steam below it', () => {
    for (const phase of moments) {
      const change = liftAt(phase + 1e-4) - liftAt(phase)
      if (change < -1e-4) expect(belowAt(phase)).toBeLessThan(0.35)
      if (change > 1e-4) expect(balanceValveAt(phase)).toBeGreaterThan(0.99)
    }
  })

  it('shows in each step what its text says', () => {
    expect(liftAt(at('vacuum'))).toBe(1)
    expect(steamValveAt(at('vacuum'))).toBeCloseTo(1, 6)
    expect(liftAt(at('down'))).toBeGreaterThan(liftAt(at('down') + 0.02))
    expect(liftAt(at('balance'))).toBe(0)
    expect(balanceValveAt(at('balance'))).toBeCloseTo(1, 6)
    expect(liftAt(at('up'))).toBeLessThan(liftAt(at('up') + 0.02))
  })

  it('burns a third of the coal of an older engine', () => {
    const [coal, old] = model.readings
    expect(coal!.from * 3).toBe(old!.from)
    expect(coal!.to * 3).toBe(old!.to)
  })
})
