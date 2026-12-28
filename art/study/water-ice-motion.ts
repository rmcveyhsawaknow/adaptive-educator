// Where the molecules of a small piece of ice are, and where they go when it melts. All lengths are in ångströms, a
// tenth of a millionth of a millimeter. No three.js here, so that the tests can read it.

export type Point = readonly [x: number, y: number, z: number]
const add = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const minus = (a: Point, b: Point): Point => add(a, b, -1)
const times = (a: Point, k: number): Point => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const length = (a: Point) => Math.hypot(...a)
const unit = (a: Point) => times(a, 1 / length(a))
export const apart = (a: Point, b: Point) => length(minus(a, b))

/** From one oxygen to the next in ice, from oxygen to hydrogen in a molecule, and the angle in the molecule. */
export const ICE = { neighbor: 2.76, bond: 0.958, angle: 104.5 } as const

/** Random numbers that are the same each time. */
function numbers(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The crystal is turned a little, so that nothing hides straight behind something else. */
const TILT = { x: 0.2, y: 0.27, z: 0.14 }
function tilt([x, y, z]: Point): Point {
  const turn = (a: number, b: number, by: number) => [
    a * Math.cos(by) - b * Math.sin(by),
    a * Math.sin(by) + b * Math.cos(by),
  ]
  ;[x, y] = turn(x, y, TILT.z) as [number, number]
  ;[z, x] = turn(z, x, TILT.y) as [number, number]
  ;[y, z] = turn(y, z, TILT.x) as [number, number]
  return [x, y, z]
}

/** The oxygens of a piece of ordinary ice, the middle one first. Their rings of six make open channels along z. */
function lattice(): Point[] {
  const a = (ICE.neighbor * Math.sqrt(8)) / Math.sqrt(3)
  const c = (ICE.neighbor * 8) / 3
  const cell = [
    [1 / 3, 1 / 3, 0],
    [2 / 3, 2 / 3, 1 / 2],
    [1 / 3, 1 / 3, 3 / 8],
    [2 / 3, 2 / 3, 7 / 8],
  ] as const
  const all: Point[] = []
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++)
      for (let k = -2; k <= 2; k++)
        for (const [u, v, w] of cell)
          all.push([a * (u + i + (v + j) / 2), (a * (v + j) * Math.sqrt(3)) / 2, c * (w + k)])
  const middle = all.reduce((best, each) => (length(each) < length(best) ? each : best))
  let kept = all
    .map((each) => minus(each, middle))
    .filter(([x, y, z]) => Math.hypot(x, y) < 5.3 && z > -3.8 && z < 3.8)
  const near = (one: Point) =>
    kept.filter((other) => Math.abs(apart(one, other) - ICE.neighbor) < 0.1).length
  // A molecule that hangs on by one bond looks lost
  for (let i = 0; i < 3; i++) kept = kept.filter((one) => near(one) >= 2)
  return kept.map(tilt).sort((p, q) => length(p) - length(q))
}

const OXYGENS = lattice()
export const COUNT = OXYGENS.length
const NEAR = OXYGENS.map((one) =>
  OXYGENS.flatMap((other, i) => (Math.abs(apart(one, other) - ICE.neighbor) < 0.1 ? [i] : [])),
)
/** The four molecules around the middle one. */
export const NEIGHBORS = NEAR[0]!

/** Gives each hydrogen bond one hydrogen, and each oxygen two: the rules that every piece of ice keeps. */
function hydrogenBonds(): [from: number, to: number][] {
  const pairs = NEAR.flatMap((list, i) => list.flatMap((j) => (i < j ? [[i, j] as const] : [])))
  for (let seed = 1; ; seed++) {
    const random = numbers(seed)
    const gives = OXYGENS.map(() => 0)
    const takes = OXYGENS.map(() => 0)
    const made: [number, number][] = []
    for (const [i, j] of pairs) {
      const [from, to] = random() < 0.5 ? [i, j] : [j, i]
      const fits = (p: number, q: number) => gives[p]! < 2 && takes[q]! < 2
      const way = fits(from, to) ? [from, to] : fits(to, from) ? [to, from] : undefined
      if (!way) break
      gives[way[0]!]!++
      takes[way[1]!]!++
      made.push(way as [number, number])
    }
    if (made.length === pairs.length) return made
  }
}
/** Each runs from the molecule that gives the hydrogen to the one that takes it. */
export const BONDS = hydrogenBonds()

export interface Molecule {
  oxygen: Point
  hydrogens: readonly [Point, Point]
  /** Where its two pairs of electrons without a bond point to. */
  pairs: readonly [Point, Point]
}

/** The directions around an oxygen that its neighbors leave free, so that all four stand like the corners of a pyramid. */
function free(taken: readonly Point[]): Point[] {
  const all = [...taken]
  while (all.length < 4) {
    // The best of many directions: as far as possible from the ones that are taken
    let best: Point = [0, 0, 1]
    let most = Infinity
    for (let i = 0; i < 4000; i++) {
      const up = 1 - (2 * (i + 0.5)) / 4000
      const around = i * Math.PI * (3 - Math.sqrt(5))
      const out = Math.sqrt(1 - up * up)
      const each: Point = [out * Math.cos(around), out * Math.sin(around), up]
      const miss = Math.max(...all.map((one) => Math.abs(dot(one, each) + 1 / 3)))
      if (miss < most) [best, most] = [each, miss]
    }
    all.push(best)
  }
  return all.slice(taken.length)
}

/** Two arms of a molecule around a middle direction, with the true angle between them. */
function arms(a: Point, b: Point, angle: number): [Point, Point] {
  const middle = unit(add(a, b))
  const side = unit(minus(a, b))
  const half = (angle * Math.PI) / 360
  const arm = (s: number) => add(times(middle, Math.cos(half)), side, s * Math.sin(half))
  return [arm(1), arm(-1)]
}

function molecule(i: number): Molecule {
  const oxygen = OXYGENS[i]!
  const to = (j: number) => unit(minus(OXYGENS[j]!, oxygen))
  const gives = BONDS.flatMap(([from, other]) => (from === i ? [to(other)] : []))
  const takes = BONDS.flatMap(([other, from]) => (from === i ? [to(other)] : []))
  const rest = free([...gives, ...takes])
  while (gives.length < 2) gives.push(rest.shift()!)
  while (takes.length < 2) takes.push(rest.shift()!)
  const [a, b] = arms(gives[0]!, gives[1]!, ICE.angle)
  return {
    oxygen,
    hydrogens: [add(oxygen, a, ICE.bond), add(oxygen, b, ICE.bond)],
    pairs: arms(takes[0]!, takes[1]!, 114),
  }
}
export const SOLID: readonly Molecule[] = OXYGENS.map((_, i) => molecule(i))

/** Turns a point around an axis through zero. */
function spin(p: Point, axis: Point, by: number): Point {
  const along = times(axis, dot(axis, p) * (1 - Math.cos(by)))
  return add(add(times(p, Math.cos(by)), cross(axis, p), Math.sin(by)), along)
}

/** The same molecules in liquid water: a little closer together, turned, and in no order. */
function melted(seed: number): Molecule[] {
  const random = numbers(seed)
  const near = (k: number): Point => times([random() - 0.5, random() - 0.5, random() - 0.5], 2 * k)
  let places: Point[] = OXYGENS.map((one, i) => (i ? add(times(one, 0.965), near(0.55)) : one))
  for (let round = 0; round < 400; round++) {
    const pull = round < 300 ? 0.0005 : 0
    places = places.map((one, i) => {
      if (!i) return one
      let next = times(one, 1 - pull)
      places.forEach((other, j) => {
        const d = apart(one, other)
        if (j !== i && d < 2.78) next = add(next, unit(minus(one, other)), (2.78 - d) * 0.45)
      })
      return next
    })
  }
  return SOLID.map(({ oxygen, hydrogens, pairs }, i) => {
    const axis = unit(near(1))
    const by = i ? 0.12 + random() * 0.4 : 0.15
    const turn = (p: Point) => spin(p, axis, by)
    const place = (h: Point) => add(places[i]!, turn(minus(h, oxygen)))
    return {
      oxygen: places[i]!,
      hydrogens: [place(hydrogens[0]), place(hydrogens[1])],
      pairs: [turn(pairs[0]), turn(pairs[1])],
    }
  })
}
export const LIQUID: readonly Molecule[] = melted(6)

/** Which hydrogen of a molecule points to another molecule. */
export const giver = (all: readonly Molecule[], [from, to]: readonly [number, number]) => {
  const [a, b] = all[from]!.hydrogens
  return apart(a, all[to]!.oxygen) < apart(b, all[to]!.oxygen) ? a : b
}
/** If a hydrogen bond still holds: the hydrogen is near the other oxygen, and points at it. */
export function holds(all: readonly Molecule[], bond: readonly [number, number]): boolean {
  const hydrogen = giver(all, bond)
  const [from, to] = [all[bond[0]]!.oxygen, all[bond[1]]!.oxygen]
  return (
    apart(from, to) < 3.4 &&
    dot(unit(minus(hydrogen, from)), unit(minus(to, from))) > Math.cos((35 * Math.PI) / 180)
  )
}

/** One ring of six that the middle molecule belongs to, in order, and the middle of the ring. */
export const RING: readonly number[] = (() => {
  const walk = (path: number[]): number[][] => {
    const last = path.at(-1)!
    if (path.length === 6) return NEAR[last]!.includes(path[0]!) ? [path] : []
    return NEAR[last]!.filter((next) => !path.includes(next)).flatMap((next) => walk([...path, next]))
  }
  const along = tilt([0, 0, 1])
  // The rings that face the learner have a flat look along z: all six lie at about the same depth
  const depth = (ring: number[]) => {
    const at = ring.map((i) => dot(OXYGENS[i]!, along))
    return Math.max(...at) - Math.min(...at)
  }
  const middle = (ring: number[]) => ring.reduce((sum, i) => sum + OXYGENS[i]![0], 0)
  return walk([0]).sort((p, q) => depth(p) - depth(q) || middle(q) - middle(p))[0]!
})()
export const CHANNEL = {
  middle: times(
    RING.reduce<Point>((sum, i) => add(sum, OXYGENS[i]!), [0, 0, 0]),
    1 / 6,
  ),
  along: tilt([0, 0, 1]),
}

const between = (x: number, from: number, to: number) => Math.min(Math.max((x - from) / (to - from), 0), 1)
const soft = (t: number) => t * t * (3 - 2 * t)
const inCycle = (phase: number) => phase - Math.floor(phase)
const MELT = [0.55, 0.74] as const
const FREEZE = [0.88, 0.985] as const

/** 0 for ice and 1 for liquid water. */
export function liquid(phase: number): number {
  const now = inCycle(phase)
  return soft(between(now, ...MELT)) * (1 - soft(between(now, ...FREEZE)))
}

/** The molecules are never still. They shake a little in ice, and more in the liquid. */
export const shake = (phase: number) => Math.sin(phase * 2 * Math.PI * 24) * (0.35 + 0.65 * liquid(phase))
/** Which way each molecule shakes, and how far at most. */
export const SHAKES: readonly Point[] = (() => {
  const random = numbers(3)
  return OXYGENS.map(() => times(unit([random() - 0.5, random() - 0.5, random() - 0.5]), 0.16))
})()
