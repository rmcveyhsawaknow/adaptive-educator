// The way of water through a bean plant. Lengths in meters. No three.js. The parts, steps and texts are in
// content/models/bean-plant.json. The ground is at y = 0. The stem stands in the plane z = 0, where the cut runs.

export type Place = readonly [number, number, number]

const { PI, floor, hypot, max, min, sin } = Math

/** A smooth line through these places, as many short pieces. */
export function smooth(points: readonly Place[], pieces = 10): Place[] {
  const at = (i: number) => points[max(0, min(points.length - 1, i))]!
  const made: Place[] = []
  for (let i = 0; i < points.length - 1; i++)
    for (let k = 0; k < pieces; k++) {
      const t = k / pieces
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      made.push(
        [0, 1, 2].map(
          (n) =>
            0.5 *
            (2 * b[n]! +
              (c[n]! - a[n]!) * t +
              (2 * a[n]! - 5 * b[n]! + 4 * c[n]! - d[n]!) * t * t +
              (3 * b[n]! - a[n]! - 3 * c[n]! + d[n]!) * t ** 3),
        ) as unknown as Place,
      )
    }
  return [...made, points.at(-1)!]
}

/** The place at a share of the length of a line, from 0 to 1. */
export function along(line: readonly Place[], share: number): Place {
  const steps = line
    .slice(1)
    .map((to, i) => hypot(...([0, 1, 2].map((n) => to[n]! - line[i]![n]!) as [number, number, number])))
  let left = max(0, min(1, share)) * steps.reduce((sum, step) => sum + step, 0)
  for (const [i, step] of steps.entries()) {
    if (left <= step || i === steps.length - 1) {
      const t = step ? min(1, left / step) : 0
      return [0, 1, 2].map((n) => line[i]![n]! + (line[i + 1]![n]! - line[i]![n]!) * t) as unknown as Place
    }
    left -= step
  }
  return line[0]!
}

export const STEM = { top: 0.212, outer: 0.0095, inner: 0.0072 }
export const SOIL = { x: 0.125, deep: 0.128, z: 0.07, wall: 0.004 }
export const TAP = smooth([
  [0, -0.0068, 0],
  [0.001, -0.04, 0],
  [-0.002, -0.075, 0],
  [0.002, -0.113, 0],
])
/** Side roots. They lie in the cut or a little behind it, so that the cut open view shows them. */
export const SIDES = (
  [
    [
      [0, -0.024, 0],
      [0.03, -0.032, -0.002],
      [0.062, -0.03, -0.004],
      [0.1, -0.046, -0.006],
    ],
    [
      [0, -0.034, 0],
      [-0.032, -0.04, -0.002],
      [-0.066, -0.052, -0.004],
      [-0.104, -0.05, -0.006],
    ],
    [
      [0, -0.052, 0],
      [0.028, -0.064, -0.002],
      [0.056, -0.066, -0.004],
      [0.086, -0.084, -0.008],
    ],
    [
      [-0.001, -0.064, 0],
      [-0.026, -0.076, -0.002],
      [-0.05, -0.078, -0.004],
      [-0.08, -0.098, -0.008],
    ],
    [
      [-0.002, -0.078, 0],
      [0.018, -0.09, -0.002],
      [0.036, -0.096, -0.004],
      [0.052, -0.112, -0.008],
    ],
  ] as Place[][]
).map((points) => smooth(points))

export interface Blade {
  /** Where the stalk leaves the stem, and where it meets the leaf. */
  from: Place
  via: Place
  at: Place
  /** Where the tip points, and which way the upper side faces. */
  out: Place
  face: Place
  long: number
  wide: number
}
export const BLADES: readonly Blade[] = [
  // The first two leaves are single. They stand opposite each other.
  {
    from: [-0.0086, 0.06, 0],
    via: [-0.028, 0.078, 0],
    at: [-0.046, 0.083, 0],
    out: [-1, -0.22, 0.1],
    face: [-0.1, 0.62, 0.78],
    long: 0.08,
    wide: 0.036,
  },
  {
    from: [0.0086, 0.068, 0],
    via: [0.028, 0.086, 0],
    at: [0.046, 0.09, 0],
    out: [1, -0.18, 0.1],
    face: [0.1, 0.62, 0.78],
    long: 0.08,
    wide: 0.036,
  },
  // The leaf at the top has three parts on one stalk, and the last one stands farther out.
  {
    from: [-0.002, 0.234, 0],
    via: [-0.009, 0.24, 0],
    at: [-0.016, 0.243, 0],
    out: [-1, 0.02, 0.12],
    face: [-0.05, 0.55, 0.83],
    long: 0.076,
    wide: 0.029,
  },
  {
    from: [0.002, 0.234, 0],
    via: [0.009, 0.24, 0],
    at: [0.016, 0.243, 0],
    out: [1, 0.02, 0.12],
    face: [0.05, 0.55, 0.83],
    long: 0.076,
    wide: 0.029,
  },
  {
    from: [0, 0.2095, 0],
    via: [0, 0.24, 0],
    at: [0, 0.272, 0],
    out: [0, 1, 0.08],
    face: [0, -0.08, 1],
    long: 0.074,
    wide: 0.03,
  },
]

const unit = (a: Place): Place => a.map((n) => n / hypot(...a)) as unknown as Place
const cross = (a: Place, b: Place): Place => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
/** Half the width of a leaf at a share of its length: widest near the stalk, and pointed at the tip. */
export const widthAt = (u: number) => (sin(PI * min(1, u) ** 0.62) ** 0.85 * (1 - 0.32 * u)) / 0.86

/** A place on a leaf. `u` runs from the stalk to the tip, `v` from -1 at one edge to 1 at the other, `up` lifts it. */
export function onLeaf({ at, out, face, long, wide }: Blade, u: number, v: number, up = 0): Place {
  const ahead = unit(out)
  const aside = unit(cross(ahead, face))
  const above = cross(aside, ahead)
  const half = wide * max(0, widthAt(u))
  // The two halves rise a little from the middle, and the tip hangs down.
  const lift = up + 0.16 * half * (v < 0 ? -v : v) - 0.18 * long * u * u
  return [0, 1, 2].map(
    (n) => at[n]! + ahead[n]! * long * u + aside[n]! * v * half + above[n]! * lift,
  ) as unknown as Place
}

/** The side veins of a leaf: where each leaves the middle, and on which side. */
export const VEINS = [0.14, 0.32, 0.5, 0.68].flatMap((u) => [-1, 1].map((side) => ({ u, side })))
export const veinOf = (blade: Blade, { u, side }: { u: number; side: number }, up: number) =>
  Array.from({ length: 6 }, (_, i) => onLeaf(blade, u + 0.045 * i, side * 0.16 * i, up))
export const midrib = (blade: Blade, up: number, to = 0.95) =>
  Array.from({ length: 13 }, (_, i) => onLeaf(blade, (i / 12) * to, 0, up))
/** The holes that a drop leaves through, at the end of every second vein, and the others. */
export const holeAt = (blade: Blade, vein: { u: number; side: number }, up: number) =>
  onLeaf(blade, vein.u + 0.25, vein.side * 0.86, up)

export const TUBES = 6
/** One of the thin tubes in the stem. They stand in a ring. */
export const tubeAt = (index: number, y: number): Place => {
  const turn = PI + (index / TUBES) * 2 * PI
  return [0.0044 * Math.cos(turn), y, 0.0044 * sin(turn)]
}

/** The tube in the stem that feeds each leaf. The three parts of the upper leaf share one. */
const FEEDS = [0, 3, 4, 4, 4]
/** The tube in the stalk of a leaf, from the ring in the stem to the leaf. */
export const stalkOf = (leaf: number): Place[] => {
  const { from, via, at } = BLADES[leaf]!
  const shared: Place[] = leaf === 2 || leaf === 3 ? [BLADES[4]!.from, [0, 0.224, 0]] : []
  return smooth([tubeAt(FEEDS[leaf]!, (shared[0] ?? from)[1] - 0.008), ...shared, from, via, at], 6)
}
/** Where the tube of the main root splits up into the ring of the stem. */
export const SPLIT: Place = [0.0002, -0.018, 0]

/** When a drop passes from one part to the next, from 0 to 1. */
export const TIMES = { root: 0.16, stem: 0.34, leaf: 0.6, air: 0.82 }

export interface Way {
  leaf: number
  soil: Place[]
  root: Place[]
  stem: Place[]
  inLeaf: Place[]
  air: Place[]
}
/** Two drops for each leaf, each with a way of its own. */
export const WAYS: readonly Way[] = Array.from({ length: 2 * BLADES.length }, (_, i) => {
  const leaf = i % BLADES.length
  const blade = BLADES[leaf]!
  const side = SIDES[i % SIDES.length]!
  // One starts at the tip of a side root, the other halfway along it.
  const start = i < BLADES.length ? 0.93 : 0.62
  const inside = Array.from({ length: 14 }, (_, k) => along(side, start * (1 - k / 13)))
  const [x, y, z] = inside[0]!
  const below = i % 2 ? -1 : 1
  const index = FEEDS[leaf]!
  const stalk = stalkOf(leaf)
  const top = stalk[0]![1]
  const joins = side[0]![1]
  // Up the middle of the main root, and then out to the ring
  const climb = [1, 2, 3].map((k): Place => [0, joins + (SPLIT[1] - joins) * (k / 3), 0])
  const vein = VEINS[(i < BLADES.length ? 2 : 5) + (leaf % 2)]!
  const hole = holeAt(blade, vein, 0.001)
  const out = holeAt(blade, vein, 0.034)
  const up = Array.from({ length: 12 }, (_, k) => tubeAt(index, -0.004 + (k / 11) * (top + 0.004)))
  return {
    leaf,
    soil: [
      [x + 0.004, y + below * 0.02, z + 0.004],
      [x + 0.001, y + below * 0.01, z + 0.002],
      [x, y, z],
    ],
    root: [...inside, ...climb, up[0]!],
    stem: up,
    inLeaf: [
      up.at(-1)!,
      ...stalk.slice(1),
      ...midrib(blade, 0.0012).filter((_, k) => k > 0 && (k / 12) * 0.95 < vein.u),
      ...veinOf(blade, vein, 0.0012),
      hole,
    ],
    air: [hole, out],
  }
})

/** How far a drop has come. They set out together, and spread a little on the way. */
export const shareAt = (index: number, phase: number) =>
  phase +
  0.075 *
    (((index * 7) % WAYS.length) / (WAYS.length - 1) - 0.5) *
    2 *
    sin(PI * phase) *
    min(1, 1.6 * (1 - phase))

/** Where a drop is, and in what part of its way. */
export function dropAt(index: number, phase: number): { in: keyof Omit<Way, 'leaf'>; at: Place } {
  const t = shareAt(index, phase - floor(phase))
  const way = WAYS[index]!
  const legs = [
    ['soil', 0, TIMES.root],
    ['root', TIMES.root, TIMES.stem],
    ['stem', TIMES.stem, TIMES.leaf],
    ['inLeaf', TIMES.leaf, TIMES.air],
    ['air', TIMES.air, 1],
  ] as const
  const [name, from, to] = legs.find(([, , to]) => t < to) ?? legs[4]
  const share = (t - from) / (to - from)
  // In a leaf it is quick at first, and takes its time in the fine veins.
  return { in: name, at: along(way[name], name === 'inLeaf' ? 1 - (1 - share) ** 2 : share) }
}

/** The size of a drop, from 0 to 1. It is water until it leaves the leaf. */
export const dropSize = (index: number, phase: number) => {
  const t = shareAt(index, phase)
  return max(0, min(1, t / 0.04, (TIMES.air + 0.01 - t) / 0.02))
}
/** The size of the vapor that comes out of the leaf. It thins out in the air. */
export const vaporSize = (index: number, phase: number) => {
  const t = shareAt(index, phase)
  return max(0, min(1, (t - TIMES.air) / 0.05, (1 - t) / 0.05))
}
