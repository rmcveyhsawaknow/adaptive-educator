// The works of a pendulum clock for one minute. No three.js. Angles in radians, clockwise is negative. The parts,
// steps and texts are in content/models/pendulum-clock.json. The cycle is one minute long.

const { PI, SQRT2, cos, floor, min, sin } = Math

export const SECONDS = 60
/** How far the pendulum goes to each side. */
export const SWING = (5 * PI) / 180
/** Teeth of the wheels. Each pinion has 8. */
export const TEETH = { escape: 30, middle: 60, minute: 64, great: 96, pinion: 8 } as const

/** The pendulum goes from one side to the other in one second. */
export const swingAt = (phase: number) => SWING * cos(PI * phase * SECONDS)
/** How often the clock has ticked. It ticks each time when the pendulum is in the middle. */
export const ticksAt = (phase: number) => ticksOf(phase * SECONDS)
/** The same after a number of swings from one side to the other. */
export const ticksOf = (swings: number) => {
  const time = swings + 0.5
  const whole = floor(time + 1e-9)
  // It takes an eighth of a swing to go on
  return whole === 0 ? 0 : whole - 1 + min((time - whole) * 8 + 1e-9, 1)
}
/** At the end of the minute, the slow wheels go back for a new start. */
const back = (phase: number) => (phase > 0.9999 ? 0 : 1)

/** The wheel at the anchor goes on by half a tooth with each tick, so it turns once in a minute. */
export const escapeAt = (phase: number) => (-2 * PI * ticksAt(phase)) / SECONDS
export const middleAt = (phase: number) => (-escapeAt(phase) * back(phase) * TEETH.pinion) / TEETH.middle
export const minuteAt = (phase: number) => (-middleAt(phase) * TEETH.pinion) / TEETH.minute
export const hourAt = (phase: number) => minuteAt(phase) / 12
export const greatAt = (phase: number) => (-minuteAt(phase) * TEETH.pinion) / TEETH.great

type Spot = readonly [number, number]
const spot = (r: number, turn: number): Spot => [r * cos(turn), r * sin(turn)]

/** The radius of the wheel at the anchor, and how high above its middle the anchor hangs. */
export const WHEEL = 0.028
export const HANGS = WHEEL * SQRT2

/** The outline of the wheel at the anchor, around its middle. Its teeth lean forward, so only their tips touch. */
export const escapeOutline = (teeth: number = TEETH.escape, valley = 0.84): Spot[] => {
  const step = (2 * PI) / teeth
  return Array.from({ length: teeth }, (_, i) =>
    (
      [
        [0.1, WHEEL * valley],
        [0, WHEEL],
        [0.05, WHEEL],
        [0.42, WHEEL * valley],
      ] as const
    ).map(([share, r]) => spot(r, (3 * PI) / 4 + (i + share) * step)),
  ).flat()
}

/**
 * The outline of one arm, around the axle of the anchor. The lines from this axle to the two places where the arms
 * stop the wheel just touch the wheel. A tooth on the left comes toward the axle, so the outer face of that arm stops
 * it. A tooth on the right goes away from the axle, so there the inner face does. Both faces are arcs around the axle:
 * the wheel stands still while the anchor swings on.
 */
export const armOutline = (side: 1 | -1, thick = 0.0026): Spot[] => {
  const gap = 0.00012
  const face = side < 0 ? WHEEL - gap : WHEEL + gap
  const other = side < 0 ? face - thick : face + thick
  const [outer, inner] = [Math.max(face, other), Math.min(face, other)]
  // Angles from the vertical line down. The arms end where they let go when the pendulum hangs straight down
  const at = (r: number, down: number): Spot => [side * r * sin(down), -r * cos(down)]
  const END = PI / 4
  const ends = side < 0 ? [END, END + 0.05] : [END + 0.05, END]
  const arc = (r: number, from: number, to: number) =>
    Array.from({ length: 9 }, (_, i) => at(r, from + ((to - from) * i) / 8))
  return [[0, 0.0036], ...arc(outer, 1.32, ends[0]!), ...arc(inner, ends[1]!, 1.2), [0, -0.0036]]
}
