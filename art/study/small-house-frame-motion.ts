// A small house frame that opens from the roof down to the floor. No three.js. The parts, steps and texts are in
// content/models/small-house-frame.json. Lengths in inches of the real house. The ridge runs along z, and the front is at z = 60.
const { max, min } = Math

export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** From the middle of the house to the outside of a side wall: the run of the roof. */
export const RUN = 96
/** Inches up for each inch across. */
export const SLOPE = 6 / 12
export const RISE = RUN * SLOPE
/** From the ground to the floor, and the steps that climb it. */
export const FLOOR = 35
export const RISERS = 5
export const RISER = FLOOR / RISERS
export const TREAD = 10
/** The upper side of the top plates. */
export const PLATE = FLOOR + 97.1

/** How far a layer is up, in inches, and how large it is, from 0 to 1. */
export interface Shown {
  up: number
  size: number
}
const away = (from: number, far: number, back = 0.92) => {
  return (phase: number): Shown =>
    phase > back - 0.02
      ? { up: 0, size: ease(back, back + 0.05, phase) }
      : {
          up: far * ease(from, from + 0.06, phase),
          size: 1 - ease(from + 0.045, from + 0.075, phase),
        }
}
export const panelsAt = away(0.02, 40)
export const roofAt = away(0.42, 50)
export const wallsAt = away(0.48, 30)
export const deckAt = away(0.54, 30, 0.79)
/** The marks for rise and run. */
export const marksAt = (phase: number) => ease(0.14, 0.19, phase) * (1 - ease(0.29, 0.32, phase))
/** How far the cover of the opening is lifted. */
export const coverAt = (phase: number) => 22 * (ease(0.665, 0.7, phase) - ease(0.77, 0.81, phase))
