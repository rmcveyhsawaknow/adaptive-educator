// A pumped-storage station, cut open from the upper lake to the grid. The hill, the dam, the lakes and the long pipe
// have a back and a front half with a face of their own, a little on each side of the cut. Machines stand on an upright
// axis in the plane of the cut. Sizes and motion are in pumped-storage-motion.ts.
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Shape,
  ShapeUtils,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop } from './parts.ts'
import {
  along,
  AXIS,
  CURRENT_WAY,
  DAM,
  DRAFT_WAY,
  EDGE,
  FRAMES,
  GATES,
  HOUSE,
  isLost,
  isMaking,
  isPumping,
  JUMPS,
  LAKE,
  lapAt,
  levelAt,
  LOWER,
  openAt,
  PIPE,
  PIPE_WAY,
  POLES,
  RUNNER,
  SPIRAL,
  surgeAt,
  SWING,
  TOWERS,
  turnsAt,
  WATER_WAY,
  wayAt,
  wireAt,
  YARD,
  type Line,
  type Way,
} from './pumped-storage-motion.ts'

const { PI, cos, sin, acos, max, min } = Math
const S = 0.001
/** The back halves end here and the front halves start here, on both sides of the cut. The ground stands back a little. */
const BACK = -0.4
const FRONT = -0.3
const EARTH = { back: -0.8, front: 0.1 }
const COLORS = {
  rock: 0x9a9186,
  deep: 0x857c72,
  grass: 0x6f9c4e,
  soil: 0xb98f5d,
  clay: 0x8a4b38,
  lake: 0x2f86d6,
  steel: 0xa9b6c2,
  concrete: 0xc3c6c8,
  block: 0xd9d4c8,
  wall: 0xdedbd2,
  roof: 0x5c6a78,
  window: 0x2d4152,
  casing: 0x3f7fae,
  gate: 0xf0b323,
  runner: 0xd98a35,
  shaft: 0xe6eaee,
  rotor: 0x4e8f5a,
  pole: 0x2f6b3b,
  core: 0x59636e,
  copper: 0xd2703a,
  crane: 0xf2c230,
  transformer: 0x6f8796,
  bushing: 0x8d4a33,
  tower: 0x7d8790,
  wire: 0x2b333b,
  desk: 0x37424d,
  screen: 0x49e08a,
  sensor: 0xd13fa8,
  signal: 0xe06ac0,
  drop: 0x7fd4ff,
  spark: 0xffd92e,
  push: 0xe0322c,
  tree: 0x3f7a3a,
  rack: 0x3b434b,
  house: [0xe8d3b0, 0xd98f72, 0xb9cbd6, 0xe9e2d2],
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: plain, bar: rod, lathe, tube } = workshop(tier)
  type Add = ReturnType<typeof plain>
  const body = (part: string, name = part, unshaded = false): Add => {
    const add = plain(part, name, unshaded)
    return (geometry, surface, color, more = {}) => add(geometry.scale(S, S, S), surface, color, more)
  }
  const bar = (from: readonly number[], to: readonly number[], r: number, sides = by(5, 10, 16)) =>
    rod(from as [number, number, number], to as [number, number, number], r, r, sides)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** A thin tube along a way that is smooth between its points */
  const thread = (way: Way, r: number, steps: number, sides: number) =>
    tube(smoothPath(way), r, steps, sides)
  const slab = (line: Line, z1: number, z2: number) =>
    new ExtrudeGeometry(new Shape(line.map(([x, y]) => new Vector2(x, y))), {
      depth: z2 - z1,
      bevelEnabled: false,
    }).translate(0, 0, z1)
  /** Walls that face left or down end a little behind the face at the cut. Otherwise their red inside shows along it. */
  const behind = (geometry: ExtrudeGeometry, face = BACK) => {
    const [spots, turns] = [geometry.getAttribute('position'), geometry.getAttribute('normal')]
    for (let i = 0; i < spots.count; i++)
      if (turns.getX(i) + turns.getY(i) < -0.1 && spots.getZ(i) > face - 0.01) spots.setZ(i, face - 0.4)
    return geometry
  }
  const both = (add: Add, line: Line, surface: Parameters<Add>[1], color: number, deep = EDGE.deep) => {
    add(behind(slab(line, -deep, BACK)), surface, color)
    add(slab(line, FRONT, deep), surface, color)
  }

  // --- A solid that follows a way: a ring of points at each place, closed at both ends ---
  const sweep = (rings: Vector3[][]) => {
    const count = rings[0]!.length
    const spots = rings.flat().flatMap((spot) => spot.toArray())
    const faces: number[] = []
    for (let i = 0; i + 1 < rings.length; i++)
      for (let k = 0; k < count; k++) {
        const next = (k + 1) % count
        const [a, b, c, d] = [
          i * count + k,
          i * count + next,
          (i + 1) * count + next,
          (i + 1) * count + k,
        ] as const
        faces.push(a, b, d, b, c, d)
      }
    // The first half of a ring is its outside, and the second half its inside, the other way around.
    const half = count / 2
    for (const [start, isFirst] of [
      [0, true],
      [(rings.length - 1) * count, false],
    ] as const)
      for (let k = 0; k + 1 < half; k++) {
        const [a, b, c, d] = [
          start + k,
          start + k + 1,
          start + count - 2 - k,
          start + count - 1 - k,
        ] as const
        if (isFirst) faces.push(a, d, b, b, d, c)
        else faces.push(a, b, d, b, c, d)
      }
    const made = new BufferGeometry()
    made.setAttribute('position', new Float32BufferAttribute(spots, 3))
    made.setIndex(faces)
    made.computeVertexNormals()
    return made.toNonIndexed()
  }
  /** A piece of the wall of a tube around `middle`, from one angle to another. u and v lie across the tube. */
  const wallAt = (
    middle: Vector3,
    u: Vector3,
    v: Vector3,
    outer: number,
    inner: number,
    ends: (r: number) => readonly [number, number],
    sides: number,
  ) => {
    const arc = (r: number) => {
      const [from, to] = ends(r)
      return Array.from({ length: sides + 1 }, (_, i) => {
        const angle = from + ((to - from) * i) / sides
        return middle
          .clone()
          .addScaledVector(u, r * cos(angle))
          .addScaledVector(v, r * sin(angle))
      })
    }
    return [...arc(outer), ...arc(inner).reverse()]
  }
  const Z = new Vector3(0, 0, 1)
  /**
   * The half of a pipe behind the cut, or the one in front. Where the way leaves the cut, the opening closes by itself.
   */
  const halfPipe = (way: Way, r: (share: number) => number, isFront: boolean, steps: number) => {
    const path = new CatmullRomCurve3(
      way.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      'centripetal',
    )
    const rings: Vector3[][] = []
    for (let i = 0; i <= steps; i++) {
      const spot = path.getPointAt(i / steps)
      const ahead = path.getTangentAt(i / steps)
      const u = Z.clone().addScaledVector(ahead, -ahead.z).normalize()
      const v = ahead.clone().cross(u)
      const inner = r(i / steps)
      const plane = isFront ? FRONT : BACK
      rings.push(
        wallAt(
          spot,
          u,
          v,
          inner + (PIPE.outer - PIPE.inner),
          inner,
          (radius) => {
            const open = acos(max(-1, min(1, (plane - spot.z) / (radius * u.z))))
            return isFront ? [-open, open] : [open, 2 * PI - open]
          },
          by(6, 18, 30),
        ),
      )
    }
    return sweep(rings)
  }
  /** A ring around the axis with a square section, as a half behind or in front of the cut */
  const halfRing = (
    inner: number,
    outer: number,
    low: number,
    high: number,
    isFront: boolean,
    sides = by(12, 30, 48),
  ) => {
    const middle = new Vector3(AXIS, 0, 0)
    const [u, v] = [new Vector3(1, 0, 0), new Vector3(0, 0, -1)]
    const ring = (y: number) =>
      wallAt(
        middle.clone().setY(y),
        u,
        v,
        outer,
        inner,
        (r) => {
          const edge = Math.asin((isFront ? FRONT : BACK) / r)
          return isFront ? [PI - edge, 2 * PI + edge] : [-edge, PI + edge]
        },
        sides,
      )
    return sweep([ring(low), ring(high)])
  }
  const rings = (
    add: Add,
    [inner, outer, low, high]: readonly [number, number, number, number],
    surface: Parameters<Add>[1],
    color: number,
  ) => {
    for (const isFront of [false, true]) add(halfRing(inner, outer, low, high, isFront), surface, color)
  }

  // --- The hill, with a tunnel for the pipe ---
  const hill = body('hill', 'hill', true)
  const { left, right, low, deep } = EDGE
  const surface: Line = [
    [left, 206],
    [-229, 204],
    [-211, LAKE.floor],
    [DAM.valleyFoot, LAKE.floor],
    [-52, 138],
    [-34, 108],
    [-10, 82],
    [2, YARD],
    [HOUSE.left - 0.02, YARD],
  ]
  const TUNNEL = 10.6
  /** The way of the pipe, moved to one side */
  const beside = (far: number): Line =>
    PIPE_WAY.map(([x, y], i) => {
      const [a, b] = [PIPE_WAY[max(0, i - 1)]!, PIPE_WAY[min(PIPE_WAY.length - 1, i + 1)]!]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [x - ((b[1] - a[1]) / long) * far, y + ((b[0] - a[0]) / long) * far] as const
    })
  const [above, below] = [beside(TUNNEL), beside(-TUNNEL)]
  const wallX = HOUSE.left - 0.02
  const reach = (line: Line): Line => [
    ...line.filter(([x], i) => i > 0 && x < wallX - 1),
    [wallX, line.at(-1)![1]],
  ]
  const whole: Line = [[left, low], [wallX, low], ...[...surface].reverse()]
  const under: Line = [
    [left, low],
    [wallX, low],
    ...[...reach(below)].reverse(),
    [below[0]![0], LAKE.floor],
    [-211, LAKE.floor],
    [-229, 204],
    [left, 206],
  ]
  const over: Line = [
    [above[0]![0], LAKE.floor],
    ...reach(above),
    ...[...surface].reverse().filter(([x]) => x > above[0]![0]),
  ]
  const tunnelDeep = TUNNEL + 1
  const rock = (line: Line, z1: number, z2: number) =>
    hill(z2 === EARTH.back ? behind(slab(line, z1, z2), z2) : slab(line, z1, z2), 'bone', COLORS.rock)
  rock(whole, -deep, -tunnelDeep)
  rock(whole, tunnelDeep, deep)
  for (const line of [under, over]) {
    rock(line, -tunnelDeep, EARTH.back)
    rock(line, EARTH.front, tunnelDeep)
  }
  // Under the powerhouse and the lower lake, up to the other shore
  const bed: Line = [
    [wallX, low],
    [right, low],
    [right, YARD],
    [LOWER.shore, YARD],
    [LOWER.to, LOWER.floor],
    [HOUSE.right + 0.02, LOWER.floor],
    [HOUSE.right + 0.02, HOUSE.low - 0.02],
    [wallX, HOUSE.low - 0.02],
  ]
  rock(bed, -deep, EARTH.back)
  rock(bed, EARTH.front, deep)
  // Grass on top, as a thin skin
  const lawn = (line: Line) => {
    const skin: Line = [...line, ...[...line].reverse().map(([x, y]) => [x, y + 1.6] as const)]
    hill(behind(slab(skin, -deep, EARTH.back), EARTH.back), 'bone', COLORS.grass)
    hill(slab(skin, EARTH.front, deep), 'bone', COLORS.grass)
  }
  lawn(surface.slice(3))
  lawn([
    [left, 206],
    [-229, 204],
  ])
  lawn([
    [LOWER.shore, YARD],
    [right, YARD],
  ])

  const chance = (() => {
    let seed = 7
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647
  })()
  const trees = body('trees')
  const groundAt = (x: number) => {
    const i = surface.findIndex(([at]) => at > x)
    const [a, b] = [surface[i - 1]!, surface[i]!]
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
  }
  for (let i = 0; i < by(6, 40, 70); i++) {
    const [x, z] = [-72 + chance() * 66, -16 - chance() * 48]
    const [y, tall] = [groundAt(x), 9 + chance() * 6]
    trees(new CylinderGeometry(0.7, 0.9, 4, by(4, 6, 8)).translate(x, y + 2, z), 'leaf', 0x7a5636)
    for (const [r, at] of [
      [3.6, 0.45],
      [2.6, 0.75],
    ] as const)
      trees(
        new ConeGeometry(r, tall * 0.6, by(5, 8, 12)).translate(x, y + 3 + tall * at, z),
        'leaf',
        COLORS.tree,
      )
  }

  // --- The dam: soil with a wall of clay ---
  const dam = body('dam', 'dam', true)
  const { lakeFoot, lakeCrest, valleyCrest, valleyFoot, crest } = DAM
  const [c1, c2, clayTop] = [-118.5, -108.5, 196]
  const f = LAKE.floor + 0.05
  for (const line of [
    [
      [lakeFoot, f],
      [c1, f],
      [c1, crest],
      [lakeCrest, crest],
    ],
    [
      [c2, f],
      [valleyFoot, f],
      [valleyCrest, crest],
      [c2, crest],
    ],
    [
      [c1, clayTop],
      [c2, clayTop],
      [c2, crest],
      [c1, crest],
    ],
  ] as Line[])
    both(dam, line, 'bone', COLORS.soil)
  both(
    body('clay-core', 'clay-core', true),
    [
      [c1 + 0.05, f],
      [c2 - 0.05, f],
      [c2 - 0.05, clayTop - 0.05],
      [c1 + 0.05, clayTop - 0.05],
    ],
    'bone',
    COLORS.clay,
  )
  // Grass on the valley side, and a road on the crest
  both(
    dam,
    [
      [valleyFoot, f],
      [valleyFoot + 1.8, f],
      [valleyCrest + 1.4, crest],
      [valleyCrest, crest],
    ],
    'bone',
    COLORS.grass,
  )
  both(
    dam,
    [
      [lakeCrest + 1, crest + 0.05],
      [valleyCrest - 1, crest + 0.05],
      [valleyCrest - 1, crest + 1],
      [lakeCrest + 1, crest + 1],
    ],
    'bone',
    0xcfcabd,
  )

  // --- The spillway: an open channel over the dam, for water that would be too much ---
  const spillway = body('spillway')
  const chute: Line = [
    [-124, LAKE.full + 0.4],
    [-107, LAKE.full + 0.4],
    [valleyFoot + 6, f + 1.5],
    [valleyFoot + 20, 143],
  ]
  for (const [z1, z2, thick] of [
    [-46, -32, 1.6],
    [-48, -46, 7],
    [-32, -30, 7],
  ] as const)
    spillway(
      slab([...chute, ...[...chute].reverse().map(([x, y]) => [x, y + thick] as const)], z1, z2),
      'bone',
      COLORS.concrete,
    )

  // --- The two lakes ---
  const upper = body('upper-lake', 'upper-lake', true)
  const G = 0.3
  const shoreAt = (y: number) => -211 - (18 * (y - LAKE.floor)) / 44
  const damAt = (y: number) => lakeFoot + ((lakeCrest - lakeFoot) * (y - LAKE.floor)) / (crest - LAKE.floor)
  both(
    upper,
    [
      [shoreAt(LAKE.floor) + G, LAKE.floor + G],
      [damAt(LAKE.floor) - G, LAKE.floor + G],
      [damAt(LAKE.full) - G, LAKE.full],
      [shoreAt(LAKE.full) + G, LAKE.full],
    ],
    'glass',
    COLORS.lake,
    deep - G,
  )
  bodies.at(-1)!.morphs = [
    (point) => {
      const [x, y] = [point.x / S, point.y / S]
      const share = (y - LAKE.floor) / (LAKE.full - LAKE.floor)
      const to = LAKE.floor + share * (LAKE.low - LAKE.floor)
      const part = (x - shoreAt(y)) / (damAt(y) - shoreAt(y))
      point.x = (shoreAt(to) + part * (damAt(to) - shoreAt(to))) * S
      point.y = to * S
      return point
    },
  ]
  const lower = body('lower-lake', 'lower-lake', true)
  const bankAt = (y: number) =>
    LOWER.to + ((LOWER.shore - LOWER.to) * (y - LOWER.floor)) / (YARD - LOWER.floor)
  both(
    lower,
    [
      [LOWER.from + 0.5, LOWER.floor + G],
      [LOWER.to - G, LOWER.floor + G],
      [bankAt(LOWER.level) - G, LOWER.level],
      [LOWER.from + 0.5, LOWER.level],
    ],
    'glass',
    COLORS.lake,
    deep - G,
  )

  // --- The way of the water: rack, pipe, block, spiral, gates and draft tube ---
  const rack = body('intake')
  const [ix, iy] = [PIPE_WAY[0]![0], LAKE.floor]
  for (let i = 0; i < 10; i++) {
    const angle = ((i + 0.5) / 10) * 2 * PI
    const [x, z] = [ix + 12 * cos(angle), 12 * sin(angle)]
    rack(bar([x, iy + 0.2, z], [x, iy + 15, z], 0.8), 'dark-steel', COLORS.rack)
  }
  rack(
    new CylinderGeometry(13.6, 13.6, 1.8, by(14, 30, 48)).translate(ix, iy + 16, 0),
    'dark-steel',
    COLORS.concrete,
  )

  const pipe = body('pipe')
  const flat = PIPE_WAY.map(([x, y]) => [x, y, 0] as const)
  const same = () => PIPE.inner
  const long = [...flat, ...SWING.slice(1)]
  pipe(halfPipe(long, same, false, by(17, 70, 120)), 'paint', COLORS.steel)
  // In front, it ends where it has gone behind the cut.
  pipe(halfPipe([...flat, ...SWING.slice(1, 4)], same, true, by(14, 50, 90)), 'paint', COLORS.steel)

  const block = body('bend-block')
  const cut = (line: Line, from: number, to: number) => line.filter(([x]) => x > from && x < to)
  const blockWay = { from: -40, to: 0 }
  const blockBelow: Line = [
    [-46, -14],
    [0, -14],
    [0, RUNNER - TUNNEL + 0.4],
    ...[...cut(beside(-TUNNEL + 0.4), blockWay.from, blockWay.to - 1)].reverse(),
    [-46, 11.5],
  ]
  const blockAbove: Line = [
    ...cut(beside(TUNNEL - 0.4), blockWay.from, blockWay.to - 1),
    [0, RUNNER + TUNNEL - 0.4],
    [0, 27],
    [-27.5, 27],
  ]
  for (const line of [blockBelow, blockAbove]) {
    block(slab(line, -tunnelDeep, BACK), 'bone', COLORS.block)
    block(slab(line, FRONT, tunnelDeep), 'bone', COLORS.block)
  }

  // The spiral starts at the back, where the pipe comes in, and gets narrower all the way around.
  const spiral = body('spiral')
  const spiralRing = (turn: number) => {
    const angle = PI / 2 - turn
    const out = new Vector3(cos(angle), 0, -sin(angle))
    const inner = PIPE.inner * (1 - 0.72 * (turn / (2 * PI)))
    const middle = out.clone().multiplyScalar(SPIRAL - (PIPE.inner - inner) * 0.6)
    middle.add(new Vector3(AXIS, RUNNER, 0))
    // Open toward the axis, where the gates are
    const gap = Math.asin(min(0.95, 3.4 / inner))
    return wallAt(
      middle,
      out,
      new Vector3(0, 1, 0),
      inner + 1.5,
      inner,
      () => [-PI + gap, PI - gap],
      by(5, 16, 26),
    )
  }
  const around = (from: number, to: number, steps: number) =>
    sweep(Array.from({ length: steps + 1 }, (_, i) => spiralRing(from + ((to - from) * i) / steps)))
  const e = 0.35 / SPIRAL
  spiral(around(0.02, PI / 2 - e, by(4, 12, 20)), 'paint', COLORS.casing)
  spiral(around(PI / 2 + e, 1.5 * PI - e, by(8, 24, 40)), 'paint', COLORS.casing)
  spiral(around(1.5 * PI + e, 2 * PI - 0.32, by(4, 11, 18)), 'paint', COLORS.casing)
  // The lids above and below the gates
  rings(spiral, [4.6, 22, RUNNER + 3.7, RUNNER + 6.2], 'paint', COLORS.casing)
  rings(spiral, [14.4, 22, RUNNER - 6.2, RUNNER - 3.7], 'paint', COLORS.casing)

  const gates = body('gates')
  const pivots = Array.from({ length: GATES.count }, (_, i) => (i / GATES.count) * 2 * PI + 0.13)
  const [OPEN, CLOSED] = [0.95, 0.06]
  /** A blade on its pin. `swing` is the angle between it and the ring. */
  for (const angle of pivots) {
    const blade = new Shape()
    const half = (PI * GATES.r) / GATES.count + 0.35
    blade.moveTo(-half, 0)
    blade.quadraticCurveTo(-half * 0.3, 1.5, half, 0.2)
    blade.lineTo(half, -0.2)
    blade.quadraticCurveTo(-half * 0.3, -1.3, -half, 0)
    const made = new ExtrudeGeometry(blade, { depth: 7, bevelEnabled: false, curveSegments: by(2, 5, 8) })
    made.rotateX(-PI / 2).translate(0, RUNNER - 3.5, 0)
    made.rotateY(OPEN).translate(0, 0, GATES.r).rotateY(angle).translate(AXIS, 0, 0)
    gates(made, 'paint', COLORS.gate)
    gates(
      new CylinderGeometry(0.9, 0.9, 5, by(4, 10, 14))
        .translate(0, RUNNER + 8.6, GATES.r)
        .rotateY(angle)
        .translate(AXIS, 0, 0),
      'paint',
      COLORS.gate,
    )
  }
  bodies.at(-1)!.morphs = [
    (point) => {
      const [x, z] = [point.x / S - AXIS, point.z / S]
      const mine = pivots.reduce(
        (best, angle) => {
          const far = Math.hypot(x - GATES.r * sin(angle), z - GATES.r * cos(angle))
          return far < best.far ? { far, angle } : best
        },
        { far: Infinity, angle: 0 },
      )
      const [px, pz] = [GATES.r * sin(mine.angle), GATES.r * cos(mine.angle)]
      const turn = CLOSED - OPEN
      const [dx, dz] = [x - px, z - pz]
      point.x = (AXIS + px + dx * cos(turn) + dz * sin(turn)) * S
      point.z = (pz - dx * sin(turn) + dz * cos(turn)) * S
      return point
    },
  ]

  const draft = body('draft-tube')
  const wide = (share: number) => 9.6 + 3.6 * share
  const downWay = DRAFT_WAY.map(([x, y]) => [x, y, 0] as const)
  for (const isFront of [false, true])
    draft(halfPipe(downWay, wide, isFront, by(9, 32, 50)), 'paint', COLORS.steel)

  // --- What turns: runner, shaft and rotor, around the axis at x = 0 ---
  const runner = body('runner')
  const round = by(12, 40, 64)
  runner(
    lathe(
      [
        [0, -11],
        [2.2, -9],
        [4.6, -3],
        [9, 1.6],
        [16, 3.1],
        [16, 4.6],
        [4.4, 5.4],
        [0, 5.4],
      ].map(([r, y]) => [r!, y! + RUNNER - 1.6] as const),
      round,
    ),
    'brass',
    COLORS.runner,
  )
  // The ring that holds the lower ends of the blades
  runner(
    lathe(
      [
        [16, -3.4],
        [16, -1.9],
        [12, -5],
        [10, -9.4],
        [9.2, -9.4],
        [9.2, -10.4],
        [11.2, -10.4],
        [13, -6],
        [16, -3.4],
      ].map(([r, y]) => [r!, y! + RUNNER] as const),
      round,
    ),
    'brass',
    COLORS.runner,
  )
  const BLADES = 9
  for (let i = 0; i < BLADES; i++) {
    const steps = by(3, 9, 14)
    const thick = 0.55
    const blade = Array.from({ length: steps + 1 }, (_, k) => {
      const s = k / steps
      const angle = (i / BLADES) * 2 * PI + 1.15 * s
      const top = [15.8 - 11.4 * s, RUNNER + 1.4 - 9 * s ** 1.6] as const
      const low_ = [15.8 - 5.6 * s, RUNNER - 2.2 - 7.4 * s ** 1.3] as const
      const spot = ([r, y]: readonly [number, number], turn: number) => {
        const at = angle + turn
        return new Vector3(r * cos(at), y, r * sin(at))
      }
      const [a, b] = [thick / max(top[0], 3), thick / low_[0]]
      return [spot(top, -a), spot(low_, -b), spot(low_, b), spot(top, a)]
    })
    runner(sweep(blade), 'brass', 0xe8a050)
  }

  const shaft = body('shaft')
  shaft(
    lathe(
      [
        [0, 8],
        [4, 8],
        [4, 56],
        [6.4, 56],
        [6.4, 58.4],
        [4, 58.4],
        [4, 96],
        [0, 96],
      ],
      round,
    ),
    'machined',
    COLORS.shaft,
  )
  // A white stripe, to count the turns
  shaft(box(3.4, 4.5, 16, 55, -1, 1), 'paint', COLORS.push)
  const wheel = body('sensors', 'speed-wheel')
  const TEETH = by(10, 30, 60)
  wheel(new CylinderGeometry(6.6, 6.6, 1.6, round).translate(0, 45, 0), 'plastic', COLORS.steel)
  for (let i = 0; i < TEETH; i++)
    wheel(
      box(6.4, 7.6, 44.2, 45.8, (-PI * 7) / TEETH / 2, (PI * 7) / TEETH / 2).rotateY((i / TEETH) * 2 * PI),
      'plastic',
      COLORS.steel,
    )

  const rotor = body('rotor')
  const [r1, r2, y1, y2] = [19, 28, 63, 85]
  rotor(
    lathe(
      [
        [4.2, y1 + 4],
        [r1 - 3, y1 + 4],
        [r1 - 3, y1],
        [r1 + 1, y1],
        [r1 + 1, y2],
        [r1 - 3, y2],
        [r1 - 3, y1 + 8],
        [4.2, y1 + 8],
        [4.2, y1 + 4],
      ],
      round,
    ),
    'paint',
    COLORS.rotor,
  )
  for (let i = 0; i < POLES; i++) {
    const turn = (i / POLES) * 2 * PI
    rotor(box(r1 + 0.9, r2 - 1.6, y1 + 1.5, y2 - 1.5, -1.9, 1.9).rotateY(turn), 'paint', COLORS.pole)
    // Every other pole is a north pole. One is white, to count the turns.
    rotor(
      box(r2 - 1.7, r2, y1 + 0.6, y2 - 0.6, -3, 3).rotateY(turn),
      'paint',
      i === 0 ? 0xffffff : i % 2 ? 0xb8412f : 0x3c6fb5,
    )
  }

  // --- What stands around the rotor ---
  const stator = body('stator')
  rings(stator, [30, 38, 61, 87], 'paint', COLORS.core)
  for (const [a, b] of [
    [57.5, 60.9],
    [87.1, 90.5],
  ] as const)
    rings(stator, [31, 36, a, b], 'brass', COLORS.copper)
  const BARS = by(10, 36, 60)
  for (let i = 0; i < BARS; i++) {
    const turn = ((i + 0.5) / BARS) * 2 * PI
    if (Math.abs(29.6 * sin(turn)) < 1.3) continue
    stator(box(29.3, 30.3, 61, 87, -0.6, 0.6).rotateY(turn).translate(AXIS, 0, 0), 'brass', COLORS.copper)
  }
  // Six feet carry it on the floor.
  for (let i = 0; i < 6; i++)
    stator(
      box(37, 41, HOUSE.floor + 0.1, 66, -3, 3)
        .rotateY((i / 6) * 2 * PI + PI / 6)
        .translate(AXIS, 0, 0),
      'paint',
      COLORS.core,
    )

  // --- The powerhouse ---
  const hall = body('hall', 'hall', true)
  const { left: hl, right: hr, wall, low: hb, base, floor, roof } = HOUSE
  // The left wall has a hole for the pipe, and the right one for the draft tube.
  const wallWithHole = (x0: number, x1: number, y: number, r: number) => {
    for (const isFront of [false, true]) {
      const plane = isFront ? FRONT : BACK
      const far = isFront ? deep : -deep
      const edge = acos(plane / r)
      const shape = new Shape()
      shape.moveTo(plane, hb)
      shape.lineTo(far, hb)
      shape.lineTo(far, roof)
      shape.lineTo(plane, roof)
      const count = by(8, 16, 24)
      const round_ = isFront ? -2 * edge : 2 * PI - 2 * edge
      for (let i = 0; i <= count; i++) {
        const angle = edge + (round_ * i) / count
        shape.lineTo(r * cos(angle), y + r * sin(angle))
      }
      const made = new ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false })
      made.rotateY(-PI / 2).translate(x1, 0, 0)
      hall(isFront ? made : behind(made), 'bone', COLORS.wall)
    }
  }
  wallWithHole(hl, hl + wall, RUNNER, PIPE.outer + 0.4)
  wallWithHole(hr - wall, hr, DRAFT_WAY.at(-1)![1], 15.4)
  const rect = (x0: number, x1: number, y0: number, y1_: number): Line => [
    [x0, y0],
    [x1, y0],
    [x1, y1_],
    [x0, y1_],
  ]
  const [in1, in2] = [hl + wall + 0.1, hr - wall - 0.1]
  both(hall, rect(in1, in2, hb, base), 'bone', COLORS.concrete)
  // The floor under the generator, with a round hole for the shaft
  const HOLE = 12
  for (const isFront of [false, true]) {
    const plane = isFront ? -FRONT : -BACK
    const far = isFront ? -deep : deep
    const shape = new Shape()
    const edge = Math.asin(plane / HOLE)
    shape.moveTo(in1, plane)
    const count = by(8, 16, 24)
    for (let i = 0; i <= count; i++) {
      const angle = isFront
        ? PI - edge + ((PI + 2 * edge) * i) / count
        : PI - edge - ((PI - 2 * edge) * i) / count
      shape.lineTo(AXIS + HOLE * cos(angle), HOLE * sin(angle))
    }
    shape.lineTo(in2, plane)
    shape.lineTo(in2, far)
    shape.lineTo(in1, far)
    const made = new ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false })
    made.rotateX(-PI / 2).translate(0, floor - 5, 0)
    hall(isFront ? made : behind(made), 'bone', COLORS.concrete)
  }
  both(hall, rect(hl - 3, hr + 3, roof + 0.1, roof + 5), 'bone', COLORS.roof, deep + 3)
  for (const side of [-1, 1]) {
    const [z0, z1] = side < 0 ? [-deep, -deep + 4] : [deep - 4, deep]
    hall(box(in1, in2, base + 0.1, roof, z0, z1), 'bone', COLORS.wall)
    for (let i = 0; i < 6; i++) {
      const x = 46 + i * 17
      const out = side * (deep + 0.3)
      hall(box(x, x + 11, 72, 100, min(out, out - side), max(out, out - side)), 'plastic', COLORS.window)
    }
  }
  // Blocks of concrete that carry the spiral and the draft tube
  for (const [x0, x1, top] of [
    [66, 78, RUNNER - 8],
    [124, 134, -20],
  ] as const)
    hall(box(x0, x1, base + 0.1, top, -40, -16), 'bone', COLORS.concrete)

  // --- Crane, controller, sensors ---
  const crane = body('crane')
  const span = deep - 5
  for (const side of [-1, 1])
    crane(box(in1, in2, 97, 99.5, side * span - 1.5, side * span + 1.5), 'paint', COLORS.crane)
  for (const x of [55, 65]) {
    crane(box(x, x + 3, 99.6, 107, -span - 1, BACK), 'paint', COLORS.crane)
    crane(box(x, x + 3, 99.6, 107, FRONT, span + 1), 'paint', COLORS.crane)
  }
  crane(box(53, 70, 107.1, 111, -26, -12), 'paint', COLORS.crane)
  crane(bar([61.5, 107, -19], [61.5, 98, -19], 0.6), 'paint', COLORS.rack)
  crane(new SphereGeometry(1.8, by(8, 12, 18), by(6, 8, 12)).translate(61.5, 97, -19), 'paint', COLORS.rack)

  const desk = body('controller')
  desk(box(39, 53, floor + 0.1, floor + 25, -34, -22), 'plastic', COLORS.desk)
  desk(box(40.5, 51.5, floor + 13, floor + 23, -22, -21.4), 'plastic', COLORS.screen)
  for (let i = 0; i < 4; i++)
    desk(
      box(41 + i * 2.9, 42.8 + i * 2.9, floor + 8, floor + 10, -22, -21.2),
      'plastic',
      i ? COLORS.spark : COLORS.push,
    )

  const sensors = body('sensors', 'pressure-sensors')
  const spots3 = [8, 15, 22]
  for (const x of spots3) {
    sensors(
      new CylinderGeometry(2.1, 2.1, 4.6, by(6, 16, 24)).translate(x, RUNNER + 11.4, -3.4),
      'plastic',
      COLORS.sensor,
    )
    sensors(bar([x, RUNNER + 8, -3.4], [x, RUNNER + 9.4, -3.4], 0.9), 'plastic', COLORS.copper)
  }
  // Three that count the teeth of the wheel on the shaft
  for (const angle of [2.3, PI, 3.95]) {
    const at = (r: number) => [AXIS + r * cos(angle), 45, -Math.abs(r * sin(angle)) - 1] as const
    sensors(bar(at(8.6), at(14), 1.7, by(8, 14, 20)), 'plastic', COLORS.sensor)
  }
  const signals = body('signals')
  const cable = (spots: Way) =>
    signals(thread(spots, 0.75, by(12, 40, 70), by(4, 7, 10)), 'plastic', COLORS.signal)
  cable([
    [8, RUNNER + 13.8, -3.4],
    [12, RUNNER + 16, -4],
    [40, RUNNER + 16, -5],
    [43, 34, -14],
    [44, 56, -28],
  ])
  cable([
    [AXIS - 14, 45, -1.2],
    [70, 44.5, -5],
    [54, 43, -18],
    [49, 48, -26],
    [48, 56, -28],
  ])

  // --- To the grid ---
  const transformer = body('transformer')
  transformer(box(5, 25, YARD + 1.7, YARD + 21, -42, -24), 'paint', COLORS.transformer)
  for (let i = 0; i < by(5, 9, 9); i++) {
    const x = 6 + i * (18 / (by(5, 9, 9) - 1))
    transformer(box(x - 0.5, x + 0.5, YARD + 4, YARD + 19, -24, -20.5), 'paint', COLORS.transformer)
  }
  for (const x of [9, 15, 21]) {
    transformer(bar([x, YARD + 21, -34], [x, YARD + 31, -34], 1.3, by(8, 14, 20)), 'paint', COLORS.bushing)
    if (tier !== 'low')
      for (let k = 0; k < 4; k++)
        transformer(
          new CylinderGeometry(2.1, 2.1, 0.8, by(8, 14, 20)).translate(x, YARD + 23 + k * 2.2, -34),
          'paint',
          COLORS.bushing,
        )
  }
  for (const dz of [-3, 0, 3])
    transformer(
      thread(
        [
          [58, 72, -18 + dz],
          [44, 72, -37 + dz],
          [24.5, 72, -33 + dz],
        ],
        0.9,
        by(6, 20, 30),
        by(4, 8, 12),
      ),
      'brass',
      COLORS.copper,
    )

  const line = body('line')
  for (const { x, foot, high, z } of TOWERS) {
    const [w, y0] = [6, foot + 1.6]
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
    const at = ([a, b]: readonly [number, number], share: number) =>
      [x + a * w * (1 - 0.75 * share), y0 + (high - y0) * share, z + b * w * (1 - 0.75 * share)] as const
    const levels = by(1, 6, 6)
    corners.forEach((corner, i) => {
      line(bar(at(corner, 0), at(corner, 1), 0.7, by(4, 6, 8)), 'dark-steel', COLORS.tower)
      for (let k = 0; k < levels; k++) {
        const next = corners[(i + 1) % 4]!
        line(
          bar(at(corner, k / levels), at(next, (k + 1) / levels), 0.4, by(3, 5, 6)),
          'dark-steel',
          COLORS.tower,
        )
      }
    })
    line(box(x - 1, x + 1, high - 7, high - 5, z - 11, z + 11), 'dark-steel', COLORS.tower)
  }
  const REACHES = [-9, 0, 9]
  for (const dz of REACHES) {
    line(
      thread(
        Array.from({ length: 13 }, (_, i) => wireAt(i / 12, dz)),
        0.5,
        by(8, 40, 60),
        by(3, 5, 8),
      ),
      'dark-steel',
      COLORS.wire,
    )
    const [x, y, z] = wireAt(0, dz)
    line(
      bar([9 + ((dz + 9) / 9) * 6, YARD + 31, -34], [x, y, z], 0.5, by(3, 5, 8)),
      'dark-steel',
      COLORS.wire,
    )
    line(bar([x, y, z], [x, y + 4, z], 0.9, by(5, 8, 10)), 'dark-steel', COLORS.bushing)
    const [x2, y3, z2] = wireAt(1, dz)
    line(bar([x2, y3, z2], [x2, y3 + 4, z2], 0.9, by(5, 8, 10)), 'dark-steel', COLORS.bushing)
  }
  line(bar(wireAt(1, 0), [215, YARD + 14, -32], 0.5, by(3, 5, 8)), 'dark-steel', COLORS.wire)

  const town = body('town')
  const HOUSES = [
    [214, -30, 9, 12],
    [230, -34, 8, 9],
    [216, -46, 7, 8],
    [233, -14, 9, 10],
    [217, -11, 8, 9],
  ] as const
  HOUSES.forEach(([x, z, w, h], i) => {
    const y = YARD + 1.6
    town(box(x - w / 2, x + w / 2, y, y + h, z - w / 2, z + w / 2), 'bone', COLORS.house[i % 4]!)
    town(
      new ConeGeometry(w * 0.82, w * 0.55, 4).rotateY(PI / 4).translate(x, y + h + w * 0.275, z),
      'bone',
      i % 2 ? 0x8d4336 : 0x5d5148,
    )
    for (const dx of [-0.22, 0.22])
      town(
        box(x + dx * w - 0.9, x + dx * w + 0.9, y + h * 0.45, y + h * 0.78, z + w / 2, z + w / 2 + 0.3),
        'bone',
        0xffd45e,
      )
  })

  // --- Chains: drops of water, and the current ---
  const chain = (part: string, way: Way, gap: number, r: number, color: number) => {
    const add = body(part, part, true)
    const spots = along(way, gap)
    const beads = spots.slice(0, -1).map((spot, i) => ({
      from: new Vector3(...spot).multiplyScalar(S),
      to: new Vector3(...spots[i + 1]!).multiplyScalar(S),
    }))
    for (const { from } of beads)
      add(
        new SphereGeometry(r, by(5, 9, 14), by(4, 7, 10)).translate(
          ...from.clone().divideScalar(S).toArray(),
        ),
        'plastic',
        color,
        { smooth: true },
      )
    bodies.at(-1)!.morphs = [
      (point) => {
        let near = beads[0]!
        for (const bead of beads)
          if (point.distanceToSquared(bead.from) < point.distanceToSquared(near.from)) near = bead
        return point.add(near.to).sub(near.from)
      },
    ]
  }
  chain('water', WATER_WAY, by(24, 11, 11), 2.3, COLORS.drop)
  chain('current', CURRENT_WAY, by(34, 13, 13), 2, COLORS.spark)

  // --- What nobody can see: the push of the water that is stopped ---
  const push = body('push', 'push', true)
  const arrow = (from: Vector3, way: Vector3, reach_: number, thick: number) => {
    const to = from.clone().addScaledVector(way, reach_ - thick * 3)
    push(bar(from.toArray(), to.toArray(), thick, by(4, 12, 18)), 'paint', COLORS.push)
    push(
      new ConeGeometry(thick * 2.1, thick * 3.2, by(5, 14, 20))
        .applyQuaternion(turned('z', Math.atan2(way.y, way.x) - PI / 2))
        .translate(
          ...from
            .clone()
            .addScaledVector(way, reach_ - thick * 1.5)
            .toArray(),
        ),
      'paint',
      COLORS.push,
    )
  }
  // Out against the wall of the pipe, at four places, and as a whole at the bend
  const slope = new Vector3(
    PIPE_WAY[4]![0] - PIPE_WAY[3]![0],
    PIPE_WAY[4]![1] - PIPE_WAY[3]![1],
    0,
  ).normalize()
  const across = new Vector3(-slope.y, slope.x, 0)
  for (const share of [0.3, 0.55, 0.8]) {
    const spot = new Vector3(PIPE_WAY[3]![0], PIPE_WAY[3]![1], 1.6).addScaledVector(
      slope,
      share * Math.hypot(PIPE_WAY[4]![0] - PIPE_WAY[3]![0], PIPE_WAY[4]![1] - PIPE_WAY[3]![1]),
    )
    for (const side of [-1, 1])
      arrow(spot, across.clone().multiplyScalar(side), 10 + 6 * share, 0.9 + 0.5 * share)
  }
  arrow(new Vector3(-22, 7, 1.6), new Vector3(-0.38, -0.925, 0).normalize(), 27, 2.1)
  const flash = body('fault', 'fault', true)
  const [fx, fy, fz] = wireAt(0.2, 9)
  const zig: Line = [
    [2, 13],
    [-6, 1],
    [-0.5, 1],
    [-3, -11],
    [6, 3],
    [0.5, 3],
  ]
  flash(
    slab(
      ShapeUtils.isClockWise(zig.map(([x, y]) => new Vector2(x, y))) ? [...zig].reverse() : zig,
      -1.2,
      1.2,
    )
      .scale(1.35, 1.35, 1)
      .translate(fx, fy, fz + 3),
    'plastic',
    COLORS.push,
  )

  const pose = (phase: number): Record<string, Pose> => {
    const turn = turned('y', -turnsAt(phase) * 2 * PI)
    const on = { position: new Vector3(AXIS * S, 0, 0), rotation: turn }
    const lap = lapAt(wayAt, phase)
    const surge = max(0.02, surgeAt(phase))
    return {
      'upper-lake': { morphs: [(LAKE.full - levelAt(phase)) / (LAKE.full - LAKE.low)] },
      gates: { morphs: [1 - openAt(phase)] },
      runner: on,
      shaft: on,
      'speed-wheel': on,
      rotor: on,
      water: { morphs: [lap] },
      current: isMaking(phase) || isPumping(phase) ? { morphs: [lap] } : { ...HIDDEN, morphs: [lap] },
      push: isLost(phase) && surge > 0.03 ? {} : HIDDEN,
      fault: isLost(phase) ? {} : HIDDEN,
    }
  }
  return { bodies: bodies as Body[], pose, frames: FRAMES, jumps: JUMPS }
}
