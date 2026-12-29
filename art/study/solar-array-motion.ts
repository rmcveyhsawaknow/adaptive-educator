// A string of solar panels with its two safety switches and its inverter: what is on, what still holds a voltage, and
// when. No three.js. Lengths are in millimeters of the model, with y up and the cut at z = 0. Parts, steps and texts
// are in content/models/solar-array.json.
const { max, min, hypot, sin, PI } = Math

export type Place = readonly [number, number, number]

/** The cases on the wall: left, right, bottom, top. */
export const CASES = {
  dc: { left: -128, right: -84, bottom: 34, top: 84 },
  inverter: { left: -46, right: 34, bottom: 34, top: 98 },
  ac: { left: 58, right: 98, bottom: 34, top: 84 },
  grid: { left: 112, right: 146, bottom: 34, top: 84 },
} as const
/** How far the cases reach from the wall to the front. */
export const DEPTH = { back: -29.7, front: 14 } as const
/** The blades in the two switches: where each one turns, how long it is and how far it opens. */
export const BLADES = {
  dc: [-118, -100],
  ac: [66, 84],
  pivot: 52,
  long: 16,
  open: (40 * PI) / 180,
} as const
/** The depth at which the wires run. */
export const WIRE = { z: -6, r: 1.4 } as const

/** The roof: its front edge, how steep it is, and how long it is from the front edge to the back. */
export const ROOF = { y: 112, z: 24, slope: (35 * PI) / 180, long: 70, thick: 4 } as const
/** A place on the roof: across, up the slope, and above its surface. */
export const onRoof = (x: number, up: number, over: number): Place => [
  x,
  ROOF.y + up * sin(ROOF.slope) + over * Math.cos(ROOF.slope),
  ROOF.z - up * Math.cos(ROOF.slope) + over * sin(ROOF.slope),
]
export const PANELS = { at: [-96, 0, 96], wide: 92, from: 7, to: 65, low: 5, high: 8 } as const

export const TIME = {
  /** The AC switch opens and is locked, then the DC switch. Both close again at the end, the DC switch first. */
  ac: [0.17, 0.22],
  acLock: [0.23, 0.25],
  dc: [0.31, 0.36],
  dcLock: [0.37, 0.4],
  drain: [0.43, 0.66],
  unlock: [0.85, 0.87],
  dcAgain: [0.88, 0.91],
  fill: [0.91, 0.93],
  acAgain: [0.93, 0.96],
} as const

const clamp = (n: number) => min(max(n, 0), 1)
const share = (phase: number, [from, to]: readonly [number, number]) => clamp((phase - from) / (to - from))
const smooth = (t: number) => t * t * (3 - 2 * t)

/** How far a switch is open, from 0 to 1. */
export const acOpenAt = (phase: number) =>
  phase < 0.8 ? smooth(share(phase, TIME.ac)) : 1 - smooth(share(phase, TIME.acAgain))
export const dcOpenAt = (phase: number) =>
  phase < 0.8 ? smooth(share(phase, TIME.dc)) : 1 - smooth(share(phase, TIME.dcAgain))
export const isClosed = (open: number) => open < 0.02
export const lockAt = (side: 'ac' | 'dc', phase: number) =>
  phase < 0.8 ? smooth(share(phase, TIME[`${side}Lock`])) : 1 - smooth(share(phase, TIME.unlock))
/** What the capacitors still hold. They empty fast at first, and then more and more slowly. */
export const storedAt = (phase: number) =>
  phase < 0.8 ? (1 - share(phase, TIME.drain)) ** 2 : smooth(share(phase, TIME.fill))

/** The lamps that show a voltage between two wires. */
export const LAMPS = {
  panels: [-109, 88.5, WIRE.z],
  inverter: [-66, 19, WIRE.z],
  output: [47, 19, WIRE.z],
  grid: [104, 94.5, WIRE.z],
} as const satisfies Record<string, Place>
export type Lamp = keyof typeof LAMPS
export const isLit = (lamp: Lamp, phase: number) =>
  ({
    panels: true,
    grid: true,
    inverter: isClosed(dcOpenAt(phase)) || storedAt(phase) > 0.01,
    output: isClosed(acOpenAt(phase)),
  })[lamp]

// --- The wires ---
const Z = WIRE.z
const strip = onRoof(0, 2.5, 3.6)
/** From the plus end of the string down through the DC switch into the inverter. */
export const PLUS: readonly Place[] = [
  [-138, strip[1], strip[2]],
  [-141, 106, 27],
  [-132, 101, 14],
  [-120, 97, Z],
  [-118, 92, Z],
  [-118, BLADES.pivot, Z],
  [-118, 13, Z],
  [-22, 13, Z],
  [-22, 40, Z],
  [16, 40, Z],
  [16, 57, Z],
]
/** Where the minus wire lies on the roof: behind the panels, far from everything on the wall. */
const laid = (x: number, up: number) => onRoof(x, up, WIRE.r + 0.2)
/** From the inverter through the DC switch, and round the back of the roof to the minus end of the string. */
export const MINUS: readonly Place[] = [
  [10, 57, Z],
  [10, 46, Z],
  [-34, 46, Z],
  [-34, 25, Z],
  [-100, 25, Z],
  [-100, BLADES.pivot, Z],
  [-100, 92, Z],
  [-101, 94, -3],
  [-112, 95.5, 8],
  [-130, 97, 22],
  [-144, 102, 31],
  [-146.8, 110, 29],
  laid(-147.5, 0),
  laid(-147.5, 67.8),
  laid(147.5, 67.8),
  laid(147.5, 2.5),
  [138, strip[1], strip[2]],
]
/** The way of the charge: down the plus wire, back up the minus wire, and through the panels. */
export const LOOP: readonly Place[] = [...PLUS, ...MINUS, PLUS[0]!]

const steps = LOOP.slice(1).map((b, i) => hypot(...b.map((n, k) => n - LOOP[i]![k]!)))
const LONG = steps.reduce((sum, n) => sum + n, 0)
export const alongLoop = (part: number): Place => {
  let rest = (((part % 1) + 1) % 1) * LONG
  let i = 0
  while (i < steps.length - 1 && rest > steps[i]!) rest -= steps[i++]!
  const [a, b, t] = [LOOP[i]!, LOOP[i + 1]!, rest / steps[i]!]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

/** The balls of charge in the DC wires. In one cycle each one moves on by some places of the ones ahead of it. */
export const DOTS = 11
export const PLACES = 4
/** How far the charge has moved, from 0 to 1 in a cycle. It moves only while both switches are closed. */
export const movedAt = (phase: number) => {
  const [first, last] = [TIME.ac[0], 1 - TIME.acAgain[1]]
  return (min(phase, first) + max(0, phase - TIME.acAgain[1])) / (first + last)
}
/** A ball inside a panel can't be seen. */
export const dotAt = (phase: number, i: number): { at: Place; size: number } => {
  const at = alongLoop((i + PLACES * movedAt(phase)) / DOTS)
  const onStrip = Math.abs(at[1] - strip[1]) < 0.1 && at[2] > 20
  const inPanel = onStrip && PANELS.at.some((x) => Math.abs(at[0] - x) < PANELS.wide / 2 - 12)
  return { at, size: inPanel ? 0 : 1 }
}

/** AC runs back and forth. How far the balls in its wires are from the middle of their way. */
export const swingAt = (phase: number) =>
  isClosed(acOpenAt(phase)) && isClosed(dcOpenAt(phase)) ? 5 * sin(2 * PI * 25 * phase) : 0
