// A vise at the front of a workbench takes hold of a board. Lengths in meters. No three.js. The parts, steps and texts are
// in content/models/bench-vise.json. The screw lies along x, the bench is at the left and the handle at the right. The cut
// runs through the middle of the screw, at z = 0.
const { PI, max, min } = Math

export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** How far the jaw goes in one turn of the screw. */
export const PITCH = 0.009
export const TURNS = 5
export const BOARD = { thick: 0.03, low: -0.1024, high: 0.11, wide: 0.17 }
/** The face of the wooden lining at the bench. */
export const FACE = 0.016
/** Half the length of the handle, from the screw to the hand. */
export const REACH = 0.115

/** 0 when the vise is open, 1 when it holds the board. */
export const closedAt = (phase: number) => ease(0.25, 0.55, phase) - ease(0.76, 0.9, phase)
/** The space between the two jaws. */
export const gapAt = (phase: number) => BOARD.thick + (1 - closedAt(phase)) * TURNS * PITCH
/** Seen from the handle, the screw turns like the hand of a clock to close. */
export const turnAt = (phase: number) => 2 * PI * TURNS * closedAt(phase)
/** How far the board is above its place. */
export const boardAt = (phase: number) => 0.24 * (1 - ease(0.07, 0.19, phase) + ease(0.91, 0.99, phase))
/** The path of the hand is there while it turns, and the arrows while the jaws press. */
export const pathAt = (phase: number) => ease(0.25, 0.28, phase) * (1 - ease(0.53, 0.56, phase))
export const pushAt = (phase: number) => ease(0.55, 0.59, phase) * (1 - ease(0.72, 0.76, phase))
