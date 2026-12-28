// How a pea flower makes its seeds: pollen, tubes, two cells that meet, and a pod. Lengths in millimeters of the model,
// which is about six times as large as a real flower. x runs from the stalk to the tip of the flower, y is up, and the
// cut lies in the plane z = 0. No three.js. The parts, steps and texts are in content/models/pea-flower.json.

const { PI, cos, max, min, sin } = Math

export type Point = [x: number, y: number, z: number]
export type Allele = 'R' | 'r'

/** Peas in the pod, from the stalk on. The first letter comes with the egg cell, and the second with the pollen. */
export const PEAS: readonly (readonly [egg: Allele, pollen: Allele])[] = [
  ['R', 'r'],
  ['r', 'R'],
  ['R', 'R'],
  ['r', 'r'],
  ['R', 'R'],
  ['r', 'R'],
]
/** One R is enough for a round pea. */
export const isRound = (pea: number) => PEAS[pea]!.includes('R')

const between = (phase: number, from: number, to: number) => min(1, max(0, (phase - from) / (to - from)))
const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Everything stands as at the start again from here on, at once: a new flower. */
export const NEW = 0.97

// --- The pistil: an ovary that lies flat, a style that bends up, and a stigma at its tip ---
export const OVARY = { from: 6, long: 68, tall: 11.5, wide: 9, wall: 1.7 }
export const STIGMA: Point = [97, 45, 0]
/** The line that the pollen tubes follow: down the style, and along the upper edge of the ovary. */
export const WAY: readonly Point[] = [
  [97, 44, 0],
  [95.5, 35, 0],
  [91.5, 25, 0],
  [84, 15, 0],
  [74, 8, 0],
]
/** The place of a young seed in the ovary. */
export const seedAt = (i: number): Point => [OVARY.from + 8.5 + i * 10.4, -1.6, 0]
/** How far a tube has to grow along the upper edge before it turns down to seed `i`. */
const turnAt = (i: number): Point => [seedAt(i)[0] + 1.5, 6.6, 0]
/** The whole way of the cell in pollen grain `i`. */
export const wayOf = (i: number): Point[] => {
  const [x, y] = seedAt(i)
  return [...WAY, turnAt(5), ...(i < 5 ? [turnAt(i)] : []), [x + 1.6, y + 1.2, 0]]
}
/** The point at a share of a line, measured along it. */
export function along(line: readonly Point[], share: number): Point {
  const long = line.slice(1).map((p, i) => Math.hypot(...p.map((n, axis) => n - line[i]![axis]!)))
  let left = max(0, min(1, share)) * long.reduce((sum, n) => sum + n, 0)
  for (const [i, piece] of long.entries()) {
    if (left <= piece || i === long.length - 1)
      return line[i]!.map((n, axis) => mix(n, line[i + 1]![axis]!, piece ? left / piece : 0)) as Point
    left -= piece
  }
  return line[0]!
}

// --- Pollen ---
/** Where a stamen stands around the style, as an angle. The first is free of the others, and stands behind them. */
export const stamenAt = (i: number) => ((i - 5) * PI) / 5 + 0.14
/** Ten anthers stand around the stigma, and a little higher. */
export const antherAt = (i: number): Point => {
  const turn = stamenAt(i)
  return [96 + 7.8 * cos(turn), 51 + (i % 2) * 4, 8.2 * sin(turn)]
}
/** The anthers on the far side of the cut give the six grains that we follow. */
const FROM = [1, 2, 3, 4, 0, 2]
const landed = (i: number): Point => {
  const turn = PI + (i / 5) * PI
  return [STIGMA[0] + 4.6 * cos(turn), STIGMA[1] + 1.6 + (i % 2) * 2.4, 3.4 * sin(turn) * (i % 5 ? 1 : 0)]
}
/** A grain of pollen leaves its anther and lands on the stigma. */
export function grainAt(i: number, phase: number): { at: Point; there: boolean } {
  const fly = smooth(between(phase, 0.1 + i * 0.012, 0.15 + i * 0.012))
  const [from, to] = [antherAt(FROM[i]!), landed(i)]
  const at = from.map((n, axis) => mix(n, to[axis]!, fly)) as Point
  at[1] += 2 * sin(PI * fly)
  return { at, there: phase >= 0.1 + i * 0.012 && phase < 0.58 }
}
/** How long a line is up to each of its points. */
const lengths = (line: readonly Point[]) => {
  let sum = 0
  return line.map((p, i) => (sum += i ? Math.hypot(...p.map((n, axis) => n - line[i - 1]![axis]!)) : 0))
}
const longOf = (line: readonly Point[]) => lengths(line).at(-1)!
/** How far the pollen tubes have grown. All start together, so those with a short way arrive first. */
const START = 0.24
const END = 0.46
const FULL = longOf(wayOf(0))
export const frontAt = (phase: number) => FULL * between(phase, START, END)
/** How far one cell is behind the next. The one with the longest way goes first. */
const BEHIND = 5.5
/** The cell in a grain moves down in its tube. */
export function cellAt(i: number, phase: number): { at: Point; there: boolean } {
  const way = wayOf(i)
  return {
    at: along(way, (frontAt(phase) - BEHIND * i) / longOf(way)),
    there: frontAt(phase) > BEHIND * i && phase < 0.64,
  }
}
/** The tubes in pieces: down the style in two, and then from each young seed to the next, with the branch into it. */
export const PIECES: readonly { lines: readonly (readonly Point[])[]; tubes: number }[] = [
  { lines: [WAY.slice(0, 3)], tubes: 6 },
  { lines: [[...WAY.slice(2, 5), turnAt(5)]], tubes: 6 },
  ...[5, 4, 3, 2, 1, 0].map((i) => ({
    lines: [...(i ? [[turnAt(i), turnAt(i - 1)]] : []), [turnAt(i), wayOf(i).at(-1)!]],
    tubes: i,
  })),
]
/** How much of a piece has grown. */
export function pieceAt(which: number, phase: number): number {
  const before = PIECES.slice(0, which).reduce((sum, { lines }) => sum + longOf(lines[0]!), 0)
  return min(1, max(0, (frontAt(phase) - before) / longOf(PIECES[which]!.lines[0]!)))
}

// --- The petals open after the pollen has landed, and fall when the seeds begin to grow ---
export const openAt = (phase: number) => (phase >= NEW ? 0 : smooth(between(phase, 0.2, 0.31)))
/** From 0 to 1 while the petals and stamens dry up and fall. */
export const fallAt = (phase: number) => (phase >= NEW ? 0 : between(phase, 0.55, 0.66))

// --- The ovary grows into a pod, and the young seeds into peas ---
export const POD = { long: 1.95, tall: 1.5, wide: 1.5 }
export const growAt = (phase: number) => (phase >= NEW ? 0 : smooth(between(phase, 0.58, 0.88)))
/** The size of the ovary or pod, as a factor in each direction from its place on the stalk. */
export function podSize(phase: number): Point {
  const grown = growAt(phase)
  return [mix(1, POD.long, grown), mix(1, POD.tall, grown), mix(1, POD.wide, grown)]
}
/** Where a point of the ovary has moved to while the pod grows. */
export function inPod([x, y, z]: Point, phase: number): Point {
  const [a, b, c] = podSize(phase)
  return [OVARY.from + (x - OVARY.from) * a, y * b, z * c]
}
/** The radius of a ripe pea. */
export const PEA = 9.6
/** The radius of a pea while it grows. */
export const peaAt = (phase: number) => (phase >= NEW ? 0 : mix(0, PEA, smooth(between(phase, 0.58, 0.88))))
/** The folds of the wrinkled pea come only when it is fully grown and begins to dry. */
export const foldAt = (phase: number) => (phase >= NEW ? 0 : smooth(between(phase, 0.87, 0.92)))
