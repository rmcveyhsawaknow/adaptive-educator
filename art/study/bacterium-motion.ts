// How the flagella of a bacterium turn: a run, a tumble, and a run again. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/bacterium.json.

const { cos, max, min, PI, sin } = Math
export type Spot = readonly [number, number, number]

/** 0 before the first phase, 1 after the second, and a soft way between */
export const ramp = (phase: number, from: number, to: number) => {
  const t = min(1, max(0, (phase - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** The cell is a rod with round ends along x. `half` goes from its middle to where the round ends begin. */
export const ROD = { x: 0.078, y: 0.135, half: 0.05, r: 0.043 }
/** How far the skins lie from the outside of the cell, and how thick they are */
export const SKINS = {
  outer: { from: 0, thick: 0.0018 },
  wall: { from: 0.0034, thick: 0.0015 },
  inner: { from: 0.0062, thick: 0.0018 },
}
/** The part of the motor that sticks out, and the hook on it */
export const HOOK = 0.011
/** Each filament is a left-handed screw. */
export const SCREW = { long: 0.142, r: 0.0075, turns: 3.5, thick: 0.0018 }

const RAD = PI / 180
/** Which way each flagellum leaves the round end: the middle, up, down and to the back */
export const ANCHORS: readonly Spot[] = [
  [-1, 0, 0],
  [-cos(42 * RAD), sin(42 * RAD), 0],
  [-cos(42 * RAD), -sin(42 * RAD), 0],
  [-cos(42 * RAD), 0, -sin(42 * RAD)],
]
/** A place above the round end, in the direction of a flagellum */
export const above = ([x, y, z]: Spot, high: number): Spot => [
  ROD.x - ROD.half + x * (ROD.r + high),
  ROD.y + y * (ROD.r + high),
  z * (ROD.r + high),
]

/** 1 while the motors turn the other way and the bundle falls apart */
export const tumble = (phase: number) => ramp(phase, 0.62, 0.7) * (1 - ramp(phase, 0.86, 0.95))

/** Turns of the filaments since the start. They count up in a run, and down in a tumble. */
export const TURNS = { run: 9, back: 2 }
export function turnsAt(phase: number) {
  const { run, back } = TURNS
  const first = run * (0.62 / 0.74)
  if (phase < 0.62) return first * (phase / 0.62)
  if (phase < 0.64) return first
  if (phase < 0.86) return first - back * ((phase - 0.64) / 0.22)
  if (phase < 0.88) return first - back
  return first - back + (run - first) * ((phase - 0.88) / 0.12)
}

/** The direction of a filament. In a run all lie side by side, in a tumble each points its own way. */
export function pointsTo(anchor: Spot, phase: number): Spot {
  const loose = tumble(phase)
  const apart = -0.2 + 1 * loose
  const way: Spot = [
    -1,
    anchor[1] * apart * 1.1 + (anchor[1] === 0 && anchor[2] === 0 ? 0.24 * loose : 0),
    anchor[2] * apart * 1.1,
  ]
  const long = Math.hypot(...way)
  return [way[0] / long, way[1] / long, way[2] / long]
}

/** A point of the screw, `along` from its start. It begins on the axis. */
export function screwAt(along: number, start: number): Spot {
  const wide = SCREW.r * ramp(along, 0, 0.03)
  const turn = -2 * PI * SCREW.turns * (along / SCREW.long) + start
  return [wide * cos(turn), wide * sin(turn), along]
}

/** Turns of a motor each second, at most */
export const FASTEST = 300
