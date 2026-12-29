// A block of soil in a long rain and the days after it: where its layers lie, and how water moves down through them.
// No three.js. Lengths are in millimeters of the model, with y up, the ground at y = 0 and the cut at z = 0. One
// centimeter of real depth is DEEP millimeters. Parts, steps and texts are in content/models/soil-profile.json.
const { max, min, sin } = Math

export type Place = readonly [number, number, number]

/** Half of the block along x and z, and the millimeters of the model for one centimeter of soil. */
export const [WIDE, THICK, DEEP] = [75, 42, 1.2]
/** How deep each layer ends, in centimeters of real soil. */
export const ENDS = { litter: 4, topsoil: 30, subsoil: 80, wet: 115, parent: 130, rock: 150 } as const
export type Layer = keyof typeof ENDS
/** How deep the picture shows the soil moist after the rain, in centimeters. It is the start of the reading. */
export const MOIST = 15

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))

/** The ground slopes down a little, to the right. */
export const groundAt = (x: number, z: number) => -0.025 * x + 0.35 * sin(x * 0.19 + z * 0.11)
/** The lower side of a layer. Real borders are wavy. */
export function endOf(layer: Layer, x: number, z: number): number {
  const depth = -ENDS[layer] * DEEP
  if (layer === 'litter') return groundAt(x, z) + depth
  if (layer === 'rock') return depth
  if (layer === 'wet') return depth
  const seed = { topsoil: 1, subsoil: 2.6, parent: 4.1 }[layer]
  const swing = { topsoil: 1.8, subsoil: 2.8, parent: 2.2 }[layer]
  return depth + swing * (0.6 * sin(x * 0.07 + seed + z * 0.03) + 0.4 * sin(x * 0.19 + 2 * seed))
}

/** It rains from the first lap to the last one. */
export const [LAP, LAPS, FALL, SKY] = [0.05, 9, 20, 58]
export const RAIN_ENDS = LAP * LAPS
export const isRaining = (phase: number) => phase > 0 && phase < RAIN_ENDS
export const startAt = (phase: number) => 1 - between(phase, 0, LAP)
export const stopAt = (phase: number) => between(phase, RAIN_ENDS - LAP, RAIN_ENDS)
export const fallAt = (phase: number) =>
  phase < LAP || phase >= RAIN_ENDS - LAP - 1e-7 ? 0 : ((phase + 1e-7) % LAP) / LAP

/** The moist layer grows while it rains and a little after. At the end of the cycle the soil dries again. */
export const moistAt = (phase: number) =>
  smooth(between(phase, 0.04, 0.4)) * (1 - smooth(between(phase, 0.95, 0.995)))

/** Water runs off over the ground only when the rain is faster than the soil can take it in. */
export const FILMS = 3
const RUN = [0.33, 0.47] as const
export function runAt(film: number, phase: number): number {
  if (phase <= RUN[0] || phase >= RUN[1]) return 0
  const lap = 0.07
  return ((((phase - RUN[0]) / lap + film / FILMS) % 1) + 1) % 1
}
/** When the water that runs off grows and goes. */
export const runs = (phase: number) => smooth(between(phase, RUN[0], RUN[0] + 0.03)) * (1 - smooth(between(phase, RUN[1] - 0.03, RUN[1]))) // prettier-ignore

/** The burrow of an earthworm, from the ground down into the subsoil. */
export const BURROW: readonly Place[] = [
  [26, -0.6, 0.6],
  [27.5, -14, 0.6],
  [25, -32, 0.6],
  [27, -52, 0.6],
  [24.5, -74, 0.6],
  [25.5, -91, 0.6],
]
/** A place along a line of points: 0 at its start, 1 at its end. */
export function along(line: readonly Place[], share: number): Place {
  const at = clamp(share) * (line.length - 1)
  const i = min(Math.floor(at), line.length - 2)
  const [a, b] = [line[i]!, line[i + 1]!]
  return [mix(a[0], b[0], at - i), mix(a[1], b[1], at - i), mix(a[2], b[2], at - i)]
}
/** Drops that run down the burrow, one after the other. */
export const FAST = 4
export const fastAt = (drop: number, phase: number) => between(phase, 0.2 + drop * 0.06, 0.29 + drop * 0.06)

/** Drops that sink through the small gaps: their place along x, and whether a root takes them up. */
export const SLOW: readonly { x: number; drunk: boolean }[] = [
  { x: -58, drunk: false },
  { x: -46, drunk: true },
  { x: -32, drunk: false },
  { x: -19, drunk: true },
  { x: -7, drunk: false },
  { x: 7, drunk: true },
  { x: 42, drunk: false },
  { x: 53, drunk: true },
  { x: 64, drunk: false },
]
/** The way of a drop that nobody drinks: phase and depth in centimeters. It rests in the small gaps of the topsoil,
 * runs on when more rain comes, and slows down in the clay of the subsoil. */
export const WAY: readonly (readonly [number, number])[] = [
  [0.08, 1],
  [0.28, 12],
  [0.4, 14],
  [0.46, 28],
  [0.82, 80],
  [0.87, 118],
]
/** How much later each drop goes than the first one. */
export const lateOf = (drop: number) => ((drop * 5) % 9) * 0.0075
/** Where a drop of water in the soil is, and how large: 0 when it is not there. */
export function slowAt(drop: number, phase: number): { at: Place; size: number } {
  const { x, drunk } = SLOW[drop]!
  const now = phase - lateOf(drop)
  const i = clamp(WAY.filter(([when]) => when <= now).length - 1, 0, WAY.length - 2)
  const [a, b] = [WAY[i]!, WAY[i + 1]!]
  const depth = mix(a[1], b[1], between(now, a[0], b[0]))
  // A root takes the drop up while the rest moves on: it stays at one depth, and gets smaller
  const held = drunk ? min(depth, 22) : depth
  const born = smooth(between(now, WAY[0]![0], WAY[0]![0] + 0.03))
  const gone = drunk ? smooth(between(now, 0.55, 0.7)) : smooth(between(now, 0.9, 0.93))
  return { at: [x + 1.2 * sin(depth * 0.35 + drop), -held * DEEP, 2.6], size: born * (1 - gone) }
}

/** The plants: where they stand, how tall they are, and how deep their roots go, in millimeters. */
export const TUFTS: readonly { x: number; z: number; tall: number; deep: number }[] = [
  { x: -60, z: -12, tall: 30, deep: 62 },
  { x: -42, z: -22, tall: 34, deep: 78 },
  { x: -24, z: -10, tall: 31, deep: 70 },
  { x: -4, z: -26, tall: 35, deep: 84 },
  { x: 12, z: -11, tall: 28, deep: 66 },
  { x: 40, z: -20, tall: 33, deep: 74 },
  { x: 58, z: -11, tall: 30, deep: 60 },
  { x: -50, z: 20, tall: 31, deep: 50 },
  { x: -12, z: 12, tall: 33, deep: 50 },
  { x: 22, z: 26, tall: 30, deep: 50 },
  { x: 60, z: 18, tall: 32, deep: 50 },
]
