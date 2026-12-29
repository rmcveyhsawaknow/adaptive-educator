// A rain garden during a storm and in the days after it: how high the water stands, and how it leaves. No three.js.
// Lengths are in millimeters of the model, with y up, the ground at y = 0, the roof at -x and the cut at z = 0. The
// parts, steps and texts are in content/models/rain-garden.json.
const { abs, hypot, max, min, PI, sin } = Math

export type Place = readonly [number, number, number]

/** Half of the block along x and z, the top of the wet sand, and the lowest place. */
export const [WIDE, DEEP, SAND, FLOOR] = [100, 42, -70, -90]
/** The hollow: half of its length and width, and how deep it is before the mulch comes in. */
export const BOWL = { x: 6, wide: 58, deep: 35, depth: 13 }
export const MULCH = 3
/** How deep the loose garden soil goes below the hollow. */
export const LOOSE = 30

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))

/** How far a place is from the middle of the hollow: 1 at its edge. */
export const edgeAt = (x: number, z: number) => hypot((x - BOWL.x) / BOWL.wide, z / BOWL.deep)
/** The ground: flat, with the hollow, and with a low bank on the side away from the house. */
export function groundAt(x: number, z: number): number {
  const bank = 3.5 * smooth(1 - abs(x - 74) / 13)
  return bank - BOWL.depth * (1 - smooth((edgeAt(x, z) - 0.5) / 0.5))
}
/** The lower side of the loose garden soil. Outside of the hollow, it is the ground itself. */
export const looseAt = (x: number, z: number) => groundAt(x, z) - LOOSE * smooth((1 - edgeAt(x, z)) * 3.2)
/** The top of the mulch, which ends just inside the edge of the hollow. */
export const mulchAt = (x: number, z: number) =>
  groundAt(x, z) + max(MULCH * min(1, (0.97 - edgeAt(x, z)) * 6), -0.5)

/** The slope of the roof, which a drop meets before the ground. */
export const ROOF = { x: [-100, -77], y: [59.5, 49.5], z: [-41, -3] } as const
/** Where a drop of rain ends: on the roof, on the grass, or in the hollow, where the pool will be. */
export function landAt(x: number, z: number): number {
  const { x: across, y, z: along } = ROOF
  if (x < across[1] && z > along[0] && z < along[1])
    return mix(y[0], y[1], (x - across[0]) / (across[1] - across[0]))
  return edgeAt(x, z) < 1 ? max(mulchAt(x, z), -5) : groundAt(x, z)
}
/** It rains. The first drops come down in the first lap, and the last ones run out in the last lap. */
export const LAPS = 8
export const rainAt = (phase: number) => phase > 0 && phase < LAPS * LAP
export const startAt = (phase: number) => 1 - between(phase, 0, LAP)
export const stopAt = (phase: number) => between(phase, (LAPS - 1) * LAP, LAPS * LAP)
/** How often the drops have fallen by the distance to the next one. */
export const FALL = 22
export const LAP = 0.05
export const fallAt = (phase: number) =>
  phase < LAP || phase >= (LAPS - 1) * LAP - 1e-7 ? 0 : ((phase + 1e-7) % LAP) / LAP

/** The water from the roof runs through the pipe and over the stones: how far its front and its end have come. */
export const frontAt = (phase: number) => between(phase, 0.05, 0.1)
export const tailAt = (phase: number) => between(phase, 0.4, 0.46)

/** How high the water stands: at the top, as deep as it gets, and at the bottom. */
export const FULL = -1.6
export const EMPTY = -BOWL.depth + MULCH
export function levelAt(phase: number): number {
  const up = smooth(between(phase, 0.1, 0.38))
  const down = between(phase, 0.46, 0.78)
  return mix(EMPTY, FULL, min(up, 1 - down))
}

/** The water in the soil goes down in groups, one after the other. */
export const GROUPS = 5
/** How high a group is at the start and at the end of its way. */
export const SEEP = [-20, -80] as const
export const seepAt = (group: number, phase: number) =>
  between(phase, 0.5 + group * 0.04, 0.71 + group * 0.04)
/** The roots take up water from the soil. */
export const SIPS = 3
export const sipAt = (sip: number, phase: number) => between(phase, 0.62 + sip * 0.06, 0.75 + sip * 0.06)
/** Vapor leaves the plants. */
export const PUFFS = 3
export const puffAt = (puff: number, phase: number) =>
  between(phase, 0.74 + puff * 0.06, 0.86 + puff * 0.06)

/** Dirt comes in with the water, spreads out, sinks and stays on the mulch. */
export const HEAPS = 3
export const heapSpot = (heap: number): Place => {
  const [x, z] = [BOWL.x - 22 + 20 * heap, -9 - 5 * (heap % 2)]
  return [x, mulchAt(x, z) + 0.4, z]
}
const INLET: Place = [-52, 0.5, -10]
export function heapAt(heap: number, phase: number): { at: Place; size: number } {
  const way = between(phase, 0.12 + heap * 0.05, 0.28 + heap * 0.05)
  const [x, low, z] = heapSpot(heap)
  const sunk = smooth(between(phase, 0.4, 0.56))
  const float = max(levelAt(phase) - 1, low)
  // On its way it never goes below what it floats over
  const [nowX, nowZ] = [mix(INLET[0], x, way), mix(INLET[2], z, way)]
  const bed = (edgeAt(nowX, nowZ) < 1 ? mulchAt(nowX, nowZ) : groundAt(nowX, nowZ)) + 0.4
  return {
    at: [nowX, max(bed, mix(mix(INLET[1], float, min(1, way * 2)), low, sunk)), nowZ],
    size: smooth(way * 5) * (1 - smooth(between(phase, 0.96, 0.985))),
  }
}

/** The plants: their place, their kind and how tall they are. */
export type Kind = 'grass' | 'flower' | 'sedge'
export const PLANTS: readonly { x: number; z: number; kind: Kind; tall: number; deep: number }[] = [
  { x: -30, z: -16, kind: 'grass', tall: 40, deep: 21 },
  { x: -12, z: -10, kind: 'flower', tall: 38, deep: 24 },
  { x: 8, z: -20, kind: 'grass', tall: 46, deep: 27 },
  { x: 25, z: -9, kind: 'flower', tall: 34, deep: 25 },
  { x: 45, z: -15, kind: 'sedge', tall: 26, deep: 18 },
  { x: -22, z: 15, kind: 'sedge', tall: 24, deep: 18 },
  { x: 4, z: 17, kind: 'flower', tall: 30, deep: 22 },
  { x: 36, z: 16, kind: 'grass', tall: 36, deep: 24 },
]
export const footOf = ({ x, z }: { x: number; z: number }): Place => [x, groundAt(x, z), z]
/** The way of a sip of water: from the soil along the root to the foot of a plant behind the cut. */
export const sipSpot = (sip: number, way: number): Place => {
  const plant = PLANTS[sip * 2 - (sip ? 1 : 0)]!
  const [x, y, z] = footOf(plant)
  const down = (1 - way) * (plant.deep - 9)
  return [x + 3 * sin((down / plant.deep) * PI), y - down - 8, z + 3.5]
}
