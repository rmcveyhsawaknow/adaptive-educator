// How a gas torch is lit, how it heats an edge and cuts, and how it is shut off. No three.js. Lengths in units of about
// one centimeter. The parts, steps and texts are in content/models/cutting-torch.json. The cut runs along x at z = 0.
const { max, min } = Math

const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const during = (a: number, b: number, c: number, d: number, at: number) => ease(a, b, at) - ease(c, d, at)

/** The edge of the plate where the cut begins, and where it ends. */
export const EDGE = 10.9
export const FAR = 4.4
/** How far the pin under the lever goes down. */
export const PRESS = 1

/** The two knobs, from 0 (closed) to 1 (open). The fuel comes first and goes first. */
export const fuelAt = (phase: number) => during(0.03, 0.07, 0.87, 0.89, phase)
export const oxygenAt = (phase: number) => during(0.2, 0.25, 0.92, 0.94, phase)
/** The smoky flame, and the one with short, sharp cones that follows it. */
export const sootyAt = (phase: number) => during(0.1, 0.13, 0.22, 0.26, phase)
export const neutralAt = (phase: number) => during(0.23, 0.27, 0.868, 0.885, phase)
/** The lever and the oxygen that cuts. */
export const leverAt = (phase: number) => during(0.52, 0.55, 0.82, 0.845, phase)
/** How hot the edge under the flame is. */
export const heatAt = (phase: number) => during(0.4, 0.5, 0.84, 0.9, phase)
/** How far the torch stands to the right of the place where the cut begins. It is lit beside the plate. */
export const torchAt = (phase: number) => {
  const beside = 4.5 * (1 - ease(0.33, 0.39, phase) + ease(0.95, 0.99, phase))
  const share = max(0, min(1, (phase - 0.57) / (0.81 - 0.57)))
  return beside - (EDGE - FAR) * share * (1 - ease(0.95, 0.99, phase))
}
/** Where the steel in the line of the cut ends now. */
export const steelTo = (phase: number) =>
  phase > 0.985 ? EDGE : min(EDGE, EDGE + min(0, torchAt(min(phase, 0.94))))
