// What moves in a cell of zinc and copper. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/electrochemical-cell.json.

const { max, min, PI } = Math
const between = (phase: number, from: number, to: number) => min(max((phase - from) / (to - from), 0), 1)

/** The bridge goes down, and comes up again just before the cycle ends. */
export const DOWN = { from: 0.08, to: 0.16 }
export const UP = { from: 0.93, to: 0.99 }
export const LIFT = 0.058
/** The feet of the bridge touch the liquid when it is this far above its place. */
export const TOUCH = 0.032
/** Current flows only while both feet are in the liquid. */
export const RUNS = {
  from: DOWN.from + (DOWN.to - DOWN.from) * (1 - TOUCH / LIFT),
  to: UP.from + (UP.to - UP.from) * (TOUCH / LIFT),
}
export const ELECTRONS = 7

export const runs = (phase: number) => phase >= RUNS.from && phase < RUNS.to
/** How far the bridge is above its place */
export const bridgeAt = (phase: number) =>
  LIFT * (1 - between(phase, DOWN.from, DOWN.to) + between(phase, UP.from, UP.to))
/** The needle of the voltmeter: 0 at rest, 1 at its reading */
export const needleAt = (phase: number) =>
  between(phase, RUNS.from, RUNS.from + 0.025) * (1 - between(phase, RUNS.to, RUNS.to + 0.012))
/** The share of the reaction that has run */
export const ranAt = (phase: number) => between(phase, RUNS.from, RUNS.to)
/** Where an electron is on its way from the zinc to the copper, 0 to 1. It waits there while nothing flows. */
export const electronAt = (phase: number, i: number) => (ranAt(phase) * 5 + i / ELECTRONS) % 1
/** An ion on its way, 0 to 1. Each kind has two, half a way apart. */
export const ionAt = (phase: number, i: number) => (ranAt(phase) * 5 + i / 2) % 1
/** The size of a ball. It is nothing near both ends of its way, so that its return is never seen, and while nothing flows. */
export const sizeAt = (phase: number, way: number) =>
  min(1, max(0, min(way - 0.06, 0.94 - way) / 0.08)) *
  between(phase, RUNS.from, RUNS.from + 0.02) *
  (1 - between(phase, RUNS.to - 0.02, RUNS.to))
/** The thickness of the zinc below the liquid, and of the new copper, against the strip at the start */
export const zincAt = (phase: number) => 1 - 0.55 * ranAt(phase)
export const copperAt = (phase: number) => 0.92 + 0.6 * ranAt(phase)
export const NEEDLE = { rest: PI / 4, reading: -PI / 6 }
/** Volts at 25 °C, with zinc at 1 mol/L and copper at ten to this power */
export const volts = (power: number) => 1.1 + (0.0592 / 2) * power
