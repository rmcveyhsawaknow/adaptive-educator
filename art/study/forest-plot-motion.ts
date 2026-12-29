// A piece of forest in one year: where its trees stand, and how carbon, water and nitrogen move through it. No three.js.
// Lengths are in millimeters of the model, with y up, the ground at y = 0 and the cut at z = 0. Above the ground,
// 1 millimeter stands for 10 centimeters. The soil is drawn four times deeper. Parts, steps and texts are in
// content/models/forest-plot.json.
const { max, min, sin } = Math

export type Place = readonly [number, number, number]

/** Half of the block along x and z. */
export const [WIDE, THICK] = [118, 60]
/** How deep each layer of the soil ends, in millimeters of the model. */
export const ENDS = { litter: 3.5, topsoil: 15, mineral: 44 } as const
export type Layer = keyof typeof ENDS

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))

export const groundAt = (x: number, z: number) =>
  0.7 * sin(x * 0.045 + 0.6) + 0.5 * sin(x * 0.11 + z * 0.07)
/** The lower side of a layer. */
export function endOf(layer: Layer, x: number, z: number): number {
  if (layer === 'litter') return groundAt(x, z) - ENDS.litter
  if (layer === 'mineral') return -ENDS.mineral
  return -ENDS.topsoil + 1.4 * sin(x * 0.06 + 1 + z * 0.03) + 0.7 * sin(x * 0.17 + 2)
}

export interface Tree {
  x: number
  z: number
  /** The top of the crown and the lower end of it. */
  tall: number
  low: number
  /** The radius of the crown and of the trunk. */
  wide: number
  trunk: number
}
/** The tree in the middle is cut open with the block. */
export const OPEN: Tree = { x: 4, z: 0, tall: 196, low: 104, wide: 37, trunk: 7.5 }
/** The trees behind the cut. In front of it, they would throw shadows on it. */
export const TREES: readonly Tree[] = [
  { x: -88, z: -33, tall: 176, low: 90, wide: 34, trunk: 3.6 },
  { x: -44, z: -33, tall: 200, low: 108, wide: 36, trunk: 4.1 },
  { x: 52, z: -34, tall: 188, low: 94, wide: 36, trunk: 3.8 },
  { x: 92, z: -30, tall: 170, low: 84, wide: 31, trunk: 3.3 },
]
/** Young trees in the shade: x, z and height. */
export const YOUNG: readonly (readonly [number, number, number])[] = [
  [-104, -14, 46],
  [-66, -12, 62],
  [-24, -17, 38],
  [30, -13, 56],
  [74, -12, 44],
  [106, -17, 34],
]

/** One round of the model stands for a year. In each window, one kind of thing moves. */
export const WINDOWS = {
  in: [0.03, 0.2],
  breath: [0.21, 0.35],
  water: [0.37, 0.52],
  fall: [0.53, 0.68],
  rot: [0.69, 0.82],
  nitrogen: [0.83, 0.985],
} as const
export type Flow = keyof typeof WINDOWS

const crowns = [TREES[0]!, TREES[1]!, OPEN, TREES[2]!]
const middle = (tree: Tree) => (tree.tall + tree.low) / 2
/** The ways of what moves. Each is a line of places. */
export const WAYS: Record<Flow, readonly (readonly Place[])[]> = {
  in: crowns.map((tree) => [
    [tree.x + 22, tree.tall + 30, -3],
    [tree.x + 12, tree.tall + 6, -3],
    [tree.x - 4, middle(tree) + 8, -4],
  ]),
  breath: crowns.map((tree) => [
    [tree.x + 2, middle(tree) + 4, -3],
    [tree.x + 8, tree.tall - 4, -3],
    [tree.x + 4, tree.tall + 32, -3],
  ]),
  water: [
    [
      [-34, -27, 3.4],
      [-14, -16, 3.4],
      [0, 0, 1.2],
      [1.2, 90, 1.2],
      [-4, 128, 1.4],
      [-14, 156, 1.4],
    ],
    [
      [44, -29, 3.4],
      [20, -15, 3.4],
      [8, 0, 1.2],
      [6.8, 90, 1.2],
      [12, 126, 1.4],
      [22, 150, 1.4],
    ],
  ],
  fall: [-84, -30, 32, 84].map((x, i) => [
    [x, 96 + 9 * (i % 4), -5 - 2 * (i % 3)],
    [x + (i % 2 ? 7 : -7), 48, -5 - 2 * (i % 3)],
    [x + (i % 2 ? 2 : -3), 0.8, -5 - 2 * (i % 3)],
  ]),
  rot: [-72, 34, 90].map((x, i) => [
    [x, -2, -2],
    [x + (i % 2 ? 4 : -4), 16, -2.5],
    [x + (i % 2 ? -2 : 3), 38, -3],
  ]),
  nitrogen: [
    [
      [-46, -4, 3.4],
      [-28, -9, 3.4],
      [-12, -8, 3.4],
      [0, 0, 1.2],
      [1.2, 90, 1.2],
      [-4, 128, 1.4],
      [-14, 156, 1.4],
    ],
    [
      [54, -5, 3.4],
      [36, -10, 3.4],
      [20, -8, 3.4],
      [8, 0, 1.2],
      [6.8, 90, 1.2],
      [12, 126, 1.4],
      [22, 150, 1.4],
    ],
  ],
}
/** How many groups follow each other on one way. */
export const EACH: Record<Flow, number> = { in: 1, breath: 1, water: 3, fall: 1, rot: 1, nitrogen: 3 }

/** A place along a line of points, by its length: 0 at its start, 1 at its end. */
export function along(line: readonly Place[], share: number): Place {
  const long = line.slice(1).map((b, i) => Math.hypot(...b.map((n, k) => n - line[i]![k]!)))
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
  // The next one starts before the one ahead has arrived
  const run = (to - from) * (each === 1 ? 0.72 : 0.62)
  const late = each === 1 ? ((way * 3) % 4) / 4 : (nth + ((way * 2) % 5) / 5) / each
  const start = from + late * (to - from - run)
  const share = between(phase, start, start + run)
  return { at: along(WAYS[flow][way]!, share), size: min(1, share * 9, (1 - share) * 9) }
}
/** A falling leaf swings and turns. */
export const swing = (way: number, phase: number) => sin(phase * 150 + way * 1.7)
