// Where the water of the backflow preventer and the pump runs, and when which valve is open. No three.js. The parts, steps
// and texts are in content/models/backflow-pump.json. Lengths in meters. The street is on the left.
import type { Spot } from './breaker-panel-motion.ts'
export { lengthOf, pointAt, rounded, type Spot } from './breaker-panel-motion.ts'

/** The height of the middle of the pipes. */
export const Y = 0.22
export const PIPE = { in: 0.02, out: 0.0245 }
/** The seats of the two check valves. A disc closes against its seat from the right, so water can only go right. */
export const SEAT = { one: -0.27, two: -0.105 }
/** How far a disc moves from its seat. */
export const LIFT = 0.018
/** The relief valve hangs under the zone. Its disc closes from below, and the diaphragm holds it up. */
export const RELIEF = { x: -0.18, seat: 0.142, lift: 0.011, diaphragm: 0.086 }
export const PUMP = { x: 0.225, wheel: 0.05, inside: 0.064 }
const [START, TOP] = [-0.46, 0.47]
const SIDE = 0.029

/** Around a check valve: through the hole of its seat, and then past the disc. */
const past = (seat: number, up: number): Spot[] => [
  [seat - 0.022, Y + up * 0.009, 0],
  [seat + 0.003, Y + up * 0.011, 0],
  [seat + 0.02, Y + up * SIDE, 0],
  [seat + 0.06, Y + up * SIDE, 0],
]
/** From the street to the seat of the second check valve. */
const first = (up: number): Spot[] => [
  [START, Y + up * 0.009, 0],
  ...past(SEAT.one, up),
  [SEAT.two - 0.022, Y + up * 0.009, 0],
]
/** Through the second check valve and the pump, and up. The lower stream runs around the wheel. */
const second = (up: number): Spot[] => {
  const { x, wheel } = PUMP
  const around = wheel + 0.007
  const half = Array.from({ length: 7 }, (_, i): Spot => {
    const turn = -Math.PI / 2 + ((i + 0.5) / 7) * Math.PI
    return [x, Y + around * Math.sin(turn), -around * Math.cos(turn)]
  })
  return [
    ...past(SEAT.two, up),
    [0.01, Y + up * 0.009, 0],
    [x - 0.004, Y + up * 0.009, 0],
    [x, Y + up * around, 0],
    ...(up < 0 ? half : []),
    [x + up * 0.009, Y + 0.08, 0],
    [x + up * 0.009, TOP, 0],
  ]
}
/** Out of the zone, through the relief valve and down to the floor. */
const out = (side: number): Spot[] => {
  const { x, seat } = RELIEF
  return [
    [x, Y - 0.02, 0],
    [x + side * 0.008, seat + 0.004, 0],
    [x + side * 0.03, seat - 0.007, 0],
    [x + side * 0.046, seat - 0.03, 0],
    [x + side * 0.05, 0.012, 0],
  ]
}

/** The ways of the water. Each has two streams, so that the disc in the middle stays free. */
export const WAYS = {
  street: [first(1), first(-1)],
  house: [second(1), second(-1)],
  /** The street pulls, and the water in front of the first check valve runs back. */
  back: [1, -1].map((up) => first(up).slice(0, 2).reverse()),
  drain: [out(1), out(-1)],
  /** Past the second disc, which some grit holds open. */
  leak: [
    [
      [SEAT.two + 0.05, Y - SIDE, 0],
      [SEAT.two + 0.007, Y - 0.026, 0],
      [SEAT.two + 0.002, Y - 0.011, 0],
      [SEAT.two - 0.02, Y - 0.012, 0],
      ...out(1),
    ],
  ],
} satisfies Record<string, Spot[][]>

/** All moments lie on a frame, so that the balls come and go at once. */
export const FRAMES = 200
export const WHEN = { rest: 0.26, burst: 0.46, empty: 0.52, back: 0.74, grit: 0.78, clean: 0.95 } as const

const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** What the water does now. */
export const stateAt = (phase: number) =>
  phase < WHEN.rest
    ? 'flow'
    : phase < WHEN.burst
      ? 'rest'
      : phase < WHEN.empty
        ? 'burst'
        : phase < WHEN.back
          ? 'empty'
          : phase < WHEN.grit
            ? 'rest'
            : phase < WHEN.clean
              ? 'leak'
              : 'rest'
/** How far the valves are open, from 0 to 1. */
export const oneAt = (phase: number) => 1 - slide(phase, 0.24, WHEN.rest) + slide(phase, 0.98, 1)
export const twoAt = (phase: number) =>
  oneAt(phase) + 0.22 * (slide(phase, 0.77, WHEN.grit) - slide(phase, WHEN.clean - 0.01, WHEN.clean))
export const reliefAt = (phase: number) =>
  slide(phase, WHEN.burst - 0.01, WHEN.burst) -
  slide(phase, WHEN.back - 0.01, WHEN.back) +
  0.5 * (slide(phase, 0.77, WHEN.grit) - slide(phase, WHEN.clean - 0.01, WHEN.clean))
/** Whole turns, so that the wheel stands as before when a cycle ends. */
export const TURNS = 12
export const wheelAt = (phase: number) => TURNS * slide(phase, 0, WHEN.rest)

/** What the three gauges show, in psi: before the first check valve, in the zone, and behind the second one. */
export const PRESSURE = {
  flow: [60, 52, 50],
  rest: [60, 54, 53],
  burst: [0, 0, 53],
  empty: [0, 0, 53],
  leak: [60, 58, 80],
} as const
const HOLD = 0.02
export const gaugesAt = (phase: number): readonly number[] => {
  const now = PRESSURE[stateAt(phase)]
  const starts = [0, WHEN.rest, WHEN.burst, WHEN.back, WHEN.grit, WHEN.clean].filter((at) => at <= phase)
  const since = starts.at(-1)!
  const before = PRESSURE[since ? stateAt(since - 1e-6) : 'rest']
  const t = slide(phase, since, since + HOLD)
  return now.map((value, i) => before[i]! + (value - before[i]!) * t)
}
