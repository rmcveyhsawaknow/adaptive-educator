// How a motor starter pulls in, holds itself, gets too hot and trips. No three.js. The parts, steps and texts are in
// content/models/motor-starter.json. Lengths in meters. The moving parts slide along x, the current runs down along y.
import type { Spot } from './breaker-panel-motion.ts'
export { lengthOf, pointAt, rounded, type Spot } from './breaker-panel-motion.ts'

/** The middles of the three main contacts, and of the small holding contact. */
export const POLES = [-0.06, -0.005, 0.05] as const
export const HOLD = 0.112
/** Where the copper strip stands beside each bridge, and how high the two ends of a bridge are. */
export const STRIP = -0.018
export const TIP = 0.036
/** How far the magnet pulls the moving core, and how far the hot strips push the slider. */
export const GAP = 0.014
export const PUSH = 0.012
/** The small contact in the overload relay opens at this part of the way. */
export const TRIP = 0.85
/** The strips of two metals stand from here up to there. */
export const BIMETAL = { foot: -0.205, tip: -0.105 }

export const FRAMES = 240
export const WHEN = { on: 0.25, tooMuch: 0.55, trip: 0.75, reset: 0.95 }

const between = (phase: number, from: number, to: number) => {
  const t = Math.min(1, Math.max(0, (phase - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const now = (phase: number) => phase - Math.floor(phase)

/** If current runs in the coil of the magnet. */
export const coilAt = (phase: number) => now(phase) >= WHEN.on && now(phase) < WHEN.trip
/** From 0, held off by the springs, to 1, pulled in. */
export const pulledAt = (phase: number) =>
  between(now(phase), WHEN.on, WHEN.on + 0.025) - between(now(phase), WHEN.trip, WHEN.trip + 0.025)
export const isClosed = (phase: number) => pulledAt(phase) > 0.999
/** If the motor takes more current than it should. */
export const isTooMuch = (phase: number) => now(phase) >= WHEN.tooMuch && now(phase) < WHEN.trip
/** From 0, straight, to 1, bent all the way. The strips bend while they get hot, and straighten while they cool. */
export const bentAt = (phase: number) => {
  const t = now(phase)
  if (t < WHEN.trip) return Math.min(1, Math.max(0, (t - WHEN.tooMuch) / (WHEN.trip - WHEN.tooMuch))) * TRIP
  return TRIP * (1 - between(t, WHEN.trip + 0.12, WHEN.reset))
}
/** After it has tripped, the small contact stays open until a person presses the reset button. */
export const isTripped = (phase: number) => now(phase) >= WHEN.trip && now(phase) < WHEN.reset
/** From 0 to 1, how far the small trip contact is open. It snaps open, and never while the coil has current. */
export const openAt = (phase: number) => (isTripped(phase) ? 1 : 0)

/** The way of the current in a contact: down a strip, over the bridge, and down the next strip. */
const down = (pole: number, top: number, end: number, z: number): Spot[] => [
  [pole + STRIP, top, z],
  [pole + STRIP, TIP, z],
  [pole - 0.004, TIP, z],
  [pole - 0.004, -TIP, z],
  [pole + STRIP, -TIP, z],
  [pole + STRIP, end, z],
]
export const WAYS = {
  main: POLES.map((pole) => down(pole, 0.205, -0.29, 0.017)),
  hold: [down(HOLD, 0.13, -0.075, 0.014)],
} satisfies Record<string, Spot[][]>
