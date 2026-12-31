import { describe, expect, it } from 'vitest'
import lab from '../../content/courses/how-a-medicine-is-found/labs/pick-a-candidate.json'
import candidates from '../../content/courses/how-a-medicine-is-found/examples/which-candidate-goes-on.json'
import spray from '../../content/courses/how-a-medicine-is-found/examples/spray-without-hurting-the-crop.json'
import dish from '../../content/courses/how-a-medicine-is-found/examples/dish-or-animal.json'

type Material = { id: string; values?: { concentration?: number } }
type Step = {
  id: string
  action: string
  target: string
  to?: string
  check: { type: string; property?: string; min?: number; max?: number; value?: number }
}

const steps = (lab.stages as { steps: Step[] }[]).flatMap((stage) => stage.steps)
const materials = lab.materials as Material[]
/** Beer's law with the yellow product of this lab: 27,300 L per mole per cm, in a 1 cm cuvette. */
const absorbance = (micromolesPerLiter: number) =>
  27_300 * Math.exp(-(((425 - 427) / 32) ** 2) / 2) * micromolesPerLiter * 1e-6

describe('pick a candidate', () => {
  it('asks for the absorbance that each cuvette really has', () => {
    let inside = ''
    for (const step of steps) {
      if (step.action === 'place' && step.to === 'box') inside = step.target
      if (step.action !== 'measure') continue
      const cuvette = materials.find((each) => each.id === inside)!
      const concentration = cuvette.values?.concentration
      if (concentration === undefined) continue
      const value = absorbance(concentration)
      expect(step.check.min!, `${step.id} below`).toBeLessThanOrEqual(value)
      expect(step.check.max!, `${step.id} above`).toBeGreaterThanOrEqual(value)
    }
  })

  it('leaves the strongest candidate behind, because it hardly dissolves', () => {
    // The goal says C blocks the most but dissolves only to 4 µmol/L, so B goes forward.
    const card = steps.find((step) => step.target === 'card-b' && step.to === 'forward')
    expect(card).toBeDefined()
    expect(steps.some((step) => step.target === 'card-c' && step.to === 'forward')).toBe(false)
  })
})

type Option = { label: string; result: number; familiar: number }
const options = (example: { input: { options: Option[] } }) => example.input.options

describe('the examples follow their own methods', () => {
  it('counts what dissolves as well', () => {
    // B blocks half at 35 nmol/L and dissolves to 95 µmol/L; C at 9 nmol/L and 4 µmol/L.
    const reach = (asked: number, blocks: number, ceiling: number) =>
      Math.min(asked, ceiling) / (blocks / 1000)
    for (const [index, asked] of [2, 10, 40, 90].entries()) {
      const option = options(candidates)[index]
      expect(option.result).toBeCloseTo(Math.round(reach(asked, 35, 95) * 100) / 100, 2)
      expect(option.familiar).toBeCloseTo(Math.round(reach(asked, 9, 4) * 100) / 100, 2)
    }
  })

  it('counts the grams and the lost yield together', () => {
    // M: 10 g an acre and $20 of yield lost. N: 40 g an acre and none.
    for (const [index, price] of [0.2, 0.5, 1, 2].entries()) {
      const m = 10 * price + 20
      const option = options(spray)[index]
      expect(option.result).toBeCloseTo(Math.min(m, 40 * price), 2)
      expect(option.familiar).toBeCloseTo(m, 2)
    }
  })

  it('counts the animals the dish spares', () => {
    for (const [index, flagged] of [0, 10, 25, 40].entries()) {
      const option = options(dish)[index]
      expect(option.result).toBe((40 - flagged) * 8)
      expect(option.familiar).toBe(320)
    }
  })
})
