// How the Great Pyramid grows and is closed. No three.js. Lengths in meters, as in the real pyramid.
// x points north, y up and z east. The base lies at y = 0. Texts are in content/models/khufu-pyramid.json.
import { between } from './ticket-machine-motion.ts'

export type Point = readonly [x: number, y: number]

/** The size when it was new. */
export const PYRAMID = { half: 115.2, high: 146.6 } as const
/** Half of its width at a height. */
export const halfAt = (y: number) => (PYRAMID.half * (PYRAMID.high - y)) / PYRAMID.high
/** The stone rises in these stages. The first two end at the floor of a room, so that the room is open. */
export const STAGES = [0, 20, 42, 87, 116, PYRAMID.high] as const

/** The passages all lie in one plane, a little east of the middle. The cut runs along them. */
export const PLANE = 7.3
/** Passages are drawn about three times as high as they are, and rooms about twice as wide and high. */
export const TALL = 3.6

const rise = Math.tan((26.5 * Math.PI) / 180)
const slanted = ([x0, y0]: Point, x1: number, slope: number, tall: number): Point[] => {
  const y1 = y0 + (x0 - x1) * slope
  return [
    [x0, y0],
    [x0, y0 + tall],
    [x1, y1 + tall],
    [x1, y1],
  ]
}
const block = (x0: number, x1: number, y0: number, y1: number): Point[] => [
  [x0, y0],
  [x0, y1],
  [x1, y1],
  [x1, y0],
]
const gable = (x0: number, x1: number, y0: number, y1: number, top: number): Point[] => [
  [x0, y0],
  [x0, y1],
  [(x0 + x1) / 2, top],
  [x1, y1],
  [x1, y0],
]

/** Where the way up leaves the way down, where it meets the gallery, and where the gallery ends. */
export const WAY = { fork: 76, gallery: 40.7, end: -1.3, slope: (42.6 - 21.9) / 42 } as const
const down: Point = [108, 20]
export const downAt = (x: number) => down[1] - (down[0] - x) * rise
/** Where the way down meets the north side: the lower edge of the door, or a point some way above it. */
const doorAt = (above: number): Point => {
  const lean = PYRAMID.half / PYRAMID.high
  const x = (PYRAMID.half - lean * (downAt(0) + above)) / (1 + lean * rise)
  return [x, downAt(x) + above]
}
/** The floor of the way up and, further on, of the gallery. */
export const upAt = (x: number) =>
  x > WAY.gallery
    ? 21.9 - ((x - WAY.gallery) * (21.9 - (downAt(WAY.fork) + 0.6))) / (WAY.fork - WAY.gallery)
    : 21.9 + (WAY.gallery - x) * WAY.slope

/** Every hollow place, seen from the east. Each is convex. `deep` is how far it goes to the west of the cut. */
export const HOLLOWS: { part: string; outline: Point[]; deep: number }[] = [
  {
    part: 'way-down',
    outline: [doorAt(0), doorAt(TALL), [7, downAt(7) + TALL], [7, downAt(7)]],
    deep: 2.2,
  },
  { part: 'way-down', outline: block(7.01, -2.5, downAt(7), downAt(7) + TALL), deep: 2.2 },
  { part: 'rock-chamber', outline: block(-2.4, -18.5, -32.5, -24.5), deep: 14 },
  {
    part: 'way-up',
    outline: slanted(
      [WAY.fork, upAt(WAY.fork)],
      WAY.gallery - 0.01,
      (21.9 - upAt(WAY.fork)) / (WAY.fork - WAY.gallery),
      TALL,
    ),
    deep: 2.2,
  },
  { part: 'way-up', outline: block(41.5, 4.9, 21.9, 21.9 + TALL), deep: 2.2 },
  { part: 'gallery', outline: slanted([WAY.gallery, 21.9], WAY.end, WAY.slope, 11.5), deep: 3 },
  { part: 'queens-chamber', outline: gable(5, -5, 21.2, 30.5, 34.5), deep: 10 },
  { part: 'way-up', outline: block(-1.29, -9.1, 43, 43 + TALL), deep: 2.2 },
  { part: 'way-up', outline: block(-2.4, -6.6, 43.01, 50.6), deep: 2.6 },
  { part: 'kings-chamber', outline: block(-9, -19.5, 43, 54), deep: 14 },
  ...[56.5, 61.5, 66.5, 71.5].map((y) => ({
    part: 'spaces-above',
    outline: block(-9, -19.5, y, y + 4.3),
    deep: 3,
  })),
  { part: 'spaces-above', outline: gable(-9, -19.5, 76.5, 78.5, 82), deep: 3 },
]
/** The granite around the room of the king and the spaces above it. */
export const GRANITE = { x0: -22, x1: -7, y0: STAGES[2], y1: 84.5 } as const

/** The part of an outline between two heights, in the same order. */
export const clipped = (outline: readonly Point[], low: number, high: number): Point[] => {
  const shape: Point[] = []
  outline.forEach(([ax, ay], n) => {
    const [bx, by] = outline[(n + 1) % outline.length]!
    if (ay >= low && ay <= high) shape.push([ax, ay])
    const crossed = [low, high]
      .filter((y) => y > Math.min(ay, by) && y < Math.max(ay, by))
      .map((y): Point => [ax + ((bx - ax) * (y - ay)) / (by - ay), y])
    shape.push(...(ay < by ? crossed : crossed.reverse()))
  })
  return shape.length > 2 ? shape : []
}

export const within = (outline: readonly Point[], x: number, y: number) => {
  let side = 0
  for (let i = 0; i < outline.length; i++) {
    const [[ax, ay], [bx, by]] = [outline[i]!, outline[(i + 1) % outline.length]!]
    const turn = Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax))
    if (turn && side && turn !== side) return false
    side ||= turn
  }
  return true
}

/** How high the stones have come. The cycle starts and ends with the finished pyramid. */
export function levelAt(phase: number): number {
  if (phase < 0.05) return PYRAMID.high * (1 - between(phase, 0.03, 0.05))
  return (
    STAGES[2] * between(phase, 0.13, 0.25) +
    (STAGES[3] - STAGES[2]) * between(phase, 0.33, 0.43) +
    (PYRAMID.high - STAGES[3]) * between(phase, 0.53, 0.63)
  )
}
/** Whether a band of the white casing is there. Band 0 is the lowest. The top is finished first. */
export const casedAt = (phase: number, band: number) =>
  phase < 0.03 || phase >= 0.65 + (STAGES.length - 2 - band) * 0.03
/** How far the closing stones have slid down from the gallery, and how far the gates before the king’s room are down. */
export const plugsAt = (phase: number) => (phase < 0.05 ? 1 : between(phase, 0.8, 0.88))
export const gatesAt = (phase: number) => (phase < 0.05 ? 1 : between(phase, 0.85, 0.9))
