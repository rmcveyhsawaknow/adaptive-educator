// How a bushing and a shaft go into a housing, and how oil lifts the turning shaft. Lengths are in millimeters of the
// drawn model, in which the gap is far too wide. No three.js here, so that the tests can read it. The shaft lies
// along x, and up is y.

/** From 0 to 1 between two moments. */
const between = (x: number, from: number, to: number) => Math.min(Math.max((x - from) / (to - from), 0), 1)
const soft = (t: number) => t * t * (3 - 2 * t)

export const SIZE = {
  /** Half the length of the housing and the bushing. */
  half: 20,
  /** Radius of the hole in the housing, and of the bushing outside and inside. */
  hole: 15.05,
  bushing: 14.95,
  bore: 13.4,
  /** Radius of the shaft in the bearing. */
  shaft: 12,
  /** How far the center of the shaft lies below the center of the hole: at rest and while it turns. */
  rest: 1.32,
  runs: 0.7,
} as const

/** Moments of the cycle. Those that change something at once are on a frame. */
const PRESS = { start: 0.06, end: 0.27 } as const
const TOOL_GONE = 0.35
const SLIDE = { start: 0.36, end: 0.49 } as const
const OIL = { start: 0.52, end: 0.61 } as const
const TURN = { start: 0.64, end: 0.95 } as const
/** Then the parts lie there for a new one. */
const AGAIN = 0.98
export const FRAMES = 200
export const JUMPS = [TOOL_GONE, OIL.start, AGAIN] as const

/** How far the parts wait outside. */
export const WAIT = { bushing: 46, shaft: 50 } as const
export const TURNS = 4

export interface Assembly {
  /** How far the bushing still is from its place, to the left. */
  bushing: number
  tool: { there: boolean; out: number }
  /** How far the shaft still is from its place, to the right. */
  shaft: { there: boolean; out: number; low: number; turns: number }
  /** From 0 to 1. */
  oil: number
}

export function assembly(phase: number): Assembly {
  const cycle = phase - Math.floor(phase)
  const now = cycle >= AGAIN ? 0 : cycle
  const bushing = WAIT.bushing * (1 - soft(between(now, PRESS.start, PRESS.end)))
  const lift = soft(between(now, TURN.start, TURN.start + 0.06))
  return {
    bushing,
    tool: { there: now < TOOL_GONE, out: bushing + 40 * soft(between(now, PRESS.end + 0.01, TOOL_GONE)) },
    shaft: {
      there: now >= TOOL_GONE,
      out: WAIT.shaft * (1 - soft(between(now, SLIDE.start, SLIDE.end))),
      low: SIZE.rest + (SIZE.runs - SIZE.rest) * lift,
      turns: TURNS * soft(between(now, TURN.start, TURN.end)),
    },
    oil: now < OIL.start ? 0 : Math.max(between(now, OIL.start, OIL.end), 0.02),
  }
}
