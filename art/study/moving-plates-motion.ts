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
export const halfAt = (s: number) => mix(1.6, 4.2, smooth(s / 0.35))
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

/** Pieces of the plate. The first one is marked. Each goes from the ridge down into the mantle in one cycle. */
export const PIECES = 11
export const shareOf = (piece: number, phase: number) => (phase + piece / PIECES) % 1
/** A piece grows at the ridge, and leaves the picture at the end of the way. */
export const sizeOf = (s: number) => smooth(s / 0.035) * (1 - smooth(between(s, 0.955, 0.995)))
export const LENGTH = hypot(PATH[1]![0] - PATH[0]![0], PATH[1]![1] - PATH[0]![1]) * (PATH.length - 1)

/** Pieces of the other plate, which goes to the left and out of the block. */
export const OTHERS = 3
export const otherAt = (piece: number, phase: number) => ((phase * OTHERS + piece) % OTHERS) / OTHERS

/** The plates are stuck, and then they slip: an earthquake. */
export const quakeAt = (phase: number) => {
  const way = between(phase, 0.47, 0.58)
  return way <= 0 || way >= 1 ? 0 : sin(way * PI) * (0.8 + 0.2 * cos(way * 8 * PI))
}
/** Water leaves the plate far below, and rises into the hot rock. */
export function waterAt(phase: number): number | undefined {
  const way = between(phase, 0.62, 0.8)
  return way <= 0 || way >= 1 ? undefined : way
}
/** Melted rock on its way up to the room below the volcano, in drops one after the other. */
export const DROPS = 4
export function dropAt(drop: number, phase: number): number | undefined {
  const way = between(phase, 0.69 + drop * 0.035, 0.84 + drop * 0.035)
  return way <= 0 || way >= 1 ? undefined : way
}
/** How far the lava has come, and how big the cloud of ash is. */
export const lavaAt = (phase: number) =>
  smooth(between(phase, 0.85, 0.9)) * (1 - smooth(between(phase, 0.97, 0.995)))
export const ashAt = (phase: number) => {
  const way = between(phase, 0.85, 1)
  return way <= 0 || way >= 1 ? 0 : smooth(way * 2.2) * (1 - smooth(between(way, 0.8, 1)))
}
