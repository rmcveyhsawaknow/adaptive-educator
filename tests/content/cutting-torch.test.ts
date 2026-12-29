import { describe, expect, it } from 'vitest'
import model from '../../content/models/cutting-torch.json'
import {
  EDGE,
  FAR,
  fuelAt,
  heatAt,
  leverAt,
  neutralAt,
  oxygenAt,
  sootyAt,
  steelTo,
  torchAt,
} from '../../art/study/cutting-torch-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const all = (from: number, to: number) =>
  Array.from({ length: 501 }, (_, i) => from + ((to - from) * i) / 500)

describe('the cutting torch', () => {
  it('ends a round where it began', () => {
    for (const value of [fuelAt, oxygenAt, leverAt, heatAt, neutralAt, sootyAt, torchAt, steelTo])
      expect(value(1)).toBeCloseTo(value(0))
  })

  it('shows in each step what its text says', () => {
    expect([fuelAt(at('smoky')), oxygenAt(at('smoky')), sootyAt(at('smoky'))]).toEqual([1, 0, 1])
    expect([oxygenAt(at('neutral')), neutralAt(at('neutral')), sootyAt(at('neutral'))]).toEqual([1, 1, 0])
    expect([heatAt(at('heat')), leverAt(at('heat')), steelTo(at('heat'))]).toEqual([1, 0, EDGE])
    expect(leverAt(at('cut-steel'))).toBe(1)
    expect(steelTo(at('cut-steel'))).toBeLessThan(EDGE - 2)
    expect([fuelAt(at('shut-off')), oxygenAt(at('shut-off')), neutralAt(at('shut-off'))]).toEqual([0, 0, 0])
  })

  it('burns only while fuel comes, and cuts only steel that is hot', () => {
    for (const phase of all(0, 1)) {
      if (sootyAt(phase) + neutralAt(phase) > 0.35) expect(fuelAt(phase), `${phase}`).toBeGreaterThan(0.3)
      if (leverAt(phase) > 0.5) expect(heatAt(phase), `${phase}`).toBeGreaterThan(0.9)
    }
  })

  it('opens the steel only where the jet has been', () => {
    for (const phase of all(0.4, 0.9)) {
      expect(steelTo(phase)).toBeCloseTo(EDGE + torchAt(phase))
      expect(steelTo(phase)).toBeGreaterThanOrEqual(FAR - 1e-9)
    }
  })
})
