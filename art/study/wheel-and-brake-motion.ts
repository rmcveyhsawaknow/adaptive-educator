// What a front wheel of a car does: it turns, it is braked, it comes off and goes back on. Lengths in meters. No
// three.js. The parts, steps and texts are in content/models/wheel-and-brake.json. The axle lies along x, and +x is the
// outside of the car.

/** Moments of the cycle. */
export const WHEN = {
  press: 0.2,
  stopped: 0.32,
  released: 0.36,
  loosen: 0.38,
  off: 0.45,
  away: 0.53,
  on: 0.6,
  seated: 0.68,
  tighten: 0.7,
  tight: 0.9,
  drive: 0.92,
}
/** The nuts by their place around the wheel, in the order in which they are tightened. It draws a star. */
export const STAR = [0, 2, 4, 1, 3] as const
/** How far the pads stand from the disc when nobody brakes. A real gap is much smaller. */
export const GAP = 0.0015
/** How far the wheel comes off, and how far the nuts go out before it. */
export const AWAY = { wheel: 0.15, nuts: 0.05 }

/** 0 before `from`, 1 after `to`, and an even slide between them. */
const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** How hard the pedal is pressed, from 0 to 1. The pads touch the disc before the wheel gets slower. */
export const pressedAt = (phase: number) =>
  slide(phase, WHEN.press - 0.02, WHEN.press) - slide(phase, WHEN.stopped + 0.01, WHEN.released)

const TURNS = 10
/** Turns of the wheel since the cycle began. It makes three in one cycle, so that the end fits the beginning. */
export const turnsAt = (phase: number) => {
  const even = Math.min(phase, WHEN.press)
  const slowing = WHEN.stopped - WHEN.press
  const s = slide(phase, WHEN.press, WHEN.stopped) * slowing
  const rising = 1 - WHEN.drive
  const r = slide(phase, WHEN.drive, 1) * rising
  return TURNS * (even + s - (s * s) / (2 * slowing) + (r * r) / (2 * rising))
}

/** How far the wheel stands from the hub, from 0 to 1. */
export const awayAt = (phase: number) =>
  slide(phase, WHEN.off, WHEN.away) - slide(phase, WHEN.on, WHEN.seated)

/** How far a nut is screwed off its stud, from 0 to 1. All come off together, and go on one after the other. */
export const looseAt = (phase: number, nut: number) => {
  const each = (WHEN.tight - WHEN.tighten) / STAR.length
  const from = WHEN.tighten + STAR.indexOf(nut as (typeof STAR)[number]) * each
  return slide(phase, WHEN.loosen, WHEN.off - 0.005) - slide(phase, from, from + each * 0.8)
}
