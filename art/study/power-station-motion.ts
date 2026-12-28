// How coal, steam, water and gas move through the power station. Lengths in meters, on the scale of the model.
// No three.js. The parts, steps and texts are in content/models/power-station.json.

export interface Point {
  x: number
  y: number
  z?: number
}

/** The height of the shaft that joins the turbine and the generator. */
export const AXIS = 0.072
/** The top of the water in the condenser, and the height at which the pipe leaves it. */
export const POOL = 0.02
export const OUTLET = 0.0165
export const DRUM = { x: -0.078, y: 0.153, radius: 0.0115 }
export const DUCT = 0.144
export const STACK = { x: -0.185, top: 0.228 }

/** The way of the steam: from the drum through the pipe, between the blades and down into the condenser. */
export const STEAM: readonly Point[] = [
  { x: DRUM.x, y: DRUM.y + 0.004 },
  { x: DRUM.x, y: 0.186 },
  { x: -0.022, y: 0.186 },
  { x: -0.022, y: AXIS },
  { x: 0.001, y: AXIS },
  { x: 0.007, y: AXIS + 0.0095 },
  { x: 0.055, y: AXIS + 0.018 },
  { x: 0.074, y: AXIS + 0.015 },
  { x: 0.077, y: 0.042 },
]
/** The way of the water: from the bottom of the condenser through the pump into the boiler. */
export const WATER: readonly Point[] = [
  { x: 0.034, y: OUTLET },
  { x: -0.049, y: OUTLET },
  { x: -0.049, y: 0.028 },
  { x: -0.063, y: 0.028 },
]
/** Where steam that has turned back into water drips from the cold tubes. */
export const DRIPS: readonly (readonly Point[])[] = [0.036, 0.048, 0.06, 0.072, 0.084].map((x) => [
  { x, y: 0.0245, z: -0.002 },
  { x, y: POOL, z: -0.002 },
])
/** The way of the exhaust gas: up through the boiler, through the duct and out of the chimney. */
export const EXHAUST: readonly Point[] = [
  { x: -0.104, y: 0.095 },
  { x: -0.104, y: DUCT },
  { x: STACK.x, y: DUCT },
  { x: STACK.x, y: STACK.top + 0.012 },
]
export const COAL: readonly Point[] = [
  { x: -0.223, y: 0.0365, z: 0.032 },
  { x: -0.162, y: 0.0595, z: 0.032 },
]

/** Turns of the shaft in one cycle. A whole number, so that a cycle can begin again. */
export const TURNS = 14
export const turnsAt = (phase: number) => TURNS * phase

const { hypot, min } = Math
const apart = (a: Point, b: Point) => hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0))
export const lengthOf = (way: readonly Point[]) =>
  way.slice(1).reduce((sum, point, i) => sum + apart(way[i]!, point), 0)

/** The place on a way after this many meters. */
export function along(way: readonly Point[], meters: number): Required<Point> {
  let left = meters
  let i = 0
  while (i < way.length - 2 && left > apart(way[i]!, way[i + 1]!)) left -= apart(way[i]!, way[++i]!)
  const [a, b] = [way[i]!, way[i + 1]!]
  const t = min(left / apart(a, b), 1)
  const [az, bz] = [a.z ?? 0, b.z ?? 0]
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: az + (bz - az) * t }
}

/** The same way with its corners cut in small steps, so that nothing leaves a bent pipe. */
export function rounded(way: readonly Point[], radius: number, steps: number): Point[] {
  return way.flatMap((corner, i) => {
    if (i === 0 || i === way.length - 1) return [corner]
    const toward = (other: Point) => {
      const far = apart(corner, other)
      return along([corner, other], min(radius, far * 0.45))
    }
    const [from, to] = [toward(way[i - 1]!), toward(way[i + 1]!)]
    return Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps
      const mix = (key: 'x' | 'y' | 'z') =>
        (1 - t) ** 2 * from[key] + 2 * t * (1 - t) * (corner[key] ?? 0) + t * t * to[key]
      return { x: mix('x'), y: mix('y'), z: mix('z') }
    })
  })
}

/** The size of a bead after a share of its way: it grows at the start and shrinks at the end. */
export const sizeAt = (share: number) => min(1, 0.02 + share / 0.06, 0.02 + (1 - share) / 0.06)

/** How high a flame stands, from 0 to 1. Each flame has its own beat. */
export const flameAt = (phase: number, flame: number) =>
  0.5 +
  0.3 * Math.sin(2 * Math.PI * ((9 + (flame % 3) * 2) * phase + flame * 0.37)) +
  0.2 * Math.sin(2 * Math.PI * ((17 + flame) * phase + flame * 0.61))
