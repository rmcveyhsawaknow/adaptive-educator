// The way of one letter through a laptop. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/laptop.json. The laptop is opened flat: its keyboard half is below y = 0, its screen above.

const { PI } = Math

const smooth = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The power goes off and comes back. */
export const [OFF, ON] = [0.72, 0.9]
export const powerAt = (phase: number) => 1 - smooth(phase, OFF, OFF + 0.01) + smooth(phase, ON, ON + 0.02)

/** How far the key is pressed down, from 0 to 1. */
export const keyAt = (phase: number) => smooth(phase, 0.03, 0.06) - smooth(phase, 0.16, 0.19)

/** Whether each part holds the letter, from 0 to 1. */
export const memoryAt = (phase: number) => smooth(phase, 0.3, 0.32) - smooth(phase, OFF, OFF + 0.01)
export const screenAt = (phase: number) => smooth(phase, 0.45, 0.47) - smooth(phase, OFF, OFF + 0.01)
export const storageAt = (phase: number) => smooth(phase, 0.63, 0.65) - smooth(phase, 0.95, 0.98)
/** The processor glows a little while it works on the letter. */
export const workAt = (phase: number) =>
  smooth(phase, 0.18, 0.2) -
  smooth(phase, 0.4, 0.42) +
  smooth(phase, 0.57, 0.59) -
  smooth(phase, 0.66, 0.68)

/** The streams of dots, one after the other, each from one part to the next. */
export const STREAMS = [
  { id: 'in', from: 0.06, to: 0.2 },
  { id: 'keep', from: 0.24, to: 0.36 },
  { id: 'out', from: 0.38, to: 0.54 },
  { id: 'save', from: 0.56, to: 0.7 },
] as const
export const DOTS = 5
/** Which stream runs, how far dot i is along it, from 0 to 1, and whether it can be seen. */
export const dotAt = (i: number, phase: number) => {
  // A dot waits at the end of its way, unseen, until the next stream is about to start
  const stream = STREAMS.findLast(({ from }) => phase > from - 0.012) ?? STREAMS[0]
  const way = ((phase - stream.from) / (stream.to - stream.from)) * 2 - i / DOTS
  const along = Math.min(Math.max(way, 0), 1)
  return { id: stream.id, along, seen: along > 0 && along < 1 }
}

/** The turn of the fan. It runs while the power is on, and it turns whole rounds in a cycle. */
const ROUNDS = 12
const turned = (phase: number) => {
  const run = Math.min(phase, OFF)
  const down = Math.min(Math.max(phase - OFF, 0), 0.04)
  const up = Math.max(phase - ON, 0)
  return run + (down - (down * down) / 0.08) + (up * up) / 0.2
}
export const fanAt = (phase: number) => (2 * PI * ROUNDS * turned(phase)) / turned(1)
