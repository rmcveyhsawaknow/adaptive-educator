// How one front wheel of a car goes up and down, is steered and is driven in one round. No three.js. The parts, steps
// and texts are in content/models/front-wheel.json. Lengths in inches of the real car, angles in radians.
const { PI, asin, atan2, cos, hypot, max, min, sin, sqrt } = Math

const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** The middle of the wheel stands so high over the road. */
export const AXLE = 12
/** How far a bump lifts the wheel. */
export const BUMP = 3
/** The lower arm: where it is hinged on the car, and its other end below the middle of the wheel. */
export const HINGE = [-14.5, 5.4] as const
export const BALL = 4.9
/** The inner joint of the drive shaft. The outer one is over the ball joint, at x = 0. */
export const INNER = -14.5
/** Where the tie rod holds the wheel, seen from the middle of the steering. The other end is on the rack. */
export const ARM = [1.6, -6.2] as const
export const RACK = [-12, -6.2] as const
const ROD = hypot(ARM[0] - RACK[0], ARM[1] - RACK[1])
/** The gear on the rack. */
export const PINION = 1.1

/** How high the wheel is lifted: over a bump, and then a small swing that dies out. */
export const liftAt = (phase: number) => BUMP * (ease(0.06, 0.12, phase) - ease(0.15, 0.27, phase))
/** The angle of the steered wheel, seen from above. */
export const steerAt = (phase: number) =>
  0.42 * (ease(0.33, 0.4, phase) - ease(0.46, 0.53, phase)) -
  0.42 * (ease(0.53, 0.56, phase) - ease(0.57, 0.61, phase)) +
  0.42 * (ease(0.7, 0.76, phase) - ease(0.88, 0.94, phase))
/** The drive shaft and the wheel make whole turns, so that a round ends where it began. */
export const spinAt = (phase: number) => 3 * 2 * PI * ease(0.64, 0.98, phase)
/** The angle of the lower arm around its hinge, against its place at rest. */
export const armAt = (lift: number) => {
  const long = hypot(HINGE[0], BALL - HINGE[1])
  return asin((BALL + lift - HINGE[1]) / long) - asin((BALL - HINGE[1]) / long)
}
/** The slope of the drive shaft. */
export const shaftAt = (lift: number) => atan2(lift, -INNER)
/** Both ends of the tie rod, seen from above: on the wheel and on the rack. The rod never changes its length. */
export const tieRodAt = (steer: number) => {
  const [x, z] = ARM
  const wheel = [x * cos(steer) + z * sin(steer), z * cos(steer) - x * sin(steer)] as const
  return { wheel, rack: [wheel[0] - sqrt(ROD ** 2 - (wheel[1] - RACK[1]) ** 2), RACK[1]] as const }
}
/** How far the rack has moved. */
export const rackAt = (steer: number) => tieRodAt(steer).rack[0] - RACK[0]
