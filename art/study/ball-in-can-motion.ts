// A ball that fits exactly into a can of water. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/ball-in-can.json. The ball pushes water out of the full can. What is left fills a cone as wide and as
// high as the can.

const { PI, min, max } = Math

const between = (value: number, from: number, to: number) => {
  const t = min(max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The radius of the ball, of the can and of the cone. The can and the cone are twice as high. */
export const R = 0.04
export const HIGH = 2 * R
/** The bottom of the can on the inside. */
export const BOTTOM = 0.0152
export const CAN = { x: -0.062, outside: R + 0.002 } as const
export const CONE = { x: 0.088 } as const
export const DISH = { r: 0.074, floor: 0.0117, wall: 0.03 } as const

export const FULL = PI * R * R * HIGH
export const BALL = (4 / 3) * PI * R ** 3

const DOWN = { from: 0.08, to: 0.34 } as const
const UP = { from: 0.46, to: 0.6 } as const
const POUR = { from: 0.7, to: 0.8 } as const
const RAISED = HIGH + 0.012

/** How far the middle of the ball is above its place in the can. */
export const liftAt = (phase: number) =>
  RAISED * (1 - between(phase, DOWN.from, DOWN.to) + between(phase, UP.from, UP.to))

/** How much of the ball is below a level. Both count from the bottom of the can. */
export const below = (level: number, lift: number) => {
  const deep = min(max(level - lift, 0), HIGH)
  return (PI * deep * deep * (3 * R - deep)) / 3
}

/** The water in the can. While the ball goes in, the can stays full to the rim. */
export const waterAt = (phase: number) => {
  if (phase < UP.from) return FULL - below(HIGH, liftAt(phase))
  if (phase < 0.9) return (FULL / 3) * (1 - between(phase, POUR.from, POUR.to))
  return FULL * between(phase, 0.92, 0.99)
}
/** How high the water stands in the can. The part of the ball that is under water lifts it. */
export const levelAt = (phase: number) => {
  const [water, lift] = [waterAt(phase), liftAt(phase)]
  let [low, high] = [0, HIGH]
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2
    if (PI * R * R * middle - below(middle, lift) < water) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** The water that ran over, and how high it stands in the dish around the can. */
export const spilledAt = (phase: number) =>
  phase < UP.from ? FULL - waterAt(phase) : BALL * (1 - between(phase, 0.9, 0.96))
export const dishAt = (phase: number) => spilledAt(phase) / (PI * (DISH.r ** 2 - CAN.outside ** 2))
/** The thin film on the outside of the can while water runs over, from 0 to 1. */
export const filmAt = (phase: number) => between(phase, 0.125, 0.15) * (1 - between(phase, 0.32, 0.345))

/** The water in the cone, and how high it stands. A cone that is half full in height holds an eighth. */
export const coneAt = (phase: number) =>
  (FULL / 3) * (between(phase, POUR.from, POUR.to) - between(phase, 0.9, 0.95))
export const coneLevelAt = (phase: number) => HIGH * Math.cbrt(coneAt(phase) / (FULL / 3))
