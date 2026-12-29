// What happens in the insulated bottle during one cycle, from 0 to 1. No three.js. The parts, steps and texts are in
// content/models/insulated-bottle.json. Each kind of heat arrow has its own time, so the learner sees one way at once.

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** How far the lid is lifted, in meters. At the start and the end of the cycle it is off. */
export const LIFT = 0.058
export const lidAt = (phase: number) => LIFT * (1 - smooth(phase, 0.2, 0.32) + smooth(phase, 0.9, 1))

/** When each kind of arrow grows, is all there, starts to go, and is gone. */
export const TIMES = {
  steam: [-0.02, -0.001, 0.15, 0.19],
  'touch-heat': [0.33, 0.39, 0.47, 0.51],
  rays: [0.51, 0.57, 0.65, 0.69],
  'way-out': [0.69, 0.75, 0.84, 0.89],
} as const
export type Heat = keyof typeof TIMES

/** How large the arrows of one kind are, from 0 to 1. */
export const shownAt = (kind: Heat, phase: number) => {
  const [from, full, end, gone] = TIMES[kind]
  const size = (at: number) => smooth(at, from, full) - smooth(at, end, gone)
  // The steam starts before the cycle does, so it has to be there at its end as well
  return Math.max(size(phase), size(phase - 1))
}
