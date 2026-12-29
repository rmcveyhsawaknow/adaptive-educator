import { describe, expect, it } from 'vitest'
import model from '../../content/models/service-ground.json'
import {
  FRAMES,
  flowAt,
  hasStrap,
  isCaseLive,
  isClosed,
  isLoose,
  JUMPS,
  WAYS,
} from '../../art/study/service-ground-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the grounded service', () => {
  it('shows in each step what its text says', () => {
    const seen = (id: string) => {
      const phase = at(id)
      return [flowAt(phase), isClosed(phase), hasStrap(phase), isLoose(phase), isCaseLive(phase)]
    }
    expect(seen('normal')).toEqual(['normal', true, true, false, false])
    expect(seen('fault')).toEqual(['fault', true, true, true, true])
    expect(seen('trip')).toEqual([undefined, false, true, true, false])
    expect(seen('no-strap')).toEqual(['soil', true, false, true, true])
    expect(seen('lightning')).toEqual(['surge', true, true, false, false])
  })

  it('ends a round as it began', () => {
    for (const phase of [0, 1])
      expect([flowAt(phase), isClosed(phase), hasStrap(phase), isLoose(phase)]).toEqual([
        undefined,
        true,
        true,
        false,
      ])
  })

  it('brings the current back to the transformer, except for lightning', () => {
    for (const way of ['normal', 'fault', 'soil'] as const) expect(WAYS[way].at(-1)).toEqual(WAYS[way][0])
    expect(WAYS.surge.at(-1)![1]).toBeLessThan(0)
    // Only without the strap does it go through the earth
    for (const way of ['normal', 'fault'] as const)
      expect(Math.min(...WAYS[way].map(([, y]) => y))).toBeGreaterThan(0)
    expect(Math.min(...WAYS.soil.map(([, y]) => y))).toBeLessThan(0)
  })

  it('changes at once, on a frame', () => {
    for (const jump of JUMPS) expect((jump * FRAMES) % 1, `${jump}`).toBeCloseTo(0)
  })

  it('never lets current flow through an open breaker', () => {
    for (let i = 0; i < FRAMES; i++) {
      const phase = i / FRAMES
      const flows = flowAt(phase)
      if (flows && flows !== 'surge') expect(isClosed(phase), `${phase}`).toBe(true)
      if (flows === 'fault' || flows === 'surge') expect(hasStrap(phase)).toBe(true)
      if (flows === 'soil') expect(hasStrap(phase)).toBe(false)
    }
  })
})
