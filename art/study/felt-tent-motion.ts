// How a ger is taken down and put up again. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/felt-tent.json. The model is about 1:20. Each amount is 1 while a part stands in its place.

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}
const there = (downFrom: number, downTo: number, upFrom: number, upTo: number) => (phase: number) =>
  1 - smooth(phase, downFrom, downTo) + smooth(phase, upFrom, upTo)

export const bedsAt = there(0.13, 0.18, 0.95, 0.99)
export const roofFeltAt = there(0.18, 0.26, 0.93, 0.98)
export const wallFeltAt = there(0.23, 0.31, 0.9, 0.95)
export const polesAt = there(0.36, 0.44, 0.84, 0.89)
export const crownAt = there(0.43, 0.5, 0.79, 0.84)
export const wallAt = there(0.53, 0.63, 0.73, 0.79)
/** Smoke rises only while someone is at home. */
export const smokeAt = there(0.1, 0.14, 0.985, 1)
