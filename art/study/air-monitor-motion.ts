// One hour at an air quality station: where its parts stand, and how air, dust and beta particles move through it.
// No three.js. Lengths are in millimeters of the model, with y up, the floor of the hut at y = 0 and the cut at
// z = 0. One millimeter of the model stands for two centimeters. Parts, steps and texts are in
// content/models/air-monitor.json.
const { max, min, hypot } = Math

export type Place = readonly [number, number, number]

/** The hut: half of it along x and z, and its height. */
export const HUT = { wide: 60, deep: 30, tall: 110, wall: 2.5 } as const
/** The way of the air, from the top down: the head, the cyclone, the spot on the tape and the pump. */
export const HEAD: Place = [20, 182, -12]
export const CYCLONE = { at: [20, 84, -12] as Place, high: 20, wide: 11 }
export const SPOT: Place = [20, 62, -12]
export const PUMP: Place = [-34, 8, -14]
/** The counting place beside the nozzle: the source above the tape, the detector below it. */
export const COUNT: Place = [38, 62, -12]
export const SOURCE: Place = [38, 74, -12]
export const DETECTOR: Place = [38, 53, -12]
/** The shelf that the instrument stands on: where it begins along x, and the height of its top. */
export const SHELF = { from: -17, to: 59, top: 43 } as const
/** The two reels of the tape, and the height of the band between them. */
export const REELS: readonly Place[] = [
  [-6, 62, -12],
  [48, 62, -12],
]

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))
export const gap = (a: Place, b: Place) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** One round of the model stands for one hour. In each window, one thing moves. */
export const WINDOWS = {
  'beta-clean': [0.04, 0.17],
  fine: [0.2, 0.7],
  air: [0.2, 0.74],
  'coarse-top': [0.2, 0.34],
  'coarse-spun': [0.36, 0.52],
  'beta-dust': [0.73, 0.88],
} as const
export type Flow = keyof typeof WINDOWS

const side = (n: number): Place => [HEAD[0] + n, HEAD[1], HEAD[2] + n * 0.4]
/** The way down the pipe: into the head, through the cyclone and on to the spot on the tape. */
const DOWN: Place[] = [
  [HEAD[0], HEAD[1] + 40, HEAD[2]],
  [HEAD[0], HEAD[1] - 4, HEAD[2]],
  [HEAD[0], CYCLONE.at[1] + CYCLONE.high / 2, HEAD[2]],
  [HEAD[0] + 4, CYCLONE.at[1], HEAD[2] + 2],
  [HEAD[0], CYCLONE.at[1] - CYCLONE.high / 2, HEAD[2]],
  [HEAD[0], SPOT[1] + 9, HEAD[2]],
  SPOT,
]
const shift = (line: readonly Place[], n: number): Place[] =>
  line.map(([x, y, z], i) => [x + (i === 0 ? n * 2.6 : n * 1.4), y, z + n * 1.1])

export const WAYS: Record<Flow, readonly (readonly Place[])[]> = {
  'beta-clean': [0, 1, 2].map((n) => [
    [SOURCE[0] + (n - 1) * 2.4, SOURCE[1] - 2, SOURCE[2] + (n - 1) * 1.6],
    [COUNT[0] + (n - 1) * 2, COUNT[1], COUNT[2] + (n - 1) * 1.3],
    [DETECTOR[0] + (n - 1) * 1.6, DETECTOR[1] + 4, DETECTOR[2] + (n - 1)],
  ]),
  // The dust holds one of the three back: it ends on the tape
  'beta-dust': [0, 1, 2].map((n) =>
    n === 2
      ? ([
          [SOURCE[0] + 2.4, SOURCE[1] - 2, SOURCE[2] + 1.6],
          [COUNT[0] + 2, COUNT[1] + 0.6, COUNT[2] + 1.3],
        ] as Place[])
      : ([
          [SOURCE[0] + (n - 1) * 2.4, SOURCE[1] - 2, SOURCE[2] + (n - 1) * 1.6],
          [COUNT[0] + (n - 1) * 2, COUNT[1], COUNT[2] + (n - 1) * 1.3],
          [DETECTOR[0] + (n - 1) * 1.6, DETECTOR[1] + 4, DETECTOR[2] + (n - 1)],
        ] as Place[]),
  ),
  fine: [shift(DOWN, -1), shift(DOWN, 1)],
  // Out below the tape, left past the end of the shelf, and down to the pump
  air: [
    [
      ...shift(DOWN, -1),
      [SPOT[0] - 3, SPOT[1] - 7, SPOT[2] - 1.4],
      [SHELF.from - 4, SHELF.top + 6, SPOT[2] - 1.4],
      [PUMP[0] + 6, PUMP[1] + 8, PUMP[2]],
    ],
    [
      ...shift(DOWN, 1),
      [SPOT[0] + 3, SPOT[1] - 7, SPOT[2] + 1.4],
      [SHELF.from - 4, SHELF.top + 10, SPOT[2] + 1.4],
      [PUMP[0] + 6, PUMP[1] + 14, PUMP[2]],
    ],
  ],
  // Too heavy for the bend under the cap: they fall away outside
  'coarse-top': [-1, 1].map((n) => [
    [HEAD[0] + n * 3, HEAD[1] + 40, HEAD[2] + n * 2],
    side(n * 5),
    [HEAD[0] + n * 13, HEAD[1] - 26, HEAD[2] + n * 5],
    [HEAD[0] + n * 17, HEAD[1] - 56, HEAD[2] + n * 6],
  ]),
  // Thrown against the wall of the cyclone, then down into its cup
  'coarse-spun': [-1, 1].map((n) => [
    [HEAD[0] + n, CYCLONE.at[1] + CYCLONE.high / 2 + 4, HEAD[2] + n],
    [HEAD[0] + n * CYCLONE.wide * 0.8, CYCLONE.at[1] + 2, HEAD[2]],
    [HEAD[0] + n * CYCLONE.wide * 0.45, CYCLONE.at[1] - CYCLONE.high / 2 + 2, HEAD[2] - n * 2],
    [HEAD[0] + n * 2, CYCLONE.at[1] - CYCLONE.high / 2 + 0.6, HEAD[2]],
  ]),
}
/** How many of each follow one another on one way. */
export const EACH: Record<Flow, number> = {
  'beta-clean': 1,
  'beta-dust': 1,
  fine: 2,
  air: 2,
  'coarse-top': 1,
  'coarse-spun': 1,
}

/** A place along a line of points, by its length: 0 at its start, 1 at its end. */
export function along(line: readonly Place[], share: number): Place {
  const long = line.slice(1).map((b, i) => hypot(...b.map((n, k) => n - line[i]![k]!)))
  let rest = clamp(share) * long.reduce((sum, n) => sum + n, 0)
  let i = 0
  while (i < long.length - 1 && rest > long[i]!) rest -= long[i++]!
  const [a, b, t] = [line[i]!, line[i + 1]!, long[i] ? rest / long[i]! : 0]
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}
/** Where a thing is on its way, and how large: 0 when it is not there. */
export function flowAt(flow: Flow, way: number, nth: number, phase: number): { at: Place; size: number } {
  const [from, to] = WINDOWS[flow]
  const each = EACH[flow]
  const run = (to - from) * (each === 1 ? 0.6 : 0.62)
  const late = each === 1 ? (way % 3) / 3 : (nth + ((way * 2) % 3) / 3) / each
  const start = from + late * (to - from - run)
  const share = between(phase, start, start + run)
  return { at: along(WAYS[flow][way]!, share), size: min(1, share * 12, (1 - share) * 12) }
}
/** Where along x the counted spot of tape lies: under the nozzle while air is sampled, under the source
 * while it is counted. The tape carries it between the two. */
export const spotAt = (phase: number) =>
  phase < 0.5
    ? mix(COUNT[0], SPOT[0], smooth(between(phase, 0.17, 0.3)))
    : mix(SPOT[0], COUNT[0], smooth(between(phase, 0.7, 0.76)))

/** The dust that has stayed on the spot, from 0 to 1. It is swept away when the tape moves on. */
export const dustAt = (phase: number) =>
  smooth(between(phase, 0.52, 0.7)) * (1 - smooth(between(phase, 0.96, 0.995)))
