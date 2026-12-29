// A salt marsh in front of a sea wall: tides, a storm, and a sea that rises slowly or fast. No three.js. Lengths in
// meters. The parts, steps and texts are in content/models/marsh-and-wall.json. The sea is at -x, the land at +x.

const { PI, cos, exp, sin } = Math

export const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}
const during = (phase: number, a: number, b: number, c: number, d: number) =>
  smooth(phase, a, b) - smooth(phase, c, d)

/** Half the length of the block, where the marsh begins, and where the wall stands. */
export const [LONG, EDGE, WALL] = [0.2, -0.082, 0.098]
/** Heights: the bottom of the peat, the old surface of the marsh, the land behind the wall, the top of the wall. */
export const [BASE, MARSH, LAND, TOP] = [0.046, 0.07, 0.088, 0.125]
/** Heights of the water. */
export const [LOW, MIDDLE, HIGH, STORM, DROWNED] = [0.048, 0.064, 0.0755, 0.1, 0.106]
/** How much the marsh grows. */
export const GROWN = 0.01

/** The bottom of the sea, up to the edge of the marsh, and the sand below the peat. */
export const bottomAt = (x: number) => 0.028 + (BASE - 0.028) * smooth(x, -LONG, EDGE)

/** The new layer on top of the marsh. */
export const grownAt = (phase: number) => GROWN * during(phase, 0.6, 0.71, 0.95, 0.99)
/** From 1, a green marsh, to 0, a drowned one. */
export const aliveAt = (phase: number) => 1 - during(phase, 0.77, 0.83, 0.95, 0.99)
/** The height of the water without waves. */
export const levelAt = (phase: number) =>
  LOW +
  (HIGH - LOW) * during(phase, 0.09, 0.16, 0.94, 0.99) -
  (HIGH - MIDDLE) * during(phase, 0.25, 0.28, 0.4, 0.44) +
  (STORM - HIGH) * during(phase, 0.42, 0.47, 0.55, 0.6) +
  grownAt(phase) +
  (DROWNED - HIGH - GROWN) * during(phase, 0.74, 0.82, 0.94, 0.99)

/** How high the waves are at sea: half the way from the lowest to the highest point. */
export const wavesAt = (phase: number) =>
  0.0012 + 0.0108 * during(phase, 0.43, 0.47, 0.55, 0.59) + 0.0058 * during(phase, 0.76, 0.82, 0.93, 0.97)
/** What is left of a wave at a place: a green marsh takes much of it, a drowned one takes little. */
export const leftAt = (x: number, green: boolean) => exp(-Math.max(x - EDGE, 0) / (green ? 0.11 : 0.45))

const [LENGTH, RUNS] = [0.055, 20]
/** The two halves of a wave that runs: its height is the sum of both, each with its own weight. */
export const waveAt = (x: number) => [cos((2 * PI * x) / LENGTH), sin((2 * PI * x) / LENGTH)] as const
export const turnAt = (phase: number) => [cos(2 * PI * RUNS * phase), sin(2 * PI * RUNS * phase)] as const

/** How far a thing is on its way between two moments, or -1 when it is not on its way. */
export const wayAt = (phase: number, from: number, to: number) =>
  phase <= from || phase >= to ? -1 : (phase - from) / (to - from)
export const [GRAINS, CARBON] = [8, 5]
/** When each grain of mud and each bit of carbon starts and ends. */
export const grainWay = (phase: number, i: number) => wayAt(phase, 0.13 + 0.008 * i, 0.21 + 0.008 * i)
export const carbonWay = (phase: number, i: number) => wayAt(phase, 0.25 + 0.014 * i, 0.35 + 0.014 * i)
