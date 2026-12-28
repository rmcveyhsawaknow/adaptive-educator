// How the arrow of a qubit turns on its sphere, and what a measurement would give. Angles in radians. No three.js.
// The parts, steps and texts are in content/models/qubit-sphere.json.

const { PI, cos, max, min } = Math

/** The arrow at a moment: `tip` is 0 for straight up and π for straight down, `turn` is the way around. */
export interface Direction {
  tip: number
  turn: number
}

const moments: readonly (Direction & { at: number })[] = [
  { at: 0, tip: 0, turn: 0 },
  { at: 0.08, tip: 0, turn: 0 },
  { at: 0.16, tip: PI / 3, turn: 0 },
  { at: 0.24, tip: PI / 3, turn: 0 },
  { at: 0.32, tip: PI / 2, turn: 0 },
  { at: 0.4, tip: PI / 2, turn: 0 },
  { at: 0.52, tip: PI / 2, turn: PI },
  { at: 0.6, tip: PI / 2, turn: PI },
  { at: 0.68, tip: PI, turn: PI },
  { at: 0.76, tip: PI, turn: PI },
  { at: 0.82, tip: PI / 2, turn: PI },
]
/** At this moment the qubit is measured, and the arrow jumps to one of the two ends. */
export const MEASURED = 0.88

export function arrowAt(phase: number): Direction {
  if (phase >= MEASURED) return { tip: 0, turn: 0 }
  const next = moments.findIndex(({ at }) => at > phase)
  if (next < 0) return moments.at(-1)!
  const [a, b] = [moments[next - 1]!, moments[next]!]
  const t = min(max((phase - a.at) / (b.at - a.at), 0), 1)
  const smooth = t * t * (3 - 2 * t)
  return { tip: a.tip + (b.tip - a.tip) * smooth, turn: a.turn + (b.turn - a.turn) * smooth }
}

/** The chance that a measurement gives 0. For 1 it is what is left. */
export const chanceOfZero = ({ tip }: Direction) => cos(tip / 2) ** 2

/** How bright the light of the measurement is, from 0 to 1. */
export const flashAt = (phase: number) => (phase >= MEASURED && phase < 0.98 ? 1 : 0)
