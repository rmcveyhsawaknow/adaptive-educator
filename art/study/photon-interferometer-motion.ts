// How one photon and then a second one go through an interferometer. Lengths in meters. No three.js.
// The parts, steps and texts are in content/models/photon-interferometer.json.

export interface Point {
  x: number
  z: number
}

/** The height of the light above the table. */
export const HEIGHT = 0.034

/** Where the light starts, turns and ends, seen from above. The upper path is the one at the back. */
export const PLACES = {
  source: { x: -0.082, z: 0.058 },
  first: { x: -0.042, z: 0.058 },
  upperMirror: { x: -0.042, z: -0.044 },
  lowerMirror: { x: 0.042, z: 0.058 },
  second: { x: 0.042, z: -0.044 },
  one: { x: 0.078, z: -0.044 },
  two: { x: 0.042, z: -0.076 },
  plate: { x: 0, z: -0.044 },
} as const satisfies Record<string, Point>

export const UPPER: readonly Point[] = [PLACES.first, PLACES.upperMirror, PLACES.second]
export const LOWER: readonly Point[] = [PLACES.first, PLACES.lowerMirror, PLACES.second]

export const length = (way: readonly Point[]) =>
  way.slice(1).reduce((sum, to, i) => sum + Math.hypot(to.x - way[i]!.x, to.z - way[i]!.z), 0)

/** The place at a share of the length of a way. */
export function along(way: readonly Point[], share: number): Point {
  let left = Math.min(Math.max(share, 0), 1) * length(way)
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1]!, way[i]!]
    const part = Math.hypot(b.x - a.x, b.z - a.z)
    if (left <= part || i === way.length - 1) {
      const t = Math.min(left / part, 1)
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
    }
    left -= part
  }
  return way.at(-1)!
}

/** One photon: it leaves the source, is on both paths, comes together and clicks. */
export interface Run {
  leaves: number
  parts: number
  meets: number
  clicks: number
  ends: number
  detector: 'one' | 'two'
}
export const RUNS: readonly Run[] = [
  { leaves: 0.02, parts: 0.1, meets: 0.34, clicks: 0.4, ends: 0.47, detector: 'one' },
  { leaves: 0.56, parts: 0.62, meets: 0.84, clicks: 0.89, ends: 0.96, detector: 'two' },
]

/** The glass plate stands straight for the first photon and is turned for the second one. */
export const TURN = { from: 0.48, to: 0.55, back: 0.965, end: 0.995, angle: -0.6 }
export function plateAt(phase: number): number {
  const ease = (t: number) => {
    const u = Math.min(Math.max(t, 0), 1)
    return u * u * (3 - 2 * u)
  }
  const there = ease((phase - TURN.from) / (TURN.to - TURN.from))
  const back = ease((phase - TURN.back) / (TURN.end - TURN.back))
  return TURN.angle * (there - back) || 0
}

/** Where the light is: one place, or one on each path. */
export function lightAt(phase: number): { whole: Point | null; upper: Point | null; lower: Point | null } {
  const none = { whole: null, upper: null, lower: null }
  const run = RUNS.find(({ leaves, clicks }) => phase >= leaves && phase < clicks)
  if (!run) return none
  const share = (from: number, to: number) => (phase - from) / (to - from)
  if (phase < run.parts)
    return { ...none, whole: along([PLACES.source, PLACES.first], share(run.leaves, run.parts)) }
  if (phase < run.meets)
    return {
      whole: null,
      upper: along(UPPER, share(run.parts, run.meets)),
      lower: along(LOWER, share(run.parts, run.meets)),
    }
  return { ...none, whole: along([PLACES.second, PLACES[run.detector]], share(run.meets, run.clicks)) }
}

/** The lamp that is lit on a detector, if any. */
export const lampAt = (phase: number) =>
  RUNS.find(({ clicks, ends }) => phase >= clicks && phase < ends)?.detector ?? null
