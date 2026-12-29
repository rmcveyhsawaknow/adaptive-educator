// How the wind turbine moves. One cycle is one turn of the blades. The wind is steady at first, then it gets too strong:
// the blades turn out of the wind, everything stops, and then they turn back. No three.js, so that a test can read it.

/** Teeth of the gears. The ring is fixed, and the arms carry three planets around the sun. */
export const TEETH = { ring: 54, planet: 18, sun: 18, wheel: 36, pinion: 12 }
/** Turns of the sun for one turn of the arms, when the ring is fixed. */
export const FIRST = 1 + TEETH.ring / TEETH.sun
export const SECOND = TEETH.wheel / TEETH.pinion
/** Turns of the generator for one turn of the blades. */
export const RATIO = FIRST * SECOND

/** The wind gets too strong at `from`. From `still` to `again` nothing turns. */
export const STORM = { from: 0.68, still: 0.8, again: 0.86, to: 0.98 }

const { min, max, PI } = Math
const ease = (t: number) => t * t * (3 - 2 * t)
const share = (phase: number, from: number, to: number) => min(max((phase - from) / (to - from), 0), 1)

/** How far the blades are out of the wind: 0 takes power from the wind, 1 lets it pass. */
export const featherAt = (phase: number) =>
  ease(share(phase, STORM.from, STORM.still)) - ease(share(phase, STORM.again, STORM.to))

/** The speed of the blades, as a part of the speed in a steady wind. */
export const speedAt = (phase: number) => 1 - featherAt(phase)

const STEPS = 2000
const sums = [0]
for (let i = 0; i < STEPS; i++) sums.push(sums[i]! + speedAt((i + 0.5) / STEPS))
/** Turns of the blades since the start of the cycle, from 0 to 1. */
export const turnsAt = (phase: number) => {
  const at = min(max(phase, 0), 1) * STEPS
  const i = min(Math.floor(at), STEPS - 1)
  return (sums[i]! + (sums[i + 1]! - sums[i]!) * (at - i)) / sums[STEPS]!
}

/** The angle of each turning part, in radians around the shaft. */
export const anglesAt = (phase: number) => {
  const arms = 2 * PI * turnsAt(phase)
  return {
    arms,
    /** Around its own axis, seen from outside. */
    planet: arms * (1 - TEETH.ring / TEETH.planet),
    sun: arms * FIRST,
    pinion: -arms * RATIO,
  }
}

/** The wind along the shaft: where the air is after a share of its way. It slows down as it gives up energy. */
export const AIR = { from: -0.2, to: 0.13, blades: -0.088, behind: 0.45 }
const pace = (x: number) => 1 - (1 - AIR.behind) * ease(share(x, AIR.blades - 0.05, AIR.blades + 0.05))
const way = [AIR.from]
const TIME = (() => {
  let time = 0
  for (let x = AIR.from; x < AIR.to; x += 0.0005) time += 0.0005 / pace(x)
  return time
})()
for (let i = 0; i < 400; i++) way.push(way[i]! + (pace(way[i]!) * TIME) / 400)
export const airAt = (part: number) => {
  const at = min(max(part, 0), 1) * 400
  const i = min(Math.floor(at), 399)
  return way[i]! + (way[i + 1]! - way[i]!) * (at - i)
}
/** An arrow grows at the start of its way and shrinks at the end. */
export const arrowSize = (part: number) => min(1, 0.02 + part / 0.08, 0.02 + (1 - part) / 0.08)
