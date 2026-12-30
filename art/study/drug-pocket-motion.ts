// A protein with a deep pocket, and what goes in and out of it. No three.js. Lengths are in millimeters of the
// model, with y up, the pocket around the y axis and the cut at z = 0. One ångström is ANGSTROM millimeters.
// Parts, steps and texts are in content/models/drug-pocket.json.
const { max, min, hypot, sin, PI } = Math

export type Place = readonly [number, number, number]

export const ANGSTROM = 2.4
/** Half of the protein along x and z, and along y. */
export const [WIDE, TALL] = [57, 50]
/** The pocket: its mouth and its floor, with the radius of each. It is 15 ångströms deep and wide. */
export const POCKET = { mouth: 47, wide: 18, floor: 11, narrow: 7 } as const
export const ZINC: Place = [0, 14, 0]

const clamp = (n: number, low = 0, high = 1) => min(max(n, low), high)
export const smooth = (share: number) => {
  const t = clamp(share)
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export const between = (phase: number, from: number, to: number) => clamp((phase - from) / (to - from))

/** The radius of the pocket at a height. */
export const radiusAt = (y: number) =>
  mix(POCKET.narrow, POCKET.wide, clamp((y - POCKET.floor) / (POCKET.mouth - POCKET.floor)))

export type Element = 'carbon' | 'oxygen' | 'nitrogen' | 'sulfur' | 'hydrogen'
export type Atom = readonly [Element, Place]
export interface Molecule {
  atoms: readonly Atom[]
  bonds: readonly (readonly [number, number])[]
}
/** The radius of each ball. */
export const BALLS: Record<Element, number> = {
  carbon: 2.1,
  oxygen: 2.1,
  nitrogen: 2.1,
  sulfur: 2.6,
  hydrogen: 1.3,
}

const ring = (n: number): Atom => {
  const turn = PI / 6 + (n * PI) / 3
  return ['carbon', [0.6 + 3.4 * Math.cos(turn), 15.6 + 3.4 * sin(turn), 0]]
}
/** The drug, with the nitrogen of its head at 0. Its tail leans to the greasy side, where x is below 0. */
export const DRUG: Molecule = {
  atoms: [
    ['nitrogen', [0, 0, 0]],
    ['sulfur', [0.8, 3.9, 0]],
    ['oxygen', [4.2, 4.6, 0.8]],
    ['oxygen', [-1.6, 5.3, 2.9]],
    ...[0, 1, 2, 3, 4, 5].map(ring),
    ['carbon', [-2, 22.6, 0]],
    ['carbon', [-5.4, 24.2, 0.4]],
    ['hydrogen', [-2, -1.6, 0.4]],
  ],
  bonds: [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 8],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 8],
    [8, 9],
    [9, 4],
    [5, 10],
    [10, 11],
    [0, 12],
  ],
}
export const CARBON_DIOXIDE: Molecule = {
  atoms: [
    ['carbon', [0, 0, 0]],
    ['oxygen', [-3.4, 0, 0]],
    ['oxygen', [3.4, 0, 0]],
  ],
  bonds: [
    [0, 1],
    [0, 2],
  ],
}
export const BICARBONATE: Molecule = {
  atoms: [
    ['carbon', [0, 0, 0]],
    ['oxygen', [-3.1, 1.6, 0]],
    ['oxygen', [3.1, 1.6, 0]],
    ['oxygen', [0, -3.5, 0]],
    ['hydrogen', [2, -4.8, 0]],
  ],
  bonds: [
    [0, 1],
    [0, 2],
    [0, 3],
    [3, 4],
  ],
}
export const WATER: Molecule = {
  atoms: [
    ['oxygen', [0, 0, 0]],
    ['hydrogen', [-2, 1.4, 0]],
    ['hydrogen', [2, 1.4, 0]],
  ],
  bonds: [
    [0, 1],
    [0, 2],
  ],
}
/** Where the head of the drug and the water sit on the zinc: 2 ångströms from its middle. */
export const SEAT: Place = [0, ZINC[1] + 2 * ANGSTROM, 0]

export interface Moment {
  at: Place
  /** 0 when it is not there. */
  size: number
  /** How far it is turned in the plane of the cut, in radians. */
  turn: number
}
/** A line of places with the moment of each. The first and the last hold before and after. */
type Way = readonly (readonly [number, Place, number?])[]
function along(way: Way, phase: number): Omit<Moment, 'size'> {
  let i = 0
  while (i < way.length - 2 && phase > way[i + 1]![0]) i++
  const [a, b] = [way[i]!, way[i + 1]!]
  const t = smooth(between(phase, a[0], b[0]))
  return {
    at: [mix(a[1][0], b[1][0], t), mix(a[1][1], b[1][1], t), mix(a[1][2], b[1][2], t)],
    turn: mix(a[2] ?? 0, b[2] ?? 0, t),
  }
}
/** The moment when water and carbon dioxide become bicarbonate. */
const CHANGE = 0.19
const FAR = 88
const WAYS = {
  in: [
    [0.02, [14, FAR, 4], 0.9],
    [0.1, [5, 50, 1], 0.5],
    [CHANGE, [1, SEAT[1] + 6, 0], 0.15],
  ],
  out: [
    [CHANGE, [0, SEAT[1] + 4.5, 0]],
    [0.26, [2, 46, 0.5], 0.4],
    [0.33, [-16, FAR, 3], 1.2],
  ],
  drug: [
    [0.35, [22, FAR, 3], -0.7],
    [0.43, [3, 42, 0], -0.22],
    [0.51, SEAT],
    [0.79, SEAT],
    [0.87, [2, 40, 0], -0.15],
    [0.97, [-24, FAR, 3], 0.7],
  ],
  blocked: [
    [0.6, [22, FAR, 4], 1],
    [0.69, [5, 54, 0.5], 0.2],
    [0.78, [26, FAR, 4], -0.8],
  ],
  back: [
    [0.27, [13, 58, 2], 0.6],
    [0.35, SEAT],
    [0.43, SEAT],
    [0.5, [15, 62, 2], -0.8],
  ],
  again: [
    [0.9, [13, 58, 2], 0.6],
    [0.985, SEAT],
  ],
} satisfies Record<string, Way>
const shown = (phase: number, from: number, to: number) =>
  min(between(phase, from, from + 0.015), 1 - between(phase, to - 0.015, to))

export type Guest = 'in' | 'out' | 'drug' | 'blocked' | 'water'
export function guestAt(guest: Guest, phase: number): Moment {
  switch (guest) {
    case 'in':
      return { ...along(WAYS.in, phase), size: shown(phase, 0.02, CHANGE + 0.01) }
    case 'out':
      return { ...along(WAYS.out, phase), size: shown(phase, CHANGE - 0.005, 0.33) }
    case 'drug':
      return { ...along(WAYS.drug, phase), size: shown(phase, 0.35, 0.97) }
    case 'blocked':
      return { ...along(WAYS.blocked, phase), size: shown(phase, 0.6, 0.78) }
    case 'water': {
      // It is used up at the change. New water comes, makes room for the drug, and comes back when the drug has left
      if (phase < 0.24)
        return { at: SEAT, turn: 0, size: 1 - between(phase, CHANGE - 0.005, CHANGE + 0.01) }
      if (phase < 0.55) return { ...along(WAYS.back, phase), size: shown(phase, 0.27, 0.5) }
      return { ...along(WAYS.again, phase), size: between(phase, 0.9, 0.915) }
    }
  }
}
/** How much of the hydrogen bond can be seen: only while the drug sits on the zinc. */
export const bondAt = (phase: number) => min(between(phase, 0.51, 0.53), 1 - between(phase, 0.77, 0.79))
/** The dots of the bond, from an oxygen of the head to the polar wall. */
export const DOTS: readonly Place[] = [0, 1, 2].map((n) => [7.1 + n * 1.35, SEAT[1] + 4.8 + 0.1 * n, 0.8])

/** Where the atoms of a guest are at a moment. */
export function atomsAt(molecule: Molecule, { at, turn }: Moment): { place: Place; ball: number }[] {
  const [c, s] = [Math.cos(turn), sin(turn)]
  return molecule.atoms.map(([element, [x, y, z]]) => ({
    place: [at[0] + c * x - s * y, at[1] + s * x + c * y, at[2] + z],
    ball: BALLS[element],
  }))
}
export const gap = (a: Place, b: Place) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
