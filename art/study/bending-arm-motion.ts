// How a left arm bends at the elbow. Lengths in meters and at life size: up is y, the front is z, and the outer side of
// the arm is +x, as in human-body. No three.js. The parts, steps and texts are in content/models/bending-arm.json.
import { ease } from './human-skin-motion.ts'

/** The plane that separates the arm from the trunk, by its direction and its distance. */
export const MOUNT = { toward: [-0.94938, -0.20602, 0.23735], at: -0.38421 } as const
/** Below the armpit the arm hangs free. Halfway between it and the trunk, by height. */
const FREE = [
  [0.7, 0.195],
  [0.9, 0.192],
  [1, 0.17],
  [1.08, 0.157],
  [1.14, 0.155],
  [1.17, 0.149],
  [1.19, 0.1515],
  [1.215, 0.1547],
] as const
/** Below zero where a point belongs to the arm. */
export function armOnly(x: number, y: number, z: number): number {
  const next = FREE.findIndex(([height]) => height > y)
  if (next === -1) return x * MOUNT.toward[0] + y * MOUNT.toward[1] + z * MOUNT.toward[2] - MOUNT.at
  if (next === 0) return FREE[0][1] - x
  const [[y0, x0], [y1, x1]] = [FREE[next - 1]!, FREE[next]!]
  // The trunk curves away toward the back.
  const slant = 0.25 * (z - 0.055) * Math.min(1, Math.max(0, (y - 1) / 0.1))
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0) + slant - x
}

/** Which piece of BodyParts3D belongs to which part, by its name in the archive. The first that fits takes it. */
const PARTS: [part: string, names: RegExp][] = [
  ['skin', /^Skin$/],
  ['shoulder-bones', /^Left (clavicle|scapula)$/],
  ['upper-arm-bone', /^Left humerus$/],
  ['ulna', /^Left ulna$/],
  ['radius', /^Left radius$/],
  [
    'hand-bones',
    /^Left \w+ metacarpal bone$|phalanx of left .*(finger|thumb)$|^Left (capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|triquetral)$/,
  ],
  ['deltoid', /part of left deltoid$/],
  ['biceps', /left biceps brachii$/],
  ['brachialis', /^Left brachialis$/],
  ['triceps', /left triceps brachii$/],
  [
    'forearm-muscles',
    /left (anconeus|flexor carpi|extensor carpi|(flexor|extensor) digitorum( superficialis| profundus)?$|(flexor|extensor) pollicis longus|extensor pollicis brevis|abductor pollicis longus|pronator|supinator|brachioradialis|palmaris longus|extensor indicis|extensor digiti minimi)/i,
  ],
  [
    'hand-muscles',
    /of left hand$|left (adductor pollicis|abductor pollicis brevis|opponens pollicis|flexor pollicis brevis)$/,
  ],
]
export const partOfArm = (name: string): string | undefined =>
  PARTS.find(([, names]) => names.test(name))?.[0]

/** The line that the elbow turns around, found from the round end of the upper arm bone. */
export const HINGE = { at: [0.205, 1.121, 0.0703], along: [1, 0.24, -0.162] } as const
/** Up along the upper arm bone. */
export const SHAFT = [-0.11587, 0.98535, 0.12512] as const

const DEGREE = Math.PI / 180
/** How far the elbow bends in the picture, on top of the little that it is bent when the arm hangs. */
export const BEND = 100 * DEGREE
/** The arm is stored at this many steps of bending. Between two of them each point moves in a straight line. */
export const SHAPES = { low: 3, medium: 6, high: 6 } as const

/** Where the forearm points, as an angle around the hinge from the upper arm over the front. */
export const FOREARM = 169 * DEGREE
/** This close to the direction of a bone, what is soft moves as one piece with it. */
const FIRM = 15 * DEGREE
const FULL = 2 * Math.PI

/** From 0 to 1, straight but for its two ends. */
function ramp(t: number): number {
  const end = 0.1
  if (t <= 0) return 0
  if (t >= 1) return 1
  const slope = 1 / (1 - end)
  if (t < end) return (slope * t * t) / (2 * end)
  if (t > 1 - end) return 1 - (slope * (1 - t) ** 2) / (2 * end)
  return slope * (t - end / 2)
}
/** An angle around the hinge, from half a turn behind the forearm to half a turn before it. */
export const wrapped = (angle: number) => angle - FULL * Math.floor((angle - FOREARM + Math.PI) / FULL)

/**
 * How much of the turn of the forearm a soft point makes, by its angle around the hinge. In front the flesh is squeezed
 * between the two halves of the arm, and behind it is stretched. The order of the points around the hinge never changes.
 * Higher up the arm, above the elbow, nothing turns: see `stillAt`.
 */
export function shareAt(angle: number): number {
  const from = FOREARM - wrapped(angle)
  return from > 0
    ? 1 - ramp((from - FIRM) / (FOREARM - 2 * FIRM))
    : 1 - ramp((-from - FIRM) / (FULL - FOREARM - 2 * FIRM))
}
/** How much of the turn is left at this height above the elbow, in meters. The shoulder keeps still. */
export const stillAt = (height: number) => 1 - ease(0.045, 0.1, height)
/** How much farther out the squeezed flesh in front of the elbow goes at the full bend, as a share of its distance. */
export function swellAt(angle: number): number {
  const from = FOREARM - wrapped(angle)
  return from <= 0 || from >= FOREARM ? 0 : 0.3 * Math.sin((from / FOREARM) * Math.PI) ** 2
}

/**
 * How far the thick biceps pushes out the skin in front of it at the full bend, in meters, by the height above the
 * elbow, by how much the skin faces the front, and by its place across the arm. Toward the armpit the skin keeps still.
 */
export const bulgeAt = (height: number, facing: number, side: number) =>
  0.012 *
  Math.exp(-(((height - 0.14) / 0.05) ** 2)) *
  Math.max(0, (facing - 0.3) / 0.7) *
  ease(-0.0175, -0.0055, side)

/** How far the elbow is bent, from 0 to 1. */
export const bentAt = (phase: number) => ease(0.14, 0.36, phase) * (1 - ease(0.6, 0.84, phase))
/** Whether the muscles in front pull: how far their arrow has grown, from 0 to 1. It does not say how hard they pull. */
export const frontAt = (phase: number) => ease(0.1, 0.14, phase) * (1 - ease(0.5, 0.55, phase))
/** The same for the muscle behind. It pulls while the hand pushes something away. */
export const backAt = (phase: number) => ease(0.56, 0.6, phase) * (1 - ease(0.84, 0.89, phase))
/** The weight of each stored shape. The hanging arm needs none. */
export function shapesAt(phase: number, count: number): number[] {
  const at = bentAt(phase) * count
  return Array.from({ length: count }, (_, i) => Math.max(0, 1 - Math.abs(at - (i + 1))))
}
