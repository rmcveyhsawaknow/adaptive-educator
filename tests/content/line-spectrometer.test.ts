import { describe, expect, it } from 'vitest'
import {
  angleOf,
  LINES,
  seenAt,
  sineOf,
  telescopeAt,
  wavelength,
} from '../../art/study/line-spectrometer-motion'
import model from '../../content/models/line-spectrometer.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the grating spectrometer', () => {
  it('sends red out at the largest angle, about 52 degrees', () => {
    const angles = LINES.map(angleOf)
    expect(angles).toEqual([...angles].sort((a, b) => a - b))
    expect(angles.at(-1)).toBeCloseTo(52, 0)
  })

  it('reads the wavelength that belongs to the sine of the angle', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(wavelength(setting.min)).toBeCloseTo(reading.from, 6)
    expect(wavelength(setting.max)).toBeCloseTo(reading.to, 6)
    for (const nm of LINES) expect(wavelength(1000 * sineOf(angleOf(nm)))).toBeCloseTo(nm, 6)
  })

  it('shows at each step what its text says', () => {
    for (const id of ['glow', 'parallel', 'split']) expect(telescopeAt(at(id))).toBe(0)
    expect(seenAt(at('split'))).toBe('all')
    expect(seenAt(at('green-line'))).toBe(486.1)
    expect(seenAt(at('red-line'))).toBe(656.3)
    expect(telescopeAt(at('red-line'))).toBeCloseTo(angleOf(656.3), 6)
    expect(telescopeAt(1)).toBeCloseTo(0, 6)
  })
})
