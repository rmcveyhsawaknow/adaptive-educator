// How the petrol engine moves. Lengths in meters, angles in radians. No three.js. The parts, steps and texts are in
// content/models/petrol-engine.json.

export const CRANK = 0.035
export const ROD = 0.136
export const VALVE_LIFT = 0.008
const { PI, cos, sin, sqrt, abs, max } = Math

/** A cam's bump, from 0 to 1, when it has turned `angle` past the place where its tip points at the valve. */
export function bump(angle: number): number {
  const wrapped = ((((angle + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI
  return abs(wrapped) < PI / 4 ? cos(2 * wrapped) : 0
}

export interface Pose {
  /** The crank's angle. At 0 the piston is at the top, about to suck. One cycle is two turns. */
  crank: number
  /** The height of the piston's pin above the crankshaft. */
  pin: number
  /** How far the rod leans from upright. */
  lean: number
  cam: number
  inlet: number
  exhaust: number
  /** 0 fresh, 1 burning, 2 burnt. */
  gas: number
  /** How large the spark is, from 0 to 1. It starts just before the top, and swells and fades, so nothing flashes. */
  spark: number
}

/** Where every moving part is when the cycle stands at `phase`, from 0 to 1. */
export function pose(phase: number): Pose {
  const crank = phase * 4 * PI
  const cam = crank / 2
  const pin = CRANK * cos(crank) + sqrt(ROD ** 2 - (CRANK * sin(crank)) ** 2)
  // The inlet cam points at its valve halfway down the first stroke, the exhaust cam halfway up the last.
  const inlet = VALVE_LIFT * bump(cam - PI / 4)
  const exhaust = VALVE_LIFT * bump(cam - (7 * PI) / 4)
  const burning = phase >= 0.5 && phase < 0.75
  return {
    crank,
    pin,
    lean: Math.asin((CRANK * sin(crank)) / ROD),
    cam,
    inlet,
    exhaust,
    gas: phase < 0.5 ? 0 : burning ? 1 : 2,
    spark: max(0, sin(((phase - 0.475) / 0.09) * PI)) * (phase > 0.475 && phase < 0.565 ? 1 : 0),
  }
}
