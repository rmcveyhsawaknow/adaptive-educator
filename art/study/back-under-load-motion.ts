// How the lower back carries a load. Lengths in meters, at half of life size. No three.js.
// The parts, steps and texts are in content/models/back-under-load.json. The person looks toward +x and stands along y.
// The lowest disc lies at the origin. The cut runs just beside the middle of the spine.
import { ease } from './human-skin-motion.ts'

/** From the lowest disc to the middle of the back muscles. All distances are counted in this step. */
export const ARM = 0.0325
/** How far away the load is, counted in steps, when it is held close, at arm's length, and while bending. */
export const REACH = { close: 4, far: 8, bent: 9 }
/** From one bone of the spine to the next, how thick a disc is, and how high the trunk is. */
export const PITCH = 0.019
export const DISC = 0.005
export const TRUNK = { from: -0.066, to: 0.18 }
/** How far the spine bends forward, in radians, from the lowest disc to this height. */
export const BEND = { angle: 0.62, joints: 6 }
/** A disc under the highest load is this much thinner. Much more than in a real back. */
export const SQUASH = 0.24

/** Between two of the stored shapes, the trunk moves in a straight line: how far it is bent, and how hard it is pressed. */
export const SHAPES = [
  { bent: 0, pressed: 0 },
  { bent: 0, pressed: 0.8 },
  { bent: 0.5, pressed: 0.9 },
  { bent: 1, pressed: 1 },
] as const

/** Is the load there? From 0 to 1. */
export const loadAt = (phase: number) => ease(0.07, 0.1, phase) * (1 - ease(0.95, 0.975, phase))
/** How far away the load is, in steps. */
export const reachAt = (phase: number) =>
  REACH.close +
  (REACH.far - REACH.close) * ease(0.27, 0.36, phase) +
  (REACH.bent - REACH.far) * ease(0.48, 0.6, phase)
/** How much of the load the lift carries, from 0 to 1. */
export const liftAt = (phase: number) => ease(0.75, 0.79, phase)
/** Where the lift is on its way down to the load, from 0 to 1. */
export const aidAt = (phase: number) => ease(0.68, 0.74, phase) * (1 - ease(0.95, 0.975, phase))
/** How far the trunk is bent, from 0 to 1. */
export const bentAt = (phase: number) => ease(0.48, 0.6, phase) * (1 - ease(0.8, 0.88, phase))
/** The pull of the back muscles for the load, counted in weights of the load. */
export const pullAt = (phase: number) => loadAt(phase) * (1 - liftAt(phase)) * reachAt(phase)
/** Where the trunk is among its stored shapes, from 0 to the last. */
export function placeAt(phase: number): number {
  const bent = bentAt(phase)
  if (bent > 0) return 1 + bent * (SHAPES.length - 2)
  // After bending, the load is on the lift, and the trunk comes to rest
  if (phase > 0.7) return 1 - ease(0.88, 0.91, phase)
  return Math.min(1, pullAt(phase) / REACH.far)
}
/** The weight of each stored shape. The first needs none. */
export function shapesAt(phase: number): number[] {
  const at = placeAt(phase)
  return SHAPES.slice(1).map((_, i) => Math.max(0, 1 - Math.abs(at - (i + 1))))
}
/** How hard the discs are pressed in the picture, from 0 to 1. */
export function pressedAt(phase: number): number {
  const at = placeAt(phase)
  const i = Math.min(SHAPES.length - 2, Math.floor(at))
  return SHAPES[i]!.pressed + (SHAPES[i + 1]!.pressed - SHAPES[i]!.pressed) * (at - i)
}
