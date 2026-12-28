// How light gets into an eye. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/human-eye.json. The eye looks toward -x, and its middle is at 0.

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The iris stands here. The hole in it, the pupil, is wide in weak light and small in strong light. */
export const IRIS = -0.0087
export const PUPIL = { wide: 0.0024, small: 0.0011 } as const
/** How far from the middle the two outer rays go through the plane of the iris. */
export const OUTER = 0.00175

/** The way of the light, one part after the other: how much of each is there, from 0 to 1. */
const gone = (phase: number) => 1 - smooth(phase, 0.93, 0.97)
export const lampAt = (phase: number) => smooth(phase, 0.02, 0.05) * gone(phase)
export const toAppleAt = (phase: number) => smooth(phase, 0.05, 0.09) * gone(phase)
export const toIrisAt = (phase: number) => smooth(phase, 0.09, 0.15) * gone(phase)
export const toRetinaAt = (phase: number) => smooth(phase, 0.32, 0.42) * gone(phase)
/** Strong light, from 0 to 1. It makes the pupil small a moment later. */
export const strongAt = (phase: number) => smooth(phase, 0.7, 0.74) * gone(phase)
export const narrowAt = (phase: number) => smooth(phase, 0.74, 0.8) - smooth(phase, 0.96, 1)
export const pupilAt = (phase: number) => PUPIL.wide + (PUPIL.small - PUPIL.wide) * narrowAt(phase)
/** The outer rays reach the retina only while the pupil lets them through. */
export const outerAt = (phase: number) => (pupilAt(phase) > OUTER ? toRetinaAt(phase) : 0)

/** How many dots show the message in the nerve, and where each one is, from 0 to 1, or -1 while there is none. */
export const SIGNALS = 5
export const signalAt = (i: number, phase: number) => {
  const [from, to] = [0.46, 0.93]
  if (phase < from || phase > to) return -1
  const along = (phase - from) * 5 - i / SIGNALS
  return along < 0 ? -1 : along % 1
}
