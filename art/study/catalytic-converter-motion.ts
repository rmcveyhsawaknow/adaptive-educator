// How the gases move through the catalytic converter. Lengths in meters. No three.js. The parts, steps and texts are
// in content/models/catalytic-converter.json.

/** The channels of a honeycomb are squares of this size, and one row of them lies in the cut. */
export const CELL = 0.0096
export const FRONT = { from: -0.082, to: -0.006 }
export const REAR = { from: 0.008, to: 0.084 }
/** Where the gases come in and go out. */
export const ENDS = { from: -0.158, to: 0.16 }

export type Atom = 'C' | 'H' | 'N' | 'O'

export interface Molecule {
  name: string
  atoms: readonly Atom[]
  /** Its place in the row of molecules in one channel, in lengths of a molecule from the middle. */
  place: number
}

export interface Reaction {
  /** The channel, counted up from the middle one. */
  row: number
  /** Where the molecules meet the metal, and when. */
  x: number
  at: number
  before: readonly Molecule[]
  after: readonly Molecule[]
}

const NO: readonly Atom[] = ['N', 'O']
const CO: readonly Atom[] = ['C', 'O']
const CO2: readonly Atom[] = ['O', 'C', 'O']
const O2: readonly Atom[] = ['O', 'O']
const H2O: readonly Atom[] = ['H', 'O', 'H']

/** No atom is lost or made: 2 NO + 2 CO give N2 + 2 CO2, and C2H4 + 3 O2 give 2 CO2 + 2 H2O. */
export const REACTIONS: readonly Reaction[] = [
  {
    row: 1,
    x: -0.036,
    at: 0.42,
    before: [
      { name: 'nitric-oxide-1', atoms: NO, place: 1.5 },
      { name: 'carbon-monoxide-1', atoms: CO, place: 0.5 },
      { name: 'nitric-oxide-2', atoms: NO, place: -0.5 },
      { name: 'carbon-monoxide-2', atoms: CO, place: -1.5 },
    ],
    after: [
      { name: 'carbon-dioxide-1', atoms: CO2, place: 1.2 },
      { name: 'nitrogen', atoms: ['N', 'N'], place: 0 },
      { name: 'carbon-dioxide-2', atoms: CO2, place: -1.2 },
    ],
  },
  {
    row: -1,
    x: 0.042,
    at: 0.62,
    before: [
      { name: 'oxygen-1', atoms: O2, place: 1.65 },
      { name: 'unburnt-fuel', atoms: ['H', 'H', 'C', 'C', 'H', 'H'], place: 0.5 },
      { name: 'oxygen-2', atoms: O2, place: -0.65 },
      { name: 'oxygen-3', atoms: O2, place: -1.6 },
    ],
    after: [
      { name: 'carbon-dioxide-3', atoms: CO2, place: 1.65 },
      { name: 'water-1', atoms: H2O, place: 0.55 },
      { name: 'carbon-dioxide-4', atoms: CO2, place: -0.55 },
      { name: 'water-2', atoms: H2O, place: -1.65 },
    ],
  },
]

const SPACING = 0.0142
const { min, max } = Math
const smooth = (t: number) => {
  const u = min(max(t, 0), 1)
  return u * u * (3 - 2 * u)
}

/** Where a molecule is when the cycle stands at `phase`, from 0 to 1, or null when it is not there. */
export function placeOf(
  { row, x, at }: Reaction,
  { place }: Molecule,
  side: 'before' | 'after',
  phase: number,
): { x: number; y: number } | null {
  if (side === 'before' ? phase >= at : phase < at) return null
  // They come in together, slow down at the metal, and leave together.
  const middle =
    side === 'before'
      ? ENDS.from + (x - ENDS.from) * (1 - (1 - phase / at) ** 1.3)
      : x + (ENDS.to - x) * ((phase - at) / (1 - at)) ** 1.3
  const here = middle + place * SPACING
  // In the narrow pipes they are close to the middle, and in the honeycomb in their own channel.
  const open = smooth((here - ENDS.from) / (FRONT.from - 0.01 - ENDS.from))
  const close = smooth((ENDS.to - here) / (ENDS.to - REAR.to - 0.01))
  return { x: here, y: row * CELL * min(open, close) }
}
