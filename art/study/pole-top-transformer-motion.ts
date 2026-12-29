// Where the power of the pole-top transformer runs, and when what happens. No three.js. The parts, steps and texts are in
// content/models/pole-top-transformer.json. Lengths in meters, at about a third of the real size. The house is on the right.
import type { Spot } from './breaker-panel-motion.ts'
export { lengthOf, pointAt, rounded, type Spot } from './breaker-panel-motion.ts'

export const POLE = { x: -0.17, r: 0.042, top: 0.955 }
/** The line at the top of the pole. */
export const LINE = { y: 1.0, from: -0.42, to: 0.5 }
export const TANK = { x: 0.07, r: 0.115, floor: 0.27, top: 0.585 }
/** The middle of the core. The coils go around its middle leg. */
export const CORE = { y: 0.4, leg: 0.018, window: 0.055, high: 0.075, thick: 0.03 }
export const HIGH = { x: TANK.x, y: 0.7, z: -0.03 }
export const ARRESTER = { x: 0.148, z: -0.03, low: 0.6, top: 0.69 }
/** The fuse tube hangs on a hinge below and is held by a clip above. */
export const FUSE = { x: -0.055, hinge: 0.755, clip: 0.87, z: 0.012 }
export const LOW = { x: TANK.x + TANK.r + 0.022, y: 0.5, z: [-0.04, 0, 0.04] }
export const HOUSE = { x: 0.44, y: 0.46 }
export const RUN = { x: POLE.x + POLE.r + 0.004, z: 0.012 }
export const DEEP = -0.13

const TAP: Spot[] = [
  [-0.055, LINE.y, 0],
  [-0.055, FUSE.clip + 0.012, 0],
]
const THROUGH: Spot[] = [
  [FUSE.x, FUSE.hinge, FUSE.z],
  [FUSE.x, 0.728, 0],
]
const TOP: Spot = [HIGH.x, HIGH.y + 0.026, HIGH.z]
const IN: Spot[] = [TOP, [HIGH.x, 0.56, HIGH.z], [HIGH.x + 0.043, 0.52, 0], [HIGH.x + 0.043, 0.35, 0.012]]
const OUT: Spot[] = [
  [TANK.x + 0.03, 0.35, 0.02],
  [TANK.x + 0.03, 0.49, 0.02],
  [LOW.x + 0.012, LOW.y, LOW.z[2]!],
  [0.3, 0.47, 0.01],
  [HOUSE.x, HOUSE.y, 0],
]
const START: Spot = [LINE.from, LINE.y, 0]
const back = (way: readonly Spot[]): Spot[] => [...way].reverse()

/** The ways of the balls. */
export const WAYS = {
  line: [[START, [LINE.to, LINE.y, 0]]],
  /** Down to the upper arm of the open fuse, where it ends. */
  waiting: [[...TAP]],
  high: [[...TAP, ...THROUGH, ...IN]],
  low: [OUT],
  surge: [
    [START, ...TAP, ...THROUGH, TOP, [ARRESTER.x, ARRESTER.top + 0.012, ARRESTER.z], [ARRESTER.x, ARRESTER.low, ARRESTER.z]],
    [
      [TANK.x - TANK.r - 0.004, 0.3, 0.02],
      [RUN.x + 0.004, 0.285, RUN.z],
      [RUN.x + 0.004, DEEP, RUN.z],
    ],
  ],
  backLow: [back(OUT)],
  backHigh: [back([...TAP, ...THROUGH, ...IN])],
  backLine: [
    [[-0.055, LINE.y, 0], START],
    [[-0.055, LINE.y, 0], [LINE.to, LINE.y, 0]],
  ],
} satisfies Record<string, Spot[][]> // prettier-ignore

/** All moments lie on a frame, so that the balls come and go at once. */
export const FRAMES = 200
export const WHEN = {
  surge: 0.3,
  calm: 0.42,
  storm: 0.48,
  repaired: 0.72,
  fault: 0.76,
  open: 0.8,
  again: 0.96,
} as const

const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** What goes on now. */
export const stateAt = (phase: number) =>
  phase < WHEN.surge
    ? 'normal'
    : phase < WHEN.calm
      ? 'surge'
      : phase < WHEN.storm
        ? 'normal'
        : phase < WHEN.repaired
          ? 'backfeed'
          : phase < WHEN.fault
            ? 'normal'
            : phase < WHEN.again
              ? 'open'
              : 'normal'
/** How far the fuse tube has dropped, from 0 to 1. */
export const dropAt = (phase: number) =>
  slide(phase, WHEN.fault, WHEN.open) - slide(phase, 0.92, WHEN.again)
