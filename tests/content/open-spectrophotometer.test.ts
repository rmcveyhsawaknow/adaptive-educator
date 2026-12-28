import { describe, expect, it } from 'vitest'
import model from '../../content/models/open-spectrophotometer.json'
import {
  chosenAt,
  CHOSEN,
  colorAt,
  COLORS,
  CUVETTE,
  DETECTOR,
  DOTS,
  GRATING,
  LINE,
  TAKEN,
  wayOf,
  whiteAt,
} from '../../art/study/open-spectrophotometer-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const dots = Array.from({ length: DOTS }, (_, i) => i)
const others = COLORS.filter((wave) => wave !== CHOSEN)

describe('the spectrophotometer', () => {
  it('spreads the colors in order, with a grating that could exist', () => {
    expect(1e6 / LINE).toBeGreaterThan(300) // lines in a millimeter
    expect(1e6 / LINE).toBeLessThan(1500)
    const ways = COLORS.map(wayOf)
    expect(ways).toEqual([...ways].sort((a, b) => b - a))
    expect((wayOf(CHOSEN) * 180) / Math.PI).toBeCloseTo(60, 5)
  })

  it('has only white light on its way in the first step', () => {
    expect(dots.filter((dot) => whiteAt(dot, at('white')))).toHaveLength(DOTS)
    expect(dots.some((dot) => chosenAt(dot, at('white')))).toBe(false)
  })

  it('shows every color behind the grating in the second step', () => {
    for (const wave of others) expect(colorAt(wave, at('spread')), `${wave}`).toBeDefined()
    expect(chosenAt(0, at('spread'))![1]).toBeGreaterThan(GRATING[1])
  })

  it('has stopped the other colors when the chosen one is at the mirror', () => {
    for (const wave of others) expect(colorAt(wave, at('choose'))).toBeUndefined()
    expect(dots.every((dot) => chosenAt(dot, at('choose')))).toBe(true)
  })

  it('has two of five dots left behind the liquid, as the absorbance of 0.4 says', () => {
    const left = dots.filter((dot) => chosenAt(dot, at('sample')))
    expect(left).toEqual(dots.filter((dot) => !TAKEN.includes(dot)))
    for (const dot of left) expect(chosenAt(dot, at('sample'))![0]).toBeGreaterThan(CUVETTE[0])
    expect(-Math.log10(left.length / DOTS)).toBeCloseTo(0.4, 1)
  })

  it('has light at the detector in the last step, and none at both ends of the cycle', () => {
    expect(chosenAt(0, at('count'))![0]).toBeCloseTo(DETECTOR[0], 3)
    for (const phase of [0, 1])
      for (const dot of dots) {
        expect(whiteAt(dot, phase)).toBeUndefined()
        expect(chosenAt(dot, phase)).toBeUndefined()
      }
  })

  it('reads what the law says for the dye at its strongest color', () => {
    // 54.0 liters per gram and centimeter, and 496.43 grams per mole (FAO and WHO)
    const [reading] = model.readings
    const [setting] = model.settings
    expect(reading!.to).toBeCloseTo(54 * 496.43 * setting!.max * 1e-6, 2)
  })
})
