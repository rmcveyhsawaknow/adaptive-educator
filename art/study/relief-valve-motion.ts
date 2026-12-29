// What the water in a tank water heater does: it is heated, used, gets too hot and leaves through the relief valve.
// No three.js. The parts, steps and texts are in content/models/relief-valve.json. All lengths are in inches.
import { between } from './parts.ts'
import { lengthOf, pointAt, rounded, type Spot } from './breaker-panel-motion.ts'

export { lengthOf, pointAt, rounded, type Spot }

/** The inside of the steel tank. */
export const TANK = { r: 8.6, low: 5, high: 50 } as const
export const COLD = -4
export const HOT = 4
/** The foot of the tube that brings the cold water down. */
export const FOOT = 9
/** The two heating elements. */
export const ELEMENTS = [13, 34] as const
/** The valve lies on its side at the tank: opening, seat, disc, spring. Its pipe goes down at `out`. */
export const VALVE = { y: 44, inlet: 10.6, seat: 14.6, out: 18, end: 25, half: 3.4, lift: 1.3 } as const
/** The end of the pipe, above the floor. */
export const PIPE_END = 5

export const FRAMES = 200
/** All moments lie on a frame. */
export const WHEN = {
  heat: [0.02, 0.22],
  use: [0.24, 0.42],
  stuck: [0.44, 0.64],
  open: [0.64, 0.78],
  capped: [0.82, 0.96],
} as const
export type Time = keyof typeof WHEN
const during = (time: Time, phase: number) => phase >= WHEN[time][0] && phase < WHEN[time][1]

/** How high the cold water reaches. All above it is hot. */
const [LEAST, MOST] = [6, 31]
export const coldTo = (phase: number) => {
  if (phase < WHEN.heat[1]) return MOST + (LEAST - MOST) * between(phase, 0.02, 0.21)
  if (phase < WHEN.stuck[0]) return LEAST + (MOST - LEAST) * between(phase, 0.24, 0.41)
  if (phase < 0.97) return MOST + (LEAST - MOST) * between(phase, 0.44, 0.53)
  return MOST
}
export const isHeating = (phase: number) =>
  during('heat', phase) || during('stuck', phase) || during('open', phase) || during('capped', phase)
/** The water is far too hot, and presses hard on the tank. */
export const isPressing = (phase: number) =>
  (phase >= 0.54 && phase < WHEN.open[0]) || during('capped', phase)
export const isCapped = (phase: number) => phase >= 0.8 && phase < 0.97
/** How far the disc is off its seat, from 0 to 1. A cap on the pipe does not keep the valve from opening. */
export const lift = (phase: number) =>
  (['open', 'capped'] as const).reduce((sum, time) => {
    const [from, to] = WHEN[time]
    return sum + between(phase, from, from + 0.015) - between(phase, to - 0.015, to)
  }, 0)

export const WAYS = {
  cold: [[COLD, 60, 0], [COLD, FOOT - 1.5, 0], [-1, FOOT - 2, 0], [6, FOOT - 1, 0]], // prettier-ignore
  hot: [[7, 40, 0], [HOT, 45, 0], [HOT, 60, 0]], // prettier-ignore
  relief: [[5, 46, 0], [8, VALVE.y, 0], [VALVE.out, VALVE.y, 0], [VALVE.out, 0.4, 0]], // prettier-ignore
} satisfies Record<string, Spot[]>
export type Way = keyof typeof WAYS
export const flows = (way: Way, phase: number) => during(way === 'relief' ? 'open' : 'use', phase)
export const JUMPS = [...new Set([...Object.values(WHEN).flat(), 0.54, 0.8, 0.97])]
