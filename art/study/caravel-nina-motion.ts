// What happens on the caravel Niña on the way out and home. No three.js. Lengths in meters, as in the real ship.
// x points to the bow, y up and z to the front. The keel lies at y = 0. Texts are in content/models/caravel-nina.json.
import { between } from './ticket-machine-motion.ts'

/** Half the length on deck, half the width, and the height of the main deck in the middle. */
export const SHIP = { half: 9, wide: 3, deck: 3.5 } as const
/** The hull is a skin of planks. */
export const PLANK = 0.16
/** The small deck at the stern. */
export const POOP = { from: -8.7, to: -4.4, y: 6.1 } as const
/** The upper edge of the hull: high at both ends. */
export const railAt = (x: number) =>
  4.5 + 1.1 * Math.max(x / SHIP.half, 0) ** 2 + 2.1 * Math.min(Math.max((-x - 3.6) / 1.2, 0), 1)
/** The main deck rises a little to the ends. */
export const deckAt = (x: number) => SHIP.deck + 0.7 * (x / SHIP.half) ** 2
/** Where the keel ends and the stern or the bow begins to rise. */
export const floorAt = (x: number) =>
  1.1 * Math.max((-x - 5.5) / 3.5, 0) ** 2 + 2.2 * Math.max((x - 5.5) / 3.5, 0) ** 2

/** Half the width at a place. `up` runs from 0 at the bottom to 1 at the upper edge. */
export const halfAt = (x: number, up: number) => {
  const t = x / SHIP.half
  const plan = t > 0 ? Math.sqrt(Math.max(1 - t ** 2.6, 0)) : 1 - 0.42 * Math.abs(t) ** 2.4
  const lean = 0.27 + 0.95 * Math.abs(t) ** 2.5
  return SHIP.wide * plan * Math.max(up, 0) ** lean * (1 - 0.1 * Math.max(up - 0.6, 0))
}
/** Half the width inside the planks at a height. */
export const insideAt = (x: number, y: number) =>
  halfAt(x, (y - floorAt(x)) / (railAt(x) - floorAt(x))) - PLANK

/** Which sails are up. At first, all are lateen sails. In the Canary Islands two square ones take their place. */
export const lateenAt = (phase: number) => between(phase, 0.2, 0.24) - between(phase, 0.27, 0.3)
export const squareAt = (phase: number) =>
  phase < 0.05
    ? 1
    : between(phase, 0.31, 0.35) - between(phase, 0.45, 0.48) + between(phase, 0.61, 0.64) * 1
/** In the storm only the sail in front is up. */
export const mainAt = (phase: number) =>
  phase < 0.05 ? 1 : between(phase, 0.31, 0.35) - between(phase, 0.45, 0.48) + between(phase, 0.84, 0.88)
/** The three-cornered sail at the stern. */
export const mizzenAt = (phase: number) =>
  phase < 0.05 ? 1 : between(phase, 0.2, 0.24) - between(phase, 0.45, 0.48) + between(phase, 0.84, 0.88)
/** Whether the yards of the sails cross the masts. Before that, long slanted ones hang there. */
export const crossed = (phase: number) => phase < 0.05 || phase >= 0.3

/** How full the barrels are with water and wine, and later with sea water. */
export const drinkAt = (phase: number) =>
  phase < 0.05
    ? 0
    : between(phase, 0.08, 0.15) - 0.5 * between(phase, 0.3, 0.45) - 0.5 * between(phase, 0.56, 0.64)
export const seaAt = (phase: number) => (phase < 0.05 ? 1 : between(phase, 0.68, 0.74))

/** How far the anchor is down, and how far the boat is on its way to the shore. */
export const anchorAt = (phase: number) => between(phase, 0.47, 0.51) - between(phase, 0.58, 0.62)
export const boatAt = (phase: number) => between(phase, 0.51, 0.55) - between(phase, 0.57, 0.6)
/** Whether the small barrel with the report stands on the deck at the stern. */
export const reportAt = (phase: number) => (phase < 0.05 ? 1 : between(phase, 0.7, 0.75))
