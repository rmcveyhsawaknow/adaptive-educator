// What a trap under a sink does: it stays closed, the sink drains, the water is pulled out when the vent is blocked, and
// the bend is taken off and cleaned. No three.js. The parts, steps and texts are in content/models/sink-trap.json.

/** Moments of the cycle. */
export const WHEN = {
  drain: 0.14,
  drained: 0.34,
  frost: 0.38,
  again: 0.4,
  pull: 0.46,
  empty: 0.51,
  gas: 0.54,
  clear: 0.63,
  refill: 0.65,
  full: 0.69,
  loosen: 0.71,
  loose: 0.75,
  spill: 0.76,
  down: 0.82,
  up: 0.89,
  tighten: 0.93,
  tight: 0.96,
}

/** 0 before `from`, 1 after `to`, and an even slide between them. */
const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** How much of the sink is still full, from 0 to 1. */
export const bowlAt = (phase: number) => 1 - slide(phase, WHEN.drain, WHEN.drained) + slide(phase, 0.97, 1)

/** Whether water runs from the sink: 0 or 1, with a short start and end. */
export const runningAt = (phase: number) => {
  const once = (from: number, to: number) => slide(phase, from, from + 0.02) - slide(phase, to - 0.02, to)
  return once(WHEN.drain, WHEN.drained) + once(WHEN.again, WHEN.empty) + once(WHEN.refill, WHEN.full)
}

/** How much of the seal is missing in the bend: 0 when it is closed, 1 when gas can pass. */
export const missingAt = (phase: number) =>
  slide(phase, WHEN.pull, WHEN.empty) - slide(phase, WHEN.refill, WHEN.full - 0.02)

/** How much of the water that is left has run out of the open bend into the bucket. */
export const spiltAt = (phase: number) =>
  slide(phase, WHEN.loose, WHEN.spill + 0.02) - slide(phase, 0.965, 1)

/** How thick the frost in the vent is. */
export const frostAt = (phase: number) =>
  slide(phase, WHEN.drained, WHEN.frost) - slide(phase, WHEN.empty + 0.08, WHEN.clear)

/** How far the gas has come through the bend toward the room. */
export const leakAt = (phase: number) =>
  slide(phase, WHEN.empty, WHEN.gas) - slide(phase, WHEN.clear - 0.01, WHEN.refill)

/** How loose the nuts are, and how far the bend has come down. */
export const looseAt = (phase: number) =>
  slide(phase, WHEN.loosen, WHEN.loose) - slide(phase, WHEN.tighten, WHEN.tight)
export const loweredAt = (phase: number) =>
  slide(phase, WHEN.spill + 0.02, WHEN.down) - slide(phase, WHEN.up, WHEN.tighten)
