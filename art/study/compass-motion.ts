// How a compass needle follows a magnet. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/compass.json. North is toward +x, and the magnet comes from -x.

const { PI, exp, sin } = Math

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Where the middle of the magnet is while it is far away and while it is near. */
export const [FAR, NEAR] = [-0.094, -0.062]

/** The arrows for the two forces on the needle are there only at the start. */
export const arrowsAt = (phase: number) => smooth(phase, 0.01, 0.03) - smooth(phase, 0.07, 0.09)

/** How near the magnet is, from 0 to 1. It comes twice. */
export const nearAt = (phase: number) =>
  smooth(phase, 0.17, 0.27) -
  smooth(phase, 0.45, 0.52) +
  smooth(phase, 0.76, 0.83) -
  smooth(phase, 0.91, 0.95)
export const magnetAt = (phase: number) => FAR + (NEAR - FAR) * nearAt(phase)
/** How far the magnet is turned. At 0 its south end faces the compass, and at PI its north end does. */
export const turnAt = (phase: number) => PI * (smooth(phase, 0.67, 0.75) + smooth(phase, 0.95, 1))

/** A swing that dies down after the moment `from`. */
const wobble = (phase: number, from: number, size: number) =>
  phase < from ? 0 : size * exp(-(phase - from) * 55) * sin((phase - from) * 2 * PI * 30)

/** The angle of the needle. At 0 its north end points north, and at PI it points at the magnet. */
export const needleAt = (phase: number) =>
  PI * (smooth(phase, 0.25, 0.33) - smooth(phase, 0.48, 0.56)) +
  wobble(phase, 0.33, 0.5) -
  wobble(phase, 0.56, 0.5)
