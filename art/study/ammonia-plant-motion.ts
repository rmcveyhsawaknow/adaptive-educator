// How the gas goes round in the small ammonia plant. Lengths in meters, all in the plane of the cut. No three.js. The
// parts, steps and texts are in content/models/ammonia-plant.json.

/** Where things stand. The gas pipe on top runs through the pump to the reactor. */
export const TOP = 0.207
export const REACTOR = { x: -0.1, from: 0.045, to: 0.185, inner: 0.027 }
export const COOLER = { y: 0.08, from: -0.035, to: 0.045, inner: 0.017 }
export const DRUM = { x: 0.09, from: 0.03, to: 0.125, inner: 0.021 }
export const PUMP = { x: 0, inner: 0.014 }
export const FEED = -0.152
/** The three layers of iron, from the lowest one up. The gas reacts at the middle one. */
export const BEDS = [0.069, 0.106, 0.143]
export const LIQUID = { low: 0.054, high: 0.0575 }

/** When the bonds break, when new ones have formed, and when the ammonia turns liquid and falls. */
export const BREAK = 0.3
export const FORM = 0.42
export const WET = 0.7
export const DROP = 0.8

export type Spot = readonly [number, number]
const { min, max } = Math
const smooth = (t: number) => {
  const u = min(max(t, 0), 1)
  return u * u * (3 - 2 * u)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** A place on a way that has a moment at each corner. */
export function along(way: readonly (readonly [number, number, number])[], phase: number): Spot {
  if (phase <= way[0]![0]) return [way[0]![1], way[0]![2]]
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i]!, way[i + 1]!]
    if (phase <= b[0]) {
      const t = (phase - a[0]) / (b[0] - a[0])
      return [mix(a[1], b[1], t), mix(a[2], b[2], t)]
    }
  }
  const last = way.at(-1)!
  return [last[1], last[2]]
}

const MIDDLE = BEDS[1]! + 0.0125
/** From the reactor through the cooler to the drum. `late` puts a molecule behind the others in the pipes. */
const onward = (from: number, side: number, up: number): [number, number, number][] => [
  [from, REACTOR.x + side, MIDDLE + up],
  [from + 0.035, REACTOR.x + side, REACTOR.from + 0.016],
  [from + 0.045, REACTOR.x, REACTOR.from],
  [from + 0.055, REACTOR.x, 0.03],
  [from + 0.08, -0.055, 0.03],
  [from + 0.11, -0.055, COOLER.y],
  [from + 0.125, COOLER.from, COOLER.y],
]

export interface Molecule {
  name: string
  kind: 'nitrogen' | 'hydrogen'
  /** Its place in the row, and its place to the side in the reactor. */
  row: number
  side: number
  up: number
}
const batch = (name: string, flip: number): Molecule[] => [
  { name: `${name}-nitrogen`, kind: 'nitrogen', row: 0, side: flip * 0.004, up: 0 },
  { name: `${name}-hydrogen-1`, kind: 'hydrogen', row: 1, side: flip * 0.012, up: 0.001 },
  { name: `${name}-hydrogen-2`, kind: 'hydrogen', row: 2, side: flip * 0.0195, up: 0 },
  { name: `${name}-hydrogen-3`, kind: 'hydrogen', row: 3, side: flip * 0.0125, up: 0.0085 },
]
/** This nitrogen and hydrogen comes in new, and it reacts. */
export const FRESH = batch('fresh', -1)
/** And this gas goes round once more without reacting. */
export const AGAIN = batch('again', 1)

const LAG = 0.01

/** New gas, from the pipe on the left to the iron. */
export function freshAt({ row, side, up }: Molecule, phase: number): Spot | null {
  const late = row * LAG
  if (phase < 0.02 + late || phase >= BREAK) return null
  return along(
    [
      [0.02 + late, FEED + 0.006, TOP],
      [0.11 + late, REACTOR.x, TOP],
      [0.14 + late, REACTOR.x, REACTOR.to],
      [0.165 + late, REACTOR.x + side, REACTOR.to - 0.016],
      [0.25, REACTOR.x + side, MIDDLE + up],
    ],
    phase,
  )
}

/** The gas that goes round: down through the iron, through the cooler, up from the drum and back to the start. */
export function againAt({ row, side, up }: Molecule, phase: number): Spot {
  const late = row * LAG
  const start = 0.46 + late
  const height = [0.012, 0.004, -0.004, -0.011][row]!
  const way: [number, number, number][] = [
    [0.07 + late, REACTOR.x, TOP],
    [0.15 + late, REACTOR.x, REACTOR.to],
    [0.175 + late, REACTOR.x + side, REACTOR.to - 0.016],
    [0.25, REACTOR.x + side, MIDDLE + up],
    ...onward(start, side, up),
    [start + 0.15, COOLER.from + 0.016, COOLER.y + height],
    [start + 0.215, COOLER.to - 0.016, COOLER.y + height],
    [start + 0.235, COOLER.to, COOLER.y],
    [start + 0.255, DRUM.x - 0.01, COOLER.y + 0.004],
    [start + 0.285, DRUM.x, DRUM.to - 0.012],
    [start + 0.3, DRUM.x, DRUM.to],
    [start + 0.36, DRUM.x, TOP],
    [start + 0.42, PUMP.x + 0.006, TOP],
    [1.07 + late, REACTOR.x, TOP],
  ]
  return along(way, phase < 0.07 + late ? phase + 1 : phase)
}

/** The loose atoms on the iron: two of nitrogen, six of hydrogen, and in which ammonia molecule each ends up. */
export const ATOMS = [
  ...[0, 1].map((to) => ({
    name: `atom-nitrogen-${to + 1}`,
    kind: 'nitrogen' as const,
    from: 0,
    end: to * 2 - 1,
    to,
  })),
  ...[1, 2, 3].flatMap((from, k) =>
    [0, 1].map((half) => ({
      name: `atom-hydrogen-${k * 2 + half + 1}`,
      kind: 'hydrogen' as const,
      from,
      end: half * 2 - 1,
      to: (k * 2 + half) % 2,
      corner: k,
    })),
  ),
]
/** Where the hydrogen atoms sit around the nitrogen in ammonia. */
export const CORNERS: readonly Spot[] = [
  [-0.0032, -0.0021],
  [0, -0.0037],
  [0.0032, -0.0021],
]
const AMMONIA_SPOT = [-0.006, -0.017]
/** Half of the length of a bond, for the pair of atoms in a molecule of nitrogen or hydrogen. */
export const HALF = { nitrogen: 0.0021, hydrogen: 0.0015 }

export function atomAt(atom: (typeof ATOMS)[number], phase: number): Spot | null {
  if (phase < BREAK || phase >= FORM) return null
  const molecule = FRESH[atom.from]!
  const start: Spot = [REACTOR.x + molecule.side + atom.end * HALF[atom.kind], MIDDLE + molecule.up]
  // Apart on the iron, in one row, then together as ammonia
  const order = ATOMS.indexOf(atom)
  const free: Spot = [REACTOR.x - 0.0205 + order * 0.0036, MIDDLE - 0.0015 + (order % 2) * 0.0065]
  const corner = 'corner' in atom ? CORNERS[atom.corner]! : ([0, 0] as const)
  const goal: Spot = [REACTOR.x + AMMONIA_SPOT[atom.to]! + corner[0], MIDDLE + 0.002 + corner[1]]
  const out = smooth((phase - BREAK) / 0.035)
  const back = smooth((phase - 0.37) / 0.045)
  const at = (i: 0 | 1) => mix(mix(start[i], free[i], out), goal[i], back)
  return [at(0), at(1)]
}

/** One of the two molecules of ammonia, from the iron to the cooler, where it turns into a part of a drop. */
export function ammoniaAt(which: number, phase: number): Spot | null {
  if (phase < FORM || phase >= WET) return null
  const start = 0.47 + which * LAG
  return along(
    [
      ...onward(start, AMMONIA_SPOT[which]!, 0.002),
      [start + 0.15, COOLER.from + 0.016, COOLER.y - 0.004 + which * 0.008],
      [WET, COOLER.to - 0.024 + which * 0.01, COOLER.y - 0.006],
    ],
    phase,
  )
}

/** A drop, from the cooler into the liquid. */
export function dropAt(which: number, phase: number): Spot | null {
  const late = (1 - which) * LAG
  if (phase < WET || phase >= DROP + late) return null
  return along(
    [
      [WET, COOLER.to - 0.024 + which * 0.01, COOLER.y - 0.006],
      [0.725 + late, COOLER.to, COOLER.y - 0.002],
      [0.75 + late, DRUM.x - 0.016, COOLER.y - 0.003],
      [DROP + late, DRUM.x - 0.012, LIQUID.low],
    ],
    phase,
  )
}

/** The height of the liquid. It rises with the drops, and runs off through the tap. */
export const liquidAt = (phase: number) =>
  mix(LIQUID.low, LIQUID.high, smooth((phase - DROP) / 0.03) - smooth((phase - 0.93) / 0.06))
/** The tap is open while the liquid runs off. */
export const tapAt = (phase: number) => smooth((phase - 0.9) / 0.02) - smooth((phase - 0.98) / 0.018)
