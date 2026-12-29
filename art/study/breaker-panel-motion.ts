// Where the wires of the panel run, and when what is on. No three.js. The parts, steps and texts are in
// content/models/breaker-panel.json. Lengths in meters.

export type Spot = readonly [number, number, number]

/** The height of a row of breakers. Row 0 holds circuits 1 and 2. */
export const rowAt = (row: number) => 0.095 - 0.026 * row
/** Which bar the tongue of a row belongs to. The bars take turns. */
export const barOf = (row: number): 'one' | 'two' => (row % 2 ? 'two' : 'one')
export const BAR = { one: -0.009, two: 0.009 }
export const LUG = { one: -0.025, two: 0.025, y: 0.226 }
/** Where the breakers end at the outside, and how far to the front their screws are. */
export const END = 0.099
const FRONT = -0.005
export const NEUTRAL = { y: -0.17, z: -0.021, end: 0.095 }
export const GROUND = { y: -0.21, z: -0.028 }
/** The bottom of the box. The cables go through it. */
export const FLOOR = -0.3
const OUT = -0.345

export interface Circuit {
  side: -1 | 1
  rows: readonly number[]
  /** Where its cable leaves the box. */
  x: number
  /** Its screws on the neutral bar and on the ground bar. */
  neutral?: number
  ground: number
}
/** The circuits by their number, which counts odd on the left and even on the right. */
export const CIRCUITS = {
  1: { side: -1, rows: [0], x: -0.15, neutral: -0.08, ground: -0.085 },
  3: { side: -1, rows: [1, 2], x: -0.133, ground: -0.07 },
  7: { side: -1, rows: [3], x: -0.114, neutral: -0.055, ground: -0.055 },
  2: { side: 1, rows: [0], x: 0.1505, neutral: 0.08, ground: 0.085 },
  4: { side: 1, rows: [1], x: 0.136, neutral: 0.065, ground: 0.07 },
  6: { side: 1, rows: [2], x: 0.1215, neutral: 0.05, ground: 0.055 },
  8: { side: 1, rows: [3], x: 0.107, neutral: 0.035, ground: 0.04 },
} satisfies Record<number, Circuit>
export type Number_ = keyof typeof CIRCUITS

/** The hot wire of a circuit, from its breaker down into the cable. */
export const hotWire = (number: Number_, pole = 0): Spot[] => {
  const { side, rows, x }: Circuit = CIRCUITS[number]
  const y = rowAt(rows[pole]!)
  const column = rows.length > 1 ? x + (pole ? 0.004 : -0.004) : x
  const deep = rows.length > 1 && !pole ? 0.005 : FRONT
  return [
    [side * END, y, FRONT],
    [column, y, FRONT],
    [column, -0.262, FRONT],
    [x, -0.284, deep],
    [x, OUT, deep],
  ]
}
/** The white wire, from the neutral bar down into the cable. */
export const neutralWire = (number: Number_): Spot[] => {
  const { neutral, x }: Circuit = CIRCUITS[number]
  return [
    [neutral!, NEUTRAL.y - 0.006, NEUTRAL.z],
    [neutral!, -0.192, 0.016],
    [neutral!, -0.202, 0.016],
    [x, -0.262, 0.016],
    [x, -0.284, 0.005],
    [x, OUT, 0.005],
  ]
}
/** The bare wire, from the ground bar down into the cable. */
export const groundWire = (number: Number_): Spot[] => {
  const { side, ground, x }: Circuit = CIRCUITS[number]
  return [
    [ground, GROUND.y - 0.006, GROUND.z],
    [ground, -0.232, -0.02],
    [x - side * 0.006, -0.264, -0.014],
    [x - side * 0.005, -0.276, 0],
    [x, -0.288, 0],
    [x, OUT, 0],
  ]
}
export const serviceHot = (bar: 'one' | 'two'): Spot[] => [
  [LUG[bar], 0.345, 0],
  [LUG[bar], LUG.y - 0.004, 0],
]
export const serviceNeutral: Spot[] = [
  [0.065, 0.345, 0],
  [0.065, 0.282, 0],
  [0.166, 0.25, NEUTRAL.z],
  [0.166, NEUTRAL.y, NEUTRAL.z],
  [NEUTRAL.end - 0.004, NEUTRAL.y, NEUTRAL.z],
]

const back = (line: readonly Spot[]) => [...line].reverse()
/** From the meter through the main breaker, one bar and one breaker, up to the screw of the wire. */
const feed = (side: -1 | 1, row: number): Spot[] => {
  const bar = barOf(row)
  return [
    ...serviceHot(bar),
    [LUG[bar], 0.14, -0.008],
    [BAR[bar], 0.122, -0.008],
    [BAR[bar], rowAt(row), -0.008],
    [side * 0.026, rowAt(row), -0.008],
    [side * 0.034, rowAt(row), FRONT + 0.006],
  ]
}
/** Along the front of the neutral bar. */
const along = (from: number, to: number): Spot[] => [
  [from, NEUTRAL.y, -0.0115],
  [to, NEUTRAL.y, -0.0115],
]

/** The ways of the current, each from the meter and back to the meter. */
export const WAYS = {
  one: [
    ...feed(-1, 0),
    ...hotWire(1),
    ...back(neutralWire(1)),
    ...along(-0.08, 0.088),
    ...back(serviceNeutral),
  ],
  both: [...feed(-1, 2), ...hotWire(3, 1), ...back(hotWire(3)), ...back(feed(-1, 1))],
  even: [
    ...feed(-1, 0),
    ...hotWire(1),
    ...back(neutralWire(1)),
    ...along(-0.08, 0.065),
    ...neutralWire(4),
    ...back(hotWire(4)),
    ...back(feed(1, 1)),
  ],
  fault: [
    ...feed(1, 3),
    ...hotWire(8),
    ...back(groundWire(8)),
    [0.04, GROUND.y, -0.019],
    [0, GROUND.y, -0.019],
    [0, NEUTRAL.y, -0.0115],
    ...along(0.01, 0.088),
    ...back(serviceNeutral),
  ],
} satisfies Record<string, Spot[]>
export type Way = keyof typeof WAYS

const apart = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const mix = (a: Spot, b: Spot, t: number): Spot => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

/** The same line with round corners. */
export const rounded = (line: readonly Spot[], radius: number, parts: number): Spot[] => {
  const kept = line.filter((spot, i) => !i || apart(spot, line[i - 1]!) > 1e-6)
  return kept.flatMap((spot, i) => {
    const [before, after] = [kept[i - 1], kept[i + 1]]
    if (!before || !after) return [spot]
    const [a, b] = [before, after].map((other) =>
      mix(spot, other, Math.min(radius, apart(spot, other) * 0.45) / apart(spot, other)),
    ) as [Spot, Spot]
    return Array.from({ length: parts + 1 }, (_, k) =>
      mix(mix(a, spot, k / parts), mix(spot, b, k / parts), k / parts),
    )
  })
}
export const lengthOf = (line: readonly Spot[]) =>
  line.slice(1).reduce((sum, spot, i) => sum + apart(spot, line[i]!), 0)
export const pointAt = (line: readonly Spot[], far: number): Spot => {
  let left = far
  for (let i = 0; i + 1 < line.length; i++) {
    const long = apart(line[i]!, line[i + 1]!)
    if (left <= long) return mix(line[i]!, line[i + 1]!, long ? left / long : 0)
    left -= long
  }
  return line.at(-1)!
}

/** All moments lie on a frame, so that dots and marks come and go at once. */
export const FRAMES = 200
export const WHEN = {
  one: [0.05, 0.23],
  both: [0.25, 0.4],
  even: [0.42, 0.6],
  fault: [0.62, 0.7],
  reset: 0.77,
  mainOff: [0.8, 0.93],
} as const

const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** Which way the current takes now, if any flows. */
export const flowAt = (phase: number) =>
  (Object.keys(WAYS) as Way[]).find((way) => phase >= WHEN[way][0] && phase < WHEN[way][1])
/** The handle of the main breaker: 1 is on, -1 is off. */
export const mainAt = (phase: number) =>
  1 -
  2 * slide(phase, WHEN.mainOff[0] - 0.01, WHEN.mainOff[0]) +
  2 * slide(phase, WHEN.mainOff[1], WHEN.mainOff[1] + 0.01)
/** The handle of breaker 8. It trips to the middle. Then a person sets it to off, and to on again. */
export const handleAt = (phase: number) =>
  1 -
  slide(phase, WHEN.fault[1], WHEN.fault[1] + 0.005) -
  slide(phase, 0.735, 0.745) +
  2 * slide(phase, WHEN.reset - 0.01, WHEN.reset)
/** What is live: the bars with the other circuits, and the wire of circuit 8. The wires from the meter always are. */
export const liveAt = (phase: number) => {
  const bars = phase < WHEN.mainOff[0] || phase >= WHEN.mainOff[1] + 0.01
  return { service: true, bars, eight: bars && (phase < WHEN.fault[1] || phase >= WHEN.reset) }
}
