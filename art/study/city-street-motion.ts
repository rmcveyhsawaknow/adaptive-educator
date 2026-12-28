// Where the rain goes after it falls on a city street. No three.js.
// The parts, steps and texts are in content/models/city-street.json. The river is at +x.

/** From 0 to 1 between two moments, slow at both ends. */
export const between = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** When each kind of water moves, and how often one drop makes its way, as shares of one rainfall. */
export const FLOWS = {
  rain: { from: 0.02, to: 0.6, times: 6 },
  runoff: { from: 0.14, to: 0.62, times: 3 },
  pipe: { from: 0.26, to: 0.7, times: 2 },
  soak: { from: 0.5, to: 0.98, times: 2 },
} as const
export type Flow = keyof typeof FLOWS

/**
 * How far one of `count` drops is on its way, from 0 to 1, and how much of it is there, from 0 to 1. A drop is gone
 * while it goes back to the start.
 */
export function dropAt(flow: Flow, phase: number, index: number, count: number) {
  const { from, to, times } = FLOWS[flow]
  const way = (Math.min(Math.max((phase - from) / (to - from), 0), 1) * times + index / count) % 1
  const awake = between(phase, from - 0.01, from + 0.02) - between(phase, to - 0.02, to + 0.01)
  return { way, seen: awake * Math.min(between(way, 0.02, 0.12), 1 - between(way, 0.86, 0.96)) }
}

/** How wet the street is, from 0 to 1. */
export const wetAt = (phase: number) =>
  between(phase, FLOWS.runoff.from - 0.04, FLOWS.runoff.from + 0.06) -
  between(phase, FLOWS.runoff.to, FLOWS.runoff.to + 0.1)
