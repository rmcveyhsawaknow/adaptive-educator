// One round of a small controller: it reads a level, decides, runs a pump, and is restarted by its watchdog. No
// three.js. The parts, steps and texts are in content/models/controller-board.json.

export const FRAMES = 240
/** From when to when each block of the chip is at work. */
export const LIT = {
  converter: [0.17, 0.3],
  processor: [0.31, 0.44],
  memories: [0.31, 0.44],
  timer: [0.45, 0.84],
  watchdog: [0.88, 0.96],
} as const
export type Block = keyof typeof LIT
/** The current runs through the motor in this time. */
export const DRIVE = [0.54, 0.84] as const
const onFrame = (phase: number) => Math.round((phase - Math.floor(phase)) * FRAMES) / FRAMES
export const isWithin = ([from, to]: readonly [number, number], phase: number) =>
  onFrame(phase) >= from && onFrame(phase) < to
export const isLit = (block: Block, phase: number) => isWithin(LIT[block], phase)

/** The height of the water, as a share of the tube. It sinks until the motor runs, and then rises again. */
export const [FULL, LOW] = [0.8, 0.35]
export function levelAt(phase: number) {
  const t = phase - Math.floor(phase)
  if (t < DRIVE[0]) return FULL - (FULL - LOW) * (t / DRIVE[0])
  if (t < DRIVE[1]) return LOW + (FULL - LOW) * ((t - DRIVE[0]) / (DRIVE[1] - DRIVE[0]))
  return FULL
}
/** Turns of the motor. It speeds up, runs, and rolls to a stop once the current is gone. */
export const TURNS = 5
export function turnsAt(phase: number) {
  const [from, to] = [DRIVE[0], DRIVE[1] + 0.05]
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return TURNS * t * t * (3 - 2 * t)
}

export const STREAMS = [
  { id: 'sense', from: 0.02, to: 0.17, rounds: 2 },
  { id: 'pulse', from: 0.46, to: 0.84, rounds: 6 },
] as const
export const DOTS = 3
/** Where dot i is: on which way, how far along, and whether it can be seen. */
export function dotAt(i: number, phase: number) {
  const stream = phase > 0.3 && phase < 0.95 ? STREAMS[1] : STREAMS[0]
  const time = (phase - stream.from) / (stream.to - stream.from)
  const along = (((time * stream.rounds + i / DOTS) % 1) + 1) % 1
  return { id: stream.id, along, seen: time > 0 && time < 1 && along > 0.06 && along < 0.94 }
}
