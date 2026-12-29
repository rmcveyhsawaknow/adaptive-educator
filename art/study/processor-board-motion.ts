// One order on its way through a small processor. No three.js. Lengths in meters. The parts, steps and texts are in
// content/models/processor-board.json. The board stands upright, with its chips facing the viewer.

/** The order: add register 0 and register 1, and put the result into register 2. */
export const ADDRESS = 2
export const FIRST = 5
export const SECOND = 3
export const SUM = FIRST + SECOND
/** Add is 01. Then come the numbers of the registers: into 2, from 0 and from 1. */
export const ORDER = (0b01 << 6) | (2 << 4) | (0 << 2) | 1

/** Ticks of the clock for one order: point, fetch, decode, add, store and count. */
export const TICKS = 6

/** From when to when each row of lamps shows its number. */
export const LIT = {
  order: [0.29, 0.97],
  control: [0.42, 0.82],
  sum: [0.58, 0.82],
  result: [0.74, 0.97],
  next: [0.87, 0.97],
} as const
export const FRAMES = 240
/** Lamps go on and off at once, on a frame. */
export const isLit = (row: keyof typeof LIT, phase: number) => {
  const now = Math.round((phase - Math.floor(phase)) * FRAMES) / FRAMES
  return now >= LIT[row][0] && now < LIT[row][1]
}
export const clockLit = (phase: number) => {
  const now = Math.round((phase - Math.floor(phase)) * FRAMES) / FRAMES
  return (now * TICKS) % 1 < 0.5
}

export const STREAMS = [
  { id: 'point', from: 0.02, to: 0.15 },
  { id: 'fetch', from: 0.18, to: 0.32 },
  { id: 'decode', from: 0.34, to: 0.42 },
  { id: 'add', from: 0.48, to: 0.68 },
  { id: 'store', from: 0.69, to: 0.81 },
] as const
export const DOTS = 6
/** Where dot i is: on which way, how far along, and whether it can be seen. Half of the dots of "add" start at each register. */
export function dotAt(i: number, phase: number) {
  // A dot waits, unseen, at the start of the next way
  const stream = STREAMS.findLast(({ from }) => phase > from - 0.012) ?? STREAMS[0]
  const twice = stream.id === 'add'
  const place = twice ? Math.floor(i / 2) / (DOTS / 2) : i / DOTS
  const way = ((phase - stream.from) / (stream.to - stream.from)) * 2 - place
  const along = Math.min(Math.max(way, 0), 1)
  return {
    id: twice ? (i % 2 ? 'second' : 'first') : stream.id,
    along,
    seen: along > 0 && along < 1,
  }
}
