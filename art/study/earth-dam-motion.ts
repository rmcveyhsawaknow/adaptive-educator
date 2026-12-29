// The sizes of an earth dam, and what the water does in it. No three.js. Lengths in meters of the real dam. x runs
// from the lake to the valley, y goes up, and z runs along the dam. The texts are in content/models/earth-dam.json.

const { hypot, min, max } = Math
export const FRAMES = 240
export const HIGH = 30
/** Half the width of the top */
export const TOP = 4
/** Meters sideways for each meter up, on the side of the lake and on the side of the valley */
export const SLOPE = { lake: 3, valley: 2.5 }
export const TOE = { lake: -(TOP + SLOPE.lake * HIGH), valley: TOP + SLOPE.valley * HIGH }
/** Where the two slopes are at a height */
export const lakeSide = (y: number) => TOE.lake + SLOPE.lake * y
export const valleySide = (y: number) => TOE.valley - SLOPE.valley * y
/** The clay core, with its foot in the rock */
export const CORE = { half: 5, foot: -6, top: 28.5 }
/** Sand and gravel behind the core, and the flat layer that leads the water out */
export const FILTER = { from: 5, to: 7, top: 27.4 }
export const DRAIN = { from: 7, to: 9.4, flat: 2.6 }
export const GROUND = { from: -106, to: 104, deep: -16 }
export const FULL = 27
export const LOW = 19

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const share = (phase: number, from: number, to: number) => min(1, max(0, (phase - from) / (to - from)))

/** The level of the lake. It falls in the evening and is filled again. */
export const lakeAt = (phase: number) =>
  phase < 0.9 ? mix(FULL, LOW, share(phase, 0.74, 0.8)) : mix(LOW, FULL, share(phase, 0.94, 0.99))
/** How high the water stands in the soil on the side of the lake. It follows slowly. */
export const wetAt = (phase: number) =>
  phase < 0.94
    ? mix(FULL, 23, share(phase, 0.76, 0.94))
    : max(mix(23, FULL, share(phase, 0.94, 0.99)), min(23, lakeAt(phase)))
/** The water in the core falls from the level of the lake to this height at the filter. */
export const OUT = 8

/** The arrows of the lake: their heights, and how long they are for each meter of water above them */
export const ARROWS = [21, 13, 5] as const
export const arrowAt = (y: number, phase: number) => max(0, lakeAt(phase) - y) * 0.85

/** The arrow of the weight shows at the first step only. */
export const WEIGHT = [0.02, 0.2] as const
export const isWeight = (phase: number) => phase >= WEIGHT[0] && phase < WEIGHT[1]

type Point = readonly [x: number, y: number]
/** Two ways of the water: into the slope, through the core, down behind it, and out at the bottom */
export const WAYS: readonly (readonly Point[])[] = [
  [
    [-66, 16],
    [-49, 15],
    [-CORE.half, 14.5],
    [CORE.half, 5],
    [8.2, 1.3],
    [76, 1.3],
    [87, 1.9],
  ],
  [
    [-86, 7.5],
    [-73, 7],
    [-CORE.half, 6.5],
    [CORE.half, 2.6],
    [8.2, 1.3],
    [76, 1.3],
    [87, 1.9],
  ],
]
/** Drops on each way */
export const DROPS = 8
/** The second way runs half a drop ahead of the first. */
export const shareOf = (way: number, i: number, phase: number) => ((i + way / 2) / DROPS + phase) % 1
export function dropAt(way: number, part: number): Point {
  const points = WAYS[way]!
  const lengths = points.slice(1).map((p, i) => hypot(p[0] - points[i]![0], p[1] - points[i]![1]))
  let left = min(max(part, 0), 1) * lengths.reduce((a, b) => a + b, 0)
  let i = 0
  while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!
  const [a, b] = [points[i]!, points[i + 1]!]
  return [mix(a[0], b[0], left / lengths[i]!), mix(a[1], b[1], left / lengths[i]!)]
}

/** Grains of clay that the water takes along. They stop at the filter. */
export const GRAIN = 0.8
export const CARRIED = { shown: 0.34, stops: 0.44, gone: 0.72 }
export const isCarried = (phase: number) => phase >= CARRIED.shown && phase < CARRIED.gone
/** How far they still are from the filter */
export const grainsAt = (phase: number) => -4 * (1 - share(phase, CARRIED.shown, CARRIED.stops))

export const JUMPS = [
  ...Array.from({ length: DROPS * 2 }, (_, i) => i / DROPS / 2),
  ...WEIGHT,
  CARRIED.shown,
  CARRIED.gone,
]
  .map((t) => Math.round(t * FRAMES) / FRAMES)
  .filter((t, i, all) => t > 0 && all.indexOf(t) === i)
  .sort((a, b) => a - b)
