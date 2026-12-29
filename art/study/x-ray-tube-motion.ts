// An X-ray tube that takes a picture of a test block with two hard bars in it. No three.js. Lengths in meters. The parts,
// steps and texts are in content/models/x-ray-tube.json.

export type Spot = readonly [x: number, y: number, z: number]
/** Where the electrons start, where they hit the target, and the heights that the X-rays pass. */
export const START: Spot = [-0.026, 0.13, 0]
export const HIT: Spot = [0.0245, 0.13, 0]
export const LEAD = { top: 0.1665, side: -0.06, bottom: 0.0965 }
export const BLOCK = { top: 0.056, bottom: 0.036 }
export const BARS = [-0.001, 0.05] as const
export const BAR = { radius: 0.0046, y: 0.046 }
export const PLATE = 0.0158

/** Where each of the X-rays that leave through the window would reach the plate. */
export const RAYS = [-0.023, 0.004, 0.0245, 0.045, 0.073] as const
/** These two meet a hard bar and stay there. */
export const STOPPED = BARS.map((x) => HIT[0] + ((x - HIT[0]) * (HIT[1] - PLATE)) / (HIT[1] - BAR.y))
/** These leave the target toward the lead, and stay there. */
export const LOST: readonly Spot[] = [
  [-0.012, LEAD.top, -0.012],
  [LEAD.side, 0.142, -0.01],
  [-0.03, LEAD.bottom, -0.008],
]
export const ELECTRONS: readonly Spot[] = [
  [0, 0.0035, -0.002],
  [0.002, -0.0035, 0.001],
  [-0.001, 0, 0.0035],
  [0.0035, 0.001, -0.0035],
  [0.0045, -0.001, 0],
]

export const FLY = { from: 0.18, to: 0.36 }
export const LIGHT = { from: 0.4, window: 0.5, plate: 0.72 }
const between = (phase: number, from: number, to: number) =>
  Math.min(Math.max((phase - from) / (to - from), 0), 1)

export const isHot = (phase: number) => phase >= 0.05 && phase < 0.94
/** The spot on the target glows once the electrons have hit it. */
export const spotGlows = (phase: number) => phase >= FLY.to && phase < 0.94
export const hasPicture = (phase: number) => phase >= LIGHT.plate && phase < 0.94

/** Where an electron is, or null when it is not free. They fly faster and faster. */
export function electronAt(phase: number, i: number): Spot | null {
  if (phase < 0.07 || phase >= FLY.to) return null
  const off = ELECTRONS[i]!
  const way = between(phase, FLY.from, FLY.to) ** 2
  return [
    START[0] + (HIT[0] - START[0]) * way + off[0],
    START[1] + off[1] * (1 - 0.5 * way),
    off[2] * (1 - 0.5 * way),
  ]
}
/** All X-rays move at the same speed: they fall this far below the target. */
export const deep = (phase: number) =>
  phase < LIGHT.window
    ? 0.006 + between(phase, LIGHT.from, LIGHT.window) * 0.036
    : 0.042 + between(phase, LIGHT.window, LIGHT.plate) * (HIT[1] - PLATE - 0.042)

/** An X-ray on its way to the plate at `x`, which stops at the height `end`. It stays there until the tube is switched off. */
export function rayAt(phase: number, x: number, end: number): Spot | null {
  if (phase < LIGHT.from || phase >= 0.94) return null
  const down = Math.min(deep(phase), HIT[1] - end)
  return [HIT[0] + ((x - HIT[0]) * down) / (HIT[1] - PLATE), HIT[1] - down, 0]
}
/** An X-ray on its way to the lead. */
export function lostAt(phase: number, i: number): Spot | null {
  if (phase < LIGHT.from || phase >= 0.94) return null
  const to = LOST[i]!
  const long = Math.hypot(to[0] - HIT[0], to[1] - HIT[1], to[2] - HIT[2])
  const way = Math.min(deep(phase) / long, 1)
  return [HIT[0] + (to[0] - HIT[0]) * way, HIT[1] + (to[1] - HIT[1]) * way, HIT[2] + (to[2] - HIT[2]) * way]
}
