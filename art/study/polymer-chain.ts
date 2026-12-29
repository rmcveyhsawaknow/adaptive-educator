// A chain of polyethylene that grows by one ethylene molecule after the other. Below it, a piece of the plastic, with
// chains that are folded in order and chains that are tangled. The cut takes away the front of that piece.
// How the molecules join is in polymer-chain-motion.ts.
import { Curve, CylinderGeometry, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, turned, vector, workshop, type Point } from './parts.ts'
import {
  ADDED,
  bondAt,
  electronAt,
  FREE,
  JOINED,
  LEAN,
  PITCH,
  sizeAt,
  START,
  U,
  unitsAt,
  wayAt,
  type Unit,
} from './polymer-chain-motion.ts'

const { PI, cos, sin } = Math
const COLORS = {
  carbon: 0x3b4147,
  hydrogen: 0xc3d3dc,
  bond: 0xa7adb1,
  second: 0xf0b429,
  electron: 0xd6452f,
  bracket: 0x2f7f6f,
  plastic: 0xe9e7dd,
  ordered: 0x3f86c4,
  tangled: 0xd98a4a,
  one: 0x8a2f6f,
  board: 0x5a4a3c,
}
const R = { carbon: 0.42, hydrogen: 0.3, bond: 0.11 }
/** Two bonds side by side lie this far from the middle. */
const APART = 0.21

const BOARD = 0.012
/** The heights of the chain and of the row of free molecules */
export const CHAIN_Y = 0.123
const ROW_Y = 0.19
/** The middle of unit `k` of the chain */
const unitX = (k: number) => (k - (START + ADDED - 1) / 2) * PITCH * U
/** The free molecules. The first one stays, the others join the chain. */
const ROW = [-0.106, -0.052, 0.002, 0.054, 0.106]
/** Seen from the front, a free molecule lies flat. */
const FLAT = turned('x', PI / 2)
const INCLINED = turned('z', LEAN)

const mapped = (from: Point, to: Point) => ({ from: vector(from), to: vector(to) })

/** A way straight from point to point. A tube along it has one ring at each point. */
class Way extends Curve<Vector3> {
  readonly points: readonly Vector3[]
  constructor(points: readonly Vector3[]) {
    super()
    this.points = points
  }
  override getPoint(t: number, target = new Vector3()) {
    const at = Math.min(Math.max(t, 0), 1) * (this.points.length - 1)
    const i = Math.min(Math.floor(at), this.points.length - 2)
    return target.lerpVectors(this.points[i]!, this.points[i + 1]!, at - i)
  }
  override getPointAt(t: number, target?: Vector3) {
    return this.getPoint(t, target)
  }
  override getTangentAt(t: number, target?: Vector3) {
    return this.getTangent(t, target)
  }
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, block, tube } = workshop(tier)
  const sphere = (r: number) => new SphereGeometry(r * U, by(8, 18, 30), by(5, 13, 22))
  const rod = (from: Vector3, to: Vector3, r = R.bond) => {
    const along = to.clone().sub(from)
    return new CylinderGeometry(r * U, r * U, along.length(), by(5, 10, 16))
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize()))
      .translate(...from.clone().add(to).multiplyScalar(0.5).toArray())
  }
  const m = (point: Point) => vector(point).multiplyScalar(U)
  type Place = (point: Vector3) => Vector3
  const placed =
    (rotation: Quaternion, x: number, y: number): Place =>
    (p) =>
      p
        .clone()
        .applyQuaternion(rotation)
        .add(new Vector3(x, y, 0))

  body('board')(block(0.27, BOARD - 0.0002, 0.1, 0.003).translate(0, BOARD / 2, 0), 'paint', COLORS.board)

  // --- Molecules that stay: the first units of the chain and one free molecule
  const still = {
    carbon: body('carbon', 'carbon', true),
    hydrogen: body('hydrogen', 'hydrogen', true),
    bonds: body('single-bonds', 'single-bonds', true),
  }
  const draw = (unit: Unit, place: Place, shift = 0) => {
    const beside = new Vector3(0, 0, -shift * U)
    const [a, b] = unit.carbons.map(m) as [Vector3, Vector3]
    for (const c of [a, b])
      still.carbon(sphere(R.carbon).translate(...place(c).toArray()), 'spark', COLORS.carbon, {
        smooth: true,
      })
    unit.hydrogens.forEach((h, i) => {
      still.hydrogen(sphere(R.hydrogen).translate(...place(m(h)).toArray()), 'spark', COLORS.hydrogen, {
        smooth: true,
      })
      still.bonds(rod(place(i < 2 ? a : b), place(m(h))), 'plastic', COLORS.bond)
    })
    still.bonds(rod(place(a.clone().add(beside)), place(b.clone().add(beside))), 'plastic', COLORS.bond)
  }
  const inChain = (k: number) => placed(INCLINED, unitX(k), CHAIN_Y)
  for (let k = 0; k < START; k++) {
    draw(JOINED, inChain(k))
    // To the unit before it. The first one is where the rest of the chain is left out
    const own = inChain(k)(m(JOINED.carbons[0]))
    const before = inChain(k - 1)(m(JOINED.carbons[1]))
    still.bonds(rod(k ? before : before.lerp(own, 0.35), own), 'plastic', COLORS.bond)
  }
  const free = placed(FLAT, ROW[0]!, ROW_Y)
  draw(FREE, free, APART)
  const second = (place: Place) => {
    const [a, b] = FREE.carbons.map(m) as [Vector3, Vector3]
    const beside = new Vector3(0, 0, APART * U)
    return rod(place(a.add(beside)), place(b.add(beside)))
  }
  // Seen from the front, the two bonds lie one above the other
  body('second-bond', 'second-bond', true)(second(free), 'spark', COLORS.second)

  // --- Brackets under one unit of the chain and under the free molecule
  const bracket = body('bracket', 'bracket', true)
  for (const [x, y] of [
    [unitX(1), CHAIN_Y - 0.0285],
    [ROW[0]!, ROW_Y - 0.026],
  ] as const) {
    bracket(block(PITCH * U * 0.92, 0.0016, 0.003, 0.0006).translate(x, y, 0), 'paint', COLORS.bracket)
    for (const side of [-1, 1])
      bracket(
        block(0.0016, 0.006, 0.003, 0.0006).translate(x + side * PITCH * U * 0.46, y + 0.0022, 0),
        'paint',
        COLORS.bracket,
      )
  }

  // --- Molecules that join. Each is made as it is in the chain, and its first shape is that of free ethylene
  const nearest = (p: Vector3, list: { from: Vector3; to: Vector3 }[]) =>
    list.reduce((best, one) =>
      p.distanceToSquared(one.from) < p.distanceToSquared(best.from) ? one : best,
    )
  const atoms = (from: readonly Point[], to: readonly Point[]) => {
    const list = from.map((point, i) => mapped(point, to[i]!))
    for (const one of list) [one.from, one.to].forEach((p) => p.multiplyScalar(U))
    return (p: Vector3) => {
      const one = nearest(p, list)
      return p.clone().sub(one.from).add(one.to)
    }
  }
  /** Bonds are carried along by both of their ends. */
  const rods = (pairs: readonly (readonly [Vector3, Vector3, Vector3, Vector3])[]) => (p: Vector3) => {
    let best: { far: number; at: Vector3 } | undefined
    for (const [a, b, c, d] of pairs) {
      const way = b.clone().sub(a)
      const t = p.clone().sub(a).dot(way) / way.lengthSq()
      const foot = a.clone().addScaledVector(way, t)
      const far = p.distanceTo(foot) + (Math.max(-t, t - 1, 0) as number)
      if (!best || far < best.far) {
        const turn = new Quaternion().setFromUnitVectors(
          way.clone().normalize(),
          d.clone().sub(c).normalize(),
        )
        best = { far, at: p.clone().sub(foot).applyQuaternion(turn).add(c.clone().lerp(d, t)) }
      }
    }
    return best!.at
  }
  const morph = (name: string, to: (p: Vector3) => Vector3) => {
    const made: Body = bodies.find((one) => one.name === name)!
    made.morphs = [to]
  }
  const [ja, jb] = JOINED.carbons.map(m) as [Vector3, Vector3]
  const [fa, fb] = FREE.carbons.map(m) as [Vector3, Vector3]
  const beside = new Vector3(0, 0, -APART * U)
  const pairs = [
    ...JOINED.hydrogens.map(
      (h, i) => [i < 2 ? ja : jb, m(h), i < 2 ? fa : fb, m(FREE.hydrogens[i]!)] as const,
    ),
    [ja, jb, fa.clone().add(beside), fb.clone().add(beside)] as const,
  ]
  const link = rod(new Vector3(), new Vector3(1.54 * U, 0, 0))
  for (let i = 0; i < ADDED; i++) {
    const carbon = body('carbon', `carbon-${i}`)
    for (const c of JOINED.carbons)
      carbon(sphere(R.carbon).translate(...m(c).toArray()), 'spark', COLORS.carbon, { smooth: true })
    morph(`carbon-${i}`, atoms(JOINED.carbons, FREE.carbons))
    const hydrogen = body('hydrogen', `hydrogen-${i}`)
    for (const h of JOINED.hydrogens)
      hydrogen(sphere(R.hydrogen).translate(...m(h).toArray()), 'spark', COLORS.hydrogen, { smooth: true })
    morph(`hydrogen-${i}`, atoms(JOINED.hydrogens, FREE.hydrogens))
    const bonds = body('single-bonds', `bonds-${i}`)
    for (const [a, b] of pairs) bonds(rod(a, b), 'plastic', COLORS.bond)
    morph(`bonds-${i}`, rods(pairs))
    body('second-bond', `second-${i}`)(
      second((p) => p),
      'spark',
      COLORS.second,
    )
    body('single-bonds', `link-${i}`)(link.clone(), 'plastic', COLORS.bond)
  }
  body('growing-end')(sphere(0.2), 'spark', COLORS.electron, { smooth: true })

  // --- A piece of the plastic: a front half and a back half with walls, and the chains in it
  const [WIDE, HIGH, DEEP, WALL] = [0.21, 0.058, 0.064, 0.0025]
  const MID = BOARD + HIGH / 2
  const plastic = body('plastic')
  for (const side of [-1, 1]) {
    const half = DEEP / 2
    const z = side * (half / 2 + 0.0002)
    const wall = (w: number, h: number, d: number, x: number, y: number, at: number) =>
      plastic(block(w, h, d, 0.0002).translate(x, MID + y, at), 'plastic', COLORS.plastic)
    wall(WIDE, HIGH - 0.0004, WALL, 0, 0, side * (half - WALL / 2))
    for (const end of [-1, 1]) {
      wall(WIDE, WALL, half - WALL - 0.0004, 0, end * (HIGH / 2 - WALL / 2 - 0.0002), z - (side * WALL) / 2)
      wall(
        WALL,
        HIGH - 2 * WALL,
        half - WALL - 0.0004,
        end * (WIDE / 2 - WALL / 2),
        0,
        z - (side * WALL) / 2,
      )
    }
  }
  const THICK = 0.00125
  const [ROWS, STEP, LONG] = [7, 0.0056, 0.044]
  const LOW = MID - ((ROWS - 1) / 2) * STEP
  /** A chain that runs to and fro in even folds. It begins at the lower left and ends at the upper right. */
  const folded = (from: number, z: number): Vector3[] => {
    const points: Vector3[] = []
    const bend = by(3, 6, 10)
    for (let row = 0; row < ROWS; row++) {
      const way = row % 2 ? -1 : 1
      const [a, b] = way > 0 ? [from, from + LONG] : [from + LONG, from]
      const y = LOW + row * STEP
      points.push(new Vector3(a, y, z), new Vector3((a + b) / 2, y, z), new Vector3(b, y, z))
      if (row < ROWS - 1)
        for (let k = 1; k < bend; k++) {
          const angle = (k / bend) * PI - PI / 2
          points.push(
            new Vector3(b + (way * cos(angle) * STEP) / 2, y + STEP / 2 + (sin(angle) * STEP) / 2, z),
          )
        }
    }
    return points
  }
  const along = (points: readonly Vector3[], radius: number, sides: number) =>
    new TubeGeometry(new Way(points), points.length - 1, radius, sides)
  const [LEFT, RIGHT] = [-0.096, 0.052]
  const layers = [-0.024, -0.0165, -0.009]
  const ordered = body('ordered')
  for (const z of layers)
    for (const from of [LEFT, RIGHT])
      ordered(along(folded(from, z), THICK, by(3, 8, 12)), 'plastic', COLORS.ordered)
  // The tangled chains wander through the space between, on fixed ways
  const INNER = 0.042
  const wander = (seed: number): Point[] =>
    Array.from({ length: 15 }, (_, i) => {
      const s = seed * 2.4 + i * 1.35
      return [
        INNER * sin(s * 1.3 + seed) * (0.75 + 0.25 * cos(i + seed)),
        MID + 0.017 * sin(s * 1.9 + 2 * seed),
        -0.0165 + 0.0085 * cos(s * 1.1 + 0.7 * i),
      ]
    })
  const tangled = body('tangled')
  for (let seed = 0; seed < 5; seed++)
    tangled(
      tube(smoothPath(wander(seed)), THICK, by(25, 120, 260), by(3, 7, 12)),
      'plastic',
      COLORS.tangled,
    )
  const TOP = LOW + (ROWS - 1) * STEP
  const between: Point[] = [
    [LEFT + LONG, TOP, -0.002],
    [-0.04, TOP - 0.001, -0.002],
    [-0.024, MID + 0.004, -0.004],
    [-0.018, LOW + 0.002, -0.002],
    [-0.004, LOW + 0.004, -0.004],
    [-0.006, MID + 0.006, -0.002],
    [0.008, TOP, -0.003],
    [0.018, MID + 0.004, -0.002],
    [0.022, LOW + 0.006, -0.003],
    [0.038, LOW, -0.002],
    [RIGHT, LOW, -0.002],
  ]
  body('one-chain')(
    along(
      [
        ...folded(LEFT, -0.002),
        ...smoothPath(between)
          .getSpacedPoints(by(26, 70, 130))
          .slice(1, -1),
        ...folded(RIGHT, -0.002),
      ],
      THICK * 1.3,
      by(4, 9, 14),
    ),
    'plastic',
    COLORS.one,
  )

  // --- What moves
  const chainPlace = (k: number) => new Vector3(unitX(k), CHAIN_Y, 0)
  /** The bond from the last carbon of the unit before to the first one of unit `k` */
  const linkFrom = (k: number) => inChain(k - 1)(m(JOINED.carbons[1]))
  const pose = (phase: number) => {
    const poses: Record<string, Pose> = {}
    const scale = (size: number) => new Vector3(1, 1, 1).multiplyScalar(Math.max(size, 1e-5))
    const size = sizeAt(phase)
    for (let i = 0; i < ADDED; i++) {
      const [way, bond] = [wayAt(phase, i), bondAt(phase, i)]
      const goal = chainPlace(START + i)
      // It comes from the front and from the right, and closes the last gap while the bond forms
      const near = goal.clone().add(new Vector3(0.016, 0.01, 0.006))
      const position = new Vector3(ROW[i + 1]!, ROW_Y, 0).lerp(near, way)
      position.x += 0.012 * sin(PI * way)
      position.z += 0.034 * sin(PI * way)
      position.lerp(goal, bond)
      const rotation = FLAT.clone().slerp(INCLINED, way)
      const shape = { position, rotation, scale: scale(size), morphs: [1 - bond] }
      for (const name of ['carbon', 'hydrogen', 'bonds']) poses[`${name}-${i}`] = shape
      poses[`second-${i}`] = { position, rotation, scale: scale(size * (1 - bond)) }
      poses[`link-${i}`] = {
        position: linkFrom(START + i),
        rotation: turned('z', -LEAN),
        scale: scale(size * bond),
      }
    }
    const last = unitsAt(phase)
    const out = new Vector3(cos(-LEAN), sin(-LEAN), 0).multiplyScalar(0.75 * U)
    poses['growing-end'] = { position: linkFrom(last).add(out), scale: scale(electronAt(phase)) }
    return poses
  }
  return { bodies, pose, frames: by(120, 160, 260) }
}
