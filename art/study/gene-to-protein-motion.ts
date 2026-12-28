// How a cell copies a gene and builds a protein from it. Lengths in meters, many times larger than a real cell. No
// three.js. The parts, steps and texts are in content/models/gene-to-protein.json. The cut runs at z = 0.
import type { Place } from './bean-plant-motion.ts'

const { PI, floor, max, min } = Math

export const clamp = (n: number) => max(0, min(1, n))
export const ease = (from: number, to: number, at: number) => {
  const t = clamp((at - from) / (to - from))
  return t * t * (3 - 2 * t)
}
/** There and back: 0, then 1 between `b` and `c`, then 0. */
const during = (a: number, b: number, c: number, d: number, at: number) => ease(a, b, at) - ease(c, d, at)

// --- The letters ---

/** The strand of the DNA that reads like the copy. The gene is in the middle. */
export const GENE = 'ATGGAACCTTAA'
export const CODING = `GCTA${GENE}CGAT`
const ACROSS: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' }
export const TEMPLATE = [...CODING].map((base) => ACROSS[base]!).join('')
/** The copy. It pairs with the template, with U in the place of T. */
export const MESSAGE = [...TEMPLATE.slice(4, 16)].map((base) => ACROSS[base]!.replace('T', 'U')).join('')
export const CODONS = [0, 1, 2, 3].map((i) => MESSAGE.slice(i * 3, i * 3 + 3))
/** What each codon stands for, from the codon table. */
export const AMINO: Record<string, string> = { AUG: 'Met', GAA: 'Glu', CCU: 'Pro', UAA: 'stop' }
const PAIR: Record<string, string> = { A: 'U', U: 'A', C: 'G', G: 'C' }
export const antiOf = (codon: string) => [...codon].map((base) => PAIR[base]!).join('')

// --- Places ---

export const CELL = { x: 0.118, y: 0.075, z: 0.064 }
export const NUCLEUS = { x: -0.047, y: 0, r: 0.055, wall: 0.0018 }
export const PITCH = 0.0042
export const DNA = { y: 0.01, from: -0.089, r: 0.0088, open: 0.0076 }
export const baseX = (i: number) => DNA.from + (i + 0.5) * PITCH
/** Where the gene begins and ends. */
export const GENE_X = [DNA.from + 4 * PITCH, DNA.from + 16 * PITCH] as const
/** The height of the way out, and of the copy while it is read. */
export const ROAD = -0.012
// The letters stand on the backbone, so the middle of the copy is a little higher
const MIDDLE = ROAD + 0.0031
export const PORE: Place = [NUCLEUS.x + Math.sqrt(NUCLEUS.r ** 2 - MIDDLE ** 2), MIDDLE, 0]

// --- When ---

export const TIMES = {
  open: 0.07,
  copy: 0.15,
  copied: 0.36,
  out: 0.43,
  there: 0.57,
  read: 0.64,
  stop: 0.91,
}
const EACH = (TIMES.stop - TIMES.read) / 3

/** How far the two strands of the gene are apart, from 0 to 1. */
export const openAt = (phase: number) => during(TIMES.open, 0.14, 0.375, 0.425, phase)
/** How many letters are copied. */
export const copiedAt = (phase: number) => 12 * clamp((phase - TIMES.copy) / (TIMES.copied - TIMES.copy))
export const enzymeAt = (phase: number): { at: Place; size: number } => {
  const x = GENE_X[0] + copiedAt(phase) * PITCH
  return { at: [x, DNA.y, 0], size: during(0.03, 0.08, 0.41, 0.46, phase) }
}

/** The copy as a whole: where its first letter is, how far it has turned over, and its size. */
export function messageAt(phase: number) {
  const aside = during(0.37, 0.4, 0.41, 0.45, phase)
  const down = ease(0.385, 0.44, phase)
  const along = ease(TIMES.out, TIMES.there, phase)
  const start = GENE_X[0] + PITCH / 2
  return {
    x: start + along * (READ - start),
    // Its backbone lies this far above the template while it is made
    y: DNA.y - 0.0004 + (ROAD - DNA.y + 0.0004) * down,
    z: 0.016 * aside,
    turn: PI * down,
    size: 1 - ease(0.965, 0.995, phase),
  }
}
export const READ = 0.026

/** How closed the ribosome is around the copy, from 0 to 1. */
export const closedAt = (phase: number) => during(0.575, 0.63, 0.92, 0.955, phase)
/** At which codon the ribosome stands, from 0 to 3. */
export function codonAt(phase: number) {
  if (phase > 0.965) return 3 * (1 - ease(0.965, 0.995, phase))
  let at = 0
  for (const i of [0, 1, 2]) at += ease(TIMES.read + (i + 0.72) * EACH, TIMES.read + (i + 1) * EACH, phase)
  return at
}
export const codonX = (codon: number) => READ + (codon * 3 + 1) * PITCH

/** The height of the amino acid on top of a carrier, above the copy. */
export const TOP = 0.0365
/** A carrier with its amino acid. It comes from above, pairs with its codon, and leaves without the amino acid. */
export function carrierAt(index: number, phase: number): { at: Place; size: number } {
  const start = TIMES.read + index * EACH
  const come = ease(start - 0.035, start + 0.02, phase)
  // It holds the chain until the next one has taken it over. The last one leaves when the chain comes free
  const leave = index < 2 ? start + EACH + 0.05 : 0.925
  const go = ease(leave, leave + 0.05, phase)
  return {
    at: [codonX(index) - 0.022 * go, ROAD + 0.024 * (1 - come) + 0.012 * go, 0.02 * go],
    size: ease(start - 0.045, start - 0.02, phase) * (1 - ease(leave + 0.02, leave + 0.05, phase)),
  }
}
/** When an amino acid joins the chain. */
export const joinsAt = (index: number) => TIMES.read + index * EACH + 0.035
/** One amino acid. The newest is on its carrier, and the older ones hang on it in a row. */
export function aminoAt(index: number, phase: number): { at: Place; size: number } {
  const here = carrierAt(index, phase)
  let [x, y, z] = [codonX(index), here.at[1], 0]
  if (phase > TIMES.read + index * EACH + 0.02) y = ROAD
  // Each new one lifts the chain and takes it along
  for (let next = index + 1; next < 3; next++) {
    const moved = ease(joinsAt(next) - 0.02, joinsAt(next) + 0.015, phase)
    x += moved * (3 * PITCH - 0.005)
    y += moved * 0.0058
  }
  const free = ease(0.92, 0.955, phase)
  x += free * 0.006
  y += free * 0.012
  z += free * 0.006
  return {
    at: [x, y + TOP, z],
    size: min(
      ease(TIMES.read + index * EACH - 0.045, TIMES.read + index * EACH - 0.02, phase),
      1 - ease(0.972, 0.995, phase),
    ),
  }
}

/** How many letters of the copy have left the nucleus. */
export const outside = (phase: number) => {
  const { x } = messageAt(phase)
  return max(0, min(12, 12 - floor((PORE[0] - x) / PITCH + 0.5)))
}
