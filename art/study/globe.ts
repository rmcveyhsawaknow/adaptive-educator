// The land of the Earth on a ball, for study models of a globe. The coasts are the same as on the globe in the rooms.
import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three'
import { LAND } from '../../src/env/places/land.ts'

export type Spot = readonly [number, number]

/** Where a latitude and a longitude lie, at a distance from the middle of the globe. */
export type Place = (
  latitude: number,
  longitude: number,
  radius: number,
) => readonly [number, number, number]

/** The outlines of the land, each point as longitude and latitude. */
export function outlines(): Spot[][] {
  return LAND.split('M')
    .slice(1)
    .map((path) => {
      const [x0, y0, ...steps] = (path.match(/-?\d+/g) ?? []).map(Number)
      let [x, y] = [x0!, y0!]
      const spots: Spot[] = [[x, y]]
      for (let i = 0; i + 1 < steps.length; i += 2) {
        x += steps[i]!
        y += steps[i + 1]!
        spots.push([x, y])
      }
      return spots.map(([a, b]) => [a / 5 - 180, 90 - b / 5] as const)
    })
}

/** If a spot lies inside an outline. */
export const holds = (outline: readonly Spot[], [x, y]: Spot) =>
  outline.reduce((inside, [ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length]!
    return ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay) ? !inside : inside
  }, false)

/** What is left of an outline on one side of a line of the grid. */
function clip(spots: readonly Spot[], axis: 0 | 1, at: number, side: 1 | -1): Spot[] {
  const made: Spot[] = []
  spots.forEach((a, i) => {
    const b = spots[(i + 1) % spots.length]!
    const [da, db] = [(a[axis] - at) * side, (b[axis] - at) * side]
    if (da >= 0) made.push(a)
    if (da * db < 0) {
      const t = da / (da - db)
      made.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  })
  return made
}

/** Outlines on the globe as a thin skin, cut into small fields so that it follows the curve. */
export function skin(
  all: readonly Spot[][],
  field: number,
  radius: number,
  smallest: number,
  point: Place,
): BufferGeometry {
  const corners: number[] = []
  for (const outline of all) {
    const [xs, ys] = [outline.map((s) => s[0]), outline.map((s) => s[1])]
    const wide = Math.max(...xs) - Math.min(...xs)
    if (wide * (Math.max(...ys) - Math.min(...ys)) < smallest) continue
    for (let x = Math.floor(Math.min(...xs) / field) * field; x < Math.max(...xs); x += field) {
      const strip = clip(clip(outline, 0, x, 1), 0, x + field, -1)
      if (strip.length < 3) continue
      for (let y = Math.floor(Math.min(...ys) / field) * field; y < Math.max(...ys); y += field) {
        const piece = clip(clip(strip, 1, y, 1), 1, y + field, -1)
        const spots = piece.filter((s, i) => {
          const next = piece[(i + 1) % piece.length]!
          return Math.hypot(s[0] - next[0], s[1] - next[1]) > 1e-6
        })
        if (spots.length < 3) continue
        const flat = spots.map(([a, b]) => new Vector2(a, b))
        if (ShapeUtils.isClockWise(flat)) {
          flat.reverse()
          spots.reverse()
        }
        for (const face of ShapeUtils.triangulateShape(flat, []))
          for (const i of face) corners.push(...point(spots[i]![1], spots[i]![0], radius))
      }
    }
  }
  const made = new BufferGeometry()
  const places = new Float32Array(corners)
  made.setAttribute('position', new BufferAttribute(places, 3))
  made.setAttribute(
    'normal',
    new BufferAttribute(
      places.map((value) => value / radius),
      3,
    ),
  )
  return made
}
