import { describe, expect, it } from 'vitest'
import model from '../../content/models/address-globe.json'
import {
  EAST,
  eastAt,
  lineAt,
  NORTH,
  northAt,
  pinAt,
  PLACE,
  point,
  R,
  ringAt,
  SLICE,
} from '../../art/study/address-globe-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const count = (slices: number, size: (i: number, phase: number) => number, phase: number) =>
  Array.from({ length: slices }, (_, i) => size(i, phase)).filter((value) => value > 0.99).length
const seen = (id: string) => ({
  north: count(NORTH, northAt, at(id)),
  east: count(EAST, eastAt, at(id)),
  ring: ringAt(at(id)),
  line: lineAt(at(id)),
  pin: pinAt(at(id)),
})

describe('the globe that opens', () => {
  it('counts in slices of 10 degrees', () => {
    expect(NORTH * SLICE).toBe(PLACE.latitude)
    expect(EAST * SLICE).toBe(PLACE.longitude)
  })

  it('shows at each step what its text says', () => {
    expect(seen('zero')).toEqual({ north: 0, east: 0, ring: 0, line: 0, pin: 0 })
    expect(seen('count-north')).toEqual({ north: 4, east: 0, ring: 0, line: 0, pin: 0 })
    expect(seen('ring')).toEqual({ north: 4, east: 0, ring: 1, line: 0, pin: 0 })
    expect(seen('count-east')).toEqual({ north: 4, east: 5, ring: 1, line: 1, pin: 0 })
    expect(seen('address')).toEqual({ north: 4, east: 5, ring: 1, line: 1, pin: 1 })
  })

  it('has north up, the place on the cut, and east on the right', () => {
    expect(point(90, 0)[1]).toBeCloseTo(R)
    const [x, , z] = point(PLACE.latitude, PLACE.longitude)
    expect(x).toBeGreaterThan(0)
    expect(z).toBeCloseTo(0)
    // The prime meridian is in front of the cut, to the left of the place
    expect(point(0, 0)[2]).toBeGreaterThan(0)
    expect(point(0, 0)[0]).toBeLessThan(point(0, PLACE.longitude)[0])
  })

  it('ends as it starts', () => {
    for (const value of [ringAt, lineAt, pinAt]) expect(value(1)).toBe(value(0))
    expect(count(NORTH, northAt, 1) + count(EAST, eastAt, 1)).toBe(0)
  })
})
