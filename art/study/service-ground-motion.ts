// Which way the current takes from the transformer to a machine and back, and when. No three.js. The parts, steps and
// texts are in content/models/service-ground.json. Lengths in hundredths of a meter of the model, not of a real house.
import { lengthOf, pointAt, rounded, type Spot } from './breaker-panel-motion.ts'

export { lengthOf, pointAt, rounded, type Spot }

/** The coil in the transformer: its upper end feeds the hot wire, its lower end is the neutral. */
export const COIL = { x: 9, top: 27, low: 23.5 }
export const PANEL = { x: [33, 44], y: [8, 23], z: 3 } as const
export const CASE = { x: [53, 62], y: [2.5, 20.5], z: 4 } as const
export const BREAKER = { x: 37, y: 18.8 }
export const NEUTRAL = { x: [36, 42.4], y: 14.2 } as const
export const GROUND = { x: [36, 42.4], y: 11 } as const
export const STRAP = 41.4
export const MOTOR = { x: 58, y: 8.5 }
/** Where the bare spot of the hot wire touches the case, and where the green wire is screwed to it. */
export const TOUCH: Spot = [55.4, 20.2, 0]
export const SCREW: Spot = [53.5, 13.6, 0]
export const ROD = { house: 36.8, second: 46.8, pole: 3, low: -11 }

const pipe = { hot: 17.7, neutral: 16.9, ground: 16.1 }
/** From the transformer to the breaker. */
export const LINE: Spot[] = [
  [COIL.x + 1.4, COIL.top, 0],
  [13.5, COIL.top, 0],
  [30, 26.6, 0],
  [35, 26.6, 0],
  [35, BREAKER.y, 0],
  [BREAKER.x - 1.9, BREAKER.y, 0],
]
export const HOT: Spot[] = [
  [BREAKER.x + 1.9, BREAKER.y, 0],
  [43, BREAKER.y, 0],
  [43, pipe.hot, 0],
  [54.6, pipe.hot, 0],
]
/** On to the motor, or up to the case when the wire has come loose. */
export const TO_MOTOR: Spot[] = [
  [54.6, pipe.hot, 0],
  [58.8, pipe.hot, 0],
  [58.8, 11.4, 0],
]
export const LOOSE: Spot[] = [[54.6, pipe.hot, 0], [55.4, 18.4, 0], TOUCH]
/** The white wire, from the motor to the neutral bar, and from there to the transformer. */
export const BACK: Spot[] = [
  [57.2, 11.4, 0],
  [57.2, pipe.neutral, 0],
  [42.9, pipe.neutral, 0],
  [40.4, 15.8, 0],
  [40.4, NEUTRAL.y, 0],
]
export const SUPPLY: Spot[] = [
  [36.4, NEUTRAL.y, 0],
  [33.9, NEUTRAL.y, 0],
  [33.9, 25.2, 0],
  [30, 25.2, 0],
  [13.5, COIL.low, 0],
  [COIL.x + 1.4, COIL.low, 0],
]
/** The green wire, from the case to the ground bar. */
export const GREEN: Spot[] = [
  SCREW,
  [54.4, 13.6, 0],
  [54.4, pipe.ground, 0],
  [43.2, pipe.ground, 0],
  [43.2, GROUND.y, 0],
  [42.2, GROUND.y, 0],
]
/** From the ground bar to the rods in the earth. */
export const EARTH: Spot[] = [
  [ROD.house, GROUND.y, 0],
  [ROD.house, 0.6, 0],
]
export const POLE: Spot[] = [
  [COIL.x - 1.4, COIL.low, 0],
  [ROD.pole, COIL.low, 0],
  [ROD.pole, 0.6, 0],
]

const flip = (line: readonly Spot[]) => [...line].reverse()
const along = (x: number, to: number, y: number): Spot[] => [
  [x, y, 0],
  [to, y, 0],
]
const coil: Spot[] = [
  [COIL.x, COIL.low, 0],
  [COIL.x, COIL.top, 0],
]
const through: Spot[] = [...LINE, ...HOT]
const toCase: Spot[] = [...LOOSE, [53.3, 20.2, 0], SCREW]

/** The ways of the current. A round begins and ends in the coil of the transformer. */
export const WAYS = {
  normal: [...coil, ...through, ...TO_MOTOR, [58, 10, 0], ...BACK, ...along(40.4, 36.4, NEUTRAL.y), ...SUPPLY, coil[0]!], // prettier-ignore
  fault: [...coil, ...through, ...toCase, ...GREEN, ...along(42.2, STRAP, GROUND.y), [STRAP, NEUTRAL.y, 0], ...along(STRAP, 36.4, NEUTRAL.y), ...SUPPLY, coil[0]!], // prettier-ignore
  soil: [...coil, ...through, ...toCase, ...GREEN, ...along(42.2, ROD.house, GROUND.y), ...EARTH, [ROD.house, -5, 0], [28, -8.5, 0], [12, -8.5, 0], [ROD.pole, -5, 0], ...flip(POLE), coil[0]!], // prettier-ignore
  surge: [[21, 24.4, 0], ...flip(SUPPLY).slice(2), ...along(36.4, STRAP, NEUTRAL.y), [STRAP, GROUND.y, 0], ...along(STRAP, ROD.house, GROUND.y), ...EARTH, [ROD.house, -9.5, 0]], // prettier-ignore
} satisfies Record<string, Spot[]>
export type Way = keyof typeof WAYS

/** All moments lie on a frame, so that dots and marks come and go at once. */
export const FRAMES = 200
export const WHEN = {
  normal: [0.03, 0.25],
  fault: [0.27, 0.35],
  soil: [0.5, 0.75],
  surge: [0.83, 0.93],
} as const
/** Between these two moments, the strap is missing. */
const MISSING = [0.47, 0.79] as const
const RESET = 0.485
/** The breaker is pushed off by hand before the strap comes back. */
const OFF = 0.76

/** Which way the current takes now, if any flows. */
export const flowAt = (phase: number) =>
  (Object.keys(WAYS) as Way[]).find((way) => phase >= WHEN[way][0] && phase < WHEN[way][1])
/** The breaker lets current through. */
export const isClosed = (phase: number) =>
  phase < WHEN.fault[1] || (phase >= RESET && phase < OFF) || phase >= 0.81
export const hasStrap = (phase: number) => phase < MISSING[0] || phase >= MISSING[1]
/** The hot wire has come loose and touches the case. */
export const isLoose = (phase: number) => phase >= 0.26 && phase < 0.77
/** The case is live as long as the breaker is closed and the wire touches it. */
export const isCaseLive = (phase: number) => isLoose(phase) && isClosed(phase)
export const JUMPS = [...Object.values(WHEN).flat(), ...MISSING, RESET, OFF, 0.26, 0.77, 0.81]
