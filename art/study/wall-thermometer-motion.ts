// How the liquid in a thermometer goes up and down in one day. No three.js. The parts, steps and texts are in
// content/models/wall-thermometer.json. One cycle is a day, from one cold morning to the next.

const { PI, cos } = Math

/** Degrees Fahrenheit in the air: 50 in the morning, 80 in the afternoon. */
export const degreesAt = (phase: number) => 65 - 15 * cos(2 * PI * phase)

/** The scale on the board, in degrees Fahrenheit, and where its lines are, in meters. */
export const SCALE = { from: 20, to: 100, low: -0.055, each: 0.0019 }
export const heightOf = (degrees: number) => SCALE.low + (degrees - SCALE.from) * SCALE.each

/** Where the liquid in the tube begins, just above the bulb. */
export const FOOT = -0.0782
/** How long the thread of liquid in the tube is, in meters. */
export const lengthAt = (phase: number) => heightOf(degreesAt(phase)) - FOOT
