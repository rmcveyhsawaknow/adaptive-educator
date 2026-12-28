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

/** It rains. */
export const rainAt = (phase: number) => phase > 0.02 && phase < 0.35
/** How often the drops have fallen by their own distance. */
export const FALL = 22
export const LAP = 0.05
export const fallAt = (phase: number) => ((phase + 1e-7) % LAP) / LAP

/** The water from the roof runs through the pipe and over the stones: how far its front and its end have come. */
export const frontAt = (phase: number) => between(phase, 0.05, 0.1)
export const tailAt = (phase: number) => between(phase, 0.38, 0.44)

/** How high the water stands: at the top, as deep as it gets, and at the bottom. */
export const FULL = -1.6
export const EMPTY = -BOWL.depth + MULCH
export function levelAt(phase: number): number {
  const up = smooth(between(phase, 0.1, 0.38))
  const down = between(phase, 0.44, 0.76)
  return mix(EMPTY, FULL, min(up, 1 - down))
}

/** The water in the soil goes down in groups, one after the other. */
export const GROUPS = 6
export const seepAt = (group: number, phase: number) =>
  between(phase, 0.3 + group * 0.07, 0.52 + group * 0.07)
/** The roots take up water from the soil. */
export const SIPS = 3
export const sipAt = (sip: number, phase: number) => between(phase, 0.6 + sip * 0.07, 0.74 + sip * 0.07)
/** Vapor leaves the plants. */
export const PUFFS = 3
export const puffAt = (puff: number, phase: number) =>
  between(phase, 0.72 + puff * 0.07, 0.84 + puff * 0.07)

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
  const sunk = smooth(between(phase, 0.38, 0.56))
  const float = max(levelAt(phase) - 1, low)
  return {
    at: [
      mix(INLET[0], x, way),
      mix(mix(INLET[1], float, min(1, way * 2)), low, sunk),
      mix(INLET[2], z, way),
    ],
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
  const down = (1 - way) * plant.deep * 0.8
  return [x + 3 * sin((down / plant.deep) * PI), y - down - 1, z + 3.5]
}
