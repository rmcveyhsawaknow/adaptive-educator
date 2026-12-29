// The way of carbon through a leaf cell: in as carbon dioxide, on as sugar, and then into the wall or out again.
// No three.js. Lengths in meters. The parts, steps and texts are in content/models/plant-cell.json.
import { ramp, type Spot } from './animal-cell-motion.ts'

/** Half the length, height and depth of the cell, with its wall */
export const CELL = { x: 0.15, y: 0.103, z: 0.076, at: 0.106, wall: 0.0115 }
export const CHLOROPLAST = { x: -0.072, y: 0.146, half: [0.053, 0.0275, 0.029] as const }
export const MITO = { x: 0.066, y: 0.15, long: 0.043, wide: 0.02 }
export const VACUOLE = { x: 0.056, y: 0.064, half: [0.071, 0.045, 0.05] as const }
export const NUCLEUS = { x: -0.093, y: 0.061, r: 0.028 }

/** Everything that travels does so in front of the cut face. */
const FRONT = 0.007
/** Sugar and ATP pass in front of the others. */
const NEAR = 0.0135
/** The chain of sugars in the wall. The new one goes to its end. */
export const CHAIN = {
  from: -0.076,
  step: 0.012,
  count: 5,
  y: CELL.at - CELL.y + CELL.wall / 2,
  z: 0.0024,
}
export const JOINS: Spot = [CHAIN.from + CHAIN.step * CHAIN.count, CHAIN.y, CHAIN.z]

/** How many of each are drawn. Two sugars are built, and one of them is broken down again. */
export const DRAWN = {
  carbonDioxideIn: 12,
  waterIn: 12,
  oxygenOut: 6,
  oxygenOver: 6,
  carbonDioxideBack: 6,
  waterBack: 6,
}

const mix = (a: Spot, b: Spot, t: number): Spot => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
/** Through a list of places, each reached at its moment */
const past = (phase: number, stops: readonly (readonly [number, Spot])[]): Spot => {
  const next = stops.findIndex(([moment]) => phase < moment)
  if (next === 0) return stops[0]![1]
  if (next < 0) return stops.at(-1)![1]
  const [from, a] = stops[next - 1]!
  const [to, b] = stops[next]!
  return mix(a, b, ramp(phase, from, to))
}
const seen = (phase: number, from: number, full: number, fade: number, gone: number) =>
  ramp(phase, from, full) * (1 - ramp(phase, fade, gone))

const { x: cx, y: cy } = CHLOROPLAST
export const travel = (phase: number) => ({
  light: { at: [0, 0, 0] as Spot, size: seen(phase, 0.02, 0.05, 0.29, 0.33) },
  carbonDioxideIn: {
    at: past(phase, [
      [0.02, [-0.192, cy + 0.0125, FRONT]],
      [0.17, [cx - 0.004, cy + 0.0125, FRONT]],
    ]),
    size: seen(phase, 0, 0.03, 0.17, 0.25),
  },
  waterIn: {
    at: past(phase, [
      [0.02, [-0.192, cy - 0.0135, FRONT]],
      [0.17, [cx - 0.004, cy - 0.0135, FRONT]],
    ]),
    size: seen(phase, 0, 0.03, 0.17, 0.25),
  },
  sugarToWall: {
    at: past(phase, [
      [0.33, [cx - 0.014, cy, NEAR]],
      [0.4, [-0.048, 0.106, NEAR]],
      [0.52, JOINS],
    ]),
    size: seen(phase, 0.19, 0.27, 0.97, 1),
  },
  sugarToPower: {
    at: past(phase, [
      [0.33, [cx + 0.012, cy, NEAR]],
      [0.42, [0.005, cy + 0.01, NEAR]],
      [0.57, [0.005, cy + 0.01, NEAR]],
      [0.68, [MITO.x + 0.02, MITO.y, NEAR]],
    ]),
    size: seen(phase, 0.19, 0.27, 0.69, 0.76),
  },
  oxygenOut: {
    at: past(phase, [
      [0.29, [cx - 0.03, cy + 0.005, FRONT]],
      [0.45, [-0.2, cy + 0.02, FRONT]],
    ]),
    size: seen(phase, 0.2, 0.28, 0.42, 0.47),
  },
  oxygenOver: {
    at: past(phase, [
      [0.33, [cx + 0.03, cy + 0.003, FRONT]],
      [0.42, [0.005, cy - 0.022, FRONT]],
      [0.57, [0.005, cy - 0.022, FRONT]],
      [0.68, [MITO.x - 0.013, MITO.y, FRONT]],
    ]),
    size: seen(phase, 0.2, 0.28, 0.69, 0.76),
  },
  carbonDioxideBack: {
    at: past(phase, [
      [0.82, [MITO.x + 0.012, MITO.y + 0.009, FRONT]],
      [0.96, [0.192, MITO.y + 0.012, FRONT]],
    ]),
    size: seen(phase, 0.71, 0.78, 0.96, 0.99),
  },
  waterBack: {
    at: past(phase, [
      [0.82, [MITO.x + 0.012, MITO.y - 0.009, FRONT]],
      [0.96, [0.192, MITO.y - 0.012, FRONT]],
    ]),
    size: seen(phase, 0.71, 0.78, 0.96, 0.99),
  },
  atp: {
    at: past(phase, [
      [0.82, [MITO.x - 0.029, MITO.y, NEAR]],
      [0.94, [-0.024, 0.075, NEAR]],
    ]),
    size: seen(phase, 0.71, 0.79, 0.95, 0.99),
  },
})
export type Traveler = keyof ReturnType<typeof travel>

/** Atoms that can be seen at a moment, when every group is there in full */
export const ATOMS = {
  carbonDioxide: { C: 1, H: 0, O: 2 },
  water: { C: 0, H: 2, O: 1 },
  oxygen: { C: 0, H: 0, O: 2 },
  sugar: { C: 6, H: 12, O: 6 },
}
