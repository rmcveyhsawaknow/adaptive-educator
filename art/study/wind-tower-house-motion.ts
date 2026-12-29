// The air in a house with a wind tower. No three.js. Lengths in meters, and the model is about 1:100. The parts,
// steps and texts are in content/models/wind-tower-house.json. x goes from the tower to the winter room.

type Spot = readonly [number, number, number]

/** The house: floors are at 0, the cellar is below the summer room, and the canal is below the cellar. */
export const HOUSE = {
  left: -0.16,
  right: 0.16,
  deep: 0.078,
  wall: 0.007,
  roof: [0.054, 0.061],
  summer: [-0.153, -0.032],
  yard: [-0.032, 0.076],
  winter: [0.083, 0.153],
} as const
export const TOWER = {
  left: -0.16,
  middle: [-0.138, -0.134],
  right: -0.112,
  deep: 0.022,
  top: 0.16,
  vent: [0.124, 0.151],
} as const
export const CELLAR = { x: [-0.153, -0.052], y: [-0.046, -0.008], z: 0.066 } as const
export const GRATE = { x: [-0.09, -0.068], z: 0.016 } as const
export const WELL = { x: [-0.122, -0.1], z: 0.014 } as const
export const CANAL = { y: [-0.068, -0.054], z: 0.014, water: -0.061 } as const
export const POOL = { x: [0.002, 0.044], y: -0.008, z: 0.026 } as const

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The wind blows by day, from 0.2 to 0.78 of the cycle. The night air sinks after that. */
export const dayAt = (phase: number) => smooth(phase, 0.18, 0.24) - smooth(phase, 0.74, 0.79)
export const nightAt = (phase: number) => smooth(phase, 0.82, 0.86) - smooth(phase, 0.96, 0.995)

/** Three ways that follow each other: into the tower and down, through the cellar and up, and out again. */
export const WAYS = {
  wind: [
    [-0.215, 0.139, -0.008],
    [-0.158, 0.138, -0.008],
    [-0.148, 0.128, -0.008],
    [-0.146, 0.09, -0.008],
    [-0.146, 0.03, -0.008],
    [-0.146, -0.02, -0.008],
  ],
  cool: [
    [-0.146, -0.022, -0.008],
    [-0.136, -0.036, -0.008],
    [-0.111, -0.038, -0.008],
    [-0.088, -0.032, -0.008],
    [-0.079, -0.014, -0.008],
    [-0.079, 0.012, -0.008],
    [-0.07, 0.024, -0.008],
    [-0.05, 0.026, -0.008],
  ],
  warm: [
    [-0.055, 0.042, -0.008],
    [-0.09, 0.046, -0.008],
    [-0.12, 0.044, -0.008],
    [-0.124, 0.06, -0.008],
    [-0.124, 0.11, -0.008],
    [-0.118, 0.132, -0.008],
    [-0.1, 0.138, -0.008],
    [-0.055, 0.144, -0.008],
  ],
  nightLeft: [
    [0.004, 0.125, -0.014],
    [0.002, 0.07, -0.014],
    [-0.004, 0.026, -0.014],
    [-0.026, 0.013, -0.014],
    [-0.06, 0.012, -0.014],
  ],
  nightRight: [
    [0.044, 0.125, -0.03],
    [0.046, 0.07, -0.03],
    [0.05, 0.026, -0.03],
    [0.068, 0.014, -0.03],
    [0.115, 0.013, -0.03],
  ],
} as const satisfies Record<string, readonly Spot[]>
export type Way = keyof typeof WAYS

/** The place at a share of a way, and the direction there. */
export function onWay(way: Way, share: number): { place: Spot; ahead: Spot } {
  const line: readonly Spot[] = WAYS[way]
  const lengths = line.slice(1).map((b, i) => Math.hypot(...b.map((n, k) => n - line[i]![k]!)))
  let left = Math.min(Math.max(share, 0), 1) * lengths.reduce((a, b) => a + b, 0)
  let i = 0
  while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!
  const [a, b, t] = [line[i]!, line[i + 1]!, left / lengths[i]!]
  const mix = (k: 0 | 1 | 2) => a[k] + (b[k] - a[k]) * t
  const go = (k: 0 | 1 | 2) => (b[k] - a[k]) / lengths[i]!
  return { place: [mix(0), mix(1), mix(2)], ahead: [go(0), go(1), go(2)] }
}

/** How many arrows are on a way, how far each one is, and how large it is. They fade at both ends. */
export const ARROWS: Record<Way, number> = { wind: 5, cool: 6, warm: 5, nightLeft: 4, nightRight: 4 }
const TURNS = 14
export const arrowAt = (way: Way, i: number, phase: number) => {
  const share = (i / ARROWS[way] + phase * TURNS) % 1
  const shown = way.startsWith('night') ? nightAt(phase) : dayAt(phase)
  return { share, size: Math.min(1, share * 8, (1 - share) * 8) * shown }
}
