// A block of the Earth: sea floor forms at a ridge, moves away, and sinks at a trench, below a land with a volcano.
// No three.js. Lengths are in millimeters of the model, with x along the block, y up and the cut at z = 0. The parts,
// steps and texts are in content/models/moving-plates.json.
const { cos, hypot, max, min, sin, PI } = Math

export type Spot = readonly [number, number]

/** Half of the block along x and z, and its lowest place. */
export const [WIDE, DEEP, FLOOR] = [86, 38, -98]
/** How far along the model the ridge is, where the plate bends down, and the volcano. */
export const [RIDGE, TRENCH, VOLCANO] = [-54, 22, 62]

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
const between = (phase: number, from: number, to: number) => (phase - from) / (to - from)
export const mix = (a: number, b: number, share: number) => a + (b - a) * share

/** The middle of the plate, as many places at equal distances. It bends over at the trench. */
export const PATH: readonly Spot[] = (() => {
  const dip = 0.9
  const line: Spot[] = []
  let [x, y] = [RIDGE, -13]
  const step = 0.25
  while (y > FLOOR + 12 && x < WIDE - 14) {
    line.push([x, y])
    const flat = 0.13 * (1 - smooth(between(x, RIDGE, TRENCH - 20)))
    const turn = flat + dip * smooth(between(x, TRENCH - 18, TRENCH + 12))
    x += step * cos(turn)
    y -= step * sin(turn)
  }
  return line
})()

/** Half of the thickness of the plate: thin where it is young. */
export const halfAt = (s: number) => mix(1.9, 4.2, smooth(s / 0.35))
/** The place at a share of the way, and the direction there as an angle. */
export function placeAt(s: number): { at: Spot; turn: number } {
  const i = clamp(s) * (PATH.length - 1)
  const low = min(Math.floor(i), PATH.length - 2)
  const [a, b] = [PATH[low]!, PATH[low + 1]!]
  const from = PATH[max(low - 8, 0)]!
  const to = PATH[min(low + 9, PATH.length - 1)]!
  return {
    at: [mix(a[0], b[0], i - low), mix(a[1], b[1], i - low)],
    turn: Math.atan2(to[1] - from[1], to[0] - from[0]),
  }
}
/** The upper (1) or lower (-1) face of the plate. */
export function faceAt(s: number, side: number, off = 0): Spot {
  const { at, turn } = placeAt(s)
  const out = side * (halfAt(s) + off)
  return [at[0] - out * sin(turn), at[1] + out * cos(turn)]
}

export const LENGTH = hypot(PATH[1]![0] - PATH[0]![0], PATH[1]![1] - PATH[0]![1]) * (PATH.length - 1)

/** Pieces of the plate. The first one is marked. Each goes from the ridge down into the mantle in one cycle. */
export const PIECES = 12
/** Pieces of the other plate, which goes to the left and out of the block, just as fast. */
export const OTHERS = 4
/**
 * Half of a piece, and the way from one piece to the next, as shares of the plate. The rest is the gap. A piece is gone
 * for a short time before it starts again, so that it is not seen on its way back.
 */
const REST = 0.25
const HALF = 0.45 / (PIECES - REST - 0.9)
const NEXT = (1 + 2 * HALF) / (PIECES - REST)
/** The wall of the plate, which no piece goes through, and the first and last share inside of it. */
export const WALL = 0.7
const EDGE = (WALL + 0.3) / LENGTH

export interface Piece {
  readonly at: Spot
  readonly turn: number
  readonly long: number
  readonly half: number
}
/** A piece from one share of the plate to another: a straight box that fits into the bent plate. */
function box(first: number, last: number, mid: number): Piece {
  const [from, to] = [clamp(mid - HALF, first, last), clamp(mid + HALF, first, last)]
  const [a, b] = [placeAt(from).at, placeAt(to).at]
  const long = hypot(b[0] - a[0], b[1] - a[1])
  // A piece without length stays where it is
  const turn = long > 0.1 ? Math.atan2(b[1] - a[1], b[0] - a[0]) : placeAt(from).turn
  // How far the middle of the plate is from the straight line between both ends
  const off = Array.from({ length: 9 }, (_, i) => {
    const [x, y] = placeAt(mix(from, to, i / 8)).at
    return (y - a[1]) * cos(turn) - (x - a[0]) * sin(turn)
  })
  const [low, high] = [min(...off), max(...off)]
  const bend = (low + high) / 2
  return {
    at: [(a[0] + b[0]) / 2 - bend * sin(turn), (a[1] + b[1]) / 2 + bend * cos(turn)],
    turn,
    long,
    half: (halfAt(from) - WALL - 0.15 - (high - low) / 2) * min(1, long),
  }
}
/** Where a piece is. It comes out of the ridge bit by bit, and goes out of the picture at the end of the plate. */
export function pieceAt(piece: number, phase: number): Piece {
  const mid = ((phase * PIECES + piece) % PIECES) * NEXT - HALF
  return box(EDGE, 1 - EDGE, mid)
}
/** The last share of the other plate that is in the block. */
const OUT = PATH.findIndex(([x]) => 2 * RIDGE - x < -WIDE + 2) / (PATH.length - 1)
export function otherAt(piece: number, phase: number): Piece {
  const mid = ((phase * PIECES + piece) % OTHERS) * NEXT - HALF
  return box(EDGE, OUT, mid)
}

/** The plates are stuck, and then they slip: an earthquake. */
export const quakeAt = (phase: number) => {
  const way = between(phase, 0.47, 0.58)
  return way <= 0 || way >= 1 ? 0 : sin(way * PI) * (0.8 + 0.2 * cos(way * 8 * PI))
}
/** Water leaves the plate far below in small groups, one after the other, and rises a short way into the hot rock. */
export const WATERS = 4
export const RISE = 11
const share = (phase: number, from: number, to: number) => clamp(between(phase, from, to))
export const waterAt = (group: number, phase: number) =>
  share(phase, 0.61 + group * 0.045, 0.71 + group * 0.045)
/** Melted rock on its way from the end of the water up to the room below the volcano, in drops. */
export const DROPS = 3
export const dropAt = (drop: number, phase: number) => share(phase, 0.7 + drop * 0.035, 0.84 + drop * 0.035)

/** How far the lava has come. At the end it has become a part of the mountain, so it sinks into the slope. */
export const lavaAt = (phase: number) => smooth(between(phase, 0.85, 0.9))
export const coldAt = (phase: number) => smooth(between(phase, 0.955, 0.985))
/** How big the cloud of ash is. It grows out of the crater, rises, and fades high above it. */
export const ashAt = (phase: number) =>
  smooth(between(phase, 0.85, 0.9)) * (1 - smooth(between(phase, 0.95, 0.985)))
export const ashUp = (phase: number) => clamp(between(phase, 0.9, 1))
