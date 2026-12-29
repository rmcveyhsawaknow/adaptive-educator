// How three views of a block get onto the sides of a glass box, and how the box opens flat. No three.js here, so that
// the tests can read it.

/** From 0 to 1 between two moments. */
export const between = (x: number, from: number, to: number) =>
  Math.min(Math.max((x - from) / (to - from), 0), 1)
const soft = (t: number) => t * t * (3 - 2 * t)

export const SIDES = ['front', 'top', 'side'] as const
export type Side = (typeof SIDES)[number]

/** When each view is taken: sight lines grow, the drawing moves along them to the glass, and the lines go again. */
const VIEW: Record<Side, readonly [grow: number, draw: number, there: number, gone: number]> = {
  front: [0.08, 0.13, 0.19, 0.25],
  top: [0.28, 0.33, 0.39, 0.45],
  side: [0.48, 0.53, 0.59, 0.65],
}
/** All drawings are taken off at the start of the cycle. */
const CLEAN = [0.02, 0.05] as const
const DASHES = [0.69, 0.75] as const
const OPEN = [0.8, 0.87] as const
const ASIDE = [0.87, 0.91] as const
const CLOSE = [0.95, 0.995] as const

const inCycle = (phase: number) => phase - Math.floor(phase)

/** How long the sight lines to a side are, from 0 to 1. */
export function sight(side: Side, phase: number): number {
  const now = inCycle(phase)
  const [grow, draw, , gone] = VIEW[side]
  return soft(between(now, grow, draw)) * (1 - soft(between(now, gone, gone + 0.02)))
}

/** If a drawing can be seen, and how far it is on its way from the block (0) to the glass (1). */
export function drawing(side: Side, phase: number): { seen: number; way: number } {
  const now = inCycle(phase)
  if (now < CLEAN[1]) return { seen: 1 - between(now, ...CLEAN), way: 1 }
  const [, draw, there] = VIEW[side]
  return { seen: between(now, draw, draw + 0.01), way: soft(between(now, draw, there)) }
}

/** If the dashed lines can be seen, from 0 to 1. */
export function dashes(phase: number): number {
  const now = inCycle(phase)
  return now < CLEAN[1] ? 1 - between(now, ...CLEAN) : between(now, ...DASHES)
}

/** How far the box is open, from 0 for closed to 1 for flat. */
export function opened(phase: number): number {
  const now = inCycle(phase)
  return soft(between(now, ...OPEN)) * (1 - soft(between(now, CLOSE[0] + 0.015, CLOSE[1])))
}

/** How far the block has moved from behind the front view to the free corner of the sheet, from 0 to 1. */
export function aside(phase: number): number {
  const now = inCycle(phase)
  return soft(between(now, ...ASIDE)) * (1 - soft(between(now, CLOSE[0], CLOSE[0] + 0.015)))
}

/** The block, in squares of the drawing: a high part on the left, a low part on the right, and a hole in the low part. */
export const BLOCK = { wide: 6, high: 4, deep: 4, step: 2, tall: 2, hole: { x: 4, radius: 1 } } as const

type Line = readonly [x0: number, y0: number, x1: number, y1: number]
const outline = (wide: number, high: number): Line[] => [
  [0, 0, wide, 0],
  [wide, 0, wide, high],
  [wide, high, 0, high],
  [0, high, 0, 0],
]
const { wide: W, high: H, deep: D, step: S, tall: T, hole } = BLOCK

/** The lines of each view in squares, from its lower left corner. The top view also has a circle. */
export const DRAWN: Record<Side, readonly Line[]> = {
  front: [
    [0, 0, W, 0],
    [W, 0, W, S],
    [W, S, T, S],
    [T, S, T, H],
    [T, H, 0, H],
    [0, H, 0, 0],
  ],
  top: [...outline(W, D), [T, 0, T, D]],
  side: [...outline(D, H), [0, S, D, S]],
}

/** The edges of the hole that no eye can see from the front or from the side. */
export const DASHED: Partial<Record<Side, readonly Line[]>> = {
  front: [
    [hole.x - hole.radius, 0, hole.x - hole.radius, S],
    [hole.x + hole.radius, 0, hole.x + hole.radius, S],
  ],
  side: [
    [D / 2 - hole.radius, 0, D / 2 - hole.radius, S],
    [D / 2 + hole.radius, 0, D / 2 + hole.radius, S],
  ],
}
