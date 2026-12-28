// How a flashlight is switched on and off. Lengths in meters. No three.js. The parts, steps and texts are in
// content/models/flashlight.json. The flashlight lies along x and shines toward +x.

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The gap in the metal strip, and the metal piece under the switch while it is off. */
export const GAP = [-0.002, 0.006] as const
export const PIECE = [-0.0245, -0.0065] as const
export const SLIDE = 0.0165

/** How far the switch has moved forward, from 0 to 1. The cycle starts and ends with the light off. */
export const switchAt = (phase: number) => smooth(phase, 0.16, 0.24) - smooth(phase, 0.9, 0.96)
/** Whether the metal piece touches both sides of the gap. */
export const closedAt = (phase: number) => {
  const move = switchAt(phase) * SLIDE
  return PIECE[0] + move < GAP[0] - 0.001 && PIECE[1] + move > GAP[1] + 0.001
}
/** The moments when the loop closes and opens. */
export const [CLOSES, OPENS] = [0.23, 0.905]
/** How bright the bulb is, from 0 to 1. */
export const lightAt = (phase: number) =>
  smooth(phase, CLOSES, CLOSES + 0.03) - smooth(phase, OPENS, OPENS + 0.03)

/** How many dots show the current, and how many places each one moves on in a cycle. */
export const DOTS = 20
const PLACES = 3
/** Where a dot is on the loop, from 0 to 1. All of them move at the same time, and only while the loop is closed.
 * With the switch off, none of them stands in the gap. */
export const dotAt = (i: number, phase: number) => {
  const share = Math.min(Math.max((phase - CLOSES) / (OPENS - CLOSES), 0), 1)
  return ((i + 0.3 + PLACES * share) / DOTS) % 1
}
