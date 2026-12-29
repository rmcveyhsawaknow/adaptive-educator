// How a cell becomes four sex cells: two pairs of chromosomes are copied, trade pieces, and part twice.
// No three.js. Lengths in meters. The parts, steps and texts are in content/models/dividing-cell.json.
import { ramp } from './animal-cell-motion.ts'

const { cos, sin, PI } = Math
type Flat = readonly [number, number]

/** The middle of the picture, and the radius of the cell at each stage */
export const MIDDLE = 0.112
export const RADIUS = { one: 0.096, two: 0.071, four: 0.05 }
/** Where the two cells and the four cells end up */
export const APART = { two: 0.083, across: 0.1, up: 0.055 }

/** From the middle of a cell with a waist to the middle of each half */
export const LOBE = { bean: 0.062, beans: 0.044 }

/** The two arms of a strand, from the waist. The tip is the end of the lower arm. */
export const STRANDS = {
  long: { upper: 0.0235, lower: 0.0175, tip: 0.0135, thick: 0.0036 },
  short: { upper: 0.0125, lower: 0.0095, tip: 0.0105, thick: 0.0036 },
}
/** How far an arm leans away from its twin */
export const LEAN = 0.3
/** Half the way between the waists of two twins */
export const TWIN = 0.0042

export type Size = keyof typeof STRANDS
export type Parent = 'mother' | 'father'
export interface Strand {
  id: string
  size: Size
  from: Parent
  /** The twin on the left leans its arms to the left. */
  side: -1 | 1
  /** Which strand holds this strand's own tip after the trade */
  tipGoesTo: string
}
const strand = (size: Size, from: Parent, side: -1 | 1): Strand => {
  const id = `${size}-${from}-${side < 0 ? 'left' : 'right'}`
  // The long pair stands with the mother's on the left, the short pair the other way around.
  const inner = (size === 'long') === (from === 'mother') ? 1 : -1
  const other = from === 'mother' ? 'father' : 'mother'
  return {
    id,
    size,
    from,
    side,
    tipGoesTo: side === inner ? `${size}-${other}-${side < 0 ? 'right' : 'left'}` : id,
  }
}
export const ALL: readonly Strand[] = (['long', 'short'] as const).flatMap((size) =>
  (['mother', 'father'] as const).flatMap((from) =>
    ([-1, 1] as const).map((side) => strand(size, from, side)),
  ),
)

/** -1 for the left cell and 1 for the right one, after the pairs have parted */
export const halfOf = ({ size, from }: Strand): -1 | 1 =>
  (size === 'long') === (from === 'mother') ? -1 : 1

export const TIMES = {
  copy: [0.09, 0.17],
  meet: [0.2, 0.28],
  trade: [0.3, 0.37],
  part: [0.46, 0.57],
  aside: [0.57, 0.63],
  turn: [0.62, 0.66],
  split: [0.71, 0.8],
  rest: [0.73, 0.82],
  drift: [0.86, 0.9],
} as const
const during = (phase: number, name: keyof typeof TIMES) => ramp(phase, TIMES[name][0], TIMES[name][1])
const mix = (a: Flat, b: Flat, t: number): Flat => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

export type Spot = readonly [number, number, number]
/** Where a strand is. It turns in the picture, and spins around its own long axis. */
export interface Place {
  at: Flat
  turn: number
  spin: number
  /** 0 before the copy is made, 1 afterward */
  size: number
}
/** Where each chromosome lies at the start */
const START: Record<string, { at: Flat; turn: number }> = {
  'long-mother': { at: [-0.036, 0.024], turn: 0.5 },
  'long-father': { at: [0.036, 0.02], turn: -0.7 },
  'short-father': { at: [-0.03, -0.042], turn: -0.9 },
  'short-mother': { at: [0.028, -0.042], turn: 0.8 },
}
const LINE = { long: 0.034, short: -0.038 }
/** From the middle to each chromosome of a pair. The ends of the inner arms meet. */
export const PAIR = {
  long: TWIN + sin(LEAN) * (STRANDS.long.lower + STRANDS.long.tip) + STRANDS.long.thick * 0.7,
  short: TWIN + sin(LEAN) * (STRANDS.short.lower + STRANDS.short.tip) + STRANDS.short.thick * 0.7,
}
/** In the two cells, the long chromosome lies on the left. In the four cells, it lies above the short one. */
const BESIDE = { long: -0.022, short: 0.029 }
const ABOVE: Record<Size, Flat> = { long: [-0.002, 0.014], short: [0.001, -0.017] }

export function place(one: Strand, phase: number): Place {
  const { size, from, side } = one
  const half = halfOf(one)
  const begin = START[`${size}-${from}`]!
  const [met, turned, split] = [during(phase, 'meet'), during(phase, 'turn'), during(phase, 'split')]
  let at = mix(begin.at, [half * PAIR[size], LINE[size]], met)
  // First parting: the two of a pair go to different sides. Twins stay together.
  at = mix(at, [half * APART.two, LINE[size] * 0.9], during(phase, 'part'))
  // In the new cell, the chromosomes move side by side. Only then do they turn.
  at = mix(at, [half * APART.two + BESIDE[size], 0], during(phase, 'aside'))
  const turn = begin.turn * (1 - met) + (PI / 2) * turned
  const gap = side * TWIN * during(phase, 'copy')
  let waist: Flat = [at[0] + gap * cos(turn), at[1] + gap * sin(turn)]
  // Second parting: the twins go up and down, waist first, so their arms trail behind.
  // On the way, the long one gets above the short one.
  const drift = during(phase, 'drift')
  const across = half * (APART.two + (APART.across - APART.two) * drift)
  const up = side * (LOBE.beans + (APART.up - LOBE.beans) * drift)
  const [x, y] = ABOVE[size]
  const rest = during(phase, 'rest')
  waist = [waist[0] + (across + x - waist[0]) * rest, waist[1] + (up - waist[1]) * split + y * rest]
  return {
    at: waist,
    turn,
    spin: PI * split,
    size: side < 0 ? 1 : ramp(phase, TIMES.copy[0] - 0.02, TIMES.copy[0]),
  }
}

/** A tip is held at the end of a strand's lower arm, and leans as that arm does. */
export interface Tip {
  at: Spot
  turn: number
  spin: number
  lean: number
  size: number
}
const heldBy = (one: Strand, phase: number): Tip => {
  const { at, turn, spin, size } = place(one, phase)
  const { lower } = STRANDS[one.size]
  const [x, y] = [lower * one.side * sin(LEAN) * cos(spin), -lower * cos(LEAN)]
  return {
    at: [
      at[0] + x * cos(turn) - y * sin(turn),
      at[1] + x * sin(turn) + y * cos(turn),
      -lower * one.side * sin(LEAN) * sin(spin),
    ],
    turn,
    spin,
    lean: one.side * LEAN,
    size,
  }
}
/** The tip that a strand had at the start: on it, on its way, or on the strand that it was traded to */
export function tip(one: Strand, phase: number): Tip {
  const home = heldBy(one, phase)
  const t = during(phase, 'trade')
  if (one.tipGoesTo === one.id || t === 0) return home
  const away = heldBy(
    ALL.find(({ id }) => id === one.tipGoesTo)!,
    phase,
  )
  if (t === 1) return away
  const [x, y] = mix([home.at[0], home.at[1]], [away.at[0], away.at[1]], t)
  // One passes in front of the other.
  const z = (one.from === 'mother' ? 1 : -1) * 0.005 * sin(PI * t)
  return { ...home, at: [x, y, z], lean: home.lean + (away.lean - home.lean) * t }
}

/** Which of the four cells a strand ends in, such as "left-top" */
export const cellOf = (one: Strand) =>
  `${halfOf(one) < 0 ? 'left' : 'right'}-${one.side < 0 ? 'bottom' : 'top'}`
/** What a cell holds in the end: for each size, the color of the strand and of its tip */
export const holds = (cell: string) =>
  ALL.filter((one) => cellOf(one) === cell).map((one) => {
    const tipFrom = ALL.find((other) => other.tipGoesTo === one.id)!
    return { size: one.size, from: one.from, tip: tipFrom.from }
  })

/** The skins that can be seen: how far each is from the middle, and how it is stretched */
export interface Skin {
  name: string
  at: Flat
  stretch: Spot
}
/** When one kind of skin takes the place of another */
export const SWAPS = { bean: 0.52, two: 0.56, beans: 0.82, four: 0.86 }
const SIDES = [
  ['left', -1],
  ['right', 1],
] as const
export function skins(phase: number): Skin[] {
  if (phase < SWAPS.bean) {
    const pull = ramp(phase, 0.45, SWAPS.bean)
    return [{ name: 'one', at: [0, 0], stretch: [1 + 0.32 * pull, 1 - 0.22 * pull, 1 - 0.2 * pull] }]
  }
  if (phase < SWAPS.two)
    return [{ name: 'bean', at: [0, 0], stretch: [0.95 + 0.13 * ramp(phase, SWAPS.bean, SWAPS.two), 1, 1] }]
  return SIDES.flatMap(([side, half]): Skin[] => {
    if (phase < SWAPS.beans) {
      const x = 0.074 + (APART.two - 0.074) * ramp(phase, SWAPS.two, 0.575)
      const long = ramp(phase, 0.7, SWAPS.beans)
      return [
        {
          name: `two-${side}`,
          at: [half * x, 0],
          stretch: [1 - 0.24 * long, 1 + 0.32 * long, 1 - 0.18 * long],
        },
      ]
    }
    const drift = during(phase, 'drift')
    const across = half * (APART.two + (APART.across - APART.two) * drift)
    if (phase < SWAPS.four) return [{ name: `bean-${side}`, at: [across, 0], stretch: [1, 1, 1] }]
    return (['top', 'bottom'] as const).map((end) => ({
      name: `four-${side}-${end}`,
      at: [across, (end === 'top' ? 1 : -1) * (LOBE.beans + (APART.up - LOBE.beans) * drift)],
      stretch: [1, 1, 1],
    }))
  })
}

/** The thread that pulls at the waist of a strand: where it starts, and how much of it is there */
export function pull(one: Strand, phase: number): { from: Flat; size: number } {
  const half = halfOf(one)
  if (phase < 0.6)
    return {
      from: [half * (0.08 + 0.05 * during(phase, 'part')), 0],
      size: ramp(phase, 0.43, 0.46) * (1 - ramp(phase, 0.555, 0.575)),
    }
  return {
    from: [half * APART.two, one.side * (0.06 + 0.018 * during(phase, 'split'))],
    size: ramp(phase, 0.68, 0.7) * (1 - ramp(phase, 0.78, 0.81)),
  }
}
