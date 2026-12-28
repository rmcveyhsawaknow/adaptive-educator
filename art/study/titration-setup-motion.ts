// What moves while a base is dropped into an acid. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/titration-setup.json.

const { max, min, PI } = Math

/** The tap opens and closes in these moments of the cycle. */
export const OPENS = 0.08
export const CLOSES = 0.86
/** From here on, the pink color stays. */
export const TURNS = 0.84
export const FULL = 0.27
/** The share of the base that is left in the burette at the end */
export const LEFT = 0.5
/** The liquid in the beaker, before and after */
export const SAMPLE = { from: 0.042, to: 0.0475 }
export const DROPS = 12

const ran = (phase: number) => min(max((phase - OPENS) / (CLOSES - 0.02 - OPENS), 0), 1)
/** How high the base stands in the burette */
export const baseAt = (phase: number) => FULL * (1 - (1 - LEFT) * ran(phase))
export const sampleAt = (phase: number) => SAMPLE.from + (SAMPLE.to - SAMPLE.from) * ran(phase)
export const isPink = (phase: number) => phase >= TURNS
/** The handle of the tap: 0 across the tube, a quarter turn along it */
export const tapAt = (phase: number) =>
  (PI / 2) * min(max((phase - OPENS + 0.03) / 0.03, 0), 1) * min(max((CLOSES + 0.03 - phase) / 0.03, 0), 1)
/** A drop on its way down, from 0 at the tip to 1 at the liquid */
export const dropAt = (phase: number) => {
  const share = ran(phase)
  if (share <= 0 || share >= 1) return undefined
  const way = (share * DROPS) % 1
  return way < 0.6 ? (way / 0.6) ** 2 : undefined
}
/** How large the pink cloud under the tip is. It grows toward the end, and fades between two drops. */
export const cloudAt = (phase: number) => {
  const share = ran(phase)
  if (share < 0.3 || isPink(phase)) return 0
  const way = (share * DROPS) % 1
  return (0.35 + 0.65 * share) * (way >= 0.6 ? 1 : 1 - way / 0.6)
}
/** The magnet and the bar turn together, in whole turns so that the cycle closes. */
export const spinAt = (phase: number) => 2 * PI * 9 * phase
