// How a hand winch lifts a load, holds it and lets it down. Lengths in meters, angles in radians. No three.js here, so
// that the tests can read it. The drum turns around the middle. The crank is to its right.

const { PI, cos, sin, min, max } = Math

/** Teeth of the small wheel on the crank and of the large one on the drum. */
export const TEETH = { small: 12, large: 36 } as const
/** Turns of the crank for one turn of the drum. */
export const RATIO = TEETH.large / TEETH.small
/** Radius where the teeth of the two wheels meet. */
export const REACH = { small: 0.016, large: 0.048 } as const
/** How far the crank stands to the right of the drum. */
export const APART = REACH.small + REACH.large
/** From the middle of the crank to the middle of its grip. */
export const ARM = 0.07
/** From the middle of the drum to the middle of the rope. */
export const WIND = 0.024
/** The wheel that the pawl falls into: teeth, and the radius of their tops and bottoms. */
export const RATCHET = { teeth: 18, top: 0.0285, bottom: 0.0245 } as const
/** Where the pawl turns, and the angle at which its tip lies on the wheel. */
export const PAWL = { x: 0.04, y: 0.04, tip: 1.75 } as const

/** The outline of the pawl around its pin, seen from the front. The first point is the tip. */
export function pawlOutline(): [number, number][] {
  const [x, y] = [RATCHET.bottom * cos(PAWL.tip) - PAWL.x, RATCHET.bottom * sin(PAWL.tip) - PAWL.y + 0.0003]
  return [
    [x, y],
    [x + 0.002, y + 0.0055],
    [-0.004, -0.0055],
    [0.0045, -0.005],
    [0.0068, 0],
    [0.0045, 0.005],
    [-0.0006, 0.0068],
    [x + 0.001, y + 0.0095],
  ]
}
/** The outline of the ratchet wheel when the drum stands at 0: the top and the bottom of each tooth. */
export function ratchetOutline(): [number, number][] {
  const each = (2 * PI) / RATCHET.teeth
  return Array.from({ length: RATCHET.teeth }, (_, i) => {
    // The tip of the pawl lies at the bottom, against a steep face
    const at = PAWL.tip + 0.02 + i * each
    return [
      [RATCHET.top * cos(at), RATCHET.top * sin(at)],
      [RATCHET.bottom * cos(at + each), RATCHET.bottom * sin(at + each)],
    ] as [number, number][]
  }).flat()
}

/** Moments of the cycle. */
const LIFT = { from: 0.03, to: 0.44 }
/** Without a hand on the crank, the drum falls back until the pawl stops it. */
const BACK = { from: 0.44, to: 0.46 }
/** To free the pawl, the crank first takes the load again. */
const TAKE = { from: 0.6, to: 0.62 }
const FREE = { from: 0.62, to: 0.645 }
const DOWN = { from: 0.65, to: 0.95 }
const DROP = { from: 0.955, to: 0.98 }
export const FRAMES = 240

const between = (x: number, { from, to }: { from: number; to: number }) =>
  min(max((x - from) / (to - from), 0), 1)
/** Starts and ends gently, and is even in between. */
const eased = (t: number) => {
  const soft = 0.12
  const speed = 1 / (1 - soft)
  if (t < soft) return (speed * t * t) / (2 * soft)
  if (t > 1 - soft) return 1 - (speed * (1 - t) ** 2) / (2 * soft)
  return speed * (t - soft / 2)
}

/** One turn of the drum lifts the load as high as it goes. */
const TURN = 2 * PI
/** How far past a tooth the drum goes before it falls back. */
const PAST = (0.45 * 2 * PI) / RATCHET.teeth

/** How far the drum has turned. Above 0 it winds up rope. */
export function drumAt(phase: number): number {
  const now = phase - Math.floor(phase)
  if (now >= DOWN.from) return (TURN + PAST) * (1 - eased(between(now, DOWN)))
  return (TURN + PAST) * eased(between(now, LIFT)) - PAST * between(now, BACK) + PAST * between(now, TAKE)
}
/** Two wheels that touch turn in opposite directions. */
export const crankAt = (phase: number) => -RATIO * drumAt(phase)
/** How far the load is above the floor. */
export const heightAt = (phase: number) => WIND * drumAt(phase)

/** How high the edge of the ratchet wheel is under the tip of the pawl. */
export function edgeUnder(drum: number): number {
  const each = (2 * PI) / RATCHET.teeth
  // At 0, the tip lies at the bottom, against a steep face. While the wheel turns, a gentle slope lifts it
  const share = (((drum / each) % 1) + 1) % 1
  return RATCHET.bottom + (RATCHET.top - RATCHET.bottom) * share
}
/** From 0 to 1: how far a hand has lifted the pawl out of the wheel. */
export function freedAt(phase: number): number {
  const now = phase - Math.floor(phase)
  return between(now, FREE) - between(now, DROP)
}
/** How far the pawl is turned from its lowest place. */
export function pawlAt(phase: number): number {
  const long = Math.hypot(PAWL.x - RATCHET.bottom * cos(PAWL.tip), PAWL.y - RATCHET.bottom * sin(PAWL.tip))
  const resting = (edgeUnder(drumAt(phase)) - RATCHET.bottom) / long
  return max(resting, 0.3 * freedAt(phase))
}
