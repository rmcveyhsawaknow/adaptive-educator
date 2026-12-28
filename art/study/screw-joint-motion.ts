// How two boards are drilled and screwed together. All lengths are in millimeters of the real joint. No three.js here,
// so that the tests can read it. Up is +, and 0 is the top of the lower board.

/** From 0 to 1 between two moments. */
const between = (x: number, from: number, to: number) => Math.min(Math.max((x - from) / (to - from), 0), 1)
const soft = (t: number) => t * t * (3 - 2 * t)

/** A number 8 wood screw, 1 1/2 inches long, in a board of 3/4 inch on one of 1 1/2 inches. */
export const SIZE = {
  upper: 19,
  lower: 38,
  /** How far apart the boards stand before the screw pulls them together. */
  gap: 2,
  /** Radius of each hole. */
  pilot: 1.1,
  clearance: 2.3,
  sink: 4.4,
  sinkDeep: 2.4,
  /** How far the pilot hole goes into the lower board. */
  pilotDeep: 20,
  screw: 38,
  /** Radius of the screw: its core, the edge of its thread, its smooth part and its head. */
  core: 1.5,
  thread: 2.1,
  shank: 2.08,
  head: 4.2,
  /** Length of its smooth part under the head. */
  smooth: 13,
  /** How far it goes in with each full turn. */
  pitch: 3.2,
} as const

/** Moments of the cycle, all on a frame. Each tool comes, works and goes. */
const PILOT = { come: 0, down: 0.03, deep: 0.15, up: 0.185, gone: 0.215 } as const
const CLEAR = { come: 0.215, down: 0.235, deep: 0.315, up: 0.35, gone: 0.38 } as const
const SINK = { come: 0.38, down: 0.4, deep: 0.45, up: 0.485, gone: 0.515 } as const
const SCREW = { come: 0.515, down: 0.535, deep: 0.8, up: 0.82, gone: 0.86 } as const
/** Then two new boards lie there. */
const AGAIN = 0.98
export const FRAMES = 200
export const JUMPS = [CLEAR.come, SINK.come, SCREW.come, AGAIN] as const

const TOP = SIZE.upper + SIZE.gap
/** How far a tool waits above the wood. */
const WAIT = 3

const inCycle = (phase: number) => {
  const now = phase - Math.floor(phase)
  return now >= AGAIN ? 0 : now
}

type Times = { come: number; down: number; deep: number; up: number; gone: number }
/** Where the tip of a tool is, and if it is there at all. */
function tool(now: number, { come, down, deep, up, gone }: Times, lowest: number) {
  const high = TOP + WAIT
  const there = now >= come && now < gone
  const way = between(now, down, deep) - soft(between(now, up, gone))
  return {
    there,
    tip: high + (lowest - high) * way,
    turned: between(now, down, deep) + between(now, up, gone),
  }
}
/** How far a tool has got so far. The hole stays when it goes up again. */
const reached = (now: number, { down, deep }: Times, lowest: number) =>
  TOP + WAIT + (lowest - TOP - WAIT) * between(now, down, deep)

export interface Joint {
  pilotBit: { there: boolean; tip: number; turned: number }
  clearanceBit: { there: boolean; tip: number; turned: number }
  sinkBit: { there: boolean; tip: number; turned: number }
  /** Depth of the pilot hole in each board. */
  pilotUpper: number
  pilotLower: number
  /** Depth of the wide hole in the upper board. */
  clearance: number
  /** From 0 to 1. */
  sink: number
  screw: { there: boolean; tip: number; turns: number }
  driver: { there: boolean; tip: number }
  gap: number
}

export function joint(phase: number): Joint {
  const now = inCycle(phase)
  const { upper, gap, pilotDeep, sinkDeep, screw, pitch } = SIZE
  const pilotTip = reached(now, PILOT, -pilotDeep)
  // The wide bit stops when it is through the upper board
  const clearTip = reached(now, CLEAR, gap - 0.4)
  const sinkTip = reached(now, SINK, TOP - sinkDeep)
  // The screw goes in at the same speed all the way. At the end its head sits in the upper board and takes it along
  const far = TOP + 1 + screw - upper
  const way = far * between(now, SCREW.down, SCREW.deep)
  const tip = TOP + 1 - way
  const closed = Math.max(0, TOP - (tip + screw))
  const there = now >= SCREW.come
  const leave = soft(between(now, SCREW.up, SCREW.gone))
  return {
    pilotBit: tool(now, PILOT, -pilotDeep),
    clearanceBit: tool(now, CLEAR, gap - 0.4),
    sinkBit: tool(now, SINK, TOP - sinkDeep),
    pilotUpper: Math.min(Math.max(TOP - pilotTip, 0), upper),
    pilotLower: Math.min(Math.max(-pilotTip, 0), pilotDeep),
    clearance: Math.min(Math.max(TOP - clearTip, 0), upper),
    sink: between(TOP - sinkTip, 0, sinkDeep),
    screw: { there, tip, turns: way / pitch },
    driver: { there: there && now < SCREW.gone, tip: tip + screw + 14 * leave },
    // A hair stays open, so that the two faces do not flicker
    gap: Math.max(gap - closed, 0.1),
  }
}
