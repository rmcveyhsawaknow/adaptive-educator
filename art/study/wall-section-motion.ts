// How a wall with a doorway goes together, and how the load runs down through it. Lengths in inches of the real wall:
// x along the wall, y up from the floor, z toward the viewer. No three.js. The texts are in
// content/models/wall-section.json.

/** The wall is 8 feet long. Its studs are 92 5/8 inches, the length that shops sell for rooms 8 feet high. */
export const WALL = { long: 96, stud: 92.625, thick: 1.5, deep: 3.5 } as const
/** The opening for a door of 36 by 80 inches. */
export const OPENING = { left: 36.5, right: 74.5, high: 82.5 } as const
export const HEADER = { high: 7.25 } as const

const { thick, stud, long } = WALL
/** Undersides of the lying boards. */
export const LEVEL = { sole: 0, studs: thick, top: thick + stud, tie: 2 * thick + stud } as const
export const HIGH = LEVEL.tie + thick

/** The middle of each stud that stands on the layout: every 16 inches, and one at each end. */
const LAYOUT = [thick / 2, 16, 32, 48, 64, 80, long - thick / 2]
const inOpening = (x: number) => x > OPENING.left - 2 * thick && x < OPENING.right + 2 * thick
export const STUDS = LAYOUT.filter((x) => !inOpening(x))
/** Short studs over the door. They keep to the layout, so that the panels find wood behind their edge. */
export const CRIPPLES = LAYOUT.filter(inOpening)
export const TRIMMERS = [OPENING.left - thick / 2, OPENING.right + thick / 2]
export const KINGS = [OPENING.left - 1.5 * thick, OPENING.right + 1.5 * thick]

/** Moments of the cycle. */
export const WHEN = {
  /** Until here the wall is finished, so the model is shown whole at first. Then it starts with its plates. */
  begin: 0.04,
  rise: [0.1, 0.17],
  studs: [0.17, 0.27],
  kings: [0.36, 0.41],
  trimmers: [0.41, 0.46],
  header: [0.46, 0.5],
  cripples: [0.5, 0.53],
  tie: [0.6, 0.65],
  cable: 0.65,
  front: [0.66, 0.71],
  back: [0.71, 0.75],
  sawn: 0.82,
  load: 0.82,
  again: 0.98,
} as const
export const FRAMES = 200
export const JUMPS = [WHEN.begin, WHEN.cable, WHEN.load, WHEN.again] as const

const inCycle = (phase: number) => {
  const now = phase - Math.floor(phase)
  return now < WHEN.begin ? WHEN.again : now
}
const soft = (now: number, [from, to]: readonly [number, number]) => {
  const t = Math.min(1, Math.max(0, (now - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

type Coming = 'studs' | 'kings' | 'trimmers' | 'header' | 'cripples' | 'tie' | 'front' | 'back'
/** Whether a part is there yet, and how much of its way is still ahead, from 1 to 0. */
export function coming(part: Coming, phase: number) {
  const now = inCycle(phase)
  return { there: now >= WHEN[part][0], ahead: 1 - soft(now, WHEN[part]) }
}
/** How far the top plate is still down. While both plates are marked, it lies on the sole plate. */
export const plateDown = (phase: number) => (1 - soft(inCycle(phase), WHEN.rise)) * stud
export const hasCable = (phase: number) => inCycle(phase) >= WHEN.cable
/** The sole plate runs through the doorway until the wall stands. */
export const isSawn = (phase: number) => inCycle(phase) >= WHEN.sawn

type Point = readonly [number, number]
const middle = (OPENING.left + OPENING.right) / 2
const beam = OPENING.high + HEADER.high / 2
const straight = (x: number): Point[] => [[x, HIGH - 1], [x, 4]] // prettier-ignore
/** Over the door, the load runs along the header to a trimmer. */
const around = (from: number, to: number): Point[] => [[from, HIGH - 1], [from, beam], [to, beam], [to, 4]] // prettier-ignore
export const PATHS: Point[][] = [
  straight(16),
  around(middle - 4, TRIMMERS[0]!),
  around(middle + 4, TRIMMERS[1]!),
  straight(80),
]
export const PER_PATH = 5

/** Where arrow `i` of a path is, and which way it points: an angle around z, 0 for straight down. */
export function arrow(path: number, i: number, phase: number) {
  const now = inCycle(phase)
  if (now < WHEN.load || now >= WHEN.again) return null
  const points = PATHS[path]!
  const parts = points.slice(1).map((to, n) => {
    const from = points[n]!
    return { from, to, size: Math.hypot(to[0] - from[0], to[1] - from[1]) }
  })
  const whole = parts.reduce((sum, { size }) => sum + size, 0)
  let way = ((((now - WHEN.load) / (WHEN.again - WHEN.load)) * 1 + (i + 0.5) / PER_PATH) % 1) * whole
  for (const { from, to, size } of parts) {
    if (way <= size) {
      const t = way / size
      const turn = Math.atan2(to[0] - from[0], from[1] - to[1])
      return { x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t, turn }
    }
    way -= size
  }
  return null
}
