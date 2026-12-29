// How light carries four bits through a fiber optic cable. No three.js. The parts, steps and texts are in
// content/models/fiber-cable.json. Lengths are in millimeters of the model, along the cable from left to right.
// One cycle: a message goes through and is received. Then one ray of light stays in the core, and one gets out.

export type Point = readonly [x: number, y: number]

/** Radii of the layers. In a real cable, the core is far thinner. */
export const R = {
  core: 5,
  cladding: [5.3, 10],
  coating: [10.3, 13],
  buffer: [13.3, 18],
  yarn: 21,
  jacket: [24.3, 28],
} as const
/** Where each layer ends. They are stripped back, one after the other. */
export const END = { jacket: -14, yarn: 6, buffer: 24, coating: 44, glass: 91 } as const
export const START = -91
/** The faces of the laser and of the light detector. They touch the glass, so no ray bends on its way in or out. */
export const LASER = -91.3
export const DETECTOR = 91.3

/** The message: on, off, on, off. */
export const BITS = [1, 0, 1, 0] as const
export const between = (at: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (at - from) / (to - from)))
/** How long a flash is on its way, and when each bit leaves. */
const TRIP = 0.25
export const leaves = (bit: number) => 0.02 + bit * 0.04
export const wayOf = (bit: number, phase: number) => between(phase, leaves(bit), leaves(bit) + TRIP)
/** How long a flash is, so that it does not stick out of the laser or the detector. */
export const FLASH = 11
export const flashAt = (bit: number, phase: number) =>
  LASER + FLASH / 2 + (DETECTOR - LASER - FLASH) * wayOf(bit, phase)
export const flashOn = (bit: number, phase: number) =>
  BITS[bit] === 1 && phase > leaves(bit) && phase < leaves(bit) + TRIP
/** The electric signal of a bit, from 0 to 1. It goes up when the bit has arrived, and stays until the cycle ends. */
export const receivedAt = (bit: number, phase: number) =>
  between(phase, leaves(bit) + TRIP, leaves(bit) + TRIP + 0.02) * (1 - between(phase, 0.94, 0.97))

/** Where the middle of a ray is at most, so that its edge touches the edge of the core. */
export const RAY = 0.8
const HIGH = R.core - RAY
/** A ray with a wide slant goes from edge to edge of the core, and never out. */
const TURNS = 7
export const TRAPPED: readonly Point[] = [
  [LASER, 0],
  ...Array.from({ length: TURNS }, (_, i): Point => [START + 14 + i * 25.4, i % 2 ? -HIGH : HIGH]),
  [DETECTOR, 0],
]
/** A ray that hits the edge too steeply. It goes on through the cladding, a bit flatter, and ends in the coating. */
export const LOST: readonly Point[] = [
  [LASER, -3],
  [START + 7, R.core],
  [START + 15.5, R.cladding[1]],
  [START + 18, 11.6],
]

/** How much of each straight piece of a ray is drawn, when the ray has gone a share of its whole way. */
export function pieces(ray: readonly Point[], share: number): number[] {
  const long = ray.slice(1).map(([x, y], i) => Math.hypot(x - ray[i]![0], y - ray[i]![1]))
  let left = share * long.reduce((sum, one) => sum + one, 0)
  return long.map((one) => {
    const part = between(left, 0, one)
    left -= one
    return part
  })
}
export const trappedAt = (phase: number) => between(phase, 0.48, 0.62)
/** A ray gets thinner at its end, so that it does not vanish at once. */
export const trappedWide = (phase: number) => 1 - between(phase, 0.7, 0.73)
export const lostWide = (phase: number) => 1 - between(phase, 0.91, 0.94)
export const trappedOn = (phase: number) => phase > 0.48 && phase < 0.725
export const lostAt = (phase: number) => between(phase, 0.76, 0.84)
export const lostOn = (phase: number) => phase > 0.76 && phase < 0.935
