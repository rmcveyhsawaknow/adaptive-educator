// How a Roman oil lamp is filled, lit and burns. No three.js. The parts, steps and texts are in content/models/oil-lamp.json.
// One cycle: the lamp is empty, oil is poured in, the wick soaks it up, a flame burns, and the oil gets less.

const { max, min, sin, PI } = Math
const ramp = (phase: number, from: number, to: number) => max(0, min(1, (phase - from) / (to - from)))
const smooth = (t: number) => t * t * (3 - 2 * t)

/** When the oil is poured in, when the wick starts to soak, when the flame starts, and when it is out again. */
export const POUR = [0.08, 0.26] as const
export const SOAK = 0.3
export const LIGHT = 0.46
export const OUT = 0.96
/** How much oil is left when the flame goes out here. */
export const LEFT = 0.3

/** How full the lamp is, from 0 to 1. */
export function oilAt(phase: number): number {
  if (phase < POUR[1]) return ramp(phase, POUR[0] + 0.01, POUR[1])
  if (phase < OUT) return 1 - (1 - LEFT) * ramp(phase, LIGHT, OUT)
  return LEFT * (1 - ramp(phase, OUT, 1))
}

export const isPouring = (phase: number) => phase > POUR[0] && phase < POUR[1]

/** How big the flame is, from 0 to 1. It flickers a little. */
export function flameAt(phase: number): number {
  if (phase <= LIGHT || phase >= OUT) return 0
  const grown = smooth(ramp(phase, LIGHT, LIGHT + 0.05)) * smooth(1 - ramp(phase, OUT - 0.04, OUT))
  return grown * (0.94 + 0.06 * sin(2 * PI * 23 * phase))
}

/** Drops that show how the oil climbs up the wick. */
export const DROPS = 6
/** How far a drop has come, from 0 in the oil to 1 at the flame. Undefined while it is not on its way. */
export function dropAt(phase: number, drop: number): number | undefined {
  if (phase <= SOAK || phase >= OUT) return undefined
  const way = (phase - SOAK) * 5 - drop / DROPS
  return way < 0 ? undefined : way % 1
}
