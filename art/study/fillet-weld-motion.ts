// How two fillet welds join an upright plate to a flat one, and how they pull it as they cool. No three.js. The
// parts, steps and texts are in content/models/fillet-weld.json.

/** Moments of the cycle. */
export const WHEN = {
  tacked: 0.04,
  first: 0.2,
  firstDone: 0.4,
  pulled: 0.5,
  second: 0.58,
  secondDone: 0.76,
  pulledBack: 0.84,
  marked: 0.86,
  cleared: 0.95,
}

/** 0 before `from`, 1 after `to`, and an even slide between them. */
const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))
/** Everything goes back to loose plates at the end. */
const kept = (phase: number) => 1 - slide(phase, WHEN.cleared, 0.99)

/** How large the two tacks are, from 0 to 1. */
export const tacksAt = (phase: number) => slide(phase, WHEN.tacked, WHEN.tacked + 0.03) * kept(phase)
/** How much of the first weld is done, from 0 to 1. */
export const firstAt = (phase: number) => slide(phase, WHEN.first, WHEN.firstDone) * kept(phase)
/** How much of the second weld is done, from 0 to 1. */
export const secondAt = (phase: number) => slide(phase, WHEN.second, WHEN.secondDone) * kept(phase)

/** How far the upright leans to the side of the first weld, in degrees. */
export const leanAt = (phase: number) =>
  (4 * slide(phase, WHEN.first + 0.05, WHEN.pulled) -
    3 * slide(phase, WHEN.second + 0.05, WHEN.pulledBack)) *
  kept(phase)

/** Which weld the arc works on: -1 for the first, on the left, 1 for the second, and 0 while there is no arc. */
export const arcAt = (phase: number) =>
  phase > WHEN.first && phase < WHEN.firstDone ? -1 : phase > WHEN.second && phase < WHEN.secondDone ? 1 : 0

/** Whether the lines for the size are shown, from 0 to 1. */
export const marksAt = (phase: number) => slide(phase, WHEN.marked, WHEN.marked + 0.015) * kept(phase)
