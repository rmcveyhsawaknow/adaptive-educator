// What rain does to a bare slope and to a green one. No three.js. Lengths in meters. The parts, steps and texts are
// in content/models/hillside.json. The top of the hill is at x = 0. The bare side is -x, and the green one is +x.
// The finished model has them the other way round (see `swapped` in hillside.ts).

const { PI, cos, exp, sin } = Math

export const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Half the length of the block, and where the slope ends. */
export const [LONG, FOOT] = [0.2, 0.165]
/** How thick the soil is, and how much of it goes where a deep cut forms. */
export const [SOIL, DEEPEST] = [0.034, 0.028]

/** The height of the ground before the rain. Both sides are the same. */
export const groundAt = (x: number) =>
  0.04 + 0.085 * (0.5 + 0.5 * cos((PI * Math.min(Math.abs(x), FOOT)) / FOOT))

/** The deep cuts run down the slope and wind a little. */
export const cutsAt = (x: number) => [
  -0.003 + 0.003 * sin(x * 60),
  0.037 + 0.003 * sin(x * 60),
  -0.04 + 0.004 * sin(x * 52 + 1),
]
/** How much soil is gone at a place in the end, in meters. The green side loses very little. */
export const lostAt = (x: number, z: number) => {
  if (x >= 0) return 0.0008 * smooth(x, 0.02, 0.05) * (1 - smooth(x, 0.12, 0.15))
  const where = smooth(-x, 0.012, 0.05) * (1 - smooth(-x, 0.1, 0.134))
  const cut = Math.max(...cutsAt(x).map((middle) => exp(-(((z - middle) / 0.0055) ** 2))))
  return where * (0.008 + (DEEPEST - 0.008) * cut)
}

/** How much of all this has happened, from 0 to 1. At the end of the cycle the hill is new again. */
export const wornAt = (phase: number) => smooth(phase, 0.12, 0.56) - smooth(phase, 0.93, 0.99)
/** How hard it rains, from 0 to 1. */
export const rainAt = (phase: number) => smooth(phase, 0.02, 0.05) - smooth(phase, 0.76, 0.79)

/** Things that go down again and again while it rains: how far they are, from 0 to 1, or -1 while there is none. */
export const againAt = (phase: number, laps: number, shift: number, from: number, to: number) => {
  const run = phase * laps + shift
  const start = Math.floor(run) - shift
  // Only those that can go all the way
  if (start / laps < from || (start + 1) / laps > to) return -1
  return run - Math.floor(run)
}
export const RAIN = { laps: 20, from: 0.02, to: 0.79 } as const
export const WATER = { bare: 10, green: 5, from: 0.05, to: 0.84 } as const
