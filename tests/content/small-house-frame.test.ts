import { describe, expect, it } from 'vitest'
import model from '../../content/models/small-house-frame.json'
import {
  coverAt,
  deckAt,
  FLOOR,
  marksAt,
  panelsAt,
  RISE,
  RISER,
  RISERS,
  roofAt,
  RUN,
  wallsAt,
} from '../../art/study/small-house-frame-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const layers = [panelsAt, roofAt, wallsAt, deckAt]

describe('the frame of a small house', () => {
  it('is whole at the start and at the end of a cycle', () => {
    for (const phase of [0, 1]) {
      for (const layer of layers) expect(layer(phase)).toEqual({ up: 0, size: 1 })
      expect(marksAt(phase)).toBe(0)
      expect(coverAt(phase)).toBe(0)
    }
  })

  it('opens from the roof down, and each step shows what its text names', () => {
    const shown = (id: string) => layers.map((layer) => layer(at(id)).size)
    expect(shown('open')).toEqual([0, 1, 1, 1])
    expect(shown('triangle')).toEqual([0, 1, 1, 1])
    expect(shown('tie')).toEqual([0, 1, 1, 1])
    for (const id of ['floor', 'opening']) expect(shown(id)).toEqual([0, 0, 0, 0])
    // The floor is back, because it is the last step
    expect(shown('steps')).toEqual([0, 0, 0, 1])
    expect(marksAt(at('triangle'))).toBe(1)
    expect(marksAt(at('tie'))).toBe(0)
    expect(coverAt(at('opening'))).toBeGreaterThan(10)
    expect(coverAt(at('steps'))).toBe(0)
  })

  it('rises as the words and the slider say', () => {
    expect([RUN, RISE]).toEqual([96, 48])
    const [pitch] = model.settings
    const [rise] = model.readings
    expect((pitch!.value * RUN) / 12).toBe(RISE)
    expect([rise!.from, rise!.to]).toEqual([(pitch!.min * RUN) / 12, (pitch!.max * RUN) / 12])
  })

  it('climbs 35 inches in five equal steps', () => {
    expect(RISER * RISERS).toBe(FLOOR)
    expect(RISER).toBe(7)
  })
})
