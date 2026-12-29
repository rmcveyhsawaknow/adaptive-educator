// A substation transformer, cut open: where its parts stand, and how current, the magnetic field and the oil move
// through one round of work. No three.js. Lengths are in millimeters of the model, with y up, the floor under the
// tank at y = 0 and the cut at z = 0. One millimeter of the model stands for five centimeters. Parts, steps and
// texts are in content/models/substation-transformer.json.
const { max, min, hypot, cos, sin, PI } = Math

export type Place = readonly [number, number, number]

/** The tank: half of it along x and z, its height and the thickness of its steel. */
export const TANK = { wide: 56, deep: 22, tall: 92, wall: 2.5 } as const
/** The three limbs of the core, their width, and the height of the yokes that join them. */
export const CORE = { at: [-26, 0, 26] as readonly number[], wide: 9, from: 18, to: 76 } as const
/** The two coils on each limb: the inner one is the low voltage side. */
export const COILS = { lv: 12, hv: 17, high: 40, at: 47 } as const
/** Where the bushings stand on the lid: the high voltage ones at the back, the low voltage ones in front. */
export const HV_BUSHING = { z: -16, high: 34, at: [-26, 0, 26] as readonly number[] }
export const LV_BUSHING = { z: -2, high: 18, at: [-42, 0, 42] as readonly number[] }
/** The radiator on each side of the tank, and the tap changer beside the coils. */
export const RADIATOR = { x: 62, from: 22, to: 78 } as const
export const TAP: Place = [43, 16, -6]
/** The rod that turns the tap changer, and its drive on the lid. */
export const TAP_SHAFT: Place = [48, 58, -12]
/** The conservator over the lid, and the relay in the pipe that joins them. */
export const CONSERVATOR: Place = [-44, 110, -17]
export const RELAY: Place = [14, 99, -17]

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))
export const gap = (a: Place, b: Place) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** One round of the model stands for one short piece of work. In each window, one thing moves. */
export const WINDOWS = {
  in: [0.04, 0.4],
  field: [0.2, 0.6],
  out: [0.4, 0.68],
  oil: [0.62, 0.94],
} as const
export type Flow = keyof typeof WINDOWS

/** Half a turn along a coil, on the open side of the cut. The dots ride on the conductor itself. */
const round = (x: number, r: number, from: number, to: number, steps = 6): Place[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = PI * (i / steps)
    return [x + r * cos(t), mix(from, to, i / steps), r * sin(t)] as Place
  })

/** In at a high voltage bushing, down its stem, and round the outer coil. */
const IN = (n: number): Place[] => {
  const x = HV_BUSHING.at[n]!
  return [
    [x, TANK.tall + HV_BUSHING.high + 10, HV_BUSHING.z],
    [x, TANK.tall + 4, HV_BUSHING.z],
    [x, COILS.at + COILS.high / 2 + 4, HV_BUSHING.z],
    ...round(x, COILS.hv - 2, COILS.at + COILS.high / 2, COILS.at - COILS.high / 2),
  ]
}
/** Out of the inner coil, up the stem of a low voltage bushing and away. */
const OUT = (n: number): Place[] => {
  const limb = CORE.at[n]!
  const x = LV_BUSHING.at[n]!
  return [
    ...round(limb, COILS.lv - 2, COILS.at - COILS.high / 2, COILS.at + COILS.high / 2),
    [limb, COILS.at + COILS.high / 2 + 6, LV_BUSHING.z],
    [x, TANK.tall + 4, LV_BUSHING.z],
    [x, TANK.tall + LV_BUSHING.high + 10, LV_BUSHING.z],
  ]
}
/** Round the steel, in the open space of the cut so that it can be seen: up one limb, along the yoke and down the next. */
const FIELD = (left: number, right: number): Place[] => [
  [CORE.at[left]!, CORE.from + 4, 7],
  [CORE.at[left]!, CORE.to - 2, 7],
  [mix(CORE.at[left]!, CORE.at[right]!, 0.5), CORE.to + 3, 7],
  [CORE.at[right]!, CORE.to - 2, 7],
  [CORE.at[right]!, CORE.from + 4, 7],
  [mix(CORE.at[left]!, CORE.at[right]!, 0.5), CORE.from - 3, 7],
  [CORE.at[left]!, CORE.from + 4, 7],
]
/** Warm oil rises beside the coils, crosses to a radiator, falls through it and comes back in at the bottom. */
const OIL = (side: number): Place[] => [
  [side * 40, 24, 18],
  [side * 44, 70, 18],
  [side * 50, RADIATOR.to, 17],
  [side * (RADIATOR.x - 3), RADIATOR.to, 17],
  [side * (RADIATOR.x - 3), RADIATOR.from, 17],
  [side * 50, RADIATOR.from, 17],
  [side * 44, 16, 18],
  [side * 20, 16, 18],
  [side * 40, 24, 18],
]

export const WAYS: Record<Flow, readonly (readonly Place[])[]> = {
  in: [0, 1, 2].map(IN),
  out: [0, 1, 2].map(OUT),
  field: [FIELD(0, 1), FIELD(1, 2)],
  oil: [OIL(-1), OIL(1)],
}
/** How many of each follow one another on one way. */
export const EACH: Record<Flow, number> = { in: 1, out: 1, field: 2, oil: 2 }

/** A place along a line of points, by its length: 0 at its start, 1 at its end. */
export function along(line: readonly Place[], share: number): Place {
  const long = line.slice(1).map((b, i) => hypot(...b.map((n, k) => n - line[i]![k]!)))
  let rest = clamp(share) * long.reduce((sum, n) => sum + n, 0)
  let i = 0
  while (i < long.length - 1 && rest > long[i]!) rest -= long[i++]!
  const [a, b, t] = [line[i]!, line[i + 1]!, long[i] ? rest / long[i]! : 0]
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}
/** Where a thing is on its way, and how large: 0 when it is not there. */
export function flowAt(flow: Flow, way: number, nth: number, phase: number): { at: Place; size: number } {
  const [from, to] = WINDOWS[flow]
  const each = EACH[flow]
  const run = (to - from) * 0.6
  const late = each === 1 ? (way % 3) / 3 : (nth + ((way * 2) % 3) / 3) / each
  const start = from + late * (to - from - run)
  const share = between(phase, start, start + run)
  return { at: along(WAYS[flow][way]!, share), size: min(1, share * 12, (1 - share) * 12) }
}
/** How far the tap changer has turned, in turns: it ends where it began. */
export const tapAt = (phase: number) => smooth(between(phase, 0.78, 0.9))
/** How far the flag of the pressure relay stands out, from 0 to 1. */
export const flagAt = (phase: number) =>
  smooth(between(phase, 0.93, 0.96)) * (1 - smooth(between(phase, 0.985, 1)))
