// The layers of a window that come off and go on again, in the order of the work. No three.js. The parts, steps and
// texts are in content/models/footing-to-window.json. Lengths in inches of the real house. The outside is toward x.
const { max, min } = Math

export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** How far a layer is out from the wall, in inches, and how large it is, from 0 to 1. */
export interface Shown {
  out: number
  size: number
}
/** A layer goes away at the start, and comes back later. */
const layer = (off: number, on: number, far: number) => {
  return (phase: number): Shown =>
    phase < (off + on) / 2
      ? { out: far * ease(off, off + 0.05, phase), size: 1 - ease(off + 0.035, off + 0.06, phase) }
      : { out: far * (1 - ease(on, on + 0.05, phase)), size: ease(on - 0.02, on + 0.01, phase) }
}
export const sidingAt = layer(0.27, 0.94, 40)
export const flapAt = layer(0.29, 0.81, 30)
export const topAt = layer(0.31, 0.77, 30)
export const sidesAt = layer(0.33, 0.68, 30)
export const windowAt = layer(0.35, 0.57, 34)
export const sillAt = layer(0.38, 0.47, 24)
/** Rain runs down over the finished layers, before the siding comes back. */
export const rainAt = (phase: number) => ({
  size: ease(0.855, 0.865, phase) * (1 - ease(0.925, 0.935, phase)),
  down: 14 * max(0, min(1, (phase - 0.86) / 0.07)),
})
