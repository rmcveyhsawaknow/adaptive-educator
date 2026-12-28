// How a starter motor turns an engine. Lengths in meters. No three.js. The parts, steps and texts are in
// content/models/starter-motor.json. The shaft lies along x, with the gear on the left and the solenoid on top.

const { PI } = Math

/** Teeth of the pinion and of the ring gear on the engine. */
export const TEETH = { pinion: 10, ring: 60 }
/** Radius where the teeth meet. */
export const REACH = { pinion: 0.013, ring: 0.078 }
/** How far the plunger moves to the right, and how far the pinion moves to the left. */
export const TRAVEL = { plunger: 0.012, pinion: 0.016 }

/** Moments of the cycle. */
export const WHEN = { keyOn: 0.1, closed: 0.2, turning: 0.22, fires: 0.6, keyOff: 0.8, back: 0.88 }

/** 0 before `from`, 1 after `to`, and an even slide between them. */
const slide = (phase: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (phase - from) / (to - from)))

/** How far the plunger is pulled in, from 0 to 1. The lever pushes the pinion out just as far. */
export const pulledAt = (phase: number) =>
  slide(phase, WHEN.keyOn, WHEN.closed) - slide(phase, WHEN.keyOff, WHEN.back)
/** Whether the disk joins the two terminals. */
export const isClosed = (phase: number) => pulledAt(phase) > 0.999

/** Turns in one cycle at speed 1. */
const FAST = 20 / 3
/** The turns so far, for a speed that runs evenly from one of the points to the next. */
const turns = (points: readonly (readonly [number, number])[]) => (phase: number) => {
  let sum = 0
  for (let i = 1; i < points.length; i++) {
    const [[from, first], [to, last]] = [points[i - 1]!, points[i]!]
    if (phase <= from) break
    const until = Math.min(phase, to)
    const speed = first + ((last - first) * (until - from)) / (to - from)
    sum += ((first + speed) / 2) * (until - from)
  }
  return sum * FAST
}

const start = [
  [WHEN.turning, 0],
  [0.26, 1],
] as const
/** Turns of the armature. After the key is off, it runs out. */
export const motorAt = turns([...start, [WHEN.keyOff, 1], [WHEN.back, 0]])
/** Turns of the pinion. Once the engine fires, the ring gear drives it faster than the motor. */
export const pinionAt = turns([...start, [WHEN.fires, 1], [0.64, 2], [WHEN.keyOff, 2], [WHEN.back, 1], [0.96, 0]]) // prettier-ignore
/** Turns of the ring gear, the other way around. It slows down at the end, so that the cycle can start again. */
const engine = turns([...start, [WHEN.fires, 1], [0.64, 2], [WHEN.keyOff, 2], [0.96, 0]])
export const ringAt = (phase: number) => (-engine(phase) * TEETH.pinion) / TEETH.ring

/** The angle of something that has made so many turns. */
export const angle = (count: number) => 2 * PI * count
