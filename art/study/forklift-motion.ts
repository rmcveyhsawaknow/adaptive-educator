// How a forklift takes a load, carries it low, raises it and sets it down. No three.js here, so that the tests can
// read it. One meter of the real truck is 0.1 here. The front axle is at x = 0, the forks point to the right, and the
// ground is at y = 0.

const { PI, min, max, cos, sin } = Math

/** An inch of the real truck. */
export const INCH = 0.00254
/** Made-up weights in pounds, and where they act: inches from the front axle, forward is more than 0. */
export const TRUCK = { weight: 9000, at: -40, high: 0.055 } as const
export const LOAD = { weight: 4000, at: 45, high: 0.062 } as const
export const REAR = -60
/** Half the distance between the middles of the front wheels. */
export const HALF_TRACK = 0.047
export const WHEEL = { front: 0.034, rear: 0.026 } as const
/** The forks rise this far in the pallet before they touch its boards. */
export const PLAY = 0.0057
/** Low enough to travel, and as high as this model goes. */
export const LOW = 0.0187
export const HIGH = 0.13
export const TILT = (6 * PI) / 180
/** What the mast tilts around. */
export const PIVOT = { x: 0.037, y: 0.02 } as const
export const FRAMES = 240

const between = (phase: number, from: number, to: number) => {
  const t = min(max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}
const wrap = (phase: number) => phase - Math.floor(phase)

/** How high the forks are above their lowest place. */
export function liftAt(phase: number): number {
  const p = wrap(phase)
  return (
    LOW * between(p, 0.05, 0.13) +
    (HIGH - LOW) * (between(p, 0.52, 0.66) - between(p, 0.74, 0.88)) -
    LOW * between(p, 0.9, 0.96)
  )
}
/** How high the load is above the floor. It stays there until the forks touch it. */
export const loadLiftAt = (phase: number) => max(0, liftAt(phase) - PLAY)
/** How far the mast leans back. */
export function leanAt(phase: number): number {
  const p = wrap(phase)
  return TILT * (between(p, 0.15, 0.21) - between(p, 0.46, 0.5))
}
/** From 0 to 1: how much of the load the forks carry. */
export function carriedAt(phase: number): number {
  const p = wrap(phase)
  return between(p, 0.072, 0.09) - between(p, 0.93, 0.945)
}
const TRAVEL = { from: 0.25, to: 0.43 }
/** How far the wheels have turned. The truck drives with the load in front. */
export const frontTurnAt = (phase: number) => -4 * PI * between(wrap(phase), TRAVEL.from, TRAVEL.to)
/** The wheel has five holes, so 13 fifths of a turn look like none. */
export const rearTurnAt = (phase: number) => ((-26 * PI) / 5) * between(wrap(phase), TRAVEL.from, TRAVEL.to)
/** How far the rear wheels are steered. */
export function steerAt(phase: number): number {
  const p = wrap(phase)
  return 0.42 * (between(p, 0.27, 0.32) - between(p, 0.37, 0.42))
}

/** Where a point of the mast, the forks or the load goes. */
export function carried(x: number, y: number, lift: number, lean: number): [number, number] {
  const [dx, dy] = [x - PIVOT.x, y + lift - PIVOT.y]
  return [PIVOT.x + dx * cos(lean) - dy * sin(lean), PIVOT.y + dx * sin(lean) + dy * cos(lean)]
}
/** The balance point of the load alone. */
export const loadAt = (phase: number) =>
  carried(LOAD.at * INCH, LOAD.high, loadLiftAt(phase), leanAt(phase))
/** The balance point of the truck with what it carries. */
export function balanceAt(phase: number): [number, number] {
  const share = (carriedAt(phase) * LOAD.weight) / (TRUCK.weight + carriedAt(phase) * LOAD.weight)
  const [x, y] = loadAt(phase)
  const own = TRUCK.at * INCH
  return [own + (x - own) * share, TRUCK.high + (y - TRUCK.high) * share]
}
/** The weight on the rear wheels in pounds, with a load this heavy, 24 inches out on the forks. */
export const rearWeight = (load: number) => (TRUCK.weight * -TRUCK.at - load * LOAD.at) / -REAR
