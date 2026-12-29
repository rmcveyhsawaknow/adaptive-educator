// How light, electrons and holes move in the solar cell. In one cycle, three packets of light each set one electron
// free, and each electron goes round the circuit and meets its hole again. No three.js, so that a test can read it.

export type Point = readonly [x: number, y: number, z: number]

/** Heights of the layers, from the metal at the back to the light side. */
export const LAYERS = {
  back: [0.0224, 0.0262],
  lower: [0.0266, 0.0852],
  upper: [0.0856, 0.118],
  coat: [0.1184, 0.1202],
  metal: 0.1265,
} as const
/** Where the two silicon layers touch. */
export const BORDER = 0.0854
export const HALF = { x: 0.12, z: 0.08 }
/** The thin metal lines on top, and the thick one that joins them. */
export const FINGERS = [-0.09, -0.03, 0.03, 0.09] as const
export const BUS = -0.05

/** Moments of the cycle. */
export const TIME = {
  arrive: 0.19,
  leave: 0.34,
  across: 0.47,
  metal: 0.56,
  back: 0.86,
  meet: 0.93,
}

/** Each electron: where light hits it, and the metal line that it goes to. */
export const SITES = [
  { at: [-0.066, 0.056, -0.02], finger: -0.09, late: 0 },
  { at: [-0.006, 0.066, -0.032], finger: -0.03, late: 0.02 },
  { at: [0.054, 0.05, -0.014], finger: 0.03, late: 0.045 },
] as const satisfies readonly { at: Point; finger: number; late: number }[]

/** The wire from the metal line on top through the lamp to the metal at the back. */
export const LAMP: Point = [0.176, 0.127, BUS]
export const WIRE_IN: readonly Point[] = [
  [0.112, 0.1285, BUS],
  [0.135, 0.1285, BUS],
  [0.15, 0.11, BUS],
  [0.165, 0.1025, BUS],
  [0.1735, 0.1075, BUS],
]
export const WIRE_OUT: readonly Point[] = [
  [0.1785, 0.1075, BUS],
  [0.186, 0.092, BUS],
  [0.18, 0.05, BUS],
  [0.158, 0.026, BUS],
  [0.135, 0.0243, BUS],
  [0.118, 0.0243, BUS],
]

const { hypot, max, min } = Math
export const part = (phase: number, from: number, to: number) =>
  min(max((phase - from) / (to - from), 0), 1)
export const ease = (t: number) => t * t * (3 - 2 * t)
const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const far = (a: Point, b: Point) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** The place on a way after a share of its length. */
export function along(way: readonly Point[], share: number): Point {
  let left = way.slice(1).reduce((sum, point, i) => sum + far(way[i]!, point), 0) * min(max(share, 0), 1)
  let i = 0
  while (i < way.length - 2 && left > far(way[i]!, way[i + 1]!)) left -= far(way[i]!, way[++i]!)
  return mix(way[i]!, way[i + 1]!, min(left / far(way[i]!, way[i + 1]!), 1))
}

/** Where the hole waits until an electron fills it. */
export const waitOf = (i: number): Point => [SITES[i]!.at[0], 0.0375, SITES[i]!.at[2]]

/** The way of an electron outside the silicon: metal line, wire, lamp, wire, metal at the back. */
export const roundOf = (i: number): readonly Point[] => {
  const { finger, at } = SITES[i]!
  return [
    [finger, 0.1285, at[2]],
    [finger, 0.1285, BUS],
    ...WIRE_IN,
    [LAMP[0], 0.131, BUS],
    ...WIRE_OUT,
    [0.11, 0.0315, BUS],
    [waitOf(i)[0] + 0.008, 0.0315, at[2]],
  ]
}

/** An electron, or undefined while there is nothing to see. */
export function electronAt(phase: number, i: number): Point | undefined {
  const { at, finger, late } = SITES[i]!
  const t = phase - late
  if (t < TIME.arrive || t > TIME.meet) return undefined
  const beside: Point = [at[0] + 0.0105, at[1] + 0.004, at[2]]
  const over: Point = [at[0] + (finger - at[0]) * 0.35, 0.104, at[2]]
  const top: Point = [finger, 0.1285, at[2]]
  if (t < TIME.leave) return mix(at, beside, ease(part(t, TIME.arrive, TIME.arrive + 0.05)))
  if (t < TIME.across) return mix(beside, over, ease(part(t, TIME.leave, TIME.across)))
  if (t < TIME.metal) return mix(over, top, ease(part(t, TIME.across, TIME.metal)))
  const way = roundOf(i)
  if (t < TIME.back) return along(way, part(t, TIME.metal, TIME.back))
  return mix(way.at(-1)!, waitOf(i), ease(part(t, TIME.back, TIME.meet)))
}

/** A hole, or undefined while there is none. */
export function holeAt(phase: number, i: number): Point | undefined {
  const { at, late } = SITES[i]!
  const t = phase - late
  if (t < TIME.arrive || t > TIME.meet) return undefined
  return mix(at, waitOf(i), ease(part(t, TIME.leave, TIME.across + 0.04)))
}

/** The tip of a packet of light on its way to an electron. */
export function lightAt(phase: number, i: number): Point | undefined {
  const { at, late } = SITES[i]!
  const t = part(phase - late, 0, TIME.arrive)
  if (phase - late < 0.002 || t >= 1) return undefined
  return [at[0], 0.21 + (at[1] - 0.21) * t, at[2]]
}

/** Light with too little energy passes all of the silicon and ends in the metal at the back. */
export const WEAK = { x: 0.098, z: -0.022 }
export function weakAt(phase: number): Point | undefined {
  const t = part(phase, 0.004, 0.24)
  if (t <= 0 || t >= 1) return undefined
  return [WEAK.x, 0.21 + (LAYERS.back[1] - 0.21) * t, WEAK.z]
}

/** How bright the lamp is, from 0 to 1: it glows while electrons pass through it. */
export const glowAt = (phase: number) => ease(part(phase, 0.6, 0.66)) - ease(part(phase, 0.86, 0.92))
