// The air around a wing section, and what happens when. No three.js. Lengths are in meters. x runs with the wind, and
// y goes up. The wing turns about a point a quarter of the way back, which is the origin. For the two small angles the
// flow is computed without friction (the map of Joukowsky). For the steep one it is drawn by hand, because no simple
// theory gives it. The texts are in content/models/wing-in-the-wind.json.

const { abs, asin, atan2, cos, exp, hypot, max, min, PI, sin, sqrt } = Math
export const FRAMES = 240
export const CHORD = 0.15
export const ANGLES = { small: 4, large: 10, steep: 18 } as const
export type Angle = keyof typeof ANGLES
export type Spot = readonly [x: number, y: number]
type Complex = readonly [number, number]

const plus = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]]
const minus = (a: Complex, b: Complex): Complex => [a[0] - b[0], a[1] - b[1]]
const times = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const over = (a: Complex, b: Complex): Complex => {
  const size = b[0] ** 2 + b[1] ** 2
  return [(a[0] * b[0] + a[1] * b[1]) / size, (a[1] * b[0] - a[0] * b[1]) / size]
}
const turn = (angle: number): Complex => [cos(angle), sin(angle)]
const root = ([a, b]: Complex): Complex => {
  const size = hypot(a, b)
  const real = sqrt(max(0, (size + a) / 2))
  return [real, (b < 0 ? -1 : 1) * sqrt(max(0, (size - a) / 2))]
}

// --- The wing: a circle, turned into a wing by z = w + 1/w ---
/** The middle of the circle. The first number gives the thickness, the second one the bend. */
const MIDDLE: Complex = [-0.1, 0.042]
const RADIUS = hypot(1 - MIDDLE[0], MIDDLE[1])
/** At this angle below zero, the wing has no lift. */
const BEND = asin(MIDDLE[1] / RADIUS)
const map = (w: Complex) => plus(w, over([1, 0], w))
const onCircle = (angle: number) => plus(MIDDLE, times([RADIUS, 0], turn(angle)))
const [FRONT, LONG] = (() => {
  const xs = Array.from({ length: 721 }, (_, i) => map(onCircle((i * PI) / 360))[0])
  return [min(...xs), max(...xs) - min(...xs)]
})()
const SCALE = CHORD / LONG
const PIVOT: Complex = [FRONT + LONG / 4, 0]
const place = (z: Complex): Spot => [(z[0] - PIVOT[0]) * SCALE, (z[1] - PIVOT[1]) * SCALE]
/** The outline of the wing, from the back edge over the top to the front, and back below */
export const outline = (points: number): Spot[] =>
  Array.from({ length: points }, (_, i) => place(map(onCircle(-BEND + (i * 2 * PI) / points))))
/** The outline as the top and the underside, each as height over x */
const PROFILE = outline(720)
export function heightAt(x: number, side: 1 | -1): number {
  const found = PROFILE.flatMap(([x1, y1], i) => {
    const [x2, y2] = PROFILE[(i + 1) % PROFILE.length]!
    return (x1 - x) * (x2 - x) <= 0 && x1 !== x2 ? [y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)] : []
  })
  return side > 0 ? max(...found) : min(...found)
}

// --- The flow, for a wind of 1 ---
/** How fast the air is at a spot of the circle's plane, in the plane of the wing that lies flat */
function flowAt(w: Complex, angle: number): Complex {
  const from = minus(w, MIDDLE)
  const swirl = 2 * RADIUS * sin(angle + BEND)
  const inCircle = plus(
    minus(turn(-angle), over(times([RADIUS ** 2, 0], turn(angle)), times(from, from))),
    over([0, swirl], from),
  )
  const stretch = minus([1, 0], over([1, 0], times(w, w)))
  const [u, v] = over(inCircle, stretch)
  return [u, -v]
}
/** From a place around the turned wing to the plane of the circle */
function toCircle([x, y]: Spot, angle: number): Complex {
  const z = plus(times([x / SCALE, y / SCALE], turn(angle)), PIVOT)
  const part = root(minus(times(z, z), [4, 0]))
  const [one, two] = [
    [(z[0] + part[0]) / 2, (z[1] + part[1]) / 2],
    [(z[0] - part[0]) / 2, (z[1] - part[1]) / 2],
  ] as const
  const far = (w: Complex) => hypot(...minus(w, MIDDLE))
  return far(one) > far(two) ? one : two
}
export function windAt(spot: Spot, degrees: number): Spot {
  const angle = (degrees * PI) / 180
  return times(flowAt(toCircle(spot, angle), angle), turn(-angle))
}
/** How far the pressure on the skin is above that of the still air, in parts of the pressure of the wind */
export function pressureAt(x: number, side: 1 | -1, degrees: number): number {
  const angle = (degrees * PI) / 180
  // A hair outside the skin
  const spot: Spot = [x, heightAt(x, side) + side * 2e-4]
  const turned = times(spot, turn(-angle))
  return 1 - hypot(...windAt(turned, degrees)) ** 2
}
/** Without friction, and for a wing that has no ends */
export const liftAt = (degrees: number) => ((8 * PI * RADIUS) / LONG) * sin((degrees * PI) / 180 + BEND)

// --- Smoke ---
export const TUNNEL = { from: -0.13, to: 0.25 }
/** One puff follows the last one after this time. A wind of 1 then goes this far, in meters. */
export const GAP = 0.012
/** The way of a puff that starts at a height: its places after one gap, two gaps and so on. */
export function smokeLine(height: number, degrees: number): Spot[] {
  const steps = 12
  const step = GAP / steps
  const line: Spot[] = [[TUNNEL.from, height]]
  let at: Spot = [TUNNEL.from, height]
  while (at[0] < TUNNEL.to && line.length < 80) {
    for (let i = 0; i < steps; i++) {
      const [u, v] = windAt(at, degrees)
      const half: Spot = [at[0] + (u * step) / 2, at[1] + (v * step) / 2]
      const [u2, v2] = windAt(half, degrees)
      at = [at[0] + u2 * step, at[1] + v2 * step]
    }
    line.push(at)
  }
  return line
}

// --- The stalled flow, drawn ---
const smooth = (t: number) => {
  const s = min(1, max(0, t))
  return s * s * (3 - 2 * s)
}
const steep = (ANGLES.steep * PI) / 180
/** The front edge of the steep wing, where the air above it breaks away */
export const EDGE: Spot = [-0.036, 0.018]
/** The border of the swirling air above the wing */
const borderAbove = (x: number) => EDGE[1] + 0.012 - 0.012 * smooth((x - 0.12) / 0.16)
/** The underside of the steep wing, and behind it the border of its wake */
const TURNED = PROFILE.map((spot) => times(spot, turn(-steep)))
const TAIL = TURNED.reduce((last, spot) => (spot[0] > last[0] ? spot : last))
function borderBelow(x: number): number {
  if (x >= TAIL[0]) return TAIL[1] + 0.02 * smooth((x - TAIL[0]) / 0.16)
  const near = TURNED.filter(([x1]) => abs(x1 - max(x, -0.03)) < 0.002)
  return min(...near.map(([, y]) => y))
}
/** Air that comes in above this height goes over the wing, and the rest goes below it. */
export const PARTING = -0.033
export function stalledLine(height: number): Spot[] {
  const isAbove = height > PARTING
  const line: Spot[] = []
  let x: number = TUNNEL.from
  while (x < TUNNEL.to && line.length < 80) {
    const goal = isAbove
      ? borderAbove(x) + 0.003 + (height - PARTING) * 0.6
      : borderBelow(x) - 0.003 - (PARTING - height) * 1.05
    const share = isAbove ? smooth((x + 0.14) / 0.1) : smooth((x + 0.14) / 0.12)
    line.push([x, height + (goal - height) * share])
    // Air above the wing runs a bit faster, and that below it is held up.
    const near = exp(-abs(height - PARTING) / 0.055)
    x +=
      GAP * (isAbove ? 1 + 0.35 * near * share : 1 - 0.3 * near * share * (1 - smooth((x - 0.06) / 0.08)))
  }
  return line
}
/** The whirls of the steep wing. Those of the air from above turn with the clock (-1), that of the air from below turns against it. */
export const WHIRLS = [
  { x: 0.034, y: 0.0165, wide: 0.014, high: 0.0085, sense: -1 },
  { x: 0.076, y: 0.006, wide: 0.021, high: 0.0165, sense: -1 },
  { x: 0.135, y: -0.001, wide: 0.024, high: 0.018, sense: 1 },
  { x: 0.196, y: 0.001, wide: 0.022, high: 0.015, sense: -1 },
] as const

// --- Lift and drag, as in the tunnel of the test hall (src/env/rigs/fluids.ts) ---
export const MEASURED = {
  small: { lift: 0.6, drag: 0.011 },
  large: { lift: 1.2, drag: 0.017 },
  steep: { lift: 0.87, drag: 0.131 },
} as const
/** Meters of arrow for a coefficient of 1. The drag is drawn five times longer, or it could not be seen. */
export const ARROW = { lift: 0.065, drag: 0.325 }

// --- When ---
export const STAGES = {
  small: [0.1, 0.3],
  large: [0.35, 0.475],
  steep: [0.65, 0.95],
} as const satisfies Record<Angle, readonly [number, number]>
export const PRESSURE = [0.475, 0.6] as const
const isIn = (phase: number, [from, to]: readonly [number, number]) => phase >= from && phase < to
export const smokeAt = (phase: number): Angle | undefined =>
  (Object.keys(STAGES) as Angle[]).find((name) => isIn(phase, STAGES[name]))
export const showsPressure = (phase: number) => isIn(phase, PRESSURE)
export function angleAt(phase: number): number {
  const { small, large, steep } = ANGLES
  if (phase < 0.3) return small
  if (phase < 0.6) return small + (large - small) * smooth((phase - 0.3) / 0.05)
  if (phase < 0.95) return large + (steep - large) * smooth((phase - 0.6) / 0.05)
  return steep + (small - steep) * smooth((phase - 0.95) / 0.05)
}
/** Which measured values the arrows show: those of the angle at which the wing rests */
export const arrowsAt = (phase: number): Angle | undefined =>
  smokeAt(phase) ?? (showsPressure(phase) ? 'large' : undefined)
export const JUMPS = [...new Set([...Object.values(STAGES).flat(), ...PRESSURE])]
  .map((t) => Math.round(t * FRAMES) / FRAMES)
  .sort((a, b) => a - b)
export const slopeOf = ([x1, y1]: Spot, [x2, y2]: Spot) => atan2(y2 - y1, x2 - x1)
