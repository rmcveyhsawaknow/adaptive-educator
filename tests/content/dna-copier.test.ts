import { describe, expect, it } from 'vitest'
import {
  apartAt,
  COOL,
  copiedAt,
  DNA,
  fieldOf,
  heatAt,
  HOT,
  innerAt,
  isCopying,
  isRunning,
  LANES,
  PIECES,
  piecesAt,
  pipetteAt,
  ranAt,
  RUNS,
  WARM,
} from '../../art/study/dna-copier-motion'
import model from '../../content/models/dna-copier.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the DNA copier and the gel box', () => {
  it('is hot when the strands part, cool for the primers, and warm for the copy', () => {
    expect(heatAt(at('open-up'))).toBeGreaterThan(HOT - 1)
    expect(apartAt(at('open-up'))).toBeCloseTo(DNA.apart)
    expect(heatAt(at('start-here'))).toBeCloseTo(COOL)
    expect(heatAt(at('copy'))).toBeCloseTo(WARM)
  })

  it('puts the primers in first and then builds the whole strand', () => {
    expect(piecesAt(at('open-up'))).toBe(0)
    expect(piecesAt(at('start-here'))).toBe(1)
    expect(piecesAt(at('copy'))).toBeGreaterThan(2)
    expect(piecesAt(at('copy'))).toBeLessThan(PIECES)
    expect(piecesAt(at('doubled'))).toBe(PIECES)
    expect(isCopying(at('copy'))).toBe(true)
    expect(isCopying(at('doubled'))).toBe(false)
    for (let i = 0; i <= 50; i++) {
      const phase = 0.26 + (i / 50) * 0.16
      expect(copiedAt(phase) * PIECES).toBeGreaterThanOrEqual(piecesAt(phase) - 1e-6)
    }
  })

  it('keeps the DNA inside the tube', () => {
    for (const y of [DNA.low, DNA.high]) expect(DNA.apart + DNA.half + 0.0013).toBeLessThan(innerAt(y))
    expect(DNA.apart - DNA.half).toBeGreaterThan(0.003)
  })

  it('lets short pieces run farther than long ones', () => {
    for (let i = 1; i < RUNS.length; i++) {
      expect(RUNS[i]!.size).toBeLessThan(RUNS[i - 1]!.size)
      expect(RUNS[i]!.far).toBeGreaterThan(RUNS[i - 1]!.far)
    }
    expect(isRunning(at('sort'))).toBe(true)
    expect(ranAt(at('sort'))).toBeGreaterThan(0.95)
  })

  it('fills one slot after another before the run starts', () => {
    expect(pipetteAt(at('load')).down).toBeGreaterThan(0.99)
    expect(isRunning(at('load'))).toBe(false)
    LANES.forEach((z, i) => {
      const filled = pipetteAt(0.51 + 0.03 * i + 0.0135)
      expect(filled.lane).toBeCloseTo(z)
      expect(filled.down).toBeCloseTo(1)
      expect(pipetteAt(0.51 + 0.03 * i + 0.0245).down).toBeCloseTo(0)
    })
  })

  it('reads the voltage for each centimeter between the wires', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(fieldOf(setting.min)).toBeCloseTo(reading.from)
    expect(fieldOf(setting.max)).toBeCloseTo(reading.to)
  })

  it('ends as it began', () => {
    expect(heatAt(1)).toBeCloseTo(heatAt(0))
    expect(apartAt(1)).toBeCloseTo(apartAt(0))
    expect(isRunning(1)).toBe(isRunning(0))
  })
})
