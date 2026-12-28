// How a container ship is loaded and sails away. Lengths in meters, on the scale of the model. No three.js.
// The parts, steps and texts are in content/models/container-ship.json. The bow is at +x.

/** From 0 to 1 between two moments, slow at both ends. */
export const between = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The moments at which something begins or ends, as shares of one trip. */
export const TIMES = {
  /** A container sinks into the hold, and the grab goes up again. */
  hold: [0.02, 0.2, 0.27],
  /** The lid comes down on the hold. */
  lid: [0.3, 0.42, 0.48],
  /** A container is set on the lid. */
  deck: [0.51, 0.62, 0.68],
  sail: [0.7, 0.94],
  /** Everything goes back to the start. */
  clear: [0.96, 0.995],
} as const

/** How high things hang above their place when the crane brings them. */
export const RISE = 0.075

const drop = (phase: number, [from, to]: readonly [number, number, ...number[]]) =>
  RISE * (1 - between(phase, from, to))
export const holdBoxAt = (phase: number) => drop(phase, TIMES.hold)
export const lidAt = (phase: number) => drop(phase, TIMES.lid)
export const deckBoxAt = (phase: number) => drop(phase, TIMES.deck)

/** How much of a thing is there, from 0 to 1. The crane brings it, and it leaves at the end. */
const there = (phase: number, from: number) =>
  between(phase, from - 0.02, from) - between(phase, TIMES.clear[0], TIMES.clear[1])
export const holdBoxSeen = (phase: number) => there(phase, TIMES.hold[0])
export const lidSeen = (phase: number) => there(phase, TIMES.lid[0])
export const deckBoxSeen = (phase: number) => there(phase, TIMES.deck[0])

/** The turns of the propeller since the start. A whole number at the end, so that a trip can begin again. */
export const TURNS = 9
export const turnsAt = (phase: number) => TURNS * between(phase, TIMES.sail[0], TIMES.sail[1])
