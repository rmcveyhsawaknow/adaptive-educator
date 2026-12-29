// A hand-turned cotton gin with wire teeth, as Eli Whitney described it in 1793. No three.js. Lengths in meters. The
// parts, steps and texts are in content/models/cotton-gin.json. Both rollers lie along z. Seen from the front, the
// cotton comes in at the upper left, and the clean fiber leaves at the lower right.

const { PI, cos, sin } = Math
export const rad = (degrees: number) => (degrees * PI) / 180

/** The middle and the size of the toothed cylinder and of the brush. */
export const CYLINDER = { x: 0, y: 0.15, r: 0.05, tip: 0.07 } as const
export const BRUSH = { x: 0.111, y: 0.15, core: 0.02, r: 0.044 } as const
/** The iron ribs: their inside and outside, and the angles where they begin and end. */
export const RIBS = { inner: 0.056, outer: 0.062, from: 100, to: 165, top: 0.088 } as const
/** Teeth stand in rings, one ring in each slot between two ribs. */
export const STEP = 0.02
export const RIB = 0.0118
/** Half a seed: its length and its width. */
export const SEED = { long: 0.0058, wide: 0.0042 } as const

/** Turns in one cycle. The brush runs the other way, and faster. */
export const [TURNS, BRUSH_TURNS] = [3, 6]
export const cylinderAt = (phase: number) => -2 * PI * TURNS * phase
export const brushAt = (phase: number) => 2 * PI * BRUSH_TURNS * phase

export const [TUFTS, SEEDS] = [6, 5]
const ROUNDS = 4
/** How far a tuft of fiber or a seed is on its way, from 0 to 1, again and again. */
export const tuftWay = (phase: number, i: number) => (phase * ROUNDS + i / TUFTS) % 1
export const seedWay = (phase: number, i: number) => (phase * ROUNDS + i / SEEDS) % 1

/** The parts of the way of a tuft: on the teeth, on the brush, in the air. */
export const [OFF, FREE, DOWN] = [0.45, 0.58, 0.88]
const START = 5 + (360 * TURNS * OFF) / ROUNDS
const point = (x: number, y: number, r: number, degrees: number) =>
  [x + r * cos(rad(degrees)), y + r * sin(rad(degrees))] as const

/** Where a tuft is, and which way it lies. */
export const tuftAt = (way: number): { at: readonly [number, number]; lies: number } => {
  if (way <= OFF) {
    const angle = START + (5 - START) * (way / OFF)
    return { at: point(CYLINDER.x, CYLINDER.y, 0.0665, angle), lies: angle - 90 }
  }
  const last = 180 + 75
  if (way <= FREE) {
    const angle = 180 + 75 * ((way - OFF) / (FREE - OFF))
    return { at: point(BRUSH.x, BRUSH.y, BRUSH.r + 0.002, angle), lies: angle + 90 }
  }
  const t = Math.min((way - FREE) / (DOWN - FREE), 1)
  const [x, y] = point(BRUSH.x, BRUSH.y, BRUSH.r + 0.002, last)
  return { at: [x + 0.055 * t, y + (0.03 - y) * t * t], lies: last + 90 - 40 * t }
}

/** Where a seed is: it slides down over the ribs, and falls through the gap at their lower end. */
export const GAP = [-0.0765, 0.157] as const
export const seedAt = (way: number): readonly [number, number] => {
  if (way < 0.45) return point(CYLINDER.x, CYLINDER.y, RIBS.outer + 0.0062, 122 + 38 * (way / 0.45))
  const from = point(CYLINDER.x, CYLINDER.y, RIBS.outer + 0.0062, 160)
  if (way < 0.55) {
    const t = (way - 0.45) / 0.1
    return [from[0] + (GAP[0] - from[0]) * t, from[1] + (GAP[1] - from[1]) * t]
  }
  const t = Math.min((way - 0.55) / 0.35, 1)
  return [GAP[0] - 0.012 * t, GAP[1] + (0.018 - GAP[1]) * t * t]
}
/** Things grow at the start of their way and shrink at its end. */
export const sizeAt = (way: number) => Math.max(0, Math.min(1, way * 12, (0.97 - way) * 12))
