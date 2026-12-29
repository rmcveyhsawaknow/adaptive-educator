// How ethylene molecules join a chain of polyethylene, one by one. No three.js.
// The parts, steps and texts are in content/models/polymer-chain.json. Lengths in ångströms.

const { cos, max, min, PI, sin } = Math
export type Point = readonly [number, number, number]

const smooth = (t: number) => t * t * (3 - 2 * t)
const between = (phase: number, from: number, to: number) =>
  smooth(min(max((phase - from) / (to - from), 0), 1))

/** One ångström in the model, in meters */
export const U = 0.0135

/** Bonds in the chain and in ethylene. Angles in degrees. */
export const CHAIN = { cc: 1.54, ch: 1.09, angle: 112, spread: 107 }
export const ETHYLENE = { cc: 1.34, ch: 1.09, angle: 121.5 }

const rad = (degrees: number) => (degrees * PI) / 180
/** The bond of a unit leans this much against the chain. */
export const LEAN = PI / 2 - rad(CHAIN.angle / 2)
/** From one unit to the next */
export const PITCH = 2 * CHAIN.cc * sin(rad(CHAIN.angle / 2))

/** Two carbon and four hydrogen atoms around the middle of their bond, which lies along x. */
export interface Unit {
  carbons: readonly [Point, Point]
  /** Two on the first carbon, then two on the second */
  hydrogens: readonly [Point, Point, Point, Point]
}
export const JOINED: Unit = (() => {
  // In the chain, both hydrogens point away from the bend, one to the front and one to the back
  const [out, side] = [cos(rad(CHAIN.spread / 2)), sin(rad(CHAIN.spread / 2))]
  const at = (end: number, z: number): Point => [
    (end * CHAIN.cc) / 2 + end * CHAIN.ch * out * sin(LEAN),
    end * CHAIN.ch * out * cos(LEAN),
    z * CHAIN.ch * side,
  ]
  return {
    carbons: [
      [-CHAIN.cc / 2, 0, 0],
      [CHAIN.cc / 2, 0, 0],
    ],
    hydrogens: [at(-1, 1), at(-1, -1), at(1, 1), at(1, -1)],
  }
})()
export const FREE: Unit = (() => {
  const [along, side] = [-cos(rad(ETHYLENE.angle)), sin(rad(ETHYLENE.angle))]
  const at = (end: number, z: number): Point => [
    end * (ETHYLENE.cc / 2 + ETHYLENE.ch * along),
    0,
    z * ETHYLENE.ch * side,
  ]
  return {
    carbons: [
      [-ETHYLENE.cc / 2, 0, 0],
      [ETHYLENE.cc / 2, 0, 0],
    ],
    hydrogens: [at(-1, 1), at(-1, -1), at(1, 1), at(1, -1)],
  }
})()

/** Units that are in the chain from the start, and those that join it in one cycle */
export const START = 3
export const ADDED = 4
/** Unit `i` of those that join sets out, is close to the end, and is bonded. */
export const joins = (i: number) => {
  const from = 0.08 + i * 0.15
  return { from, near: from + 0.09, to: from + 0.12 }
}
/** At the end of the cycle the added units vanish, and wait in their row again. */
export const RESET = { from: 0.89, gone: 0.92, back: 0.95, to: 0.98 }

/** How far a unit is on its way to the end of the chain */
export const wayAt = (phase: number, i: number) =>
  phase >= (RESET.gone + RESET.back) / 2 ? 0 : between(phase, joins(i).from, joins(i).near)
/** How far its new bond has formed, and its second bond has opened */
export const bondAt = (phase: number, i: number) =>
  phase >= (RESET.gone + RESET.back) / 2 ? 0 : between(phase, joins(i).near, joins(i).to)
/** The size of an added unit */
export const sizeAt = (phase: number) =>
  1 - between(phase, RESET.from, RESET.gone) + between(phase, RESET.back, RESET.to)
/** Units in the chain */
export const unitsAt = (phase: number) => {
  let units = START
  for (let i = 0; i < ADDED; i++) if (bondAt(phase, i) >= 0.5) units++
  return units
}
/** The free electron at the end is gone for a moment, while it forms a bond and leaves another behind. */
export const electronAt = (phase: number) => {
  let size = sizeAt(phase)
  for (let i = 0; i < ADDED; i++) {
    const bond = bondAt(phase, i)
    size *= bond < 0.5 ? 1 - min(1, bond * 2.5) : min(1, (bond - 0.6) * 2.5) * Number(bond > 0.6)
  }
  return max(size, 0)
}

/** Grams for one mole of units, C₂H₄ */
export const UNIT_MASS = 2 * 12.011 + 4 * 1.008
/** Kilograms for one mole of chains */
export const kilograms = (units: number) => (units * UNIT_MASS) / 1000
