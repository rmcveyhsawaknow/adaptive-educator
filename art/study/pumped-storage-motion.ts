// A pumped-storage station in one round: an evening in which it makes electricity, a line that is lost, and a night in
// which it pumps. No three.js. Lengths in millimeters of the model. x runs with the water, y goes up, and the cut lies at
// z = 0. The texts are in content/models/pumped-storage.json.

const { floor, hypot, max, min } = Math
export const FRAMES = 240

export type Line = readonly (readonly [x: number, y: number])[]
export type Way = readonly (readonly [x: number, y: number, z: number])[]

export const EDGE = { left: -240, right: 244, low: -62, deep: 70 }
/** The upper lake: its floor and its highest and lowest level. The dam is 30 m high, so 1 m is 4/3 mm there. */
export const LAKE = { floor: 160, full: 196, low: 160 + (19 * 4) / 3 }
export const DAM = { lakeFoot: -152, lakeCrest: -119, valleyCrest: -108, valleyFoot: -78, crest: 200 }
export const YARD = 58
/** The lower lake begins at the wall of the powerhouse. */
export const LOWER = { from: 160, to: 190, shore: 208, floor: -40, level: 50 }
export const HOUSE = { left: 30, right: 160, wall: 6, low: -56, base: -48, floor: 55, roof: 116 }
/** The upright axis on which the runner, the shaft and the rotor turn */
export const AXIS = 95
export const RUNNER = 5
export const PIPE = { outer: 9, inner: 7.4 }
export const SPIRAL = 27
export const GATES = { count: 12, r: 18.5 }
export const POLES = 20
/** The pipe from the lake to the wall of the powerhouse, in the plane of the cut */
export const PIPE_WAY: Line = [
  [-183, 159],
  [-183, 148],
  [-180, 139],
  [-173, 131],
  [-34, 16],
  [-25, 9],
  [-14, 5],
  [-4, RUNNER],
  [34, RUNNER],
]
/** Between the wall and the spiral, it swings back beside the axis. */
export const SWING: Way = [
  [34, RUNNER, 0],
  [44, RUNNER, -2],
  [56, RUNNER, -11],
  [68, RUNNER, -21],
  [80, RUNNER, -26],
  [AXIS, RUNNER, -SPIRAL],
]
export const DRAFT_WAY: Line = [
  [AXIS, -5],
  [AXIS, -18],
  [98, -27],
  [106, -33],
  [118, -35],
  [134, -33],
  [159.4, -26],
]
/** The whole way of a drop, from the upper lake to the lower one */
export const WATER_WAY: Way = [
  [-190, 172, -3],
  ...PIPE_WAY.map(([x, y]) => [x, y, -3] as const),
  ...SWING.slice(2),
  [112, RUNNER, -20],
  [112, RUNNER, -9],
  [103, RUNNER - 1, -5],
  [AXIS + 1, -5, -3.5],
  ...DRAFT_WAY.slice(1).map(([x, y]) => [x, y, -3.5] as const),
  [178, -18, -3.5],
]
/** From the generator over the transformer and the first tower to the far shore */
export const TOWERS = [
  { x: 14, foot: YARD, high: 170, z: -56 },
  { x: 226, foot: YARD, high: 136, z: -56 },
] as const
export const SAG = 16
export const wireAt = (share: number, z = 0): readonly [number, number, number] => {
  const [a, b] = TOWERS
  return [
    a.x + (b.x - a.x) * share,
    a.high - 9 + (b.high - a.high) * share - 4 * SAG * share * (1 - share),
    a.z + z,
  ]
}
export const CURRENT_WAY: Way = [
  [58, 72, -18],
  [40, 72, -30],
  [22, 82, -34],
  [16, 88, -34],
  [14, 120, -48],
  ...Array.from({ length: 17 }, (_, i) => wireAt(i / 16)),
  [222, 90, -46],
  [212, 66, -30],
]

/** Spots along a way, all the same distance apart */
export function along(way: Way, gap: number): Way {
  const parts = way.slice(1).map((spot, i) => hypot(...spot.map((at, k) => at - way[i]![k]!)))
  const total = parts.reduce((sum, part) => sum + part, 0)
  const count = Math.round(total / gap)
  return Array.from({ length: count + 1 }, (_, i) => {
    let left = (total * i) / count
    let part = 0
    while (part < parts.length - 1 && left > parts[part]!) left -= parts[part++]!
    const [a, b, t] = [way[part]!, way[part + 1]!, left / parts[part]!]
    return [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * t) as [number, number, number]
  })
}

// --- When things happen ---

const OUTAGE = 125 / FRAMES
export const LOST = 84 / FRAMES
export const SHUT = 0.44
export const PUMP = { from: 130 / FRAMES, to: 236 / FRAMES }
const BUSY = { from: 3 / FRAMES, to: 234 / FRAMES }
const TINY = 1e-9
/** From 0 to 1 and back, straight between the moments */
const ramp = (phase: number, a: number, b: number, c: number, d: number) =>
  max(0, min(1, (phase - a) / (b - a), (d - phase) / (d - c)))
const down = (phase: number) => ramp(phase, 0, 0.03, LOST, SHUT)
const up = (phase: number) => ramp(phase, PUMP.from, PUMP.from + 0.05, PUMP.to - 0.03, PUMP.to)
/** How far the gates stand open, from 0 to 1 */
export const openAt = (phase: number) =>
  max(down(phase), ramp(phase, PUMP.from - 0.01, PUMP.from + 0.04, PUMP.to - 0.03, PUMP.to))
/** The machine runs away until the gates are nearly shut, and then slows down. */
const spinDown = (phase: number) => {
  if (phase < 0.03) return phase / 0.03
  if (phase < LOST) return 1
  if (phase < 0.4) return 1 + (0.65 * (phase - LOST)) / (0.4 - LOST)
  return max(0, 1.65 * (1 - (phase - 0.4) / 0.12))
}
const STEPS = 4800
/** Adds up a speed over the whole round. The way back is scaled so that the round closes. */
function summed(forth: (phase: number) => number, back: (phase: number) => number) {
  const [there, home] = [[0], [0]]
  for (let i = 0; i < STEPS; i++) {
    const at = (i + 0.5) / STEPS
    there.push(there[i]! + forth(at) / STEPS)
    home.push(home[i]! + back(at) / STEPS)
  }
  const scale = there[STEPS]! / home[STEPS]!
  return {
    scale,
    at: (phase: number) => {
      const spot = min(STEPS - 1e-6, max(0, phase * STEPS))
      const [i, t] = [floor(spot), spot - floor(spot)]
      const sum = (list: number[]) => list[i]! + (list[i + 1]! - list[i]!) * t
      return sum(there) - scale * sum(home)
    },
  }
}
const water = summed(down, up)
const spin = summed(spinDown, up)
const most = water.at(PUMP.from)
/** How much faster the pumped water runs than the falling one. In the real plan it is 0.8. */
export const PUMPED = water.scale
/** Turns of the machine since the start. Water that falls turns it one way, and the motor the other. */
export const TURNS = 24
export const turnsAt = (phase: number) => spin.at(phase) * TURNS
/** Its speed, as a share of the normal one. Below 0 it pumps. */
export const speedAt = (phase: number) => (spin.at(phase + 0.001) - spin.at(phase - 0.001)) / 0.002
export const levelAt = (phase: number) => LAKE.full + ((LAKE.low - LAKE.full) * water.at(phase)) / most
const LAPS = 56
export const wayAt = (phase: number) => water.at(phase) * LAPS
/** While the line hangs in one piece and the machine works */
const isBetween = (phase: number, from: number, to: number) => phase > from - TINY && phase < to - TINY
export const isMaking = (phase: number) => isBetween(phase, BUSY.from, LOST)
export const isPumping = (phase: number) => isBetween(phase, PUMP.from, BUSY.to)
export const isLost = (phase: number) => isBetween(phase, LOST, OUTAGE)
/** The push of the water that is stopped, from 0 to 1 */
export const surgeAt = (phase: number) => ramp(phase, LOST, LOST + 0.02, SHUT - 0.02, SHUT + 0.02)
const SWITCHES = [BUSY.from, LOST, OUTAGE, PUMP.from, BUSY.to]

/** A chain of beads goes one bead further with each lap. Here it can also slow down, stop and run back. */
export function lapAt(way: (phase: number) => number, phase: number): number {
  // The same frame for its whole length, so that a lap ends only where a jump is stored
  const frame = floor(phase * FRAMES + 1e-6) / FRAMES
  return way(phase) - floor(way(frame) + TINY)
}
const laps = Array.from({ length: FRAMES - 1 }, (_, i) => (i + 1) / FRAMES).filter(
  (at) => floor(wayAt(at) + TINY) !== floor(wayAt(at - 1 / FRAMES) + TINY),
)
export const JUMPS = [...new Set([...SWITCHES, ...laps])].sort((a, b) => a - b)
