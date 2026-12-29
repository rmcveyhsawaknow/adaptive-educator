// Light, air or water that flows along lines, for study models. Arrowheads move along each line, and after one lap each
// is where the next one started, so the motion has no end. No three.js. The shapes are in flow-shapes.ts.
const { hypot, min, max, floor } = Math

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

/** A line from one spot to another. */
export const straight = (a: Spot, b: Spot, heads: number, z: number): Way => ({
  line: [a, b],
  closed: false,
  heads,
  z,
})
