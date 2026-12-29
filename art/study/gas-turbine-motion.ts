// How a gas turbine moves: the rotor turns, and air and hot gas flow along the machine. The shaft lies along x and the
// air goes to +x. Lengths in meters. No three.js, so that a test can read it.

/** Rows of blades: each has a turning row and a fixed row. */
export const STAGES = { compressor: 8, turbine: 3 }
export const CANS = 8
export const COMPRESSOR = { from: -0.086, to: -0.004 }
export const TURBINE = { from: 0.0785, to: 0.128 }
export const EXIT = 0.2
/** Middle of the cans, away from the shaft. */
export const CAN = { at: 0.053, radius: 0.0118, head: 0.012, neck: 0.056 }

const { min, max } = Math
const line = (x: number, points: readonly (readonly [number, number])[]) => {
  if (x <= points[0]![0]) return points[0]![1]
  for (let i = 1; i < points.length; i++) {
    const [[a, from], [b, to]] = [points[i - 1]!, points[i]!]
    if (x <= b) return from + ((to - from) * (x - a)) / (b - a)
  }
  return points.at(-1)![1]
}
/** The ring that the air and the gas flow through: its inner and its outer radius. */
export const innerAt = (x: number) =>
  line(x, [
    [COMPRESSOR.from, 0.0205],
    [COMPRESSOR.to, 0.0325],
    [TURBINE.from, 0.0325],
    [TURBINE.to, 0.0275],
    [EXIT, 0.0175],
  ])
export const outerAt = (x: number) =>
  line(x, [
    [COMPRESSOR.from, 0.046],
    [COMPRESSOR.to, 0.0415],
    [TURBINE.from, 0.0435],
    [TURBINE.to, 0.0545],
    [EXIT, 0.067],
  ])
/** Area of the ring, which shrinks where air is squeezed and grows where gas spreads out. */
export const areaAt = (x: number) => Math.PI * (outerAt(x) ** 2 - innerAt(x) ** 2)

type Spot = readonly [x: number, radius: number]
const middle = (x: number): Spot => [x, (innerAt(x) + outerAt(x)) / 2]
/** Ways of the cold air and of the hot gas, at one side of the shaft. */
export const WAYS: Record<'cold' | 'hot', readonly Spot[]> = {
  cold: [
    [-0.108, 0.108],
    [-0.107, 0.07],
    [-0.1025, 0.048],
    [-0.095, 0.037],
    middle(COMPRESSOR.from),
    middle(-0.045),
    middle(COMPRESSOR.to),
    [0.005, 0.045],
    [CAN.head, CAN.at],
  ],
  hot: [
    [CAN.head + 0.014, CAN.at],
    [CAN.neck, CAN.at - 0.001],
    middle(TURBINE.from),
    middle(0.1),
    middle(TURBINE.to),
    middle(0.16),
    middle(EXIT),
    [EXIT + 0.03, 0.044],
  ],
}
/** Where a bit of air is after a share of its way. */
export const flowAt = (way: 'cold' | 'hot', part: number): Spot => {
  const points = WAYS[way]
  const steps = points.slice(1).map(([x, r], i) => Math.hypot(x - points[i]![0], r - points[i]![1]))
  let left = min(max(part, 0), 1) * steps.reduce((a, b) => a + b, 0)
  for (let i = 0; i < steps.length; i++) {
    const [a, b] = [points[i]!, points[i + 1]!]
    if (left <= steps[i]! || i === steps.length - 1) {
      const t = min(left / steps[i]!, 1)
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    }
    left -= steps[i]!
  }
  return points.at(-1)!
}
/** An arrow grows at the start of its way and shrinks at the end. */
export const arrowSize = (part: number) => min(1, 0.02 + part / 0.08, 0.02 + (1 - part) / 0.08)

/** The rotor makes one turn in a cycle. */
export const turnAt = (phase: number) => 2 * Math.PI * phase
/** The flames flicker a little. */
export const flameAt = (phase: number) => 1 + 0.06 * Math.sin(2 * Math.PI * 5 * phase)

/**
 * Angles of the flow between the blades, from the shaft's direction toward the way in which the rotor turns, in degrees:
 * at the front edge and at the back edge of a blade.
 */
export const ANGLES = {
  /** Seen from the moving blade, the air comes from ahead. The blade turns it back toward the shaft's direction. */
  rotor: [-62, -40],
  stator: [48, 6],
  nozzle: [0, 64],
  bucket: [36, -58],
} as const
/** The way in which the flow pushes a row of blades: against the change that the row gives to the flow. */
export const pushOn = (row: keyof typeof ANGLES) => {
  const [a, b] = ANGLES[row].map((angle) => Math.tan((angle * Math.PI) / 180)) as [number, number]
  return Math.sign(a - b)
}
