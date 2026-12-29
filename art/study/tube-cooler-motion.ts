// How water moves through a shell and tube cooler. No three.js. Lengths in millimeters. The tubes lie along x. The hot
// water runs through the tubes from left to right. The cold water comes in below on the right, goes around the ends of
// four plates, and leaves above on the left. The texts are in content/models/tube-cooler.json.

const { hypot, min, max } = Math
export const FRAMES = 180
/** The inside of the shell, the ends of the tubes, and the thickness of the walls */
export const SHELL = { inside: 88, wall: 6, half: 200, sheet: 14 }
export const TUBE = { outside: 8, inside: 6.4 }
/** Heights of the rows and depths of the columns of tubes */
export const ROWS = [-52, -26, 0, 26, 52]
export const COLUMNS = [-39, -13, 13, 39]
/** The plates, from right to left, and where each leaves a gap */
export const PLATES = [
  { x: 120, gap: 1 },
  { x: 40, gap: -1 },
  { x: -40, gap: 1 },
  { x: -120, gap: -1 },
] as const
/** A plate ends this far above or below the middle on the side of its gap. */
export const EDGE = 40
/** The short pipes on the shell */
export const NOZZLE = { x: 160, inside: 20 }
/** The drops run in front of the tubes, where they can be seen. */
export const FRONT = 55
export const DROP = 4.6

type Point = readonly [x: number, y: number]
/** The way of the cold water, from below the inlet to above the outlet */
export const WAY: readonly Point[] = [
  [160, -132],
  [160, -50],
  [148, 50],
  [92, 50],
  [68, -50],
  [12, -50],
  [-12, 50],
  [-68, 50],
  [-92, -50],
  [-148, -50],
  [-160, 50],
  [-160, 132],
]
const lengths = WAY.slice(1).map((p, i) => hypot(p[0] - WAY[i]![0], p[1] - WAY[i]![1]))
const TOTAL = lengths.reduce((a, b) => a + b, 0)

/** Where a drop is after a part of its way, from 0 to 1 */
export function coldAt(share: number): { at: [x: number, y: number, z: number]; share: number } {
  let left = min(max(share, 0), 1) * TOTAL
  let i = 0
  while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!
  const [a, b] = [WAY[i]!, WAY[i + 1]!]
  const t = left / lengths[i]!
  const y = a[1] + (b[1] - a[1]) * t
  // Outside the shell it runs in the middle of the short pipe. Inside, it is in front of the tubes.
  const z = FRONT * min(1, max(0, (90 - Math.abs(y)) / 30))
  return { at: [a[0] + (b[0] - a[0]) * t, y, z], share }
}
/** Drops in the open tube, from its left end to its right end */
export const hotAt = (share: number) => -SHELL.half - 8 + share * (2 * SHELL.half + 16)

export const COLD = 15
export const HOT = 9
/** Each drop goes its whole way this many times in a cycle. */
export const LAPS = { cold: 2, hot: 5 }
/** The drops have three colors, for the three parts of the way. There is a set of drops for each. */
export const ZONES = 3
/** Drop `i` of a zone, with its part of the way. A zone holds the same number of drops at every moment. */
export function shareOf(kind: 'cold' | 'hot', zone: number, i: number, phase: number) {
  const inZone = (kind === 'cold' ? COLD : HOT) / ZONES
  const t = (((i / inZone + phase * LAPS[kind] * ZONES) % 1) + 1) % 1
  return (zone + t) / ZONES
}

/** When the layer of dirt is on the tubes */
export const DIRTY = [0.8, 0.95] as const
export const isDirty = (phase: number) => phase >= DIRTY[0] && phase < DIRTY[1]

/** The moments when a drop leaves one zone and starts again at its beginning */
export const JUMPS = [
  ...new Set(
    (['cold', 'hot'] as const).flatMap((kind) => {
      const count = (LAPS[kind] * (kind === 'cold' ? COLD : HOT)) as number
      return Array.from({ length: count }, (_, i) => Math.round((i / count) * FRAMES) / FRAMES)
    }),
  ),
  ...DIRTY,
]
  .filter((t, i, all) => t > 0 && all.indexOf(t) === i)
  .sort((a, b) => a - b)
