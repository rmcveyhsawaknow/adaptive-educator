// How a MIG gun lays a bead. Lengths in meters, about one and a half times as large as a real gun. No three.js. The
// parts, steps and texts are in content/models/mig-gun.json. The joint runs along x, and the cut runs through it at z = 0.
import type { Place } from './bean-plant-motion.ts'

const { PI, cos, sin, max, min } = Math

export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const during = (a: number, b: number, c: number, d: number, at: number) => ease(a, b, at) - ease(c, d, at)

/** The gun leans this far from straight up and points the way it travels. */
export const LEAN = (12 * PI) / 180
/** Where the bead begins and ends. The gun travels to the left. */
export const START = 0.04
export const END = -0.01
export const TIMES = { press: 0.05, arc: 0.17, go: 0.32, stop: 0.72, lift: 0.86 }

export const pressedAt = (phase: number) => during(TIMES.press, 0.075, TIMES.stop, TIMES.stop + 0.02, phase)
/** Gas and wire come while the trigger is pressed. */
export const flowAt = (phase: number) => during(0.075, 0.1, TIMES.stop + 0.01, TIMES.stop + 0.03, phase)
export const arcAt = (phase: number) =>
  during(TIMES.arc, TIMES.arc + 0.01, TIMES.stop + 0.01, TIMES.stop + 0.02, phase)
/** The puddle grows under the arc. When the arc is out, it gets solid from its edge to its middle. */
export const puddleAt = (phase: number) => during(TIMES.arc + 0.01, 0.28, TIMES.stop + 0.03, 0.8, phase)

/** Where the arc meets the joint, and how high the gun is lifted. */
export function gunAt(phase: number): { x: number; lift: number } {
  const share = max(0, min(1, (phase - TIMES.go) / (TIMES.stop - TIMES.go)))
  const back = ease(0.88, 0.97, phase)
  return {
    x: START + (END - START) * share * (1 - back),
    lift: 0.03 * during(TIMES.lift, 0.89, 0.96, 0.995, phase),
  }
}

/** The bead is made of ripples. Each one is the edge of the puddle at one moment, when it got solid. */
export const RIPPLES = 11
export const rippleX = (index: number) => START - (index * (START - END)) / (RIPPLES - 1)
export function rippleAt(index: number, phase: number) {
  if (phase > TIMES.lift) return 1 - ease(TIMES.lift, 0.9, phase)
  if (phase >= TIMES.stop) return index < RIPPLES - 1 ? 1 : ease(TIMES.stop + 0.03, 0.79, phase)
  const past = rippleX(index) - gunAt(phase).x
  return ease(0.0015, 0.0055, past)
}

/** A place on the gun, given with the gun straight up over the joint, as it is in the room. */
export function onGun([x, y, z]: Place, phase: number): Place {
  const { x: at, lift } = gunAt(phase)
  return [at + x * cos(LEAN) + y * sin(LEAN), lift + y * cos(LEAN) - x * sin(LEAN), z]
}
