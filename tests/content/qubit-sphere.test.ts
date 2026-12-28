import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { build } from '../../art/study/qubit-sphere'
import { arrowAt, chanceOfZero, flashAt, MEASURED } from '../../art/study/qubit-sphere-motion'
import model from '../../content/models/qubit-sphere.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const chance = (id: string) => chanceOfZero(arrowAt(at(id)))

describe('the arrow on the qubit sphere', () => {
  it('shows the chances that each step names', () => {
    expect(chance('zero-state')).toBeCloseTo(1)
    expect(chance('lean')).toBeCloseTo(0.75)
    expect(chance('halfway')).toBeCloseTo(0.5)
    expect(chance('around')).toBeCloseTo(0.5)
    expect(chance('one-state')).toBeCloseTo(0)
    expect(chance('measure')).toBeCloseTo(1)
  })

  it('leans 60 degrees, and turns halfway around without changing the chances', () => {
    expect((arrowAt(at('lean')).tip * 180) / Math.PI).toBeCloseTo(60)
    expect(arrowAt(at('around')).turn - arrowAt(at('halfway')).turn).toBeCloseTo(Math.PI)
    for (let phase = at('halfway'); phase < at('around'); phase += 0.01)
      expect(chanceOfZero(arrowAt(phase))).toBeCloseTo(0.5)
  })

  it('goes around counterclockwise when seen from above', () => {
    const { pose } = build('low')
    const quarter = (at('halfway') + at('around')) / 2
    const arrow = new Vector3(0, 1, 0).applyQuaternion(pose!(quarter).arrow!.rotation!)
    expect(arrow.z).toBeLessThan(-0.99)
  })

  it('jumps from the equator to one end when it is measured, and ends as it began', () => {
    expect(chanceOfZero(arrowAt(MEASURED - 1e-6))).toBeCloseTo(0.5)
    expect(arrowAt(MEASURED)).toEqual(arrowAt(0))
    expect([flashAt(MEASURED - 0.01), flashAt(at('measure')), flashAt(0.99)]).toEqual([0, 1, 0])
  })
})
