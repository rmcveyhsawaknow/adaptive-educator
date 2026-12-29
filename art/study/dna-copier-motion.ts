// A machine that copies DNA, and a gel that sorts it. No three.js. Lengths in meters.
// The parts, steps and texts are in content/models/dna-copier.json. One cycle shows one round of copying in the tube,
// and then a run of the gel.

import { between } from './parts.ts'

/** The tube in the middle of the block, and the DNA in it */
export const TUBE = { x: -0.1, top: 0.096, inner: 0.0185, wall: 0.0015 }
/** A strand runs from `low` to `high`. The rails of a pair are `half` to each side of its middle. */
export const DNA = { low: 0.0675, high: 0.0925, half: 0.0036, apart: 0.0108 }
/** The inside of the tube gets narrow toward its floor. */
export const innerAt = (y: number) =>
  y > 0.07 ? TUBE.inner : TUBE.inner - ((0.07 - y) / 0.0145) * (TUBE.inner - 0.0045)

/** How far each old strand has moved to its side */
export const apartAt = (phase: number) =>
  DNA.apart * between(phase, 0.05, 0.11) * (1 - between(phase, 0.965, 0.97))

/** Each new strand is put together from this many pieces. The first one is the primer. */
export const PIECES = 5
const [START, END] = [0.26, 0.42]
/** How many pieces of each new strand are there. The primers come first. */
export const piecesAt = (phase: number) => {
  if (phase < 0.19) return 0
  if (phase < START) return 1
  return Math.min(PIECES, 1 + Math.floor(((phase - START) / (END - START)) * (PIECES - 1) + 1e-9))
}
/** How far the enzymes have come along a strand, from 0 to 1 */
export const copiedAt = (phase: number) =>
  (1 + (PIECES - 1) * Math.min(1, Math.max(0, (phase - START) / (END - START)))) / PIECES
export const isCopying = (phase: number) => phase > 0.225 && phase < 0.45

/** In °C. The block is hot, then cool, then warm. */
export const [HOT, COOL, WARM] = [95, 60, 72]
export const heatAt = (phase: number) =>
  phase < 0.5
    ? COOL + (HOT - COOL) * (1 - between(phase, 0.12, 0.18)) + (WARM - COOL) * between(phase, 0.23, 0.27)
    : WARM + (HOT - WARM) * between(phase, 0.95, 1)
/** Across the screen, from 0 to 1 */
export const acrossAt = (phase: number) => Math.min(1, phase / 0.5)

/** The gel: its wells, and how far the pieces run, the longest first */
export const GEL = { from: 0.046, to: 0.166, top: 0.03, well: 0.056 }
export const RUNS = [
  { size: 1500, far: 0.026 },
  { size: 1000, far: 0.037 },
  { size: 500, far: 0.057 },
  { size: 200, far: 0.083 },
]
/** The first lane has the ladder, and the last one a tube without DNA to copy. */
export const LANES = [-0.059, -0.045, -0.031, -0.017]
export const IN_LANE: readonly (readonly number[])[] = [[0, 1, 2, 3], [2], [1], []]
/** The pipette goes from slot to slot, down and up again. `down` is 1 when its tip is in the slot. */
const [FILL, SLOT] = [0.51, 0.03]
export const pipetteAt = (phase: number) => {
  const turn = Math.min(Math.max((phase - FILL) / SLOT, 0), LANES.length - 1e-6)
  const i = Math.floor(turn)
  const t = turn - i
  const next = LANES[Math.min(i + 1, LANES.length - 1)]!
  return {
    lane: LANES[i]! + (next - LANES[i]!) * between(t, 0.82, 1),
    down: between(t, 0, 0.35) * (1 - between(t, 0.55, 0.8)),
  }
}
export const ranAt = (phase: number) => Math.min(1, Math.max(0, (phase - 0.64) / 0.26))
export const isRunning = (phase: number) => phase > 0.635 && phase < 0.96

/** Between the two wires of the gel box that the reading is for, in cm. The one in the picture is smaller. */
export const GAP = 20
/** In volts for each centimeter */
export const fieldOf = (volts: number) => volts / GAP
