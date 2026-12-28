// How a circuit breaker switches off by itself, slowly by heat and at once by a magnet. No three.js. The parts,
// steps and texts are in content/models/circuit-breaker.json.

/** Moments of the cycle. The first half is an overload, the second one a short circuit. */
export const WHEN = {
  overload: 0.12,
  bent: 0.36,
  cooling: 0.43,
  cool: 0.54,
  off: 0.6,
  on: 0.63,
  closed: 0.685,
  short: 0.755,
  pushed: 0.772,
  offAgain: 0.9,
  onAgain: 0.93,
  closedAgain: 0.967,
}
/** How long the contacts take to open and to close. */
const [OPENS, CLOSES] = [0.012, 0.025]

/** 0 before `from`, 1 after `to`, and an even slide between them. */
const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** How far the contacts are open, from 0 to 1. */
export const openAt = (phase: number) =>
  slide(phase, WHEN.bent, WHEN.bent + OPENS) -
  slide(phase, WHEN.closed - CLOSES, WHEN.closed) +
  slide(phase, WHEN.pushed, WHEN.pushed + OPENS) -
  slide(phase, WHEN.closedAgain - CLOSES, WHEN.closedAgain)

/** How far heat bends the strip, from 0 to 1. */
export const heatAt = (phase: number) =>
  slide(phase, WHEN.overload, WHEN.bent) - slide(phase, WHEN.cooling, WHEN.cool)
/** How far the magnet pushes the plunger out, from 0 to 1. */
export const pushAt = (phase: number) =>
  slide(phase, WHEN.short + 0.004, WHEN.pushed) - slide(phase, 0.8, 0.82)
/** The arm presses the hook aside for a moment when it closes. */
const pressedAside = (phase: number) =>
  Math.max(
    ...[WHEN.closed, WHEN.closedAgain].map(
      (closed) => slide(phase, closed - CLOSES, closed - CLOSES / 2) - slide(phase, closed, closed + 0.008),
    ),
  )
/** How far the end of the strip, with its hook, stands to the side. At 1 the arm is free. */
export const bendAt = (phase: number) => Math.max(heatAt(phase), pushAt(phase), pressedAside(phase))

/** Where the handle stands: 1 is on, 0 the middle, and -1 is off. */
export const handleAt = (phase: number) =>
  1 -
  slide(phase, WHEN.bent, WHEN.bent + 0.02) -
  slide(phase, WHEN.off - 0.04, WHEN.off) +
  2 * slide(phase, WHEN.on, WHEN.closed + 0.005) -
  slide(phase, WHEN.pushed, WHEN.pushed + 0.016) -
  slide(phase, WHEN.offAgain - 0.03, WHEN.offAgain) +
  2 * slide(phase, WHEN.onAgain, WHEN.closedAgain + 0.005)

/** How bright the arc between the contacts burns, from 0 to 1. */
export const arcAt = (phase: number) =>
  Math.max(
    ...[WHEN.bent, WHEN.pushed].map(
      (from) => slide(phase, from, from + 0.006) - slide(phase, from + 0.026, from + 0.034),
    ),
  )

/** The current as a multiple of what the breaker is made for. */
export const currentAt = (phase: number) => {
  if (openAt(phase) > 0) return 0
  if (phase >= WHEN.short && phase < 0.9) return 6
  return 0.7 + 0.9 * (phase < 0.6 ? slide(phase, WHEN.overload, WHEN.overload + 0.05) : 0)
}

const MOMENTS = 2000
const flowed = [0]
for (let i = 0; i < MOMENTS; i++) flowed.push(flowed[i]! + currentAt((i + 0.5) / MOMENTS))
/** Dots on the way of the current. */
export const DOTS = 9
/** The way of all dots in one cycle, as a share of the whole path. It ends with a dot in every old place. */
const LAPS = 12 / DOTS
/** How far the dots have moved, as a share of the whole path. */
export const movedAt = (phase: number) => (flowed[Math.round(phase * MOMENTS)]! / flowed[MOMENTS]!) * LAPS
