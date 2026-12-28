// How a bike helmet falls onto an anvil and its foam is crushed. Lengths in meters. No three.js. The parts, steps and
// texts are in content/models/bike-helmet.json. The helmet is upside down, so its crown points down, along -y.

/** Half the length (x), height (y) and width (z) of the hollow of the foam. */
export const HOLLOW = { x: 0.1, y: 0.1, z: 0.082 }
export const FOAM = 0.028
export const SHELL = 0.0018
/** The lowest point of the shell, below the middle of the head. */
export const CROWN = HOLLOW.y + FOAM + SHELL
/** How far the foam is crushed. */
export const CRUSH = 0.014
/** How high the helmet starts above the anvil, and how far it jumps back. */
export const DROP = 0.06
export const BACK = 0.014

/** Moments of the cycle: it touches the anvil, it stands still, it has jumped back. */
export const TOUCH = 0.3
export const STOP = 0.56
export const REST = 0.72

const { sqrt } = Math

/** The height of the middle of the head above the anvil when the cycle stands at `phase`, from 0 to 1. */
export function heightAt(phase: number): number {
  if (phase < TOUCH) return CROWN + DROP * (1 - (phase / TOUCH) ** 2)
  if (phase < STOP) return CROWN - CRUSH * (1 - (1 - (phase - TOUCH) / (STOP - TOUCH)) ** 2)
  const up = 1 - Math.min((phase - STOP) / (REST - STOP), 1)
  return CROWN - CRUSH + BACK * (1 - up ** 2)
}

/** How much the foam is crushed, from 0 to 1. It stays flat. */
export function crushAt(phase: number): number {
  if (phase < TOUCH) return 0
  return phase < STOP ? (CROWN - heightAt(phase)) / CRUSH : 1
}

/** The momentum of the head, as a share of what it has when it touches the anvil. Down is above zero. */
export function momentumAt(phase: number): number {
  if (phase < TOUCH) return phase / TOUCH
  return phase < STOP ? 1 - (phase - TOUCH) / (STOP - TOUCH) : 0
}

/** The force of the anvil: crushing foam pushes back with about the same force all the time. */
export const forceAt = (phase: number) => (phase >= TOUCH && phase < STOP ? 1 : 0)

/** The height of a surface below the middle, around the hollow at a distance of `out`, or null beside it. */
export function surface(x: number, z: number, out: number): number | null {
  const left = 1 - (x / (HOLLOW.x + out)) ** 2 - (z / (HOLLOW.z + out)) ** 2
  return left > 0 ? -(HOLLOW.y + out) * sqrt(left) : null
}

/** Where a point of the foam or the shell goes when the crown is pressed flat. `out` is the layer's outer side. */
export function pressed(x: number, y: number, z: number, out: number): number {
  if (y > 0) return y
  const floor = -(CROWN - CRUSH) + (FOAM + SHELL - out)
  const [inner, outer] = [surface(x, z, 0), surface(x, z, out)]
  if (outer === null || outer >= floor) return y
  if (inner === null || y > inner) return Math.max(y, floor)
  return inner + ((y - inner) * (floor - inner)) / (outer - inner)
}
