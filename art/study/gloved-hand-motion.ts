// How a dirty glove comes off a hand, inside out. Lengths in meters. No three.js.
// The parts, steps and texts are in content/models/gloved-hand.json. The hand lies along x, with the fingertips at the
// right and the palm toward the viewer. The cut runs through its middle, at z = 0.
import { ease } from './human-skin-motion.ts'

/** Where the edge of the glove lies on the wrist, and how far its fold travels until the hand is free. */
export const PEEL = { from: -0.1, to: 0.126 }
/** The glove is stored in this many shapes. Between two of them it moves in a straight line. */
export const SHAPES = 8
export const foldAt = (shape: number) => PEEL.from + ((PEEL.to - PEEL.from) * shape) / (SHAPES - 1)

const hold = (phase: number, from: number, to: number) => (phase - from) / (to - from)
/** How far the glove is off, from 0 to 1. At the end of the cycle a clean one goes on. */
export function offAt(phase: number): number {
  if (phase < 0.24) return 0
  if (phase < 0.56) return hold(phase, 0.24, 0.56)
  if (phase < 0.9) return 1
  return 1 - Math.min(1, hold(phase, 0.9, 0.985))
}
/** The weight of each stored shape. The first is the glove on the hand, which needs no weight. */
export function shapesAt(phase: number): number[] {
  const at = offAt(phase) * (SHAPES - 1)
  return Array.from({ length: SHAPES - 1 }, (_, i) => Math.max(0, 1 - Math.abs(at - (i + 1))))
}
/** How far the used glove is on its way to the bin, from 0 to 1. The clean one comes back the same way. */
export const goneAt = (phase: number) => ease(0.61, 0.67, phase) * (1 - ease(0.862, 0.9, phase))

/** The size of a germ on the glove. They land one after the other. */
export const germAt = (phase: number, order: number) =>
  ease(0.05 + 0.09 * order, 0.07 + 0.09 * order, phase) * (1 - ease(0.66, 0.68, phase))
/** The size of a germ on the skin. They get there while the glove comes off, and the rub kills them. */
export const skinGermAt = (phase: number, order: number) =>
  ease(0.34 + 0.12 * order, 0.38 + 0.12 * order, phase) *
  (1 - ease(0.75 + 0.03 * order, 0.78 + 0.03 * order, phase))
/** How much of the hand the rub covers, from 0 to 1. It dries at the end. */
export const rubAt = (phase: number) => ease(0.68, 0.73, phase) * (1 - ease(0.8, 0.84, phase))
