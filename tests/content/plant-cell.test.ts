import { describe, expect, it } from 'vitest'
import { ATOMS, CELL, CHLOROPLAST, DRAWN, JOINS, MITO, travel } from '../../art/study/plant-cell-motion'
import model from '../../content/models/plant-cell.json'

const at = (id: string) => travel(model.steps.find((step) => step.id === id)!.at)
type Kind = keyof typeof ATOMS
const atoms = (...groups: [Kind, number][]) =>
  (['C', 'H', 'O'] as const).map((atom) =>
    groups.reduce((sum, [kind, count]) => sum + ATOMS[kind][atom] * count, 0),
  )

describe('the plant cell', () => {
  it('loses no atom when it builds sugar, and none when it breaks one down', () => {
    expect(atoms(['carbonDioxide', DRAWN.carbonDioxideIn], ['water', DRAWN.waterIn])).toEqual(
      atoms(['sugar', 2], ['oxygen', DRAWN.oxygenOut + DRAWN.oxygenOver]),
    )
    expect(atoms(['sugar', 1], ['oxygen', DRAWN.oxygenOver])).toEqual(
      atoms(['carbonDioxide', DRAWN.carbonDioxideBack], ['water', DRAWN.waterBack]),
    )
  })

  it('shows what each step says', () => {
    expect(at('in').carbonDioxideIn.size).toBe(1)
    expect(at('in').light.size).toBe(1)
    const build = at('build')
    expect([build.sugarToWall.size, build.sugarToPower.size, build.oxygenOut.size]).toEqual([1, 1, 1])
    expect(build.carbonDioxideIn.size).toBe(0)
    expect(Math.abs(build.sugarToWall.at[0] - CHLOROPLAST.x)).toBeLessThan(CHLOROPLAST.half[0])
    expect(at('split-up').oxygenOut.at[0]).toBeLessThan(-CELL.x)
    expect(at('wall').sugarToWall.at).toEqual(JOINS)
    expect(Math.abs(at('burn').sugarToPower.at[0] - MITO.x)).toBeLessThan(MITO.long)
    const power = at('power')
    expect([power.carbonDioxideBack.size, power.waterBack.size, power.atp.size]).toEqual([1, 1, 1])
    expect(power.sugarToPower.size).toBe(0)
  })

  it('keeps the first sugar in the wall until the story starts again', () => {
    expect(travel(0.95).sugarToWall).toEqual({ at: JOINS, size: 1 })
    for (const { size } of Object.values(travel(1))) expect(size).toBe(0)
  })

  it('counts six molecules for each sugar, and about 30 ATP', () => {
    const top = (property: string) => {
      const reading = model.readings.find((item) => item.property === property)!
      return reading.to / model.settings.find((item) => item.property === reading.setting)!.max
    }
    expect([top('taken-in'), top('let-out'), top('atp-made')]).toEqual([6, 6, 30])
  })
})
