// The way of the refrigerant through an air conditioner, as a flat line. Lengths in meters. No three.js. The parts, steps
// and texts are in content/models/cooling-loop.json. The room is on the left and the outdoors on the right.
type Spot = readonly [number, number]

/** A line whose corners are rounded with radius `r`. */
export function rounded(corners: readonly Spot[], r: number, parts = 6): Spot[] {
  const line: Spot[] = [corners[0]!]
  for (let i = 1; i + 1 < corners.length; i++) {
    const [a, b, c] = [corners[i - 1]!, corners[i]!, corners[i + 1]!]
    const [before, after] = [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(c[0] - b[0], c[1] - b[1])]
    const cut = Math.min(r, before / 2, after / 2)
    const from: Spot = [b[0] + ((a[0] - b[0]) * cut) / before, b[1] + ((a[1] - b[1]) * cut) / before]
    const to: Spot = [b[0] + ((c[0] - b[0]) * cut) / after, b[1] + ((c[1] - b[1]) * cut) / after]
    for (let k = 0; k <= parts; k++) {
      const t = k / parts
      const [p, q, s] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
      line.push([p * from[0] + q * b[0] + s * to[0], p * from[1] + q * b[1] + s * to[1]])
    }
  }
  line.push(corners.at(-1)!)
  return line
}

/** Tubes of the two coils: x or y of each pass, and where a pass starts and ends. */
export const COLD = { left: -0.375, right: -0.185, rows: [0.3, 0.33, 0.36, 0.39] }
export const HOT = { low: 0.055, high: 0.225, rows: [0.335, 0.368, 0.401] }
export const VALVE: Spot = [-0.085, 0.3]
export const PUMP = { x: 0.235, low: 0.06, high: 0.185, in: 0.1 }

const [c1, c2, c3, c4] = COLD.rows as [number, number, number, number]
const [h1, h2, h3] = HOT.rows as [number, number, number]
/** The four stretches of the loop, in the order of the flow. */
export const WAYS = {
  /** Behind the valve: cold, and mostly liquid. */
  cold: rounded([[VALVE[0] - 0.012, VALVE[1]], [COLD.left, c1], [COLD.left, c2], [COLD.right, c2]], 0.015), // prettier-ignore
  /** The rest of the cold coil and the wide pipe to the compressor: gas. */
  back: rounded([[COLD.right, c2], [COLD.right, c3], [COLD.left, c3], [COLD.left, c4], [-0.045, c4], [0.06, c4], [0.06, PUMP.in], [PUMP.x - 0.047, PUMP.in]], 0.015), // prettier-ignore
  /** Out of the compressor and down the first half of the hot coil: hot gas. */
  hot: rounded([[PUMP.x, PUMP.high + 0.004], [PUMP.x, HOT.high + 0.012], [h1, HOT.high + 0.012], [h1, HOT.low], [h2, HOT.low]], 0.0155), // prettier-ignore
  /** The rest of the hot coil and the thin pipe back to the valve: warm liquid. */
  warm: rounded([[h2, HOT.low], [h2, HOT.high], [h3, HOT.high], [h3, 0.026], [-0.045, 0.026], [-0.045, VALVE[1]], [VALVE[0] + 0.012, VALVE[1]]], 0.0155), // prettier-ignore
} as const
export type Way = keyof typeof WAYS

/** How long a line is, and the point `s` meters along it. */
export const lengthOf = (line: readonly Spot[]) =>
  line.slice(1).reduce((all, [x, y], i) => all + Math.hypot(x - line[i]![0], y - line[i]![1]), 0)
export function pointAt(line: readonly Spot[], s: number): Spot {
  let left = s
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!]
    const step = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (left <= step && step > 0)
      return [a[0] + ((b[0] - a[0]) * left) / step, a[1] + ((b[1] - a[1]) * left) / step]
    left -= step
  }
  return line.at(-1)!
}

/** Turns of the indoor fan, the outdoor fan and the compressor in one cycle. Whole turns, so that the end fits. */
export const TURNS = { blower: 12, fan: 16, pump: 20 }
/** Where the piston stands, from 0 at the bottom to 1 at the top. */
export const pistonAt = (phase: number) => (1 - Math.cos(phase * TURNS.pump * 2 * Math.PI)) / 2
