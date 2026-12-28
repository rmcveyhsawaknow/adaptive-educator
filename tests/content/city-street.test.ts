import { describe, expect, it } from 'vitest'
import { dropAt, FLOWS, wetAt } from '../../art/study/city-street-motion'
import model from '../../content/models/city-street.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 201 }, (_, i) => i / 200)
const moves = (flow: keyof typeof FLOWS, phase: number) =>
  Array.from({ length: 6 }, (_, i) => dropAt(flow, phase, i, 6).seen).some((seen) => seen > 0.9)

describe('the city street', () => {
  it('ends dry, as it began', () => {
    for (const phase of [0, 1]) {
      expect(wetAt(phase)).toBeCloseTo(0, 6)
      for (const flow of Object.keys(FLOWS) as (keyof typeof FLOWS)[])
        expect(dropAt(flow, phase, 1, 6).seen).toBeCloseTo(0, 6)
    }
  })

  it('shows in each step what its text says', () => {
    expect(moves('rain', at('fall'))).toBe(true)
    expect(moves('runoff', at('run'))).toBe(true)
    expect(moves('pipe', at('pipe'))).toBe(true)
    expect(moves('soak', at('soak'))).toBe(true)
  })

  it('lets water reach the river through the pipe first and through the ground later', () => {
    expect(FLOWS.pipe.to).toBeLessThan(FLOWS.soak.to)
    expect(FLOWS.pipe.from).toBeLessThan(FLOWS.soak.from)
  })

  it('hides a drop while it goes back to the start', () => {
    for (const phase of moments)
      for (let i = 0; i < 6; i++) {
        const drop = dropAt('pipe', phase, i, 6)
        if (drop.way < 0.02 || drop.way > 0.96) expect(drop.seen).toBeCloseTo(0, 6)
      }
  })

  it('has more water run off and less soak in when more ground is covered', () => {
    const [runoff, soaked] = model.readings
    expect([runoff!.from, runoff!.to]).toEqual([10, 55])
    expect([soaked!.from, soaked!.to]).toEqual([50, 15])
    // Every step of the setting gives a whole number
    for (let paved = 0; paved <= 100; paved += 20) {
      expect((runoff!.from + (45 * paved) / 100) % 1).toBe(0)
      expect((soaked!.from - (35 * paved) / 100) % 1).toBe(0)
    }
  })
})
