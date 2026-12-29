// A block of the ground with tilted layers, a fault, a dike and younger layers on top, and how it came to be.
// No three.js. Lengths are in millimeters of the model: x along the block, y up, and the cut near z = 0. The parts, steps
// and texts are in content/models/tilted-layers.json.
const { atan2, max, min, PI, tan } = Math

export type Spot = readonly [x: number, y: number]
/** Which side of the fault: -1 is the left one, which stays, and 1 is the right one, which slips down */
export type Side = -1 | 1

/** Half of the block along x and z, its floor, and the height at which it was worn flat */
export const [WIDE, DEEP, FLOOR, WORN] = [46, 24, -46, -4]
/** How far the layers tilt. They go down to the left. */
export const TILT = (25 * PI) / 180
/** The fault goes down to the right, this many millimeters aside for each one down. It is at ACROSS where the block is worn. */
export const [LEAN, ACROSS] = [tan((25 * PI) / 180), 12]
/** How far the right side slips down along the fault, measured straight down */
export const SLIP = 12
/** A gap between both sides, so that a point tells on which side it is */
export const GAP = 0.04

/** The old layers from the lowest one up, with the heights of their lower and upper face before they tilted */
export const BEDS = [
  { part: 'limestone', from: -20, to: -8 },
  { part: 'shale', from: -8, to: 0 },
  { part: 'sandstone', from: 0, to: 12 },
  { part: 'mudstone', from: 12, to: 18 },
] as const
/** The young layers, which lie flat on the worn ones */
export const YOUNG = [
  { part: 'conglomerate', from: WORN, to: 1 },
  { part: 'young-sandstone', from: 1, to: 8 },
] as const
export const TOP = 8

export const faultAt = (y: number) => ACROSS + (WORN - y) * LEAN
export const sideOf = ([x, y]: Spot): Side => (x > faultAt(y) + GAP / 2 ? 1 : -1)

/** How far a point is from the outer wall to the fault, from 0 to 1. This stays the same while the fault slips. */
const shareAt = ([x, y]: Spot, side: Side) => (x - side * WIDE) / (faultAt(y) - side * WIDE)
const placeOf = (share: number, side: Side, height: (x: number) => number): Spot => {
  // The fault leans, so x and y depend on each other
  let y = 0
  let x = 0
  for (let i = 0; i < 40; i++) {
    x = side * WIDE + share * (faultAt(y) - side * WIDE)
    y = height(x)
  }
  return [x, y]
}
interface Stage {
  slip?: number
  worn?: number
}
const heightOf = (flat: number, side: Side, { slip = 1, worn = Infinity }: Stage) => {
  const down = side > 0 ? slip * SLIP * (1 + LEAN * tan(TILT)) : 0
  return (x: number) => min(flat + x * tan(TILT) - down, worn)
}
/** Where a place in a layer ends up: tilted, then slipped by a share, then worn down to a height. */
export function moved(flat: Spot, stage: Stage = {}): Spot {
  const side = sideOf(flat)
  return placeOf(shareAt(flat, side), side, heightOf(flat[1], side, stage))
}
/** The same for the base rock. Its floor stays flat, and what lies between moves along by its share of the height. */
export function movedBase(flat: Spot, stage: Stage = {}): Spot {
  const side = sideOf(flat)
  const top = heightOf(BEDS[0].from, side, stage)
  const share = (flat[1] - FLOOR) / (BEDS[0].from - FLOOR)
  return placeOf(shareAt(flat, side), side, (x) => FLOOR + share * (top(x) - FLOOR))
}
/** The heights to which the block is worn, one after the other */
export const WEAR = [30, 18, 7, WORN] as const

/** The dike leans to the left on its way up, and cuts through the layers and the fault. */
export const DIKE = { at: 18, lean: -0.12, half: 1.5, top: 20 } as const
export const dikeAt = (y: number) => DIKE.at + (y - WORN) * DIKE.lean

// --- Time. The block as it is today is shown at the start and at the end of the cycle ---
export const FRAMES = 200
export const TODAY = 0.84
export const BEGIN = 0.04
/** Moments at which the picture changes at once */
export const JUMPS = [BEGIN, TODAY]
const smooth = (t: number) => t * t * (3 - 2 * t)
const between = (phase: number, from: number, to: number) =>
  smooth(min(max((phase - from) / (to - from), 0), 1))
export const isToday = (phase: number) => phase < BEGIN || phase >= TODAY
/** How much of an old layer has been laid down, from 0 to 1 */
export const laidAt = (bed: number, phase: number) =>
  isToday(phase) ? 1 : between(phase, 0.05 + bed * 0.035, 0.08 + bed * 0.035)
export const tiltAt = (phase: number) => (isToday(phase) ? 1 : between(phase, 0.22, 0.3))
export const slipAt = (phase: number) => (isToday(phase) ? 1 : between(phase, 0.36, 0.44))
export const dikeUpAt = (phase: number) => (isToday(phase) ? 1 : between(phase, 0.49, 0.56))
/** How far it is worn: 0 is not at all, and each whole number is one height of WEAR */
export const wornAt = (phase: number) =>
  isToday(phase) ? WEAR.length : (WEAR.length * min(max(phase - 0.6, 0), 0.08)) / 0.08
export const youngAt = (bed: number, phase: number) =>
  isToday(phase) ? 1 : between(phase, 0.69 + bed * 0.05, 0.73 + bed * 0.05)
/** The weight of each shape: tilted, slipped, and worn to each height. Shapes follow one another. */
export function weightsAt(phase: number): number[] {
  const [tilt, slip, worn] = [tiltAt(phase), slipAt(phase), wornAt(phase)]
  const wear = WEAR.map((_, i) => max(0, 1 - Math.abs(worn - i - 1)))
  const slipped = worn > 0 ? max(0, 1 - worn) : slip
  return [worn > 0 ? 0 : tilt - slip, slipped, ...wear]
}

/** Drops of water in the sandstone on the left. They go down along the layer, toward the well. */
export const DROPS = 6
export const WELL = { x: -38, to: -12.5 } as const
/** The middle of the sandstone on the left */
export const middle = (x: number) => 6 + x * tan(TILT)
export const [RAIN, FOOT] = [-22, WELL.x + 1.6]
export function dropAt(drop: number, phase: number): { x: number; y: number; size: number } {
  const time = (phase - TODAY + 1) % 1
  const way = ((time / (1 - TODAY + BEGIN)) * 2 + drop / DROPS) % 1
  const x = RAIN + (FOOT - RAIN) * way
  return { x, y: middle(x), size: isToday(phase) ? min(1, way * 8, (1 - way) * 8) : 0 }
}
export const TURN = atan2(tan(TILT), 1)

/** How deep one has to drill to the sandstone, so many meters down the slope from where it comes up. The ground is flat. */
export const depthAt = (meters: number) => meters * tan(TILT)
