import { describe, expect, it } from 'vitest'
import {
  columnAt,
  coverAt,
  isPlowed,
  lostAt,
  plowAt,
  puffAt,
  PUFFS,
  STRIP,
  windAt,
} from '../../art/study/disk-plow-motion.ts'
import model from '../../content/models/disk-plow.json' with { type: 'json' }

const at = (step: string) => model.steps.find((s) => s.id === step)!.at
const plowed = (phase: number) =>
  Array.from({ length: STRIP.columns }, (_, i) => isPlowed(i, phase)).filter(Boolean).length
const dust = (phase: number) =>
  Array.from({ length: PUFFS }, (_, i) => puffAt(i, phase).size).filter((size) => size > 0.03).length

describe('the disk plow on the prairie', () => {
  it('starts with grass everywhere', () => {
    expect(plowed(at('prairie'))).toBe(0)
    expect(plowAt(at('prairie'))).toBeLessThan(columnAt(0))
  })

  it('has turned a part of the strip while it is on its way', () => {
    expect(plowed(at('plow'))).toBeGreaterThan(0)
    expect(plowed(at('plow'))).toBeLessThan(STRIP.columns)
  })

  it('leaves all of the soil bare before the wind comes', () => {
    expect(plowed(at('bare'))).toBe(STRIP.columns)
    expect(windAt(at('bare'))).toBe(0)
    expect(lostAt(at('bare'))).toBe(0)
  })

  it('loses soil in the wind', () => {
    expect(dust(at('wind'))).toBeGreaterThan(2)
    expect(lostAt(at('wind'))).toBeGreaterThan(0.3)
  })

  it('has cover and no dust at the end, but the soil is still lower', () => {
    expect(coverAt(at('cover'))).toBe(1)
    expect(dust(at('cover'))).toBe(0)
    expect(lostAt(at('cover'))).toBe(1)
  })

  it('ends as it began', () => {
    expect(plowed(1)).toBe(plowed(0))
    expect(plowAt(1)).toBeCloseTo(plowAt(0), 6)
    expect(coverAt(1)).toBe(0)
  })
})
