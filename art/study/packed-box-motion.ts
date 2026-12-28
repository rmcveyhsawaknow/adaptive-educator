// How a box fills with cubes. No three.js. The parts, steps and texts are in content/models/packed-box.json.
// Lengths in meters. x runs along the length, z along the width and y along the height.

/** One cube is 1 inch wide. */
export const CUBE = 0.0254
/** How many cubes fit along the length, the width and the height. */
export const COUNT = { length: 5, width: 4, height: 3 } as const

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The groups of cubes in the order in which they go in, with how many there are and when each one comes. */
export const GROUPS = [
  { id: 'first-cube', cubes: 1, from: 0.09, to: 0.14 },
  { id: 'first-row', cubes: COUNT.length - 1, from: 0.24, to: 0.31 },
  { id: 'first-layer', cubes: COUNT.length * (COUNT.width - 1), from: 0.41, to: 0.48 },
  { id: 'second-layer', cubes: COUNT.length * COUNT.width, from: 0.58, to: 0.65 },
  { id: 'third-layer', cubes: COUNT.length * COUNT.width, from: 0.75, to: 0.82 },
] as const

/** The box is full at the start of the cycle. It is emptied at once, and then filled again. */
export const [FULL_UNTIL, EMPTY_FROM] = [0.02, 0.06]

/** How much of a group is there, from 0 to 1. Its cubes grow while they come down. */
export const shareAt = (group: (typeof GROUPS)[number], phase: number) =>
  phase < group.from ? 1 - smooth(phase, FULL_UNTIL, EMPTY_FROM) : smooth(phase, group.from, group.to)
/** How many cubes lie in the box, counting only groups that have arrived. */
export const cubesAt = (phase: number) =>
  GROUPS.reduce((sum, group) => sum + (shareAt(group, phase) === 1 ? group.cubes : 0), 0)
