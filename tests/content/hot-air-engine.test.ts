import { describe, expect, it } from 'vitest'
import {
  coolGap,
  DISPLACER,
  displacerAt,
  displacerPin,
  GAP,
  hotGap,
  PISTON,
  pistonPin,
  power,
  pressureAt,
  ROOM,
  volumeAt,
  wayAt,
} from '../../art/study/hot-air-engine-motion'
import model from '../../content/models/hot-air-engine.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 401 }, (_, i) => i / 400)
const rises = (where: (phase: number) => number, phase: number) => where(phase + 1e-4) - where(phase - 1e-4)

describe('the Stirling engine', () => {
  it('gives work in each turn, and more than the model says', () => {
    let work = 0
    for (let i = 1; i < phases.length; i++) {
      const [a, b] = [phases[i - 1]!, phases[i]!]
      work += ((pressureAt(a) + pressureAt(b)) / 2) * (volumeAt(b) - volumeAt(a)) * 1e6
    }
    // In mJ, from kPa and m³
    expect(work).toBeGreaterThan(15)
    expect(work).toBeLessThan(100)
  })

  it('keeps every part clear of the others', () => {
    for (const phase of phases) {
      for (const gap of [hotGap(phase), coolGap(phase)]) {
        expect(gap).toBeGreaterThan(GAP.least - 1e-9)
        expect(gap).toBeLessThan(GAP.most + 1e-9)
      }
      // The pin of the displacer stays above the guide on the cool plate, and the piston in its cylinder.
      expect(displacerPin(phase) - 0.002).toBeGreaterThan(ROOM.ceiling + 0.013)
      expect(pistonPin(phase) - 0.0165).toBeGreaterThan(ROOM.ceiling + 0.0042)
      expect(pistonPin(phase) - 0.0165).toBeLessThan(ROOM.ceiling + 0.0482 - 0.01)
    }
    expect(DISPLACER.radius).toBeLessThan(ROOM.radius - 0.003)
    expect(PISTON.at + PISTON.radius).toBeLessThan(ROOM.radius)
  })

  it('shows at each step what its text says', () => {
    const [mean, top] = [101.3, displacerAt(0)]
    expect(displacerAt(at('heat'))).toBeCloseTo(top, 6)
    expect(pressureAt(at('heat'))).toBeGreaterThan(mean)
    expect(rises(pistonPin, at('push'))).toBeGreaterThan(0)
    expect(pressureAt(at('push'))).toBeGreaterThan(mean)
    expect(pistonPin(at('over'))).toBeCloseTo(Math.max(...phases.map(pistonPin)), 6)
    expect(rises(displacerAt, at('over'))).toBeLessThan(0)
    // The air streams against the displacer.
    expect(rises(wayAt, at('over'))).toBeGreaterThan(0)
    expect(rises(wayAt, at('return'))).toBeLessThan(0)
    expect(displacerAt(at('cool'))).toBeCloseTo(Math.min(...phases.map(displacerAt)), 6)
    expect(pressureAt(at('cool'))).toBeLessThan(mean)
    expect(rises(pistonPin, at('back-in'))).toBeLessThan(0)
    expect(pressureAt(at('back-in'))).toBeLessThan(mean)
    expect(pistonPin(at('return'))).toBeCloseTo(Math.min(...phases.map(pistonPin)), 6)
    expect(rises(displacerAt, at('return'))).toBeGreaterThan(0)
  })

  it('gives the power that its reading shows', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(reading.from).toBeCloseTo(power(setting.min), 6)
    expect(reading.to).toBeCloseTo(power(setting.max), 6)
  })
})
