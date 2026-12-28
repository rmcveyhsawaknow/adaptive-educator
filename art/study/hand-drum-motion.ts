// How a hand drum shakes after one tap. No three.js. The parts, steps and texts are in content/models/hand-drum.json.
// One cycle: the drum is still, a hand taps it, the skin shakes less and less, and it is still again.

const { PI, exp, sin } = Math

/** When the hand taps, and when all is quiet again. */
export const TAP = 0.1
export const QUIET = 0.9
/** How often the skin goes down and up after one tap. A real skin does this many times in a second. */
export const SHAKES = 9

/** How far the middle of the skin is pushed in: 1 is the farthest, below 0 it bulges out. */
export function pushAt(phase: number): number {
  if (phase <= TAP || phase >= QUIET) return 0
  const u = (phase - TAP) / (QUIET - TAP)
  return exp(-2.2 * u) * (1 - u) * sin(2 * PI * SHAKES * u) * 1.05
}

/** How many waves of moving air are shown on each side of the skin. */
export const WAVES = 3
/** How far a wave has come, from 0 at the skin to 1 at the end of its way. Undefined while there is none. */
export function waveAt(phase: number, wave: number): number | undefined {
  const start = TAP + 0.03 + wave * 0.1
  const way = (phase - start) / 0.5
  return way > 0 && way < 1 ? way : undefined
}
