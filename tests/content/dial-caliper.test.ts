import { describe, expect, it } from 'vitest'
import { Box3 } from 'three'
import { build } from '../../art/study/dial-caliper'
import model from '../../content/models/dial-caliper.json'
import {
  INCH,
  needleAt,
  openAt,
  PIN,
  pinAt,
  pinionAt,
  PITCH,
  TEETH,
} from '../../art/study/dial-caliper-motion'

const { PI } = Math
const moments = Array.from({ length: 201 }, (_, i) => i / 200)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** Turns of the needle, clockwise. */
const turns = (phase: number) => -needleAt(phase) / (2 * PI)

describe('the dial caliper', () => {
  it('ends a cycle where it began, closed and at zero', () => {
    expect(openAt(0)).toBe(0)
    expect(openAt(1)).toBeCloseTo(0, 12)
    expect(turns(at('zero'))).toBeCloseTo(0, 9)
  })

  it('moves the same number of teeth on each pair', () => {
    for (const phase of moments) {
      const pinion = pinionAt(phase) / (2 * PI)
      expect(pinion * TEETH.pinion * PITCH).toBeCloseTo(openAt(phase), 9)
      expect(turns(phase) * TEETH.needle).toBeCloseTo(pinion * TEETH.large, 6)
    }
  })

  it('turns the needle once for a tenth of an inch', () => {
    expect(openAt(at('roll')) / INCH).toBeCloseTo(0.25, 6)
    expect(turns(at('roll'))).toBeCloseTo(2.5, 6)
    expect(openAt(at('open')) / INCH).toBeCloseTo(0.5, 6)
  })

  it('shows 0.437 inch when it is closed on the pin', () => {
    for (const id of ['close', 'read']) {
      expect(openAt(at(id))).toBeCloseTo(PIN, 9)
      expect(pinAt(at(id))).toBe(1)
      expect(turns(at(id))).toBeCloseTo(4.37, 6)
    }
  })

  it('is as far across the inside jaws as between the long ones', () => {
    const { bodies, pose } = build('low')
    const reach = (name: string) => {
      const box = new Box3()
      for (const { geometry } of bodies.find((body) => body.name === name)!.pieces) {
        geometry.computeBoundingBox()
        box.union(geometry.boundingBox!)
      }
      return box
    }
    // The face that touches is the straight one, above the slanted part
    for (const phase of [at('zero'), at('roll'), at('open'), at('read')]) {
      const left = reach('inside-fixed').min.x
      const open = openAt(phase)
      const flank = bodies.find((body) => body.name === 'inside-moving')!.pieces[0]!.geometry
      const spots = flank.getAttribute('position')
      let right = -1
      for (let i = 0; i < spots.count; i++)
        if (spots.getY(i) > 0.013) right = Math.max(right, spots.getX(i))
      expect(right + pose!(phase)['inside-moving']!.position!.x - left).toBeCloseTo(open, 4)
    }
  })

  it('never closes through the pin', () => {
    for (const phase of moments) if (pinAt(phase) > 0) expect(openAt(phase)).toBeGreaterThan(PIN - 1e-9)
  })
})
