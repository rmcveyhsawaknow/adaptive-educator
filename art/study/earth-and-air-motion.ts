// The Earth with its air in layers, cut open. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/earth-and-air.json. The slice faces the front, north is up, and the Sun is far off on the left.
// Right of the slice is 30° west, in the middle of the Atlantic. Left of it is 150° east.
const { PI, cos, sin, sqrt, asin, hypot, min, max, floor } = Math

export const R = 0.072
/** The longitude at the right end of the slice. */
export const FACE = -30
const DEGREE = PI / 180

/** A point at a latitude and longitude, seen from the middle of the globe. */
export const point = (latitude: number, longitude: number, radius = R) => {
  const [up, turn] = [latitude * DEGREE, (FACE - longitude) * DEGREE]
  return [radius * cos(up) * cos(turn), radius * sin(up), radius * cos(up) * sin(turn)] as const
}

/** Where each layer of the air begins and ends in the slice, and its real heights in kilometers. */
export const LAYERS = {
  troposphere: { from: R, to: 0.106, km: [0, 12] },
  stratosphere: { from: 0.106, to: 0.121, km: [12, 50] },
  mesosphere: { from: 0.121, to: 0.129, km: [50, 80] },
  thermosphere: { from: 0.129, to: 0.141, km: [80, 700] },
} as const
export const OZONE = { from: 0.1105, to: 0.1155 } as const
/** How deep the sea is in the slice. */
export const DEEP = 0.015

export const FRAMES = 240
/** The arrowheads move on by one place this many times in a cycle. */
export const LAPS = 24
/** The shapes between two places of an arrowhead. */
export const STAGES = 5
export const JUMPS = Array.from({ length: LAPS }, (_, i) => (i + 1) / LAPS)

/** How far the arrowheads are on the way to the place of the next one, from 0 to 1. */
export const stepAt = (phase: number) => {
  const laps = phase * LAPS
  return laps - floor(laps + 1e-9)
}

/** How much of each stage is in the shape. The rest is the shape at the start. */
export const weightsAt = (phase: number) => {
  const at = stepAt(phase) * STAGES
  return Array.from({ length: STAGES }, (_, i) => max(0, 1 - Math.abs(at - (i + 1))))
}

export type Spot = readonly [number, number]
export interface Way {
  /** Corners of the line, close enough to look round. */
  line: readonly Spot[]
  closed: boolean
  heads: number
  z: number
}

const long = (line: readonly Spot[]) =>
  line.slice(1).reduce((sum, [x, y], i) => sum + hypot(x - line[i]![0], y - line[i]![1]), 0)

/** The place and the direction at a share of the way. */
export function along({ line }: Way, share: number) {
  let left = min(max(share, 0), 1) * long(line)
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!]
    const step = hypot(b[0] - a[0], b[1] - a[1])
    if (left <= step || i + 2 === line.length) {
      const t = step ? left / step : 0
      return {
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        turn: Math.atan2(b[1] - a[1], b[0] - a[0]),
      }
    }
    left -= step
  }
  throw new Error('A way needs two corners')
}

/** Where an arrowhead is and how large. On an open way it grows at the start and shrinks at the end. */
export function headAt(way: Way, index: number, step: number) {
  const share = (index + step) / way.heads
  const size = way.closed ? 1 : min(1, max(0.06, min(share, 1 - share) / 0.14))
  return { ...along(way, way.closed ? share % 1 : share), size }
}

const straight = (a: Spot, b: Spot, heads: number, z: number): Way => ({
  line: [a, b],
  closed: false,
  heads,
  z,
})
const radial = (angle: number, from: number, to: number, heads: number, z: number) =>
  straight([from * cos(angle), from * sin(angle)], [to * cos(angle), to * sin(angle)], heads, z)

/** Ten rays of sunlight, each for a tenth: five reach the ground, two end in the air, three turn back. The third
 * one meets the dry, bright ground of Australia. */
export const RAYS = [
  'ground',
  'cloud',
  'bright-ground',
  'ground',
  'ground',
  'air',
  'ground',
  'air',
  'cloud',
  'ground',
] as const
const ENDS = { ground: 0.001, 'bright-ground': 0.001, air: 0.017, cloud: 0.022 } as const
const START = -0.19
const rayEnds = RAYS.map((kind, i): Spot => {
  const y = (i - 4.5) * 0.0132
  return [-sqrt((R + ENDS[kind]) ** 2 - y * y), y]
})
export const isBack = (kind: (typeof RAYS)[number]) => kind === 'cloud' || kind === 'bright-ground'
/** Clouds in the slice: two that send rays back, and some where air rises on the right. */
export const CLOUDS: readonly { at: Spot; size: number }[] = [
  ...rayEnds
    .filter((_, i) => RAYS[i] === 'cloud')
    .map(([x, y]) => {
      const far = (R + 0.0175) / hypot(x, y)
      return { at: [x * far, y * far] as const, size: 1 }
    }),
  ...[0, 60, -60].map((latitude) => ({
    at: [(R + 0.023) * cos(latitude * DEGREE), (R + 0.023) * sin(latitude * DEGREE)] as const,
    size: 0.8,
  })),
]

const LEFT = Array.from({ length: 11 }, (_, i) => PI - asin(((i - 5) * 0.0132) / R))

/** A cell of moving air between two latitudes. It goes from `low` to `high` near the ground. */
const cell = (low: number, high: number): Way => {
  const [a, b] = [low, high].map((latitude) => latitude * DEGREE)
  const [inside, outside] = [R + 0.0065, R + 0.0275]
  const line = Array.from({ length: 49 }, (_, i): Spot => {
    const turn = (i / 48) * 2 * PI
    // A box with round corners
    const round = (value: number) => Math.sign(value) * Math.abs(value) ** 0.45
    const angle = (a! + b!) / 2 - round(cos(turn)) * ((b! - a!) / 2) * 0.86
    const radius = (inside + outside) / 2 - round(sin(turn)) * ((outside - inside) / 2)
    return [radius * cos(angle), radius * sin(angle)]
  })
  return { line, closed: true, heads: 3, z: 0.002 }
}

const sea = (spots: readonly (readonly [number, number])[], heads: number): Way => ({
  line: spots.map(([latitude, down]) => [
    (R - down) * cos(latitude * DEGREE),
    (R - down) * sin(latitude * DEGREE),
  ]),
  closed: false,
  heads,
  z: 0.002,
})
const steps = (from: number, to: number, down: number) =>
  Array.from({ length: 21 }, (_, i) => [from + ((to - from) * i) / 20, down] as const)

export const WAYS: Record<string, readonly Way[]> = {
  sunlight: rayEnds.map((end) => straight([START, end[1]], end, 4, 0.004)),
  reflected: rayEnds.flatMap((end, i) =>
    isBack(RAYS[i]!)
      ? [straight(end, [START + 0.02, end[1] + (end[1] < 0 ? -0.034 : 0.034)], 4, 0.0075)]
      : [],
  ),
  'heat-up': LEFT.filter((_, i) => i % 2 === 0).map((angle) => radial(angle, R + 0.002, 0.105, 1, 0.006)),
  'heat-back': LEFT.filter((_, i) => i % 2 === 1).map((angle) => radial(angle, 0.104, R + 0.002, 1, 0.006)),
  'heat-out': [-92, -62, -31, 0, 31, 62, 92].map((angle) => radial(angle * DEGREE, 0.107, 0.166, 2, 0.004)),
  // Near the ground, air blows to the equator in the first and third cell, and away from it in the second
  'tropical-cells': [cell(30, 0), cell(-30, 0)],
  'middle-cells': [cell(30, 60), cell(-30, -60)],
  'polar-cells': [cell(90, 60), cell(-90, -60)],
  'warm-water': [sea(steps(-36, 61, 0.0032), 6)],
  'cold-water': [sea([[63, 0.0032], [62.5, 0.0072], [61, 0.0106], ...steps(58, -48, 0.0118)], 7)],
}

/** The setting of the panel: the share of sunlight sent back, and what is left of 340 watts. */
export const kept = (reflected: number) => 340 * (1 - reflected / 100)
