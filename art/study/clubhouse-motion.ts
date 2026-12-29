// How a small house turns into a floor plan: the roof goes, the upper half of the walls goes, and what is left is drawn on
// a sheet behind it. Lengths in feet. No three.js. The parts, steps and texts are in content/models/clubhouse.json. The
// rooms are the same as in content/courses/plan-the-job/media/club-plan.svg. x runs from left to right, and z from the back
// of the house, the top of the plan, to the front.
const { max, min } = Math

export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** The walls, from the middle of one to the middle of the other. */
export const HOUSE = { left: -12, right: 12, back: -8, front: 8, inner: 4, cross: 0, thick: 0.5 }
/** Heights: where the plan cuts, and the top of the walls. */
export const CUT = 4
export const TOP = 8

export interface Opening {
  /** Along the wall. */
  from: number
  to: number
  /** From the floor. */
  low: number
  high: number
}
const door = (from: number, to: number): Opening => ({ from, to, low: 0, high: 6.8 })
const window = (from: number, to: number): Opening => ({ from, to, low: 3, high: 6.4 })

export interface Wall {
  /** The way it runs. */
  along: 'x' | 'z'
  /** Where it stands on the other axis. */
  at: number
  from: number
  to: number
  openings: readonly Opening[]
}
const { left, right, back, front, inner, cross, thick } = HOUSE
const half = thick / 2
export const WALLS: readonly Wall[] = [
  { along: 'x', at: back, from: left - half, to: right + half, openings: [window(-10, -6), window(-2, 2)] },
  { along: 'x', at: front, from: left - half, to: right + half, openings: [door(-6, -3)] },
  { along: 'z', at: left, from: back + half, to: front - half, openings: [] },
  { along: 'z', at: right, from: back + half, to: front - half, openings: [window(-6, -3)] },
  { along: 'z', at: inner, from: back + half, to: front - half, openings: [door(-4, -1), door(2, 5)] },
  { along: 'x', at: cross, from: inner + half, to: right - half, openings: [] },
]

/** The solid pieces of a wall between two heights, each from and to along the wall, and from and to in height. */
export function solids(wall: Wall, low: number, high: number): [number, number, number, number][] {
  const pieces: [number, number, number, number][] = []
  let at = wall.from
  for (const open of wall.openings) {
    pieces.push([at, open.from, low, high])
    if (open.low > low) pieces.push([open.from, open.to, low, min(open.low, high)])
    if (open.high < high) pieces.push([open.from, open.to, max(open.high, low), high])
    at = open.to
  }
  pieces.push([at, wall.to, low, high])
  return pieces
}

/** Each door: its hinge, the way along the wall to its other side, and the way it opens. */
export const DOORS: readonly { hinge: [number, number]; wall: [number, number]; open: [number, number] }[] =
  [
    { hinge: [-6, front], wall: [1, 0], open: [0, -1] },
    { hinge: [inner, -4], wall: [0, 1], open: [-1, 0] },
    { hinge: [inner, 2], wall: [0, 1], open: [1, 0] },
  ]
export const DOOR = 3
export const SINK = { x: [5.2, 7.7], z: [-7.5, -5.9] } as const

/** How far a piece is up, and how large it is, from 0 to 1. */
export interface Shown {
  up: number
  size: number
}
const away = (phase: number, from: number, far: number): Shown => {
  if (phase > 0.955) return { up: 0, size: ease(0.955, 1, phase) }
  return {
    up: far * ease(from, from + 0.09, phase) + 2 * ease(from + 0.15, from + 0.2, phase),
    size: 1 - ease(from + 0.15, from + 0.2, phase),
  }
}
export const roofAt = (phase: number) => away(phase, 0.12, 5)
export const upperAt = (phase: number) => away(phase, 0.36, 5)
const drawn = (from: number, to: number) => (phase: number) =>
  ease(from, to, phase) * (1 - ease(0.95, 0.98, phase))
export const linesAt = drawn(0.6, 0.72)
export const signsAt = drawn(0.78, 0.84)
export const sizesAt = drawn(0.84, 0.89)
