// A metronome that beats slowly and then fast. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/metronome.json. The cycle is 10 seconds long: 4 slow clicks in 4 seconds, one second to push the
// weight down, 8 fast clicks in 4 seconds, and one second to push the weight up again.
import { armOutline, escapeOutline, HANGS, ticksOf, WHEEL } from './pendulum-clock-motion.ts'

const { PI, cos, min, max } = Math

export const SECONDS = 10
export const [SLOW, FAST] = [4, 8]
/** How far the arm goes to each side. */
export const SWING = (13 * PI) / 180
/** The weight on the arm: how far above the axle it is for the slow and for the fast beat. */
export const [HIGH, LOW] = [0.113, 0.055]
/** Teeth of the wheel at the axle, of the small wheel behind it, and of the wheel at the spring. */
export const TEETH = { escape: 14, pinion: 7, spring: 49 } as const

const smooth = (value: number, from: number, to: number) => {
  const t = min(max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** How often the arm has gone from one side to the other. It is held at the side while the weight is pushed. */
export const swingsAt = (phase: number) => {
  const time = phase * SECONDS
  return min(time, SLOW) + min(max(time - 5, 0), 4) * (FAST / 4)
}
export const armAt = (phase: number) => SWING * cos(PI * swingsAt(phase))
export const clicksAt = (phase: number) => ticksOf(swingsAt(phase))
export const weightAt = (phase: number) =>
  HIGH - (HIGH - LOW) * (smooth(phase, 0.41, 0.49) - smooth(phase, 0.91, 0.98))

/** The wheel goes on by half a tooth with each click. */
export const escapeAt = (phase: number) => (-PI * clicksAt(phase)) / TEETH.escape
export const springAt = (phase: number) => (-escapeAt(phase) * TEETH.pinion) / TEETH.spring

/** A dot lights up with each click, and stays until the end of the cycle. */
export const dotAt = (i: number, phase: number) =>
  smooth(clicksAt(phase), i + 0.2, i + 1) * (1 - smooth(phase, 0.985, 0.998))
/** Dots that stand twice as close come twice as often. One second is 25 mm. */
export const dotPlace = (i: number) => (i < SLOW ? i * 0.025 : (i - SLOW) * 0.0125) - 0.0415

/** The wheel at the axle and the two arms that stop it have the shapes of those in the pendulum clock. */
const SIZE = 0.018 / WHEEL
export const ABOVE = HANGS * SIZE
const sized = (points: (readonly [number, number])[]) =>
  points.map(([x, y]) => [x * SIZE, y * SIZE] as const)
export const wheelOutline = () => sized(escapeOutline(TEETH.escape, 0.7))
export const stopOutline = (side: 1 | -1) => sized(armOutline(side, 0.0035))
