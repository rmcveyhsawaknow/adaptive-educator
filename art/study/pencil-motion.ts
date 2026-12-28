// How a pencil is put together. No three.js. The parts, steps and texts are in content/models/pencil.json. One cycle:
// the finished pencil comes apart, and is then made again: lead, wood, paint, metal band with eraser, and the point.

const { max, min } = Math

/** Goes from 0 to 1 between two moments, slowly at both ends. */
const ease = (phase: number, from: number, to: number) => {
  const t = min(1, max(0, (phase - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** 0 while a part is in its place, 1 while it is away. All parts leave together and come back one by one. */
const away = (phase: number, from: number, to: number) =>
  phase < 0.2 ? ease(phase, 0.08, 0.17) : 1 - ease(phase, from, to)

/** The lead comes first, then the upper wood, the paint, and the metal band with the eraser. */
export const leadAway = (phase: number) => away(phase, 0.26, 0.33)
export const topAway = (phase: number) => away(phase, 0.4, 0.47)
export const paintedAt = (phase: number) => 1 - away(phase, 0.53, 0.63)
export const bandAway = (phase: number) => away(phase, 0.68, 0.75)
export const pointedAt = (phase: number) => 1 - away(phase, 0.82, 0.9)

/** Sizes in meters. A pencil lies along x, with the point at the right. The two pieces of wood meet at y = 0. */
export const PENCIL = { radius: 0.02, lead: 0.0058, left: -0.14, right: 0.14, slope: 0.094 }
/** How thick the pointed pencil can be at a place along x: a cone that ends at the right. */
export const coneAt = (x: number) =>
  max(0, ((PENCIL.right - x) / (PENCIL.right - PENCIL.slope)) * PENCIL.radius)
/** Where the cone is this thick. */
export const placeOf = (radius: number) =>
  PENCIL.right - (radius / PENCIL.radius) * (PENCIL.right - PENCIL.slope)

/**
 * The way of the band and the eraser: first out to the left, then down, and then to a place below the wood. `out` is how
 * far they go to the left, and `rest` how far to the right of their place in the pencil they lie.
 */
export function bandPlace(way: number, out: number, rest: number): [x: number, y: number] {
  const part = (n: number) => min(1, max(0, way * 3 - n))
  return [-out * part(0) + (out + rest) * part(2), -0.062 * part(1)]
}
