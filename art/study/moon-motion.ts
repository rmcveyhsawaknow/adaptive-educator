// The story of the Moon, from an ocean of melted rock to today. No three.js. Lengths are shares of the Moon's radius.
// The parts, steps and texts are in content/models/the-moon.json. The side that faces Earth is on the right (+x), and
// the cut is at z = 0.

const { PI, abs, acos, cos, hypot, sin } = Math
const clamp = (n: number, low: number, high: number) => Math.min(Math.max(n, low), high)

export type Point = [number, number, number]

/** The radius of the model in meters. */
export const MOON = 0.11
/** The real radius in kilometers. All depths below are true to scale, apart from basins and craters. */
const KM = 1 / 1740
export const INNER_CORE = 240 * KM
export const CORE = 330 * KM
/** The rock around the core that is still partly melted. */
export const SOFT = 480 * KM
export const NEAR_CRUST = 40 * KM
export const FAR_CRUST = 60 * KM

/** Moments of the cycle. It starts and ends with the Moon of today. */
export const YOUNG = 0.05
export const HIT = 0.46
export const DARK = 0.74

export const smooth = (share: number) => {
  const t = clamp(share, 0, 1)
  return t * t * (3 - 2 * t)
}
const between = (phase: number, from: number, to: number) => (phase - from) / (to - from)
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
const unit = ([x, y, z]: Point): Point => {
  const long = hypot(x, y, z)
  return [x / long, y / long, z / long]
}
const angle = (a: Point, b: Point) => acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1))

/** Wide basins: the middle, and how wide they are as an angle. The first is cut in half by the cut. */
export const BASINS: readonly { at: Point; wide: number }[] = [
  { at: unit([0.84, 0.54, 0]), wide: 0.42 },
  { at: unit([0.42, 0.36, 0.83]), wide: 0.27 },
  { at: unit([0.8, -0.24, 0.5]), wide: 0.27 },
  { at: unit([0.95, -0.2, -0.2]), wide: 0.19 },
  { at: unit([0.45, 0.3, -0.84]), wide: 0.27 },
  { at: unit([-0.62, 0.3, 0.72]), wide: 0.1 },
]
/** Real shores are not round: how much wider or narrower a basin is on this side. */
const shore = ([x, y, z]: Point) =>
  1 + 0.09 * sin(8 * x + 5 * y) + 0.08 * sin(11 * z - 7 * y) + 0.04 * sin(23 * y + 9 * x)
export const BASIN_DEPTH = 0.018
/** How far below the plains around it the lava stands. */
export const LAVA_LEVEL = 0.0042

/** How deep the ground lies in a basin, or how high its rim stands (below 0). */
export function basinAt(way: Point): number {
  let depth = 0
  for (const { at, wide } of BASINS) {
    const from = angle(way, at) / (wide * shore(way))
    if (from > 1.5) continue
    const floor = BASIN_DEPTH * (1 - smooth(between(from, 0.8, 1)))
    const rim = 0.006 * smooth(between(from, 0.88, 1.02)) * (1 - smooth(between(from, 1.02, 1.5)))
    depth = Math.max(depth, floor) - rim
  }
  return depth
}

/** Craters: the middle, how wide as an angle. */
export const CRATERS: readonly { at: Point; wide: number }[] = (() => {
  const list = [{ at: unit([0.42, -0.6, 0.68]), wide: 0.1 }]
  let seed = 23
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let tries = 0; tries < 4000 && list.length < 95; tries++) {
    const up = random() * 2 - 1
    const turn = random() * 2 * PI
    const out = Math.sqrt(1 - up * up)
    const at: Point = [out * cos(turn), up, out * sin(turn)]
    const wide = 0.05 + 0.13 * random() ** 3
    if (BASINS.some((basin) => angle(at, basin.at) < basin.wide * 1.75 + wide * 1.45)) continue
    if (list.some((other) => angle(at, other.at) < (wide + other.wide) * 0.95)) continue
    list.push({ at, wide })
  }
  return list
})()

/** How deep the ground lies in a crater, or how high its rim stands (below 0). */
export function craterAt(way: Point): number {
  let depth = 0
  for (const { at, wide } of CRATERS) {
    if (abs(way[0] - at[0]) > wide * 1.5 || abs(way[1] - at[1]) > wide * 1.5) continue
    const from = angle(way, at) / wide
    if (from > 1.45) continue
    const deep = Math.min(0.016, 0.17 * wide)
    const bowl = deep * (1 - smooth(between(from, 0.35, 0.95)))
    const rim = deep * 0.45 * smooth(between(from, 0.72, 1)) * (1 - smooth(between(from, 1, 1.45)))
    depth += bowl - rim
  }
  return depth
}

/** The thickness of the crust: thin on the side that faces Earth, thick on the far side. */
export const crustAt = (way: Point) => mix(FAR_CRUST, NEAR_CRUST, smooth((way[0] + 0.7) / 1.4))

/** From here on there is a crust, thin at first. */
export const FIRM = 0.24
/** Here the last melted rock turns solid. */
export const SOLID = 0.37
/** How far in the ocean of melted rock reaches, from its deep start to nothing. */
export const MELT = 0.72
export const meltAt = (phase: number) =>
  phase < YOUNG || phase >= SOLID ? 1 : smooth(between(phase, 0.15, SOLID))

/** The crust: whether it is there, how much of its thickness is there, and what has hit it so far. */
export function crustNow(phase: number) {
  const today = phase < YOUNG
  return {
    there: today || phase >= FIRM,
    grown: today ? 1 : phase < FIRM ? 0 : mix(0.35, 1, smooth(between(phase, FIRM, 0.35))),
    noBasin: today ? 0 : 1 - smooth(between(phase, HIT, HIT + 0.03)),
    noCraters: today ? 0 : 1 - smooth(between(phase, 0.53, 0.6)),
  }
}

/** Light crystals float up in rings, one after the other. Gives their distance from the middle, or nothing. */
export const RINGS = 3
export function crystalsAt(ring: number, phase: number): number | undefined {
  const start = 0.09 + ring * 0.05
  const way = between(phase, start, start + 0.13)
  return way < 0 || phase > 0.29 ? undefined : mix(MELT + 0.03, 0.978, smooth(way))
}

/** The rock from space, on its way to the first basin. */
export function rockAt(phase: number): number | undefined {
  const way = between(phase, 0.38, HIT)
  return way < 0 || way >= 1 ? undefined : mix(1.55, 1, way)
}
/** How far the broken pieces have flown. */
export function piecesAt(phase: number): number | undefined {
  const way = between(phase, HIT, HIT + 0.11)
  return way < 0 || way >= 1 ? undefined : 0.12 + 0.9 * way
}

/** Lava comes up from below, and then it fills the basins. */
export const wayUpAt = (phase: number) =>
  phase < 0.57 || phase > 0.8
    ? 0
    : smooth(between(phase, 0.57, 0.63)) * (1 - smooth(between(phase, 0.73, 0.79)))
export const fullAt = (phase: number) => (phase < YOUNG ? 1 : smooth(between(phase, 0.62, 0.7)))
