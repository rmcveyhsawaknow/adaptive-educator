// A water treatment plant in section: its basins, the ways of the dirt and the water, and the times. No three.js.
// Lengths in meters of the model. x runs with the water, y goes up. The texts are in content/models/water-works.json.

const { ceil, hypot, max, min, PI, sin } = Math
export const FRAMES = 240
export const DEEP = 0.045
export const WALL = 0.005
/** Each basin from its left to its right wall, with its floor and the level of its water */
export const BASINS = {
  mix: { from: -0.2, to: -0.17, floor: 0.02, level: 0.078 },
  grow1: { from: -0.165, to: -0.133, floor: 0.02, level: 0.077 },
  grow2: { from: -0.128, to: -0.096, floor: 0.02, level: 0.076 },
  grow3: { from: -0.091, to: -0.059, floor: 0.02, level: 0.075 },
  settle: { from: -0.054, to: 0.076, floor: 0.012, level: 0.074 },
  filter: { from: 0.081, to: 0.127, floor: 0.012, level: 0.07 },
  store: { from: 0.132, to: 0.212, floor: 0.012, level: 0.046 },
} as const
export type Basin = keyof typeof BASINS
export const TOP = 0.086
/** The layers of the filter, from below */
export const BED = { gravel: 0.024, sand: 0.034, coal: 0.05 }
/** The weir and the channel at the end of the settling basin */
export const WEIR = { x: 0.07, y: 0.0725 }
/** Two walls in the storage tank make the way of the water longer. The first is open below, the second above. */
export const BAFFLES = [0.158, 0.186] as const

type Spot = readonly [x: number, y: number]
const between = (a: number, b: number, t: number) => a + (b - a) * t

/** Spots along a way, all the same distance apart */
export function along(way: readonly Spot[], gap: number): Spot[] {
  const parts = way.slice(1).map((spot, i) => hypot(spot[0] - way[i]![0], spot[1] - way[i]![1]))
  const total = parts.reduce((sum, part) => sum + part, 0)
  const count = ceil(total / gap)
  return Array.from({ length: count + 1 }, (_, i) => {
    let left = (total * i) / count
    let part = 0
    while (part < parts.length - 1 && left > parts[part]!) left -= parts[part++]!
    const [a, b, t] = [way[part]!, way[part + 1]!, left / parts[part]!]
    return [between(a[0], b[0], t), between(a[1], b[1], t)] as const
  })
}

/** The floor of the settling basin, with the mud on it. It is lowest at the left. */
export const mudAt = (x: number) => 0.0225 + 0.006 * min(1, max(0, (0.02 - x) / 0.07))
/** The ways of the dirt. Each ends in the mud of the settling basin at a place of its own. */
export const FALLS = [-0.03, -0.012, 0.006, 0.024, 0.042, 0.054] as const
export const flocWays: readonly (readonly Spot[])[] = FALLS.map((end, i) => {
  const s = (i - 2.5) / 2.5
  return [
    [-0.197, 0.063 + s * 0.003],
    [-0.19 + s * 0.002, 0.052 + s * 0.012],
    [-0.178 + s * 0.003, 0.045 - s * 0.012],
    [-0.174, 0.029 + s * 0.003],
    [-0.161, 0.029 + s * 0.003],
    [-0.158 + s * 0.003, 0.05],
    [-0.14 + s * 0.003, 0.056 + s * 0.005],
    [-0.133, 0.068 + s * 0.003],
    [-0.126, 0.068 + s * 0.003],
    [-0.122 + s * 0.003, 0.05],
    [-0.106 + s * 0.003, 0.042 - s * 0.005],
    [-0.1, 0.029 + s * 0.003],
    [-0.088, 0.029 + s * 0.003],
    [-0.083 + s * 0.003, 0.045],
    [-0.066, 0.05 + s * 0.011],
    [-0.05, 0.05 + s * 0.013],
    [between(-0.05, end, 0.55), 0.047 + s * 0.012],
    [end, mudAt(end) + 0.001],
  ]
})
/** The part of each way of the dirt from one wall to the next, so that a step can show only its own basins */
export const sections = [
  { part: 'dirt', from: -1, to: (BASINS.mix.to + BASINS.grow1.from) / 2 },
  {
    part: 'clumps',
    from: (BASINS.mix.to + BASINS.grow1.from) / 2,
    to: (BASINS.grow3.to + BASINS.settle.from) / 2,
  },
  { part: 'falling', from: (BASINS.grow3.to + BASINS.settle.from) / 2, to: 1 },
] as const
export function sectionOf(way: readonly Spot[], from: number, to: number): Spot[] {
  const at = (x: number): Spot[] => {
    const i = way.findIndex((spot, k) => k > 0 && way[k - 1]![0] <= x && spot[0] > x)
    if (i < 1) return []
    const [a, b] = [way[i - 1]!, way[i]!]
    return [[x, between(a[1], b[1], (x - a[0]) / (b[0] - a[0]))]]
  }
  return [...at(from), ...way.filter(([x]) => x > from && x <= to), ...at(to)]
}
/** The size of a clump on its way: tiny in the first basin, full size where it begins to sink */
export const flocSize = (x: number) => between(0.0005, 0.0021, min(1, max(0, (x + 0.17) / 0.12)))

/** Specks too light to sink. They go over the weir and end in the coal of the filter. */
export const fineWays: readonly (readonly Spot[])[] = Array.from({ length: 9 }, (_, i) => {
  const x = 0.0865 + i * 0.0046
  return [
    [-0.045 + i * 0.006, 0.064 + (i % 2) * 0.004],
    [0.045, 0.069],
    [WEIR.x - 0.001, WEIR.y + 0.0008],
    [WEIR.x + 0.003, 0.0705],
    [0.082, 0.0705],
    [x, 0.063],
    [x, 0.0355 + ((i * 2) % 5) * 0.002],
  ]
})
/** Clean water: through the sand, into the pipe with holes, and on through the storage tank */
export const cleanWays: readonly (readonly Spot[])[] = [0.088, 0.099, 0.11, 0.121].map((x, i) => {
  const s = (i - 1.5) / 1.5
  return [
    [x, 0.0325],
    [x, 0.022],
    [min(x + 0.004, 0.124), 0.0165],
    [0.135, 0.0165],
    [0.145 + s * 0.004, 0.026 + s * 0.006],
    [0.1525, 0.018 + s * 0.002],
    [0.1635, 0.018 + s * 0.002],
    [0.172 + s * 0.003, 0.03 + s * 0.004],
    [0.181, 0.0405 + s * 0.001],
    [0.191, 0.0405 + s * 0.001],
    [0.2, 0.03 + s * 0.004],
    [0.208, 0.0215],
    [0.228, 0.0215],
  ]
})
/** The last germs get through the filter. The chlorine in the tank ends them on their way. */
export const germWays = [cleanWays[0]!.slice(1), cleanWays[2]!.slice(1), cleanWays[3]!.slice(1)]
export const germSize = (x: number) => between(0.0014, 0, min(1, max(0, (x - 0.14) / 0.055)))

/** While the filter is washed, water rises through it and carries the dirt away over a channel. */
export const WASH = { from: 0.74, to: 0.97 } as const
export const isWashing = (phase: number) => phase >= WASH.from && phase < WASH.to
export const WASH_CHANNEL = { x: 0.104, y: 0.064 }
export const washWays: readonly (readonly Spot[])[] = [0.086, 0.092, 0.098, 0.11, 0.116, 0.122].map(
  (x, i) => [
    [x, 0.018],
    [x, 0.055],
    [between(x, WASH_CHANNEL.x, 0.35), 0.0655],
    [WASH_CHANNEL.x + (i - 2.5) * 0.0014, 0.0655],
    [WASH_CHANNEL.x + (i - 2.5) * 0.0011, 0.059],
  ],
)
/** How much the grains of the filter lift while it is washed */
export const swellAt = (phase: number) =>
  1 + 0.22 * min(1, max(0, (phase - WASH.from) / 0.03)) * min(1, max(0, (WASH.to - phase) / 0.03))

/** Turns of the propeller and of the three wheels in one round. The wheels get slower from basin to basin. */
export const TURNS = { propeller: 60, wheels: [12, 8, 4] } as const
/** The plate pushes the mud to the left along the floor, then goes back above it. */
export function plateAt(phase: number): Spot {
  const [left, right] = [-0.036, 0.062]
  if (phase < 0.75) return [between(right, left, phase / 0.75), 0]
  const back = (phase - 0.75) / 0.25
  return [between(left, right, back), 0.012 * sin(PI * back)]
}
export const JUMPS = [WASH.from, WASH.to].map((t) => Math.round(t * FRAMES) / FRAMES)
