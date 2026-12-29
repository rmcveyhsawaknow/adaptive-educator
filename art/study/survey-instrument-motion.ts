// How a surveyor sets up a total station and measures one point. No three.js. Lengths in meters. The parts, steps and
// texts are in content/models/survey-instrument.json. The telescope points along x, and y is up.

const { min, max, tan, PI } = Math
export const FRAMES = 240
/** How far the telescope tips up, in degrees. */
export const RISE = 10
/** Where the prism is, seen from the middle of the telescope. */
export const REACH = 0.4
export const PRISM = [REACH, REACH * tan((RISE * PI) / 180)] as const

/** From 0 to 1 between two moments, slow at both ends. */
const between = (phase: number, from: number, to: number) => {
  const t = min(max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}
/** Goes from 1 to 0, and is back at the end of the cycle. */
const settles = (phase: number, from: number, to: number) =>
  1 - between(phase, from, to) + between(phase, 0.945, 0.995)

/** From the plate of the tripod down to the nail, in meters */
export const DROP = 0.291
/** How far the instrument still leans, in degrees */
export const leanAt = (phase: number) => 3 * settles(phase, 0.14, 0.24)
/** How far beside the nail the red beam lands, in meters */
export const landsAt = (phase: number) => -0.008 * settles(phase, 0.02, 0.1)
/** Where the instrument stands on the plate. While it is made level, it slides so that the beam stays on the nail. */
export const besideAt = (phase: number) => landsAt(phase) - DROP * tan((leanAt(phase) * PI) / 180)
/** How far it is turned away from the prism, in degrees. It first looks at another known point. */
export const turnAt = (phase: number) => 60 * (between(phase, 0.285, 0.345) - between(phase, 0.365, 0.435))
/** How far the telescope points up, in degrees */
export const riseAt = (phase: number) => RISE * (between(phase, 0.47, 0.55) - between(phase, 0.94, 0.99))

export const LIGHT = [0.6, 0.83] as const
export const DOTS = 6
/** Where a dot is on its way to the prism and back: from 0 over 1 at the prism to 2. */
export function dotAt(i: number, phase: number) {
  const way = ((phase - LIGHT[0]) / (LIGHT[1] - LIGHT[0])) * 4 - (i / DOTS) * 2
  const along = min(max(way, 0), 2)
  return { along, seen: along > 0 && along < 2 }
}
export const SHOWN = [0.85, 0.95] as const
const frame = (phase: number) => Math.round((phase - Math.floor(phase)) * FRAMES) / FRAMES
export const isShown = (phase: number) => frame(phase) >= SHOWN[0] && frame(phase) < SHOWN[1]
