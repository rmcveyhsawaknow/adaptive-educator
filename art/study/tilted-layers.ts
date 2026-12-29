// A block of the ground: tilted layers, a fault, a dike, and younger layers on top. Each solid has a back and a front half
// with a face of its own, a little on each side of the cut, so that the section keeps the real colors. What lies on a face,
// such as the fault, stands out a little from it. Sizes, history and motion are in tilted-layers-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Shape,
  ExtrudeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop } from './parts.ts'
import {
  BEDS,
  DEEP,
  DIKE,
  dikeAt,
  dikeUpAt,
  dropAt,
  DROPS,
  faultAt,
  FLOOR,
  FRAMES,
  GAP,
  isToday,
  JUMPS,
  laidAt,
  moved,
  slipAt,
  type Side,
  type Spot,
  TOP,
  TURN,
  WEAR,
  weightsAt,
  WELL,
  WIDE,
  wornAt,
  YOUNG,
  youngAt,
} from './tilted-layers-motion.ts'

const { max, min, PI } = Math
const MM = 0.001
/** Where the back half ends and the front half starts, for the layers and for what lies on their faces. */
const [BACK, FRONT, OVER] = [-0.5, -0.15, 0.1]
/** The same for what has nothing on its cut face, with hardly a gap */
const SEAM: [number, number] = [-0.22, -0.18]
const COLORS = {
  base: 0xb98a86,
  limestone: 0xdad6c4,
  shale: 0x59626e,
  sandstone: 0xd9984f,
  mudstone: 0x94483a,
  conglomerate: 0x9c9278,
  'young-sandstone': 0xecd488,
  pebbles: [0xc9c1ad, 0x7d6f5c, 0xb07f63],
  fault: 0xe0452b,
  dike: 0x1d242c,
  baked: 0xf0a3a0,
  fossil: 0x2f7d73,
  soil: 0x7a5a3c,
  grass: 0x6b9a45,
  leaves: 0x3f7436,
  trunk: 0x6b4a30,
  steel: 0xb9c3cc,
  wall: 0xf3ece0,
  roof: 0xb5472f,
  water: 0x2a86f0,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body } = workshop(tier)
  const chance = (() => {
    let seed = 23
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647
  })()
  /** Points of a layer, before anything happened, get a place for each shape that the layer takes later. */
  const shapes = (change: (spot: Spot, worn: number, slip: number) => Spot) => {
    const shape = (worn: number, slip: number) => (point: Vector3) => {
      const [x, y] = change([point.x / MM, point.y / MM], worn, slip)
      return new Vector3(x * MM, y * MM, point.z)
    }
    return [shape(Infinity, 0), shape(Infinity, 1), ...WEAR.map((height) => shape(height, 1))]
  }
  type Add = ReturnType<typeof body>
  /**
   * A layer between two lines with the same number of points, made of narrow strips. Each strip keeps its shape when the
   * layer is worn, which one large face would not.
   */
  const slab = (low: readonly Spot[], high: readonly Spot[], from: number, to: number) => {
    const places: number[] = []
    const face = (...corners: (readonly [Spot, number])[]) => {
      const [a, b, c, d] = corners.map(([[x, y], z]) => [x * MM, y * MM, z * MM])
      places.push(...a!, ...b!, ...c!, ...a!, ...c!, ...d!)
    }
    for (let i = 0; i + 1 < low.length; i++) {
      const [a, b, c, d] = [low[i]!, low[i + 1]!, high[i + 1]!, high[i]!]
      face([a, to], [b, to], [c, to], [d, to])
      face([b, from], [a, from], [d, from], [c, from])
      face([d, to], [c, to], [c, from], [d, from])
      face([a, from], [b, from], [b, to], [a, to])
    }
    const [a, b, c, d] = [low[0]!, low.at(-1)!, high.at(-1)!, high[0]!]
    face([a, from], [a, to], [d, to], [d, from])
    face([b, to], [b, from], [c, from], [c, to])
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.computeVertexNormals()
    return made
  }
  /** Both halves of a layer that runs through the whole block. `over` lets it stand out from the faces. */
  const both = (
    add: Add,
    low: readonly Spot[],
    high: readonly Spot[],
    color: number,
    over = 0,
    [back, front] = [BACK, FRONT],
  ) => {
    add(slab(low, high, -DEEP - over, back + over), 'bone', color)
    add(slab(low, high, front, DEEP + over), 'bone', color)
  }
  const last = () => bodies.at(-1) as Body

  // --- The old layers, in two parts beside the fault ---
  const count = by(14, 30, 50)
  const columns = (y: number, side: Side): Spot[] => {
    const end = faultAt(y) + (side > 0 ? GAP : 0)
    return Array.from({ length: count + 1 }, (_, i) => [side * WIDE + ((end - side * WIDE) * i) / count, y])
  }
  const bed = (add: Add, from: number, to: number, color: number) => {
    for (const side of [-1, 1] as const) {
      const [low, high] = [columns(from, side), columns(to, side)]
      both(add, side < 0 ? low : low.reverse(), side < 0 ? high : high.reverse(), color)
    }
  }
  const old = shapes((spot, worn, slip) => moved(spot, { worn, slip }))
  bed(body('base-rock', 'base-rock', true), FLOOR, BEDS[0].from, COLORS.base)
  // The floor stays where it is
  last().morphs = shapes((spot, worn, slip) =>
    spot[1] < FLOOR + 0.01 ? [spot[0], FLOOR] : moved(spot, { worn, slip }),
  )
  for (const { part, from, to } of BEDS) {
    bed(body(part, part, true), from, to, COLORS[part])
    last().morphs = old
  }
  // Shells in the limestone, on the outer face and on the cut
  const fossils = body('fossils', 'fossils', true)
  for (const face of [BACK, DEEP])
    for (let i = 0; i < 9; i++) {
      const x = -42 + i * 9.8 + chance() * 3
      const y = -17.5 + chance() * 6.5
      if (Math.abs(x - faultAt(y)) < 4) continue
      // A coiled shell: a ring around a knob
      const size = 0.8 + chance() * 0.4
      for (const shape of [
        new TorusGeometry(1.15 * MM, 0.42 * MM, by(4, 6, 10), by(8, 16, 28)),
        new SphereGeometry(0.62 * MM, by(6, 10, 16), by(4, 8, 12)),
      ])
        fossils(
          shape.scale(size, size, 0.4).translate(x * MM, y * MM, (face - (face < 0 ? 0.05 : 0)) * MM),
          'bone',
          COLORS.fossil,
          { smooth: true },
        )
    }
  last().morphs = old

  // --- The fault, the dike and the rock that it baked. They stand out from the faces a little ---
  const band = (
    add: Add,
    at: (y: number) => number,
    half: number,
    top: number,
    color: number,
    over: number,
  ) => {
    // Strips from the floor to the top, seen as a layer that lies on its side
    const heights = Array.from({ length: 13 }, (_, i) => FLOOR + 0.2 + ((top - FLOOR) * i) / 12)
    both(
      add,
      heights.map((y): Spot => [at(y) + half, y]),
      heights.map((y): Spot => [at(y) - half, y]),
      color,
      over,
    )
  }
  const cutOff = (at: (y: number) => number) =>
    shapes(([x, y], worn) => {
      const low = min(y, worn + 0.02)
      return [x + at(low) - at(y), low]
    })
  band(body('fault', 'fault', true), faultAt, 0.7, 6, COLORS.fault, OVER)
  last().morphs = cutOff(faultAt)
  band(body('baked-rock', 'baked-rock', true), dikeAt, DIKE.half + 1.2, 12, COLORS.baked, OVER * 1.3)
  last().morphs = cutOff(dikeAt)
  band(body('dike', 'dike', true), dikeAt, DIKE.half, 14, COLORS.dike, OVER * 1.8)
  last().morphs = cutOff(dikeAt)

  // --- The young layers ---
  for (const { part, from, to } of YOUNG) {
    const add = body(part, part, true)
    const line = (y: number): Spot[] => [
      [-WIDE, y],
      [WIDE, y],
    ]
    both(add, line(from), line(to), COLORS[part], 0, part === 'conglomerate' ? [BACK, FRONT] : SEAM)
    if (part !== 'conglomerate') continue
    for (const face of [BACK, DEEP])
      for (let i = 0; i < by(16, 34, 60); i++)
        add(
          new IcosahedronGeometry((0.6 + chance() * 0.9) * MM, by(0, 1, 2))
            .scale(1.3, 0.8, 0.35)
            .translate(
              (-44 + chance() * 88) * MM,
              (from + 1.5 + chance() * 2) * MM,
              (face < 0 ? BACK - 0.15 : face) * MM,
            ),
          'bone',
          COLORS.pebbles[i % 3]!,
        )
  }

  // --- What hides the rock today: soil, grass and trees ---
  const cover = body('cover', 'cover')
  for (const [from, to] of [
    [-WIDE, WIDE, SEAM[0], -DEEP],
    [-WIDE, WIDE, DEEP, SEAM[1]],
  ].map(([a, b, c, d]) => [
    [a!, b!],
    [c!, d!],
  ]) as [Spot, Spot][]) {
    const [z1, z2] = [min(...to), max(...to)]
    const flat = (low: number, high: number, color: number) =>
      cover(
        new BoxGeometry((from[1] - from[0]) * MM, (high - low) * MM, (z2 - z1) * MM).translate(
          0,
          ((low + high) / 2) * MM,
          ((z1 + z2) / 2) * MM,
        ),
        'bone',
        color,
      )
    flat(TOP + 0.02, TOP + 1.4, COLORS.soil)
    flat(TOP + 1.4, TOP + 2, COLORS.grass)
  }
  // Two banks of soil lean against the front face. Between them, the rock is bare.
  const bank = (from: number, to: number, lean: number) => {
    const line = [
      [DEEP + 0.05, TOP + 2],
      [DEEP + 2, TOP + 2],
      [DEEP + 5, -20],
      [DEEP + 9, FLOOR],
      [DEEP + 0.05, FLOOR],
    ] as const
    const made = new ExtrudeGeometry(new Shape(line.map(([z, y]) => new Vector2(-z * MM, y * MM))), {
      depth: (to - from) * MM,
      bevelEnabled: false,
      steps: by(3, 8, 16),
    })
      .rotateY(PI / 2)
      .translate(from * MM, 0, 0)
    // The inner edge is not straight
    const places = made.getAttribute('position')
    for (let i = 0; i < places.count; i++) {
      const [x, y] = [places.getX(i) / MM, places.getY(i) / MM]
      const inner = lean > 0 ? (x - from) / (to - from) : (to - x) / (to - from)
      places.setX(i, (x + lean * inner * (-y * 0.22 + 2 * Math.sin(y * 0.3))) * MM)
    }
    made.computeVertexNormals()
    cover(made, 'bone', COLORS.grass, {
      tint: (point, target) => (point.y < -30 * MM ? target.set(COLORS.soil) : target),
    })
  }
  bank(-WIDE, -26, 1)
  bank(31, WIDE, -1)
  const tree = (x: number, z: number, size: number) => {
    const y = TOP + 2
    cover(
      new CylinderGeometry(0.5 * MM, 0.6 * MM, 3 * MM, by(5, 8, 12)).translate(
        x * MM,
        (y + 1) * MM,
        z * MM,
      ),
      'bone',
      COLORS.trunk,
    )
    cover(
      new IcosahedronGeometry(size * MM, by(1, 2, 3))
        .scale(1, 1.25, 1)
        .translate(x * MM, (y + 2.2 + size) * MM, z * MM),
      'bone',
      COLORS.leaves,
      { smooth: true },
    )
  }
  for (const [x, z, size] of [
    [-22, -14, 3.2],
    [-12, -17, 2.6],
    [-28, 13, 2.8],
    [2, -12, 3.4],
    [39, -15, 3],
    [41, 12, 2.6],
    [-8, 15, 2.4],
  ] as const)
    tree(x, z, size)

  // --- A house, and the well ---
  const house = body('house', 'house')
  const [hx, hz, hy] = [24, -11, TOP + 2]
  house(
    new BoxGeometry(9 * MM, 5 * MM, 7 * MM).translate(hx * MM, (hy + 2.5) * MM, hz * MM),
    'paint',
    COLORS.wall,
  )
  house(
    new CylinderGeometry(0.01 * MM, 5.6 * MM, 4 * MM, 4)
      .rotateY(PI / 4)
      .scale(1.25, 1, 1)
      .translate(hx * MM, (hy + 7) * MM, hz * MM),
    'paint',
    COLORS.roof,
  )
  const well = body('well', 'well')
  const pipe = (radius: number, from: number, to: number, color: number) =>
    well(
      new CylinderGeometry(radius * MM, radius * MM, (to - from) * MM, by(8, 16, 28)).translate(
        WELL.x * MM,
        ((from + to) / 2) * MM,
        BACK * MM,
      ),
      'machined',
      color,
    )
  pipe(0.9, WELL.to, TOP + 5, COLORS.steel)
  pipe(1.9, TOP + 2, TOP + 3.5, COLORS.steel)
  for (let i = 0; i < DROPS; i++)
    body('water', `drop-${i}`, true)(
      new SphereGeometry(1.15 * MM, by(8, 14, 22), by(6, 10, 16)).scale(1.4, 0.9, 0.9).rotateZ(TURN),
      'ceramic',
      COLORS.water,
      { smooth: true },
    )

  const grow = (share: number, foot: number): Pose =>
    share <= 0
      ? HIDDEN
      : { position: new Vector3(0, foot * (1 - share) * MM, 0), scale: new Vector3(1, share, 1) }
  const pose = (phase: number): Record<string, Pose> => {
    const morphs = weightsAt(phase)
    const today = isToday(phase)
    const made: Record<string, Pose> = {
      'base-rock': { morphs },
      cover: today ? {} : HIDDEN,
      house: today ? {} : HIDDEN,
      well: today ? {} : HIDDEN,
      fossils: { ...(laidAt(0, phase) > 0.9 ? {} : HIDDEN), morphs },
      fault: { ...(slipAt(phase) > 0.02 ? {} : HIDDEN), morphs },
    }
    BEDS.forEach(({ part, from }, i) => {
      made[part] = { ...grow(laidAt(i, phase), from), morphs }
    })
    YOUNG.forEach(({ part, from }, i) => {
      made[part] = grow(youngAt(i, phase), from)
    })
    for (const part of ['dike', 'baked-rock'])
      made[part] = { ...grow(wornAt(phase) > 0 ? 1 : dikeUpAt(phase), FLOOR), morphs }
    for (let i = 0; i < DROPS; i++) {
      const { x, y, size } = dropAt(i, phase)
      made[`drop-${i}`] =
        size > 0.01
          ? { position: new Vector3(x * MM, y * MM, BACK * MM), scale: new Vector3(size, size, size) }
          : { ...HIDDEN, position: new Vector3(x * MM, y * MM, BACK * MM) }
    }
    return made
  }
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
