// A tablet and a capsule on their way from the stomach into the blood: what opens, moves and dissolves, and when.
// No three.js. Lengths are in millimeters of the model, with y up and the cut at z = 0. Parts, steps and texts are in
// content/models/tablet-and-capsule.json.
const { max, min, hypot, sqrt } = Math

export type Place = readonly [number, number, number]

/** The floor of the stomach, with an opening from -SLOT to SLOT. */
export const FLOOR = { top: 68, bottom: 64, slot: 13, left: -86, right: 86 } as const
/** The wall of the small intestine: the bottom, the foot of the folds and their tips. */
export const WALL = { bottom: 21, foot: 29, top: 45, fold: 14 } as const
export const VESSEL = { y: 13.3, inner: 6, outer: 7.5, left: -86, right: 86 } as const

/** The tablet: a lens that lies on the floor. */
export const TABLET = { x: -54, y: 78.6, r: 24, edge: 5, middle: 9 } as const
/** Half the thickness of the tablet core, at this distance from its middle. */
export const halfAt = (r: number) => {
  const t = min(max(r / TABLET.r, 0), 1)
  return TABLET.edge + (TABLET.middle - TABLET.edge) * (1 - t * t)
}

/** The capsule lies along x, with its cap towards the opening in the floor. */
export const CAPSULE = {
  y: 80,
  inner: 9.6,
  body: 10.4,
  cap: 11.6,
  left: 14,
  mouth: 24,
  lid: 46,
  right: 80,
} as const
export const PELLET = { core: 4.7, coat: 5.8, first: 23.5, apart: 11.8, y: 76.4 } as const
export const PELLETS = 5

export const TIME = {
  water: [0.06, 0.2],
  film: [0.17, 0.24],
  swell: [0.08, 0.27],
  apart: [0.24, 0.33],
  cap: [0.24, 0.32],
  capGone: [0.35, 0.4],
  bodyGone: [0.6, 0.66],
  core: [0.36, 0.54],
  coats: [0.67, 0.74],
  pellets: [0.75, 0.86],
  again: [0.975, 1],
} as const

const clamp = (n: number) => min(max(n, 0), 1)
export const share = (phase: number, [from, to]: readonly [number, number]) =>
  clamp((phase - from) / (to - from))
export const smooth = (t: number) => t * t * (3 - 2 * t)
const eased = (phase: number, span: readonly [number, number]) => smooth(share(phase, span))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// --- The tablet core: lumps in a grid of columns and two layers, and only the back half of the lens ---
export const COLUMNS = [-24, -12.5, 0, 12.5, 24] as const
export interface Lump {
  column: number
  layer: number
  /** The middle of the lump, from the middle of the tablet. */
  at: Place
  /** How far it moves when the core comes apart. */
  away: Place
}
export const LUMPS: readonly Lump[] = [0, 1, 2, 3].flatMap((column) =>
  [0, 1].map((layer) => {
    const x = (COLUMNS[column]! + COLUMNS[column + 1]!) / 2
    const deep = sqrt(TABLET.r ** 2 - x * x)
    const at: Place = [x, (layer ? 1 : -1) * halfAt(Math.abs(x)) * 0.5, -deep * 0.4]
    const away: Place = [(column - 1.5) * 3 + (layer ? 1 : 0), layer ? 4 + 2 * (column % 2) : 0, 0]
    return { column, layer, at, away }
  }),
)
/** The lump that a point of the core belongs to. */
export const lumpAt = (x: number, y: number): Lump => {
  const column = x < COLUMNS[1] ? 0 : x < COLUMNS[2] ? 1 : x < COLUMNS[3] ? 2 : 3
  return LUMPS[column * 2 + (y > 0 ? 1 : 0)]!
}

export const apartAt = (phase: number) => (phase > 0.8 ? 0 : eased(phase, TIME.apart))
export const swellAt = (phase: number) => (phase > 0.8 ? 0 : eased(phase, TIME.swell))
/** How much of the core has dissolved. */
export const coreGoneAt = (phase: number) => (phase > 0.8 ? 0 : share(phase, TIME.core))
/** The size of what is whole at the start and comes back at the end of the cycle. */
export const wholeAt = (phase: number, gone: readonly [number, number]) =>
  phase > 0.9 ? eased(phase, TIME.again) : 1 - eased(phase, gone)

// --- The capsule ---
export const capShiftAt = (phase: number) => (phase > 0.8 ? 0 : -34 * eased(phase, TIME.cap))

/** Where a pellet starts, and where it comes to rest on the folds of the wall. The first one goes farthest. */
const REST = [-56, 56, -28, 28, 0]
const START = 0.43
const LATER = 0.022
const LONG = 0.13
export function along(line: readonly Place[], part: number): Place {
  const long = line
    .slice(1)
    .map((b, i) => hypot(b[0] - line[i]![0], b[1] - line[i]![1], b[2] - line[i]![2]))
  let rest = clamp(part) * long.reduce((sum, n) => sum + n, 0)
  let i = 0
  while (i < long.length - 1 && rest > long[i]!) rest -= long[i++]!
  const [a, b, t] = [line[i]!, line[i + 1]!, long[i] ? rest / long[i]! : 0]
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}
export const pelletAt = (phase: number, i: number): Place => {
  const x = PELLET.first + PELLET.apart * i
  const low = WALL.top + PELLET.coat + 0.2
  if (phase > 0.9) return [x, PELLET.y, 0]
  const from = START + LATER * i
  return along(
    [
      [x, PELLET.y, 0],
      [0, PELLET.y, 0],
      [0, low, 0],
      [REST[i]!, low, 0],
    ],
    smooth(share(phase, [from, from + LONG])),
  )
}
/** The size of the coat, and of the drug in it. A coat smaller than the ball lies hidden in it. */
export const coatAt = (phase: number) =>
  phase > 0.9 ? eased(phase, TIME.again) : 1 - 0.35 * eased(phase, TIME.coats)
export const pelletSizeAt = (phase: number) => wholeAt(phase, TIME.pellets)

// --- The dissolved drug: five dots from the tablet, and five from the pellets ---
export const DOTS = 10
const FRONT = 7
export const wayOf = (i: number): Place[] => {
  if (i < 5) {
    const lump = LUMPS[[7, 5, 3, 6, 1][i]!]!
    const from: Place = [TABLET.x + lump.at[0] + lump.away[0], TABLET.y + lump.at[1] + lump.away[1], FRONT]
    const x = [-6, 5, -2, 7, 1][i]!
    const down = [-21, 21, -49, 35, -7][i]!
    return [
      from,
      [x, 92, FRONT],
      [x, 60, FRONT],
      [down, 50, FRONT],
      [down, 40, 2],
      [down, VESSEL.y, 1],
      [VESSEL.right, VESSEL.y, 1],
    ]
  }
  const x = REST[i - 5]!
  const down = x + (x > 0 ? -7 : 7)
  return [
    [x, WALL.top + PELLET.coat, FRONT],
    [down, 52, FRONT],
    [down, 40, 2],
    [down, VESSEL.y, 1],
    [VESSEL.right, VESSEL.y, 1],
  ]
}
/** When a dot sets out and when it has left the model. */
export const spanOf = (i: number): readonly [number, number] =>
  i < 5 ? [0.38 + 0.02 * i, 0.8 + 0.02 * i] : [0.755 + 0.01 * (i - 5), 0.925 + 0.01 * (i - 5)]
export const dotAt = (phase: number, i: number): { at: Place; size: number } => {
  const span = spanOf(i)
  const t = share(phase, span)
  return { at: along(wayOf(i), t), size: min(1, t * 25, (1 - t) * 25) }
}

// --- The water that soaks into the tablet ---
export const waterAt = (phase: number) => {
  const t = share(phase, TIME.water)
  return { in: t, small: phase > 0.5 ? 1 : 1 - min(1, t * 6, (1 - t) * 6) }
}
/** Each drop: where it starts outside the film, and where it ends in the core, from the middle of the tablet. */
export const DROPS: readonly { from: Place; to: Place }[] = [
  [-19, 1],
  [-9, 1],
  [2, 1],
  [13, 1],
  [21, 1],
].map(([x, side]) => {
  const y = halfAt(Math.abs(x!)) * side!
  return { from: [x! * 1.15, y + 12, 2.2], to: [x! * 0.8, y * 0.3, 2.2] }
})
