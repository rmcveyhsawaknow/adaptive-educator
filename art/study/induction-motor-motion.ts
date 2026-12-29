// How an induction motor with four poles turns. No three.js. Lengths in millimeters, angles in radians. The shaft lies
// along x. Field and rotor turn around +x, so the side in front moves down. The texts are in
// content/models/induction-motor.json.

const { PI } = Math
export const FRAMES = 240
/** Turns in one cycle. The rotor falls two turns behind, which is far more than in a real motor. */
export const TURNS = { field: 8, rotor: 6 }
/** Where the bar with the white mark starts, as an angle from the front, counted with the turning */
export const MARK = PI / 4
export const POLES = 4
export const SLOTS = 12
export const BARS = 16
export const RADIUS = { rotor: 31, bore: 34, stator: 55, frame: 60 }

export const fieldAt = (phase: number) => TURNS.field * 2 * PI * phase
export const rotorAt = (phase: number) => TURNS.rotor * 2 * PI * phase
/** How far the rotor has fallen behind the field, as a part of the turns of the field */
export const SLIP = (TURNS.field - TURNS.rotor) / TURNS.field

/** When each kind of arrow is shown */
export const SHOWN = {
  currents: [0.2, 0.6],
  push: [0.42, 0.6],
  field: [0, 0.81],
  air: [0.82, 0.985],
} as const
export const isShown = (what: keyof typeof SHOWN, phase: number) =>
  phase >= SHOWN[what][0] && phase < SHOWN[what][1]

/** Which way the field points at a pole: into the rotor (-1) or out of it (1) */
export const fieldOf = (pole: number) => (pole % 2 ? 1 : -1)
type V = [number, number, number]
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
/**
 * The direction of the current in the bars under a pole, along x, and of the push on them, counted with the turning.
 * The bars turn more slowly than the field. So, seen from the field, they move backward.
 */
export function underPole(pole: number) {
  const out: V = [0, 0, 1]
  const field: V = [0, 0, fieldOf(pole)]
  const ahead = cross([1, 0, 0], out)
  const backward = ahead.map((v) => -v) as V
  const current = cross(backward, field)
  const push = cross(current, field)
  return { current: current[0], push: push[0] * ahead[0] + push[1] * ahead[1] + push[2] * ahead[2] }
}
