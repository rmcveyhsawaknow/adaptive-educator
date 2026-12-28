// How a hand-crank generator turns. Lengths in meters. No three.js. The parts, steps and texts are in
// content/models/crank-generator.json. The shafts lie along z. The magnet turns in the middle, between the coils.

const { PI, cos, sin } = Math

/** Teeth of the large wheel on the crank and of the small one on the magnet. */
export const TEETH = { large: 36, small: 12 }
/** Turns of the magnet for one turn of the crank. */
export const RATIO = TEETH.large / TEETH.small
/** Radius where the teeth of the two wheels meet. */
export const REACH = { large: 0.048, small: 0.016 }
/** The middle of the large wheel lies this far below the magnet. */
export const DEEP = REACH.large + REACH.small

/** Where the magnet stands at the start of the cycle, in radians. At 0, its north end faces the right coil. */
export const START = -PI / 3

/** The angle of the magnet when the cycle stands at `phase`, from 0 to 1. One cycle is one turn of the crank. */
export const magnetAt = (phase: number) => START + 2 * PI * RATIO * phase
/** The angle of the crank. Two wheels that touch turn in opposite directions. */
export const crankAt = (phase: number) => -2 * PI * phase

/** The field that goes through the coils, from -1 to 1. Above 0 it goes out through the right coil. */
export const fieldAt = (phase: number) => cos(magnetAt(phase))
/** The voltage at each moment, from -1 to 1: it is as large as the field changes quickly. */
export const voltageAt = (phase: number) => sin(magnetAt(phase))
/** How far the electrons in the wire have moved from the middle, from -1 to 1. They only go back and forth. */
export const shiftAt = (phase: number) => -cos(magnetAt(phase))
/** How bright the lamp is, from 0 to 1. Its power goes with the square of the voltage. */
export const lightAt = (phase: number) => voltageAt(phase) ** 2
