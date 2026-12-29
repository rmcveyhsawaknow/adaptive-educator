// How the table, the saddle, the knee and the cutter of a milling machine move in one round. No three.js. The parts,
// steps and texts are in content/models/knee-mill.json. Lengths in inches of the real machine.
const { PI, max, min } = Math

const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Half of the length of the work, and half of the width of the cutter. */
export const WORK = 3
export const CUTTER = 0.8
/** How deep the slot is, and how far the knee has to rise until the cutter is that deep. */
export const DEEP = 0.45
export const RISE = 2
/** How far one turn of a screw moves what sits on it. Real screws have finer threads. */
export const PITCH = 1
/** How far the table goes to each side. */
const FAR = 4

/** The table: left and right. */
export const tableAt = (phase: number) =>
  FAR * ease(0.08, 0.2, phase) - 2 * FAR * ease(0.62, 0.88, phase) + FAR * ease(0.91, 0.99, phase)
/** The saddle: to the front and back again. */
export const saddleAt = (phase: number) => 3 * (ease(0.24, 0.32, phase) - ease(0.34, 0.42, phase))
/** The knee: up and down. */
export const kneeAt = (phase: number) => RISE * (ease(0.47, 0.58, phase) - ease(0.88, 0.92, phase))
/** The angle of a screw, after its part has moved so far. */
export const screwAt = (moved: number) => (moved / PITCH) * 2 * PI
/** A point on the thread of a screw along y, after so many turns. Right-handed, like nearly all screws. */
export const threadAt = (r: number, turns: number): [number, number, number] => [
  r * Math.cos(turns * 2 * PI),
  turns * PITCH,
  -r * Math.sin(turns * 2 * PI),
]
/** The cutter turns all the time. */
export const cutterAt = (phase: number) => phase * 24 * 2 * PI
/** What is still there of the strip that becomes the slot, from 1 to 0. */
export const stripAt = (phase: number) => {
  if (phase > 0.985) return 1
  if (phase < 0.62) return 1
  // The cutter stands still, and the table carries the work past it
  const edge = phase > 0.88 ? WORK : max(-WORK, min(WORK, CUTTER - tableAt(phase)))
  return (WORK - edge) / (2 * WORK)
}
