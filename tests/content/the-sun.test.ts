import { describe, expect, it } from 'vitest'
import model from '../../content/models/the-sun.json'
import {
  BOIL,
  CORE,
  energyAt,
  FOUR,
  FREE,
  type Kind,
  OUT,
  PAIR,
  particlesAt,
  RADIATIVE,
  SUN,
  THREE,
  TOUCHING,
} from '../../art/study/sun-motion'

const moments = Array.from({ length: 200 }, (_, i) => i / 200)
const count = (phase: number, kind: Kind) => particlesAt(phase).filter((one) => one.kind === kind).length
const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the Sun', () => {
  it('keeps six protons and neutrons in all, and turns two protons into neutrons', () => {
    for (const phase of moments.filter((one) => one < OUT)) {
      expect(count(phase, 'proton') + count(phase, 'neutron')).toBe(6)
      expect(count(phase, 'neutron')).toBe(phase < PAIR ? 0 : 2)
    }
  })

  it('keeps the charge: each new neutron sends off one positron and one neutrino', () => {
    expect(count(0, 'proton')).toBe(6)
    const phase = at('pairs')
    expect(count(phase, 'proton') + count(phase, 'positron')).toBe(6)
    expect(count(phase, 'neutrino')).toBe(2)
  })

  it('shows helium-3 twice, and then one helium-4 and two free protons', () => {
    const near = (phase: number, x: number, y: number) =>
      particlesAt(phase)
        .filter(({ kind }) => kind === 'proton' || kind === 'neutron')
        .filter((one) => Math.hypot(one.x - x, one.y - y) < TOUCHING * 1.05)
    const two = particlesAt(at('helium-3')).filter(({ kind }) => kind === 'neutron')
    for (const { x, y } of two) expect(near(at('helium-3'), x, y)).toHaveLength(3)
    const helium = near(at('helium-4'), 0, 0).map(({ kind }) => kind)
    expect(helium.sort()).toEqual(['neutron', 'neutron', 'proton', 'proton'])
    expect(count(at('helium-3'), 'gamma')).toBe(2)
    expect(at('pairs')).toBeLessThan(THREE)
    expect(at('helium-4')).toBeGreaterThan(FOUR)
  })

  it('moves the energy outward through the zones without a jump', () => {
    expect(energyAt(OUT - 0.01)).toBeNull()
    const far = (phase: number) => {
      const { x, y } = energyAt(phase)!
      return Math.hypot(x, y) / SUN
    }
    expect(far(OUT)).toBeGreaterThan(CORE)
    for (const phase of moments.filter((one) => one > OUT && one < BOIL))
      expect(far(phase)).toBeLessThanOrEqual(RADIATIVE + 1e-9)
    expect(far(BOIL)).toBeCloseTo(far(BOIL - 1e-9), 6)
    expect(far(FREE)).toBeCloseTo(1, 6)
    expect(far(at('zigzag'))).toBeLessThan(RADIATIVE)
    expect(far(at('rising'))).toBeGreaterThan(RADIATIVE)
    expect(far(at('light'))).toBeGreaterThan(1)
  })
})
