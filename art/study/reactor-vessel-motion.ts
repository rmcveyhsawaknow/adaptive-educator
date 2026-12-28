// How the neutrons and the water move in the reactor vessel. Lengths in meters. No three.js. The parts, steps and
// texts are in content/models/reactor-vessel.json.

/** The bundles of fuel stand this far apart, and one row of them lies in the cut. */
export const PITCH = 0.0185
export const CORE = { from: -0.105, to: 0.045 }
export const BARREL = 0.066
export const VESSEL = 0.077
/** The height of the pipes, and where they end. */
export const PIPE = { y: 0.088, end: 0.135 }
/** How deep the control rods hang in the fuel. */
export const RODS = 0.012

export interface Point {
  x: number
  y: number
}

/** A nucleus with the numbers of its protons and of all its particles. */
export interface Nucleus {
  name: string
  protons: number
  mass: number
}

export interface Split {
  at: number
  place: Point
  uranium: Nucleus
  pieces: readonly (Nucleus & { to: Point })[]
}

const uranium = (name: string): Nucleus => ({ name, protons: 92, mass: 235 })
const split = (at: number, place: Point, name: string): Split => ({
  at,
  place,
  uranium: uranium(name),
  // Uranium and one neutron give barium, krypton and three neutrons.
  pieces: [
    { name: `${name}-barium`, protons: 56, mass: 141, to: { x: place.x - 0.012, y: place.y + 0.013 } },
    { name: `${name}-krypton`, protons: 36, mass: 92, to: { x: place.x + 0.012, y: place.y - 0.013 } },
  ],
})

export const SPLITS: readonly [Split, Split] = [
  split(0.36, { x: -PITCH, y: -0.045 }, 'uranium-1'),
  split(0.62, { x: PITCH, y: -0.022 }, 'uranium-2'),
]

export interface Neutron {
  name: string
  /** Which split sets it free, or null for the one that starts. */
  from: Split | null
  path: readonly (Point & { at: number })[]
}

const [first, second] = SPLITS
const start = (one: Split) => ({ ...one.place, at: one.at })

export const NEUTRONS: readonly Neutron[] = [
  { name: 'neutron-first', from: null, path: [{ x: -0.056, y: 0.03, at: 0.1 }, start(first)] },
  {
    name: 'neutron-slowed',
    from: first,
    // It bounces off the water between the rods, and is slower each time.
    path: [
      start(first),
      { x: 0, y: -0.09, at: 0.4 },
      { x: 0.0075, y: -0.055, at: 0.46 },
      { x: -0.002, y: -0.036, at: 0.52 },
      start(second),
    ],
  },
  { name: 'neutron-caught', from: first, path: [start(first), { x: 0, y: RODS + 0.008, at: 0.5 }] },
  { name: 'neutron-lost', from: first, path: [start(first), { x: -0.06, y: -0.095, at: 0.5 }] },
  { name: 'neutron-4', from: second, path: [start(second), { x: 0.058, y: 0.02, at: 0.76 }] },
  { name: 'neutron-5', from: second, path: [start(second), { x: 0.054, y: -0.075, at: 0.76 }] },
  { name: 'neutron-6', from: second, path: [start(second), { x: 0, y: RODS + 0.014, at: 0.76 }] },
]

const { min, max, hypot } = Math
const smooth = (t: number) => {
  const u = min(max(t, 0), 1)
  return u * u * (3 - 2 * u)
}

/** Where a neutron is when the cycle stands at `phase`, from 0 to 1, or null when it is not there. */
export function neutronAt({ path }: Neutron, phase: number): Point | null {
  if (phase < path[0]!.at || phase >= path.at(-1)!.at) return null
  const next = path.findIndex(({ at }) => at > phase)
  const [a, b] = [path[next - 1]!, path[next]!]
  const t = (phase - a.at) / (b.at - a.at)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

/** The size of a whole nucleus: it is there until it splits, and a new one is there for the next cycle. */
export const wholeAt = ({ at }: Split, phase: number) => (phase < at ? smooth((phase + 0.02) / 0.06) : 0)

/** Where a piece is and how large, or null before the split. */
export function pieceAt({ at, place }: Split, to: Point, phase: number): (Point & { size: number }) | null {
  if (phase < at) return null
  const t = 1 - (1 - min((phase - at) / 0.1, 1)) ** 3
  return {
    x: place.x + (to.x - place.x) * (0.3 + 0.7 * t),
    y: place.y + (to.y - place.y) * (0.3 + 0.7 * t),
    size: 1 - smooth((phase - 0.93) / 0.06),
  }
}

/** The way of the cool water: in on the left, down along the wall and under the fuel. */
const between = (BARREL + VESSEL) / 2 + 0.0005
export const COOL: readonly Point[] = [
  { x: -PIPE.end, y: PIPE.y },
  { x: -between - 0.004, y: PIPE.y },
  { x: -between, y: PIPE.y - 0.006 },
  { x: -between, y: -0.115 },
  { x: -0.058, y: -0.15 },
  { x: -0.03, y: -0.158 },
  { x: -PITCH / 2, y: -0.14 },
  { x: -PITCH / 2, y: CORE.from },
]
/** The way of the hot water: up between the fuel rods and out on the right. */
export const HOT: readonly Point[] = [
  { x: PITCH * 1.5, y: CORE.from },
  { x: PITCH * 1.5, y: CORE.to + 0.012 },
  { x: 0.05, y: PIPE.y - 0.004 },
  { x: 0.062, y: PIPE.y },
  { x: PIPE.end, y: PIPE.y },
]
export const DROPS = 5
/** Each drop goes its way this many times in one cycle. */
export const TRIPS = 1

/** Where one drop of water is, and how large. It grows at the start of its way and shrinks at the end. */
export function dropAt(way: readonly Point[], index: number, phase: number): Point & { size: number } {
  const t = (phase * TRIPS + index / DROPS) % 1
  const lengths = way.slice(1).map((point, i) => hypot(point.x - way[i]!.x, point.y - way[i]!.y))
  let left = t * lengths.reduce((sum, one) => sum + one, 0)
  let i = 0
  while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!
  const [a, b] = [way[i]!, way[i + 1]!]
  const u = left / lengths[i]!
  return {
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    size: smooth(t / 0.08) * smooth((1 - t) / 0.08),
  }
}
