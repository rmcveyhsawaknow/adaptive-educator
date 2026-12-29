// The balance with which Coulomb weighed the push between two charged balls in 1785. No three.js. Angles in degrees. The
// parts, steps and texts are in content/models/coulomb-balance.json.

/** Lengths in the model, in meters. The needle is as long from the wire to the ball as `reach`. */
export const REACH = 0.038
export const BALL = 0.0024
/** The angle between the balls when they touch. */
export const TOUCH = (2 * Math.asin(BALL / REACH) * 180) / Math.PI

/** Coulomb's three tests: how far the knob was turned, and the angle between the balls. */
export const TESTS = [
  { knob: 0, apart: 36 },
  { knob: 126, apart: 18 },
  { knob: 567, apart: 8.5 },
] as const

const { min, max } = Math
const smooth = (t: number) => {
  const u = min(max(t, 0), 1)
  return u * u * (3 - 2 * u)
}
/** The value at a moment, on a way that rests at each stop. */
function rest(way: readonly (readonly [from: number, to: number, value: number])[], phase: number) {
  let last = way[0]![2]
  for (const [from, to, value] of way) {
    if (phase <= from) return last
    if (phase < to) return last + (value - last) * smooth((phase - from) / (to - from))
    last = value
  }
  return last
}

export const chargedAt = (phase: number) => phase >= 0.08 && phase < 0.95
export const knobAt = (phase: number) =>
  rest(
    [
      [0, 0, 0],
      [0.28, 0.38, TESTS[1].knob],
      [0.52, 0.66, TESTS[2].knob],
      [0.78, 0.88, 0],
    ],
    phase,
  )
export const apartAt = (phase: number) =>
  rest(
    [
      [0, 0, TOUCH],
      [0.08, 0.15, TESTS[0].apart],
      [0.28, 0.38, TESTS[1].apart],
      [0.52, 0.66, TESTS[2].apart],
      [0.78, 0.88, TESTS[0].apart],
      [0.95, 0.99, TOUCH],
    ],
    phase,
  )
/** The whole twist of the wire: the knob turned one way, and the needle was pushed the other way. */
export const twistAt = (phase: number) => (chargedAt(phase) ? knobAt(phase) + apartAt(phase) : 0)
/** How long the arrow for the push is, in meters. It grows with the twist, because the wire holds against the push. */
export const pushAt = (phase: number) => (twistAt(phase) / 576) * 0.038
