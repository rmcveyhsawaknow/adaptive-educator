// How a piece of skin lets heat out and keeps it in. Lengths in meters, many times larger than real skin. No three.js.
// The parts, steps and texts are in content/models/human-skin.json. The surface is at y = 0, and the cut runs at z = 0.
import { along, smooth, type Place } from './bean-plant-motion.ts'

const { PI, cos, hypot, max, min, sin } = Math

/** Rises smoothly from 0 at `from` to 1 at `to`. */
export const ease = (from: number, to: number, at: number) => {
  const t = max(0, min(1, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** How wide the vessels are when all is well, from 0 for narrow to 1 for wide. */
export const REST = 0.4
export const wideAt = (phase: number) =>
  REST +
  (1 - REST) * ease(0.15, 0.27, phase) -
  1 * ease(0.65, 0.72, phase) +
  REST * ease(0.92, 0.995, phase)

/** How much heat leaves the skin, from 0 to 1. It comes with the blood. */
export const heatAt = (phase: number) => 0.22 + 0.78 * wideAt(phase)

/** How far the muscle has pulled the hair up, from 0 to 1. */
export const pullAt = (phase: number) => ease(0.75, 0.84, phase) * (1 - ease(0.91, 0.985, phase))

/** Two messages run down the nerve: one when it is too warm, and one when it is too cold. */
export const MESSAGES = [
  { from: 0.03, to: 0.16, color: 'warm' },
  { from: 0.55, to: 0.68, color: 'cold' },
] as const

// --- Vessels ---

/** The distance between two bumps of the dermis. A small loop of vessels stands in each. */
export const BUMP = 0.02
export const LOOPS = [-3, -2, -1, 0, 1, 2, 3].map((k) => k * BUMP)
export const ARTERY = { x: -0.012, y: -0.034, z: -0.017, deep: -0.087 }
export const VEIN = { x: 0.001, y: -0.0275, z: -0.026, deep: -0.0965 }
/** Loops stand close to the cut, where they can be seen, but not where a nerve or the hair is in the way. */
export const loopOf = (x: number): Place[] => {
  const near = x < -0.05 || Math.abs(x - 0.04) < 0.001 ? -0.013 : -0.0055
  return smooth(
    [
      [x - 0.0036, ARTERY.y, ARTERY.z],
      [x - 0.0035, -0.024, (near + ARTERY.z) / 2],
      [x - 0.0019, -0.0166, near],
      [x + 0.0019, -0.0166, near],
      [x + 0.0035, -0.022, (near + VEIN.z) / 2],
      [x + 0.0036, VEIN.y, VEIN.z],
    ],
    6,
  )
}

// --- Sweat gland ---

export const PORE: Place = [-0.03, 0.0004, 0]
/** Four turns around the straight end, wide in the middle and narrower at the top and the bottom. */
const coil = Array.from({ length: 121 }, (_, i): Place => {
  const t = i / 120
  const turn = 2 * PI * 4 * (t - 1)
  const far = 0.0045 + 0.0068 * sin(PI * min(1, 0.12 + 0.8 * t))
  return [
    PORE[0] + far * cos(turn),
    -0.0735 + 0.0205 * t + 0.0011 * sin(3 * turn + 1),
    far * 0.85 * sin(turn),
  ]
})
/** The tube of the gland, from its closed end in the coil up to the pore. */
export const DUCT_START = coil.length
export const GLAND: Place[] = [
  ...coil,
  ...smooth(
    [
      [PORE[0] + 0.0052, -0.0495, 0.0035],
      [PORE[0] + 0.0018, -0.042, 0.002],
      [PORE[0] - 0.0012, -0.029, 0],
      [PORE[0] + 0.001, -0.02, 0],
      [PORE[0], -0.011, 0],
      PORE,
    ],
    8,
  ),
]
const duct = GLAND.slice(DUCT_START)

export const RISING = 4
/** A drop on its way up the tube: its place and its size from 0 to 1. */
export function risingAt(index: number, phase: number): { at: Place; size: number } {
  const start = 0.24 + index * 0.05
  const share = (phase - start) / 0.13
  return {
    at: along(duct, share),
    size: share <= 0 || share >= 1 ? 0 : min(1, share / 0.15, (1 - share) / 0.1),
  }
}
/** How large the drop on the skin is, from 0 to 1. It grows while sweat comes up, and then it dries. */
export const poolAt = (phase: number) => ease(0.34, 0.42, phase) * (1 - ease(0.47, 0.57, phase))

export const PUFFS = 3
/** Water vapor above the drop. */
export function puffAt(index: number, phase: number): { at: Place; size: number } {
  const share = (phase - 0.375 - index * 0.045) / 0.13
  const size = share <= 0 || share >= 1 ? 0 : sin(PI * share)
  const t = max(0, min(1, share))
  return { at: [PORE[0] + (index - 1) * 0.006, 0.008 + 0.042 * t, 0], size }
}

// --- Hair and its muscle ---

/** The hair turns around the place where it leaves the skin. Angles are from upright, in radians. */
export const HAIR = { x: 0.045, lean: 0.66, up: 0.1, deep: 0.056, high: 0.05, pulled: 0.041 }
export const leanAt = (phase: number) => HAIR.lean + (HAIR.up - HAIR.lean) * pullAt(phase)
/** The upper end of the muscle, just below the epidermis. It does not move. */
export const HOLD: Place = [0.0775, -0.0138, 0]
/** Where the muscle holds the root of the hair. */
export const gripAt = (phase: number): Place => {
  const lean = leanAt(phase)
  return [HAIR.x - HAIR.pulled * sin(lean), -HAIR.pulled * cos(lean), 0]
}
export const muscleLong = (phase: number) => {
  const [x, y] = gripAt(phase)
  return hypot(HOLD[0] - x, HOLD[1] - y)
}

// --- Nerve ---

export const NERVE: Place[] = smooth(
  [
    [-0.063, -0.018, -0.003],
    [-0.0635, -0.03, -0.003],
    [-0.0605, -0.05, -0.004],
    [-0.064, -0.075, -0.005],
    [-0.062, -0.115, -0.005],
  ],
  8,
)
/** The message: its place on the nerve and its size. */
export function messageAt(index: number, phase: number): { at: Place; size: number } {
  const { from, to } = MESSAGES[index]!
  const share = (phase - from) / (to - from)
  return {
    at: along(NERVE, share),
    size: share <= 0 || share >= 1 ? 0 : min(1, share / 0.1, (1 - share) / 0.1),
  }
}
