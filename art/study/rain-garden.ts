// A rain garden next to a house, in a block of ground. Its layers are hollow, so the cut shows their edges and the wall
// behind them, with the roots in front. Where the water is, and when, is in rain-garden-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  BOWL,
  DEEP,
  edgeAt,
  EMPTY,
  FALL,
  fallAt,
  FLOOR,
  footOf,
  frontAt,
  FULL,
  groundAt,
  GROUPS,
  heapAt,
  HEAPS,
  landAt,
  LAP,
  LAPS,
  levelAt,
  looseAt,
  mix,
  mulchAt,
  PLANTS,
  puffAt,
  PUFFS,
  rainAt,
  SAND,
  SEEP,
  seepAt,
  sipAt,
  startAt,
  stopAt,
  SIPS,
  sipSpot,
  tailAt,
  WIDE,
} from './rain-garden-motion.ts'
import { dice, insideOut, limb, type Place, sheet, smooth as curve, solidOf } from './shapes.ts'

const { PI, cos, max, min, sin } = Math
const MM = 0.001
const COLORS = {
  ground: 0x9a7350,
  grass: 0x6fa04a,
  loose: 0x5a3d2a,
  mulch: 0x8a5a36,
  chip: 0xa9764a,
  sand: 0x7fa3b8,
  wall: 0xe7dfd0,
  roof: 0x8c4a3c,
  pipe: 0xd9dde0,
  stone: 0x9b9d9f,
  blade: 0x5f9440,
  sedge: 0x7fae4e,
  stem: 0x6d9a48,
  leaf: 0x4f8a3c,
  petal: 0xb65fc0,
  heart: 0x8a4a22,
  root: 0xe6d6b6,
  water: 0x2f86d6,
  drop: 0x1f6fe0,
  dirt: 0x2f2a26,
  vapor: 0xa9d8f2,
}
type Heights = (x: number, z: number) => number

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...piece })
  }
  const roll = dice(11)
  const m = ([x, y, z]: readonly number[]): Place => [x! * MM, y! * MM, z! * MM]
  const ball = (r: number, around: number, up: number) => new SphereGeometry(r * MM, around, up)

  // --- Layers: sheets with a hollow inside ---
  const inMeters =
    (height: Heights): Heights =>
    (x, z) =>
      height(x / MM, z / MM) * MM
  const plate = (x0: number, x1: number, z: number, nx: number, nz: number, top: Heights, low: Heights) =>
    sheet([x0 * MM, x1 * MM, nx], [-z * MM, z * MM, nz], inMeters(top), inMeters(low))
  // All layers share the same spokes from the middle of the hollow, so that they do not cut into each other on a coarse
  // mesh. Some spokes point exactly at the corners of the block.
  const [rings, spokes, across] = [by(6, 14, 26), by(20, 42, 84), by(3, 7, 14)]
  const angles = Array.from({ length: spokes }, (_, k) => -PI + (k / spokes) * 2 * PI)
  for (const corner of [-1, 1].flatMap((i) => [-1, 1].map((k) => Math.atan2(k * DEEP, i * WIDE - BOWL.x))))
    angles[Math.round(((corner + PI) / (2 * PI)) * spokes) % spokes] = corner
  /** How far it is along a spoke to a share of the hollow, and to the side of the block. */
  const reach = (turn: number, edge: number) =>
    edge / Math.hypot(cos(turn) / BOWL.wide, sin(turn) / BOWL.deep)
  const side = (turn: number, inset = 0) =>
    min(
      ((cos(turn) > 0 ? WIDE : -WIDE) - BOWL.x - inset * Math.sign(cos(turn))) / (cos(turn) || 1e-9),
      (DEEP - inset) / Math.abs(sin(turn) || 1e-9),
    )
  /** A closed sheet of rings around the middle. `far` tells how far out a ring is. With a hole, it starts at ring 0. */
  const round = (
    count: number,
    far: (ring: number, turn: number) => number,
    top: Heights,
    low: Heights,
    hole = false,
  ) => {
    const places: number[] = []
    const index: number[] = []
    const start = hole ? 0 : 1
    for (const height of [top, low]) {
      if (!hole) places.push(...m([BOWL.x, height(BOWL.x, 0), 0]))
      for (let i = start; i <= count; i++)
        for (const turn of angles) {
          const [x, z] = [BOWL.x + far(i, turn) * cos(turn), far(i, turn) * sin(turn)]
          places.push(...m([x, height(x, z), z]))
        }
    }
    const under = places.length / 6
    const at = (ring: number, k: number) => (hole ? 0 : 1) + (ring - start) * spokes + (k % spokes)
    const face = (a: number, b: number, c: number) => index.push(a, c, b, under + a, under + b, under + c)
    for (let k = 0; k < spokes; k++) {
      if (!hole) face(0, at(1, k), at(1, k + 1))
      for (let i = start; i < count; i++) {
        face(at(i, k), at(i + 1, k), at(i, k + 1))
        face(at(i, k + 1), at(i + 1, k), at(i + 1, k + 1))
      }
      const [a, b] = [at(count, k), at(count, k + 1)]
      index.push(a, b, under + a, b, under + b, under + a)
      if (hole)
        index.push(
          at(0, k),
          under + at(0, k),
          at(0, k + 1),
          at(0, k + 1),
          under + at(0, k),
          under + at(0, k + 1),
        )
    }
    return solidOf(places, index)
  }
  const bowl = (edge: number) => (ring: number, turn: number) => reach(turn, (ring / rings) * edge)
  const hollow = (
    part: string,
    make: (top: Heights, low: Heights, inset: number) => BufferGeometry,
    top: Heights,
    low: Heights,
    color: number,
  ) => {
    const put = body(part, part)
    const [middle, wall]: [Heights, number] = [(x, z) => (top(x, z) + low(x, z)) / 2, 1]
    put(make(top, low, 0), 'bone', color)
    put(
      insideOut(
        make(
          (x, z) => max(top(x, z) - wall, middle(x, z)),
          (x, z) => min(low(x, z) + wall, middle(x, z)),
          wall,
        ),
      ),
      'bone',
      color,
    )
    return put
  }
  const ground = hollow(
    'ground',
    (top, low, inset) =>
      round(
        rings + across,
        (i, turn) =>
          i <= rings ? bowl(1)(i, turn) : mix(reach(turn, 1), side(turn, inset), (i - rings) / across),
        top,
        low,
      ),
    looseAt,
    () => SAND,
    COLORS.ground,
  )
  ground(
    round(
      across + 1,
      (i, turn) => (i ? mix(reach(turn, 1), side(turn, -0.2), (i - 1) / across) : reach(turn, 0.96)),
      (x, z) => groundAt(x, z) + 0.15,
      (x, z) => groundAt(x, z) - 1.6,
      true,
    ),
    'leaf',
    COLORS.grass,
  )
  hollow(
    'garden-soil',
    (top, low, inset) => round(rings, bowl(1 - 0.02 * inset), top, low),
    (x, z) => groundAt(x, z) - 0.8 * min(1, (1 - edgeAt(x, z)) * 8),
    (x, z) => min(looseAt(x, z) + by(1.6, 1, 0.8), groundAt(x, z) - 0.85 * min(1, (1 - edgeAt(x, z)) * 8)),
    COLORS.loose,
  )
  hollow(
    'groundwater',
    (top, low, inset) => plate(-WIDE + inset, WIDE - inset, DEEP - inset, 1, 1, top, low),
    () => SAND - 0.3,
    () => FLOOR,
    COLORS.sand,
  )
  const mulch = body('mulch', 'mulch')
  mulch(
    round(rings, bowl(0.97), mulchAt, (x, z) => groundAt(x, z) - 0.2),
    'bone',
    COLORS.mulch,
  )
  for (let i = 0; i < by(8, 70, 220); i++) {
    const [turn, far] = [roll() * 2 * PI, Math.sqrt(roll()) * 0.82]
    const [x, z] = [BOWL.x + BOWL.wide * far * cos(turn), BOWL.deep * far * sin(turn)]
    if (z > -2 && z < 2) continue
    mulch(
      new BoxGeometry((2 + 2.4 * roll()) * MM, 0.8 * MM, 1.1 * MM)
        .rotateZ((roll() - 0.5) * 0.7)
        .rotateY(roll() * PI)
        .translate(...m([x, mulchAt(x, z) + 0.2, z])),
      'wood',
      COLORS.chip,
    )
  }

  // --- The corner of a house, with the pipe from its roof ---
  const house = body('house', 'house')
  const box = (from: Place, to: Place) =>
    new BoxGeometry(...m([to[0] - from[0], to[1] - from[1], to[2] - from[2]])).translate(
      ...m([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]),
    )
  house(box([-99, -1, -40], [-84, 48, -4]), 'paint', COLORS.wall)
  house(box([-95, 20, -4.2], [-88, 34, -3.6]), 'dark-steel', 0x3a4a58)
  const gable = new Shape()
  gable.moveTo(-100 * MM, 57 * MM)
  gable.lineTo(-77 * MM, 47 * MM)
  gable.lineTo(-77 * MM, 49.5 * MM)
  gable.lineTo(-100 * MM, 59.5 * MM)
  house(
    new ExtrudeGeometry(gable, { depth: 38 * MM, bevelEnabled: false }).translate(0, 0, -41 * MM),
    'paint',
    COLORS.roof,
  )
  house(box([-99, 48, -40], [-90, 54, -4]), 'paint', COLORS.wall)
  const pipe = body('pipe', 'pipe')
  const smoothness = by(8, 16, 28)
  pipe(limb([m([-75.5, 47.5, -41]), m([-75.5, 47.5, -3])], 2 * MM, smoothness), 'paint', COLORS.pipe)
  const down = curve(
    [m([-75.5, 46, -10]), m([-81.5, 40, -10]), m([-81.5, 22, -10]), m([-81.5, 6, -10]), m([-74, 2.6, -10])],
    by(3, 6, 10),
  )
  pipe(limb(down, 1.7 * MM, smoothness), 'paint', COLORS.pipe)

  // --- Stones slow the water down, where it comes in and where too much of it goes out ---
  const stones = body('stones', 'stones', {})
  const stone = (x: number, z: number, r: number) =>
    stones(
      new IcosahedronGeometry(r * MM, by(0, 1, 2))
        .scale(1, 0.6, 0.85)
        .rotateY(roll() * PI)
        .translate(
          ...m([
            x,
            mulchAt(x, z) * (edgeAt(x, z) < 0.95 ? 1 : 0) +
              (edgeAt(x, z) < 0.95 ? 0 : groundAt(x, z)) +
              0.2 * r,
            z,
          ]),
        ),
      'bone',
      COLORS.stone,
      { smooth: true },
    )
  for (let i = 0; i < by(8, 22, 40); i++) {
    const side = i % 2 ? 1 : -1
    stone(-73 + (i / by(8, 22, 40)) * 34, -10 + side * (3.4 + 2 * roll()), 1.6 + roll())
  }
  for (let i = 0; i < by(8, 18, 30); i++) stone(66 + roll() * 20, -24 + roll() * 10, 1.6 + 1.2 * roll())

  // --- Plants and their roots ---
  const plants = body('plants', 'plants')
  const roots = body('roots', 'roots')
  for (const plant of PLANTS) {
    const [x, y, z] = footOf(plant)
    if (plant.kind === 'flower')
      for (let k = 0; k < by(1, 3, 4); k++) {
        const turn = k * 2.4 + x
        const tall = plant.tall * (1 - 0.14 * k)
        const tip: Place = [x + 7 * cos(turn), y + tall, z + 5 * sin(turn)]
        plants(
          limb(
            curve(
              [m([x, y, z]), m([x + 2.4 * cos(turn), y + tall * 0.5, z + 2 * sin(turn)]), m(tip)],
              by(3, 6, 10),
            ),
            0.55 * MM,
            by(4, 7, 12),
          ),
          'leaf',
          COLORS.stem,
        )
        for (let i = 0; i < by(6, 10, 12); i++) {
          const way = (i / by(6, 10, 12)) * 2 * PI
          plants(
            ball(1, by(4, 6, 10), by(2, 4, 7))
              .scale(2.6, 0.35, 1)
              .translate(3.2 * MM, 0, 0)
              .rotateZ(-0.35)
              .rotateY(way)
              .translate(...m(tip)),
            'leaf',
            COLORS.petal,
            { smooth: true },
          )
        }
        plants(
          ball(1.8, by(7, 12, 20), by(4, 8, 14)).translate(...m([tip[0], tip[1] + 0.4, tip[2]])),
          'leaf',
          COLORS.heart,
          {
            smooth: true,
          },
        )
        for (const share of [0.22, 0.42])
          plants(
            ball(1, by(4, 7, 12), by(2, 5, 8))
              .scale(5, 0.4, 1.7)
              .translate(5 * MM, 0, 0)
              .rotateZ(0.5)
              .rotateY(turn + share * 14)
              .translate(
                ...m([x + 1.6 * cos(turn) * share * 2, y + tall * share, z + 1.4 * sin(turn) * share * 2]),
              ),
            'leaf',
            COLORS.leaf,
            { smooth: true },
          )
      }
    else
      for (let k = 0; k < (plant.kind === 'grass' ? by(6, 14, 26) : by(6, 13, 24)); k++) {
        const turn = k * 2.4
        const tall = plant.tall * (0.65 + 0.35 * roll())
        const out = (plant.kind === 'grass' ? 7 : 11) * (0.4 + 0.6 * roll())
        const to = (share: number, bend: number): Place =>
          m([x + out * bend * cos(turn), y + tall * share, z + out * 0.75 * bend * sin(turn)])
        plants(
          limb(
            curve([to(-0.02, 0.08), to(0.5, 0.25), to(0.88, 0.7), to(0.92, 1.1)], by(2, 4, 7)),
            (share) => 0.62 * MM * (1.08 - share),
            by(3, 4, 6),
          ),
          'leaf',
          k % 3 ? COLORS.blade : COLORS.sedge,
        )
      }
    for (let k = 0; k < by(4, 7, 11); k++) {
      const turn = k * 2.4 + z
      const deep = plant.deep * (0.55 + 0.45 * roll())
      const out = 4 + 7 * roll()
      const reach = (share: number, bend: number): Place =>
        m([x + out * bend * cos(turn), y - deep * share, z + min(out * 0.6 * bend * sin(turn), 5)])
      roots(
        limb(
          curve([reach(0.09, 0.1), reach(0.3, 0.55), reach(0.7, 0.8), reach(1, 1.1)], by(2, 4, 7)),
          (share) => 0.75 * MM * (1.12 - share),
          by(3, 5, 8),
        ),
        'skin',
        COLORS.root,
      )
    }
  }

  // --- Water ---
  // Each drop ends where it meets something. The shapes that the rain can take: one lap later, not yet begun, and over
  const TOP = 88
  const land = (p: Vector3) => landAt(p.x / MM, p.z / MM) * MM
  const rain = body('rain', 'rain', {
    unshaded: true,
    morphs: [(p) => p.setY(max(p.y - FALL * MM, land(p))), (p) => p.setY(TOP * MM), (p) => p.setY(land(p))],
  })
  for (let i = 0; i < by(21, 46, 96); i++) {
    const onRoof = i % 7 === 0
    // No drop lies on the cut, or a sliver of it would show there
    const aside = (at: number) => (at < 0 ? -1.2 : 1.2) + at * (DEEP - 5.2)
    const [x, z] = onRoof
      ? [-98 + roll() * 20, -39 + roll() * 34]
      : [-66 + roll() * 160, aside(roll() * 2 - 1)]
    for (let y = landAt(x, z) + 5 + roll() * (FALL - 5); y < TOP; y += FALL)
      rain(
        new CylinderGeometry(0.28 * MM, 0.42 * MM, 5 * MM, by(3, 5, 7), 1, tier === 'low').translate(
          ...m([x, y, z]),
        ),
        'ceramic',
        COLORS.water,
      )
  }
  const run = curve(
    [
      m([-74.5, 2.6, -10]),
      m([-68, 1.3, -10]),
      m([-56, 1.2, -10]),
      m([-45, -1.5, -10]),
      m([-32, -7.5, -10]),
    ],
    by(4, 8, 14),
  )
  const [first, last] = [new Vector3(...run[0]!), new Vector3(...run.at(-1)!)]
  body('runoff', 'runoff', {
    unshaded: true,
    morphs: [(p) => p.copy(first), (p) => p.copy(last)],
  })(limb(run, 1.5 * MM, by(7, 14, 24)), 'ceramic', COLORS.water, { smooth: true })

  // The pool: a flat top, and the mulch as its bed. As it sinks, its edge moves inward with the waterline
  const bed: Heights = (x, z) => mulchAt(x, z) + by(1.1, 0.5, 0.3)
  const LEVELS = [1, 0.75, 0.5, 0.25, 0].map((share) => mix(EMPTY + 0.7, FULL, share))
  const lines = LEVELS.map((level) => {
    let edge = 0.45
    while (bed(BOWL.x + BOWL.wide * edge, 0) < level) edge += 0.0005
    return edge
  })
  const levels = LEVELS.slice(1)
  body('pool', 'pool', {
    unshaded: true,
    morphs: levels.map((level, i) => (p) => {
      const isTop = p.y / MM > FULL - 0.001
      const share = lines[i + 1]! / lines[0]!
      p.x = (BOWL.x + (p.x / MM - BOWL.x) * share) * MM
      p.z *= share
      p.y = (isTop ? level : min(level - 0.02, bed(p.x / MM, p.z / MM))) * MM
      return p
    }),
  })(
    round(
      rings,
      bowl(lines[0]!),
      () => FULL,
      (x, z) => min(FULL - 0.02, bed(x, z)),
    ),
    'oil',
    COLORS.water,
  )

  for (let i = 0; i < GROUPS; i++) {
    const put = body('soil-water', `seep-${i}`, { unshaded: true })
    for (let k = 0; k < by(5, 9, 12); k++)
      put(
        ball(0.8 + 0.35 * roll(), by(5, 8, 14), by(3, 6, 10)).translate(
          ...m([BOWL.x + (roll() * 2 - 1) * 32, roll() * 7, -2 - roll() * 16]),
        ),
        'ceramic',
        COLORS.drop,
        { smooth: true },
      )
  }
  for (let i = 0; i < SIPS; i++) {
    const put = body('soil-water', `sip-${i}`, { unshaded: true })
    for (let k = 0; k < 3; k++)
      put(
        ball(0.9, by(6, 8, 14), by(4, 6, 10)).translate(...m([k - 1, 2.6 * k, 0.4 * k])),
        'ceramic',
        COLORS.drop,
        {
          smooth: true,
        },
      )
  }
  for (let i = 0; i < PUFFS; i++) {
    const put = body('vapor', `puff-${i}`, { unshaded: true })
    for (let k = 0; k < by(5, 10, 14); k++)
      put(
        ball(0.8 + 0.5 * roll(), by(5, 8, 14), by(3, 6, 10)).translate(
          ...m([BOWL.x + (roll() * 2 - 1) * 38, roll() * 12, -6 - roll() * 18]),
        ),
        'membrane',
        COLORS.vapor,
        { smooth: true },
      )
  }
  for (let i = 0; i < HEAPS; i++) {
    const put = body('dirt', `dirt-${i}`)
    for (let k = 0; k < by(8, 12, 18); k++)
      put(
        new IcosahedronGeometry((0.6 + 0.5 * roll()) * MM, by(0, 1, 2)).translate(
          ...m([(roll() * 2 - 1) * 8, roll() * 0.6, (roll() * 2 - 1) * 5]),
        ),
        'bone',
        COLORS.dirt,
      )
  }

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = (share: number) => (share > 0 ? new Vector3(share, share, share) : none)
  const fade = (way: number) => all(Math.min(1, way * 6, (1 - way) * 6))
  const at = (place: readonly number[]) => new Vector3(...m(place))
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    made.rain = {
      morphs: [fallAt(phase), startAt(phase), stopAt(phase)],
      scale: rainAt(phase) ? undefined : none,
    }
    const [front, tail] = [frontAt(phase), tailAt(phase)]
    made.runoff = { morphs: [1 - front, tail], scale: front > 0 && tail < 1 ? undefined : none }
    // Between two stored levels, both have a share
    const height = ((FULL - levelAt(phase)) / (FULL - EMPTY)) * levels.length
    const weight = (i: number) => max(0, 1 - Math.abs(height - i))
    made.pool = { morphs: levels.map((_, i) => weight(i + 1)), scale: height > 3.99 ? none : undefined }
    for (let i = 0; i < GROUPS; i++) {
      const way = seepAt(i, phase)
      made[`seep-${i}`] = { position: at([0, mix(...SEEP, way), 0]), scale: fade(way) }
    }
    for (let i = 0; i < SIPS; i++) {
      const way = sipAt(i, phase)
      made[`sip-${i}`] = { position: at(sipSpot(i, way)), scale: fade(way) }
    }
    for (let i = 0; i < PUFFS; i++) {
      const way = puffAt(i, phase)
      made[`puff-${i}`] = { position: at([0, mix(16, 46, way), 0]), scale: fade(way) }
    }
    for (let i = 0; i < HEAPS; i++) {
      const { at: spot, size } = heapAt(i, phase)
      made[`dirt-${i}`] = { position: at(spot), scale: all(size) }
    }
    return made
  }
  const jumps = Array.from({ length: LAPS }, (_, i) => (i + 1) * LAP)
  return { bodies, pose, frames: 120, jumps }
}
