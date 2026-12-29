// An extension ladder at the edge of a flat roof. No three.js. The parts, steps and texts are in
// content/models/ladder-at-a-roof.json. Seen from the side: the building is at the right of x = 0, and the feet of the
// ladder at the left. One foot of the real ladder is 0.03 m here. The cut runs through the middle of the ladder, at z = 0.
const { atan2, hypot, max, min, sqrt } = Math

export const FOOT = 0.03
/** Along the ladder from its feet to the roof edge, in feet, when it stands right. */
export const WORKING = 16
export const NEAR = 1.5
export const RIGHT = WORKING / 4
/** The height of the roof edge in feet. */
export const EDGE = sqrt(WORKING ** 2 - RIGHT ** 2)
/** The whole ladder, so that 3 feet stand above the roof. */
export const TOTAL = ((EDGE + 3) / EDGE) * WORKING
/** The distance between two rungs. */
export const RUNG = 1

export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** How far the feet stand from the wall, in feet. It starts and ends right, and is too steep only for the first step. */
export const outAt = (phase: number) =>
  NEAR + (RIGHT - NEAR) * (1 - ease(0.005, 0.045, phase) + ease(0.08, 0.24, phase))
/** The lean from upright, in radians, so that the ladder always lies on the roof edge. */
export const leanAt = (phase: number) => atan2(outAt(phase), EDGE)
/** Along the ladder from its feet to the roof edge, in feet. */
export const lengthAt = (phase: number) => hypot(outAt(phase), EDGE)

/** The marks and ropes are full size at 1 and gone at 0. */
export const groundStripAt = (phase: number) => ease(0.1, 0.24, phase) * (1 - ease(0.92, 0.94, phase))
export const heightStripAt = (phase: number) => ease(0.47, 0.54, phase) * (1 - ease(0.92, 0.94, phase))
export const ropeAt = (phase: number) => ease(0.61, 0.68, phase) * (1 - ease(0.92, 0.94, phase))
export const climberAt = (phase: number) => ease(0.72, 0.74, phase) * (1 - ease(0.92, 0.94, phase))

/** The climb: one limb goes up two rungs while the three others hold. */
const START = 0.75
const END = 0.915
const MOVES = 8
export const LIMBS = ['left-hand', 'right-boot', 'right-hand', 'left-boot'] as const
/** The rung on which each limb starts. */
const FIRST = { 'left-hand': 7, 'right-hand': 6, 'left-boot': 2, 'right-boot': 1 }
export const rungAt = (limb: (typeof LIMBS)[number], phase: number) => {
  const turn = LIMBS.indexOf(limb)
  let rung = FIRST[limb]
  for (let move = turn; move < MOVES; move += LIMBS.length) {
    const each = (END - START) / MOVES
    rung += 2 * ease(START + move * each, START + (move + 0.9) * each, phase)
  }
  return rung
}
/** How far a hand or boot is taken away from the rungs on its way up, in the units of the model. */
export const awayAt = (limb: (typeof LIMBS)[number], phase: number) => {
  const on = (rungAt(limb, phase) - FIRST[limb]) % 2
  return 0.016 * sqrt(sqrt(max(0, on * (2 - on))))
}
