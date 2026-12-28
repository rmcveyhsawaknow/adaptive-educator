import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { fanOutOnGlobe } from '../../src/env/places/globe-pins'
import { fanOut } from '../../src/env/places/pins'

const closest = (points: { x: number; y: number }[]) =>
  Math.min(...points.flatMap((a, i) => points.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))))

describe('pins on a map', () => {
  it('leaves pins alone that have room', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ]
    expect(fanOut(points, 10)).toEqual(points)
  })

  it('moves two close pins apart, each to its own side', () => {
    const [a, b] = fanOut(
      [
        { x: -1, y: 0 },
        { x: 1, y: 0 },
      ],
      6,
    )
    expect(a!.x).toBeCloseTo(-3)
    expect(b!.x).toBeCloseTo(3)
  })

  it.each([2, 3, 5, 8])('keeps %i pins apart, also in one place or in a row', (count) => {
    const same = Array.from({ length: count }, () => ({ x: 4, y: 4 }))
    const row = Array.from({ length: count }, (_, i) => ({ x: i * 3, y: 0 }))
    for (const points of [same, row]) expect(closest(fanOut(points, 5))).toBeGreaterThan(4.99)
  })

  it.each([
    ['Sydney and Canberra', [-33.9, 151.2], [-35.3, 149.1]],
    ['Anchorage and Fairbanks', [61.2, -149.9], [64.8, -147.7]],
    ['both sides of the date line', [0, 179.9], [0, -179.9]],
    ['two at the pole', [90, 0], [90, 90]],
  ])('keeps pins apart on the globe: %s', (_, ...places) => {
    const points = places.map(([latitude, longitude]) =>
      new Vector3().setFromSphericalCoords(
        1,
        ((90 - latitude!) * Math.PI) / 180,
        (longitude! * Math.PI) / 180,
      ),
    )
    const [a, b] = fanOutOnGlobe(points, 0.1)
    expect(a!.angleTo(b!)).toBeGreaterThan(0.0999)
    for (const [i, head] of [a!, b!].entries()) expect(head.angleTo(points[i]!)).toBeLessThan(0.1)
  })
})
