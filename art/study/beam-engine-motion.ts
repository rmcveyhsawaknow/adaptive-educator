// How a pumping engine with a separate condenser runs, after James Watt. Lengths in meters. No three.js. The parts,
// steps and texts are in content/models/beam-engine.json. The cylinder stands left of the wall, the pump right of it.

/** How far the piston moves, and how far the rods hang from the middle of the beam. */
export const STROKE = 0.055
export const ARM = 0.1

/** The moments at which something begins or ends, as shares of one stroke down and up. */
export const TIMES = { open: 0.03, down: 0.1, low: 0.45, balance: 0.5, up: 0.55, high: 0.95 }

/** From 0 to 1 between two moments, slow at both ends. */
export const between = (phase: number, from: number, to: number) => {
  const t = Math.min(Math.max((phase - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** The height of the piston: 1 at the top, 0 at the bottom. */
export const liftAt = (phase: number) =>
  1 - between(phase, TIMES.down, TIMES.low) + between(phase, TIMES.up, TIMES.high)
/** The turn of the beam, in radians. Above 0 the side of the piston is high and the side of the pump is low. */
export const tiltAt = (phase: number) => ((liftAt(phase) - 0.5) * STROKE) / ARM

/** How far a valve is open, from 0 to 1. The steam valve and the valve to the condenser move together. */
export const steamValveAt = (phase: number) =>
  between(phase, TIMES.open - 0.03, TIMES.open + 0.02) - between(phase, TIMES.low - 0.02, TIMES.low + 0.02)
/** The valve that joins the space above the piston with the space below it. */
export const balanceValveAt = (phase: number) =>
  between(phase, TIMES.balance - 0.02, TIMES.balance + 0.03) - between(phase, TIMES.high, 0.99)

/** How much steam is left below the piston, from 0 to 1. In the condenser it turns into water. */
export const belowAt = (phase: number) =>
  phase < TIMES.balance ? 1 - between(phase, TIMES.open, 0.13) : between(phase, TIMES.balance, 0.56)
