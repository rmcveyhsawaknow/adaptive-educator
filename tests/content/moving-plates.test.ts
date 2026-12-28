import { describe, expect, it } from 'vitest'
import model from '../../content/models/moving-plates.json'
import {
  ashAt,
  DROPS,
  dropAt,
  FLOOR,
  halfAt,
  lavaAt,
  PATH,
  PIECES,
  placeAt,
  quakeAt,
  RIDGE,
  shareOf,
  sizeOf,
  TRENCH,
  VOLCANO,
  waterAt,
  WIDE,
} from '../../art/study/moving-plates-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 101 }, (_, i) => i / 100)
const spot = (phase: number) => placeAt(shareOf(0, phase)).at

describe('the block with moving plates', () => {
  it('has a plate that always goes away from the ridge, and never up', () => {
    expect(PATH[0]![0]).toBe(RIDGE)
    for (const [i, [x, y]] of PATH.entries()) {
      if (!i) continue
      expect(x).toBeGreaterThan(PATH[i - 1]![0])
      expect(y).toBeLessThanOrEqual(PATH[i - 1]![1])
    }
    expect(PATH.at(-1)![0]).toBeLessThan(WIDE)
    expect(PATH.at(-1)![1]).toBeGreaterThan(FLOOR)
  })

  it('has a thin plate at the ridge', () => {
    expect(halfAt(0)).toBeLessThan(halfAt(0.2))
    expect(halfAt(0.2)).toBeLessThan(halfAt(0.6))
  })

  it('takes the marked piece from the ridge to the trench and into the mantle, step by step', () => {
    expect(spot(at('ridge'))[0]).toBeLessThan(RIDGE + 12)
    expect(spot(at('ride'))[0]).toBeGreaterThan(RIDGE + 25)
    expect(spot(at('ride'))[0]).toBeLessThan(TRENCH - 10)
    expect(Math.abs(spot(at('trench'))[0] - TRENCH)).toBeLessThan(12)
    expect(spot(at('melt'))[1]).toBeLessThan(-40)
    expect(spot(at('erupt'))[1]).toBeLessThan(spot(at('melt'))[1])
    for (const { at: now } of model.steps) expect(sizeOf(shareOf(0, now))).toBeGreaterThan(0.95)
  })

  it('makes a piece appear at the ridge and vanish deep down, so that nothing jumps', () => {
    expect(sizeOf(0)).toBe(0)
    expect(sizeOf(0.99)).toBe(0)
    const seen = (phase: number) =>
      Array.from({ length: PIECES }, (_, i) => sizeOf(shareOf(i, phase))).filter((size) => size > 0.5)
        .length
    for (const phase of phases) expect(seen(phase)).toBeGreaterThanOrEqual(PIECES - 2)
  })

  it('shakes only in the step at the trench', () => {
    for (const { id, at: now } of model.steps) expect(quakeAt(now) > 0.5).toBe(id === 'trench')
  })

  it('melts rock only after water has come out of the plate, and erupts only after that', () => {
    const first = (of: (phase: number) => unknown) => phases.find((phase) => of(phase))!
    const drops = Array.from({ length: DROPS }, (_, i) => first((phase) => dropAt(i, phase)))
    expect(first(waterAt)).toBeLessThan(drops[0]!)
    expect(drops[0]).toBeLessThan(first(lavaAt))
    expect(waterAt(at('melt'))).toBeGreaterThan(0)
    expect(dropAt(0, at('melt'))).toBeGreaterThan(0)
    expect(lavaAt(at('erupt'))).toBe(1)
    expect(ashAt(at('erupt'))).toBeGreaterThan(0.8)
    expect(lavaAt(at('melt')) + ashAt(at('melt'))).toBe(0)
  })

  it('has its volcano above the sinking plate, not beside it', () => {
    const below = PATH.find(([x]) => x >= VOLCANO)
    expect(below?.[1]).toBeLessThan(-60)
  })
})
