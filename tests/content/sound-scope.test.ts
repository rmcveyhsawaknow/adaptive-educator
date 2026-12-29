import { describe, expect, it } from 'vitest'
import {
  AXIS,
  COIL,
  diaphragmAt,
  GROUPS,
  groupsAt,
  highest,
  isDrawn,
  MAGNET,
  REACH,
  voltageAt,
} from '../../art/study/sound-scope-motion'
import model from '../../content/models/sound-scope.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the microphone and the oscilloscope', () => {
  it('makes the most voltage where the coil moves fastest', () => {
    const tiny = 1e-6
    const speed = (phase: number) => (diaphragmAt(phase + tiny) - diaphragmAt(phase - tiny)) / (2 * tiny)
    const top = speed(0)
    for (let i = 0; i <= 50; i++) expect(speed(i / 50) / top).toBeCloseTo(voltageAt(i / 50), 4)
  })

  it('keeps the coil free in the gap of the magnet', () => {
    expect(COIL.inner).toBeGreaterThan(MAGNET.pole)
    expect(COIL.outer + 0.0006).toBeLessThan(MAGNET.inner)
    expect(COIL.to + REACH).toBeLessThan(MAGNET.back)
    expect(AXIS).toBeGreaterThan(MAGNET.outer)
  })

  it('reads half the number of measurements as the highest frequency', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(highest(setting.min)).toBe(reading.from)
    expect(highest(setting.max)).toBe(reading.to)
  })

  it('shows points while it measures, and then the curve', () => {
    for (const id of ['sound-in', 'voltage', 'cable-run', 'amplify']) expect(groupsAt(at(id))).toBe(0)
    expect(groupsAt(at('sample'))).toBeGreaterThan(1)
    expect(groupsAt(at('sample'))).toBeLessThan(GROUPS)
    expect(isDrawn(at('sample'))).toBe(false)
    expect(groupsAt(at('draw'))).toBe(GROUPS)
    expect(isDrawn(at('draw'))).toBe(true)
  })
})
