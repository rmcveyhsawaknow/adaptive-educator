import { describe, expect, it } from 'vitest'
import model from '../../content/models/electrochemical-cell.json'
import {
  bridgeAt,
  copperAt,
  electronAt,
  ELECTRONS,
  ionAt,
  LIFT,
  needleAt,
  runs,
  volts,
  zincAt,
} from '../../art/study/electrochemical-cell-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 101 }, (_, i) => i / 100)

describe('the electrochemical cell', () => {
  it('lets nothing flow while the bridge is up', () => {
    for (const phase of moments) {
      if (bridgeAt(phase) > 0) {
        expect(runs(phase), `${phase}`).toBe(false)
        expect(electronAt(phase, 0)).toBeUndefined()
        expect(ionAt(phase, 0)).toBeUndefined()
      }
    }
    expect(bridgeAt(at('open'))).toBeCloseTo(LIFT, 9)
    expect(needleAt(at('open'))).toBe(0)
  })

  it('swings the needle once the bridge is down', () => {
    expect(bridgeAt(at('close'))).toBe(0)
    expect(needleAt(at('close'))).toBeGreaterThan(0)
    expect(needleAt(at('electrons'))).toBe(1)
  })

  it('moves electrons from the zinc to the copper, and shows them in the third step', () => {
    for (let i = 0; i < ELECTRONS; i++) {
      const [now, next] = [electronAt(0.4, i)!, electronAt(0.401, i)!]
      expect((next - now + 1) % 1).toBeLessThan(0.1)
    }
    expect(runs(at('electrons'))).toBe(true)
    expect(runs(at('balance'))).toBe(true)
  })

  it('makes the zinc thinner and the copper thicker', () => {
    for (const phase of moments.slice(1)) {
      expect(zincAt(phase)).toBeLessThanOrEqual(zincAt(phase - 0.01))
      expect(copperAt(phase)).toBeGreaterThanOrEqual(copperAt(phase - 0.01))
    }
    expect(zincAt(at('worn'))).toBeLessThan(0.6)
  })

  it('reads the voltage of the Nernst equation', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(reading.from).toBeCloseTo(volts(setting.min), 2)
    expect(reading.to).toBeCloseTo(volts(setting.max), 2)
  })
})
