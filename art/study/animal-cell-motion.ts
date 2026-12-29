// The way of a protein through an animal cell, from the copy of its gene to the outside. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/animal-cell.json.

const { cos, max, min, PI, sin } = Math
export type Spot = readonly [number, number, number]

/** 0 before the first phase, 1 after the second, and a soft way between */
export const ramp = (phase: number, from: number, to: number) => {
  const t = min(1, max(0, (phase - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Half the length, height and depth of the cell */
export const CELL = { x: 0.142, y: 0.1, z: 0.085, at: 0.106 }
export const NUCLEUS = { x: -0.058, y: 0.112, r: 0.037 }
/** The rough ER: flat sacs around the nucleus. Middle of each sac as a distance from the middle of the nucleus */
export const ER = { radii: [0.047, 0.0575, 0.068], thick: 0.0074, wall: 0.0011, from: 13, to: 74 }
/** The Golgi: a stack of flat sacs, bent around a point to the right of it */
export const GOLGI = {
  x: 0.142,
  y: 0.105,
  radii: [0.086, 0.078, 0.07, 0.062],
  thick: 0.0056,
  wall: 0.0009,
  half: 21,
}

const RAD = PI / 180
/** A place at the outer sac of the ER */
export const erAt = (degrees: number, r = ER.radii[2]!): Spot => [
  NUCLEUS.x + r * cos(degrees * RAD),
  NUCLEUS.y + r * sin(degrees * RAD),
  0,
]
/** Where the ribosome sits on the outer sac */
export const SEAT = 34
export const RIBOSOME_OUT = ER.radii[2]! + ER.thick / 2 + 0.0034
export const VESICLE = 0.0068

const mix = (a: Spot, b: Spot, t: number): Spot => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
/** A place on a way through several spots, at a share of it from 0 to 1. All legs take the same time. */
export function onWay(way: readonly Spot[], t: number): Spot {
  const leg = min(way.length - 2, max(0, Math.floor(t * (way.length - 1))))
  return mix(way[leg]!, way[leg + 1]!, t * (way.length - 1) - leg)
}

// --- The copy of the gene goes out through a pore, between the sacs, and up to the ribosome.
export const COPY_WAY: readonly Spot[] = [
  [NUCLEUS.x + 0.008, NUCLEUS.y, 0],
  [NUCLEUS.x + NUCLEUS.r, NUCLEUS.y, 0],
  [NUCLEUS.x + 0.06, NUCLEUS.y, 0],
  [NUCLEUS.x + 0.082, NUCLEUS.y + 0.012, 0],
  erAt(SEAT, RIBOSOME_OUT),
]
export const copyAt = (phase: number) => onWay(COPY_WAY, ramp(phase, 0.02, 0.17))

/** It goes lengthwise through the pore, and then lies along the sac. In degrees */
export const copyTurn = (phase: number) => -90 + 124 * ramp(phase, 0.095, 0.16)
/** The copy is worn out after some time. */
export const copyScale = (phase: number) => ramp(phase, 0, 0.02) * (1 - ramp(phase, 0.45, 0.5))

// --- The protein grows inside the sac, slides to its end, and goes on in a vesicle.
export const BUD = erAt(ER.from - 8)
export const GATE: Spot = [GOLGI.x - GOLGI.radii[0]! - 0.004, GOLGI.y + 0.002, 0]
export const LEAVE: Spot = [GOLGI.x - GOLGI.radii[3]! + 0.011, GOLGI.y, 0]
export const DOCK: Spot = [CELL.x - 0.0085, GOLGI.y, 0]
export const grownAt = (phase: number) => ramp(phase, 0.19, 0.33)
export function cargoAt(phase: number): Spot {
  if (phase < 0.42) return erAt(SEAT + (ER.from + 3 - SEAT) * ramp(phase, 0.33, 0.42))
  if (phase < 0.46) return mix(erAt(ER.from + 3), BUD, ramp(phase, 0.42, 0.46))
  if (phase < 0.58) return mix(BUD, GATE, ramp(phase, 0.46, 0.58))
  if (phase < 0.72) return mix(GATE, LEAVE, ramp(phase, 0.58, 0.72))
  if (phase < 0.86) return mix(LEAVE, DOCK, ramp(phase, 0.74, 0.86))
  return mix(DOCK, [CELL.x + 0.02, GOLGI.y, 0], ramp(phase, 0.88, 0.96))
}
/** How large each of the two vesicles is, as a share */
export const firstVesicle = (phase: number) => ramp(phase, 0.42, 0.46) * (1 - ramp(phase, 0.575, 0.595))
export const secondVesicle = (phase: number) => ramp(phase, 0.7, 0.74) * (1 - ramp(phase, 0.88, 0.95))
/** It lies against the cell membrane as it gets smaller and melts in. */
export const secondAt = (phase: number): Spot =>
  phase < 0.86 ? cargoAt(phase) : [CELL.x - 0.0018 - VESICLE * secondVesicle(phase), GOLGI.y, 0]
/** At the end the protein is gone, so that the story can start again. */
export const staysAt = (phase: number) => 1 - ramp(phase, 0.97, 1)
/** The Golgi puts the last touch on the protein. */
export const finishedAt = (phase: number) => ramp(phase, 0.61, 0.69)

/** The pump: three sodium ions go out and two potassium ions come in for one ATP. */
export const [SODIUM, POTASSIUM] = [3, 2]
