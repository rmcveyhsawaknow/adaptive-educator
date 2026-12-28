// How a cuff closes an artery and lets it open again while the pressure falls. Lengths in meters. No three.js.
// The parts, steps and texts are in content/models/arm-under-cuff.json. The arm lies along x, with the shoulder at the
// left. The cut runs through its middle, at z = 0.
import { ease } from './human-skin-motion.ts'

const { exp, floor, max, min } = Math

/** The two numbers of the example: the highest and the lowest pressure in the artery, in mm Hg. */
export const UPPER = 118
export const LOWER = 76
/** The cuff is pumped well above the upper number. */
export const TOP = 160
/** Heartbeats in one cycle. */
export const BEATS = 24
/** So slow that a tap falls on each of the two numbers. */
const FALL = { from: 0.2512, to: 0.8613, until: 60 }

/** The pressure of the air in the cuff, in mm Hg. */
export function cuffAt(phase: number): number {
  if (phase <= FALL.from) return TOP * ease(0.05, 0.2, phase)
  if (phase <= FALL.to) return TOP - ((TOP - FALL.until) * (phase - FALL.from)) / (FALL.to - FALL.from)
  return FALL.until * (1 - ease(FALL.to, 0.93, phase))
}

/** The pressure of the blood in the artery. It jumps up with each beat and then falls slowly. */
export function bloodAt(phase: number): number {
  const beat = phase * BEATS - floor(phase * BEATS)
  const share = beat < 0.34 ? ease(0, 0.16, beat) : exp(-3.4 * (beat - 0.34)) * (1 - ease(0.75, 1, beat))
  return LOWER + (UPPER - LOWER) * share
}

/** How far the artery is open under the cuff, from 0 to 1. It is open while the blood presses harder than the cuff. */
export const openAt = (phase: number) => ease(-2.4, 0.2, bloodAt(phase) - cuffAt(phase))

/** The tap in the stethoscope, from 0 to 1. It comes when a closed artery springs open. */
export function soundAt(phase: number): number {
  if (cuffAt(phase) <= LOWER || openAt(phase) < 0.05) return 0
  return openAt(phase) * (1 - ease(0.42, 0.62, phase * BEATS - floor(phase * BEATS)))
}

/** How far the air pushes the cuff out and the arm in, from 0 to 1. */
export const swellAt = (phase: number) => (cuffAt(phase) / TOP) ** 0.6

// --- Blood on its way ---

export const DROPS = 15
const COUNT = 2400
const LAPS = 4
/** How far the blood has come, in lengths of the artery, at each of `COUNT` moments. It stands still when it cannot pass. */
const path = (() => {
  const sums = [0]
  for (let i = 0; i < COUNT; i++) {
    const phase = (i + 0.5) / COUNT
    const push = 0.35 + (bloodAt(phase) - LOWER) / (UPPER - LOWER)
    sums.push(sums[i]! + push * openAt(phase))
  }
  return sums.map((sum) => (sum / sums[COUNT]!) * LAPS)
})()
export const flowAt = (phase: number) => {
  const at = max(0, min(1, phase)) * COUNT
  const i = min(COUNT - 1, floor(at))
  return path[i]! + (path[i + 1]! - path[i]!) * (at - i)
}

/** Where the artery is squeezed most, as a share of its length, and how far that reaches to each side. */
export const PINCH = { from: 0.17, to: 0.52 }
/** A drop: its place along the artery, from 0 to 1, and its size. */
export function dropAt(index: number, phase: number): { along: number; size: number } {
  const all = index / DROPS + flowAt(phase)
  const along = all - floor(all)
  const ends = min(ease(0.04, 0.1, along), 1 - ease(0.9, 0.96, along))
  const inside =
    ease(PINCH.from - 0.02, PINCH.from + 0.05, along) * (1 - ease(PINCH.to - 0.05, PINCH.to + 0.02, along))
  return { along, size: ends * (1 - inside * (1 - openAt(phase))) }
}

// --- The arm ---

export const ARM = { from: -0.15, to: 0.17, elbow: 0.07 }
/** The cuff ends an inch above the crease of the elbow. */
export const CUFF = { from: -0.098, to: 0.044 }
const RADII = [
  [-0.17, 0.0465],
  [-0.09, 0.0475],
  [-0.01, 0.0435],
  [0.05, 0.0395],
  [0.09, 0.041],
  [0.125, 0.038],
  [0.19, 0.03],
] as const
/** The radius of the arm at a place along it. */
export function armAt(x: number): number {
  for (let i = 1; i < RADII.length; i++) {
    const [[a, ra], [b, rb]] = [RADII[i - 1]!, RADII[i]!]
    if (x <= b) return ra + (rb - ra) * ease(a, b, x)
  }
  return RADII[RADII.length - 1]![1]
}
/** How much of the cuff is above a place along the arm, from 0 to 1. */
export const underCuff = (x: number) =>
  ease(CUFF.from - 0.012, CUFF.from + 0.03, x) * (1 - ease(CUFF.to - 0.03, CUFF.to + 0.012, x))
