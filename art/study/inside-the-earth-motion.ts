// The Earth cut open, with its real proportions below the plates. First an earthquake sends waves through it, then the
// mantle turns over. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/inside-the-earth.json. The slice faces the front, and angles are in degrees, from the right end up.
import { along, type Spot, type Way } from './flow.ts'

const { PI, abs, cos, sin } = Math
const DEGREE = PI / 180

export const R = 0.1
/** Real thicknesses in kilometers, from the USGS book This Dynamic Earth. */
export const KM = { mantle: 2900, outer: 2200, inner: 1250 } as const
const ALL = KM.mantle + KM.outer + KM.inner
export const CORE = (R * (KM.outer + KM.inner)) / ALL
export const INNER = (R * KM.inner) / ALL

/** The longitude at the right end of the slice, in the middle of the Atlantic. */
export const FACE = -30
export const point = (latitude: number, longitude: number, radius = R) => {
  const [up, turn] = [latitude * DEGREE, (FACE - longitude) * DEGREE]
  return [radius * cos(up) * cos(turn), radius * sin(up), radius * cos(up) * sin(turn)] as const
}
export const spot = (angle: number, radius: number): Spot => [
  radius * cos(angle * DEGREE),
  radius * sin(angle * DEGREE),
]

/** Where new sea floor forms, where a plate bends down, and where the volcano stands. */
export const [RIDGE, TRENCH, VOLCANO] = [0, 174, 165]

/** The middle of the plate that sinks. It comes along the ground from below, and dives into the mantle. */
export const SLAB: readonly Spot[] = Array.from({ length: 25 }, (_, i) => {
  const t = i / 24
  return spot(TRENCH + 7 - 26 * t, R * (0.972 - 0.33 * t ** 1.7))
})
/** Half of the thickness of a plate far from the ridge. */
export const THICK = 0.0027

export const QUAKE = { at: spot(TRENCH - 2, R * 0.952), angle: TRENCH - 2 } as const

/** How far away a station is, in degrees around the Earth. Up is one side, down the other one. */
export const STATIONS = { up: [30, 60, 95, 122, 160, 180], down: [30, 60, 95, 122, 152] } as const
/** No direct P waves arrive here. */
export const SHADOW = [104, 140] as const

const from = QUAKE.angle
const length = (spots: readonly Spot[]) =>
  spots.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - spots[i]![0], y - spots[i]![1]), 0)
/** Cuts off the start of a line, so that the arrows of all waves do not begin in one spot. */
const cut = (spots: readonly Spot[], heads: number, z: number): Way => {
  const way: Way = { line: spots, closed: false, heads, z }
  const { x, y } = along(way, 0.006 / length(spots))
  const rest = spots.filter((_, i) => length(spots.slice(0, i + 1)) > 0.0065)
  return { ...way, line: [[x, y], ...rest] }
}
/** A way that stays in the mantle. It is a part of a circle, and bends back up, because waves are faster deep down. */
const direct = (far: number, side: 1 | -1, deepest: number, z: number): Way => {
  const [a, b] = [QUAKE.at, spot(from - side * far, R * 0.997)]
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const wide = Math.hypot(b[0] - a[0], b[1] - a[1])
  // Square to the straight line, and away from the middle of the Earth
  const [px, py] = [-(b[1] - a[1]) / wide, (b[0] - a[0]) / wide]
  const out = px * mx + py * my > 0 ? 1 : -1
  const bend = Math.hypot(mx, my) - R * deepest
  const radius = (wide * wide) / 8 / bend + bend / 2
  const [ox, oy] = [mx + out * px * (radius - bend), my + out * py * (radius - bend)]
  const [start, end] = [a, b].map(([x, y]) => Math.atan2(y - oy, x - ox))
  const turn = ((end! - start! + 3 * PI) % (2 * PI)) - PI
  return cut(
    Array.from({ length: 33 }, (_, i): Spot => {
      const angle = start! + (turn * i) / 32
      return [ox + radius * cos(angle), oy + radius * sin(angle)]
    }),
    far < 45 ? 2 : far < 80 ? 3 : 5,
    z,
  )
}
const line = (spots: readonly Spot[], heads: number, z: number): Way =>
  cut(
    spots.slice(1).flatMap((b, i) => {
      const a = spots[i]!
      return Array.from({ length: 12 }, (_, k): Spot => [
        a[0] + ((b[0] - a[0]) * k) / 12,
        a[1] + ((b[1] - a[1]) * k) / 12,
      ]).concat(i === spots.length - 2 ? [b] : [])
    }),
    heads,
    z,
  )

/** The mantle turns over: down with the plate, along the core, up on the right, and back below the plates. */
const loop = (side: 1 | -1): Way => {
  const [out, deep] = [R * 0.885, CORE * 1.1]
  const [a, b] = side > 0 ? [8, 146] : [-8, -186]
  const turns = Array.from({ length: 97 }, (_, i): Spot => {
    const turn = (i / 96) * 2 * PI
    // A box with round corners
    const round = (value: number) => Math.sign(value) * abs(value) ** 0.55
    const angle = (a + b) / 2 - round(cos(turn)) * ((b - a) / 2)
    return spot(angle, (deep + out) / 2 + round(sin(turn)) * ((out - deep) / 2))
  })
  return { line: turns, closed: true, heads: side > 0 ? 9 : 12, z: 0.0022 }
}

export const WAYS: Record<string, readonly Way[]> = {
  'p-waves': [
    direct(30, 1, 0.875, 0.003),
    direct(60, 1, 0.74, 0.003),
    direct(95, 1, 0.575, 0.003),
    line([QUAKE.at, spot(from - 24, CORE), spot(from - 136, CORE), spot(from - 160, R * 0.997)], 7, 0.003),
    line([QUAKE.at, spot(from - 180, R * 0.997)], 8, 0.003),
  ],
  's-waves': [
    direct(30, -1, 0.875, 0.003),
    direct(60, -1, 0.74, 0.003),
    direct(95, -1, 0.575, 0.003),
    line([QUAKE.at, spot(from + 12, CORE * 1.02)], 2, 0.003),
    line([QUAKE.at, spot(from + 34, CORE * 1.02)], 2, 0.003),
  ],
  'mantle-flow': [loop(1), loop(-1)],
}

/** Waves run in the first half of the time, and the mantle turns in the second half. */
export const shown = (part: string, phase: number) => {
  const first = phase % 1 < 0.5
  return part === 'mantle-flow' ? !first : first
}

/** The middle of the way of a wave, to test how deep it goes. */
export const deepest = (way: Way) =>
  Math.min(
    ...Array.from({ length: 101 }, (_, i) => along(way, i / 100)).map(({ x, y }) => Math.hypot(x, y)),
  )
