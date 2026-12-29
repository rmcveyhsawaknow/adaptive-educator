import { describe, expect, it } from 'vitest'
import {
  BUD,
  CELL,
  cargoAt,
  copyAt,
  copyScale,
  ER,
  erAt,
  finishedAt,
  firstVesicle,
  GATE,
  GOLGI,
  grownAt,
  NUCLEUS,
  POTASSIUM,
  secondAt,
  secondVesicle,
  SODIUM,
  staysAt,
  VESICLE,
} from '../../art/study/animal-cell-motion'
import model from '../../content/models/animal-cell.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const fromNucleus = ([x, y]: readonly [number, number, number]) => Math.hypot(x - NUCLEUS.x, y - NUCLEUS.y)

describe('the animal cell', () => {
  it('sends the copy out of the nucleus, and never through a sac', () => {
    expect(fromNucleus(copyAt(0))).toBeLessThan(NUCLEUS.r)
    for (let i = 0; i <= 200; i++) {
      const spot = copyAt(i / 200)
      const far = fromNucleus(spot)
      const angle = (Math.atan2(spot[1] - NUCLEUS.y, spot[0] - NUCLEUS.x) * 180) / Math.PI
      const inSac = ER.radii.some((r) => Math.abs(far - r) < ER.thick / 2) && angle > ER.from
      expect(inSac).toBe(false)
    }
  })

  it('builds the protein inside the sac', () => {
    expect(grownAt(at('build'))).toBeGreaterThan(0.6)
    expect(Math.abs(fromNucleus(cargoAt(at('build'))) - ER.radii[2]!)).toBeLessThan(0.0001)
  })

  it('carries it in a vesicle, first to the Golgi and then to the edge', () => {
    expect(firstVesicle(at('to-golgi'))).toBe(1)
    const x = cargoAt(at('to-golgi'))[0]
    expect(x).toBeGreaterThan(BUD[0])
    expect(x).toBeLessThan(GATE[0])
    expect(secondVesicle(at('to-edge'))).toBe(1)
    expect(cargoAt(at('to-edge'))[0]).toBeGreaterThan(GOLGI.x - GOLGI.radii[3]!)
  })

  it('finishes the protein in the Golgi, and lets it out at the end', () => {
    expect(finishedAt(at('to-golgi'))).toBe(0)
    expect(finishedAt(at('finish'))).toBeGreaterThan(0.8)
    expect(cargoAt(at('release'))[0]).toBeGreaterThan(CELL.x)
    expect(erAt(0)[1]).toBeCloseTo(NUCLEUS.y, 9)
  })

  it('ends as it starts', () => {
    expect(copyScale(0)).toBe(0)
    expect(copyScale(1)).toBe(0)
    expect(grownAt(0)).toBe(0)
    expect(staysAt(1)).toBe(0)
  })

  it('keeps the second vesicle at the membrane as it melts in', () => {
    for (const phase of [0.88, 0.9, 0.93])
      expect(secondAt(phase)[0] + VESICLE * secondVesicle(phase)).toBeCloseTo(CELL.x - 0.0018, 6)
  })

  it('moves three sodium ions out and two potassium ions in for each ATP', () => {
    const [setting] = model.settings
    for (const [reading, share] of [
      [model.readings[0]!, SODIUM],
      [model.readings[1]!, POTASSIUM],
    ] as const)
      expect(reading.to).toBe(setting!.max * share)
  })
})
