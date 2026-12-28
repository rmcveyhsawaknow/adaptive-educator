// A power station that burns coal and makes steam, in overview. The shaft of the turbine lies along x, the river is in
// front, and the cut takes away the front half. How everything moves is in power-station-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  along,
  AXIS,
  COAL,
  DRIPS,
  DRUM,
  DUCT,
  EXHAUST,
  flameAt,
  lengthOf,
  OUTLET,
  POOL,
  rounded,
  sizeAt,
  STACK,
  STEAM,
  turnsAt,
  WATER,
  type Point,
} from './power-station-motion.ts'

const { PI, cos, max, sin, round } = Math

const COLORS = {
  ground: 0x4b5a50,
  brick: 0xa8553f,
  wall: 0xb9b3a3,
  frame: 0x5b6670,
  steel: 0xa4abb0,
  dark: 0x4a5259,
  casing: 0x3f6f8f,
  green: 0x4f7d63,
  concrete: 0x8f938f,
  chimney: 0xc9c2b4,
  red: 0xc8402f,
  blue: 0x2f6fc4,
  copper: 0xc67a3a,
  coal: 0x24262a,
  belt: 0x32363a,
  yellow: 0xd9b44a,
  water: 0x2f7fd0,
  steam: 0xf4f6f7,
  warm: 0xd9803a,
  flame: 0xff8a1e,
  core: 0xffd35a,
  smoke: 0x9a9a96,
  ceramic: 0x7a4a36,
}

type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number]
/** An opening in a wall, by the two directions of the wall. */
type Hole = [number, number, number, number]

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const fine = tier !== 'low'
  const sides = by(8, 28, 48)
  const bodies: Body[] = []
  // The low tier shows flat colors, so there one solid surface is enough
  const plain = (surface: Surface) => (fine || surface === 'gas' || surface === 'flame' ? surface : 'paint')
  const body = (part: string, name: string, extra: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...extra }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, more: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface: plain(surface), color, ...more })
  }
  const box = (...[x0, x1, y0, y1, z0, z1]: Box) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** A rod between two points. */
  const rod = (from: Point, to: Point, radius: number, count = sides) => {
    const [a, b] = [from, to].map(({ x, y, z = 0 }) => new Vector3(x, y, z)) as [Vector3, Vector3]
    const way = b.clone().sub(a)
    return new CylinderGeometry(radius, radius, way.length(), count)
      .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
      .translate(...a.add(b).multiplyScalar(0.5).toArray())
  }
  /** Rods joined by balls. */
  const line = (way: readonly Point[], radius: number, count = sides) => [
    ...way.slice(1).map((to, i) => rod(way[i]!, to, radius, count)),
    ...way
      .slice(1, -1)
      .map(({ x, y, z = 0 }) => new SphereGeometry(radius, count, max(4, count >> 1)).translate(x, y, z)),
  ]
  /** A closed outline of [x, radius], turned around the shaft. */
  const turned = (outline: readonly (readonly [number, number])[], count = by(12, 48, 88)) => {
    const points = outline.map(([x, r]) => new Vector2(r, -x))
    const geometry = new LatheGeometry([...points, points[0]!.clone()], count)
    return solid(geometry)
      .rotateZ(PI / 2)
      .translate(0, AXIS, 0)
  }
  /** Turns the faces outward when the solid is inside out. */
  const solid = (geometry: BufferGeometry) => {
    const { position } = geometry.attributes
    const index = geometry.index!
    let volume = 0
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(position!, index.getX(i))
      b.fromBufferAttribute(position!, index.getX(i + 1))
      c.fromBufferAttribute(position!, index.getX(i + 2))
      volume += a.dot(b.cross(c))
    }
    if (volume < 0) {
      geometry.setIndex(Array.from(index.array).reverse())
      geometry.computeVertexNormals()
    }
    return geometry
  }
  /** A wall with openings. `across` says which direction of the box is thin. */
  const wall = (
    put: (geometry: BufferGeometry) => void,
    at: Box,
    across: 'x' | 'y' | 'z',
    holes: Hole[],
  ) => {
    const [u, v] = { x: [4, 2], y: [0, 4], z: [0, 2] }[across] as [0 | 4, 2 | 4]
    const piece = (u0: number, u1: number, v0: number, v1: number) => {
      if (u1 - u0 < 1e-5 || v1 - v0 < 1e-5) return
      const part: Box = [...at]
      part[u] = u0
      part[(u + 1) as 1 | 5] = u1
      part[v] = v0
      part[(v + 1) as 3 | 5] = v1
      put(box(...part))
    }
    let from = at[v]!
    const [u0, u1, end] = [at[u]!, at[u + 1]!, at[v + 1]!]
    for (const [h0, h1, k0, k1] of [...holes].sort((a, b) => a[2] - b[2])) {
      piece(u0, u1, from, k0)
      piece(u0, h0, k0, k1)
      piece(h1, u1, k0, k1)
      from = k1
    }
    piece(u0, u1, from, end)
  }
  /** A bent pipe in the plane of the cut, open inside and closed at its rims. */
  const pipe = (way: readonly Point[], outer: number, inner: number) => {
    const points: number[] = []
    const faces: number[] = []
    const count = by(8, 24, 40)
    way.forEach((at, i) => {
      const [before, after] = [way[max(i - 1, 0)]!, way[Math.min(i + 1, way.length - 1)]!]
      const far = Math.hypot(after.x - before.x, after.y - before.y)
      const side = { x: -(after.y - before.y) / far, y: (after.x - before.x) / far }
      for (const radius of [outer, inner])
        for (let k = 0; k < count; k++) {
          const a = ((k + 0.5) / count) * 2 * PI
          points.push(at.x + side.x * radius * cos(a), at.y + side.y * radius * cos(a), radius * sin(a))
        }
    })
    const at = (i: number, ring: 0 | 1, k: number) => (2 * i + ring) * count + (k % count)
    const quad = (a: number, b: number, c: number, d: number) => faces.push(a, b, c, a, c, d)
    for (let k = 0; k < count; k++) {
      for (let i = 0; i < way.length - 1; i++) {
        quad(at(i, 0, k), at(i + 1, 0, k), at(i + 1, 0, k + 1), at(i, 0, k + 1))
        quad(at(i, 1, k), at(i, 1, k + 1), at(i + 1, 1, k + 1), at(i + 1, 1, k))
      }
      const last = way.length - 1
      quad(at(0, 0, k), at(0, 0, k + 1), at(0, 1, k + 1), at(0, 1, k))
      quad(at(last, 0, k), at(last, 1, k), at(last, 1, k + 1), at(last, 0, k + 1))
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    made.setIndex(faces)
    made.computeVertexNormals()
    return solid(made)
  }
  /** Beads that move along some ways, each to the place of the next one, `trips` times the whole way in a cycle. */
  const stream = (
    part: string,
    name: string,
    ways: readonly (readonly Point[])[],
    spacing: number,
    trips: number,
    shape: (i: number) => BufferGeometry,
    surface: Surface,
    color: number,
    grows = true,
  ) => {
    const count = max(2, round(lengthOf(ways[0]!) / spacing))
    const beads = ways.flatMap((way) =>
      Array.from({ length: count }, (_, i) => {
        const spot = (k: number) => {
          const { x, y, z } = along(way, (k / count) * lengthOf(way))
          return { at: new Vector3(x, y, z), size: grows ? sizeAt(k / count) : 1 }
        }
        return { from: spot(i), to: spot(i + 1) }
      }),
    )
    const add = body(part, name, {
      laps: count * trips,
      unshaded: true,
      morphs: [
        (point) => {
          const { from, to } = beads.reduce((best, bead) =>
            point.distanceToSquared(bead.from.at) < point.distanceToSquared(best.from.at) ? bead : best,
          )
          return point
            .sub(from.at)
            .multiplyScalar(to.size / from.size)
            .add(to.at)
        },
      ],
    })
    beads.forEach(({ from: { at, size } }, i) =>
      add(shape(i).scale(size, size, size).translate(at.x, at.y, at.z), surface, color, {
        smooth: surface !== 'rubber',
      }),
    )
  }
  const ball = (radius: number) => () => new SphereGeometry(radius, by(5, 12, 18), by(3, 8, 12))
  const GROUND = 0.008

  // --- Ground, legs and foundations ---
  const base = body('base', 'base')
  base(box(-0.232, 0.222, 0, GROUND, -0.05, 0.045), 'rubber', COLORS.ground)
  base(box(-0.232, 0.222, 0, 0.004, 0.045, 0.068), 'rubber', COLORS.ground)
  for (const [x0, x1] of [
    [-0.232, -0.03],
    [0.152, 0.222],
  ] as const)
    base(box(x0, x1, 0.004, GROUND, 0.045, 0.068), 'rubber', COLORS.ground)
  for (const x of [0.121, 0.15])
    for (const z of [-0.015, 0.015])
      base(box(x - 0.004, x + 0.004, GROUND, 0.054, z - 0.005, z + 0.005), 'rubber', COLORS.concrete)
  for (const z of [-0.013, 0.013])
    base(box(0.002, 0.01, GROUND, 0.0625, z - 0.003, z + 0.003), 'rubber', COLORS.concrete)

  // Under the pump and its motor
  base(box(-0.0235, -0.0045, GROUND, 0.0098, -0.03, 0.0075), 'rubber', COLORS.concrete)
  for (const x of [-0.0205, -0.0075])
    base(box(x - 0.002, x + 0.002, 0.0098, 0.0165, -0.028, -0.014), 'rubber', COLORS.concrete)

  // --- Coal: belt, mill and the pipe to the fire ---
  const fuel = body('coal', 'coal-belt')
  const [low, high] = COAL as [Point, Point]
  const slope = Math.atan2(high.y - low.y, high.x - low.x)
  const strip = (thick: number, wide: number, down: number) =>
    new BoxGeometry(lengthOf(COAL) + 0.004, thick, wide)
      .rotateZ(slope)
      .translate((low.x + high.x) / 2, (low.y + high.y) / 2 - down, 0.032)
  fuel(strip(0.0014, 0.011, 0.0036), 'rubber', COLORS.belt)
  for (const z of [0.0258, 0.0382])
    fuel(strip(0.004, 0.0012, 0.0042).translate(0, 0, z - 0.032), 'paint', COLORS.yellow)
  for (const share of [0.12, 0.62])
    for (const z of [0.0262, 0.0378]) {
      const { x, y } = along(COAL, share * lengthOf(COAL))
      fuel(rod({ x, y: GROUND, z }, { x, y: y - 0.005, z }, 0.0011, by(5, 10, 16)), 'paint', COLORS.yellow)
    }
  const mill = { x: -0.1555, z: 0.032 }
  const cup = (r0: number, r1: number, y0: number, y1: number) =>
    new CylinderGeometry(r1, r0, y1 - y0, sides).translate(mill.x, (y0 + y1) / 2, mill.z)
  fuel(cup(0.012, 0.012, GROUND, 0.014), 'paint', COLORS.dark)
  fuel(cup(0.0095, 0.0095, 0.014, 0.036), 'paint', COLORS.green)
  fuel(cup(0.0095, 0.004, 0.036, 0.043), 'paint', COLORS.green)
  fuel(cup(0.004, 0.0085, 0.043, 0.054), 'paint', COLORS.green)
  for (const geometry of line(
    [
      { x: mill.x + 0.003, y: 0.033, z: mill.z },
      { x: -0.147, y: 0.046, z: 0.026 },
      { x: -0.147, y: 0.05, z: 0.012 },
      { x: -0.1365, y: 0.05, z: 0.004 },
    ],
    0.0032,
  ))
    fuel(geometry, 'paint', COLORS.dark)
  stream(
    'coal',
    'coal-lumps',
    [COAL],
    0.0056,
    1,
    (i) => new DodecahedronGeometry(0.0027).rotateX(i * 1.7).rotateY(i * 2.3),
    'rubber',
    COLORS.coal,
    false,
  )

  // --- Boiler: a tall room with walls, lined with tubes ---
  const [B0, B1, FLOOR, ROOF, DEEP, THICK] = [-0.14, -0.058, 0.02, 0.174, 0.037, 0.0028]
  const boiler = body('boiler', 'boiler')
  const brick = (geometry: BufferGeometry) => boiler(geometry, 'paint', COLORS.brick)
  const PIPE = { outer: 0.0062, inner: 0.0048 }
  const FEED = { outer: 0.0044, inner: 0.0032 }
  const hole = (x: number, y: number, r: number): Hole => [x - r, x + r, y - r, y + r]
  const [IN0, IN1] = [B0 + THICK, B1 - THICK]
  wall(brick, [B0, B1, FLOOR, FLOOR + THICK, -DEEP, DEEP], 'y', [])
  wall(brick, [B0, B1, ROOF - THICK, ROOF, -DEEP, DEEP], 'y', [hole(DRUM.x, 0, PIPE.outer * 0.72)])
  wall(brick, [B0, IN0, FLOOR + THICK, ROOF - THICK, -DEEP, DEEP], 'x', [
    [-0.0085, 0.0085, DUCT - 0.0065, DUCT + 0.0065],
  ])
  wall(brick, [IN1, B1, FLOOR + THICK, ROOF - THICK, -DEEP, DEEP], 'x', [hole(0, 0.028, FEED.outer * 0.72)])
  for (const side of [-1, 1]) {
    const z = side * (DEEP - THICK / 2)
    wall(brick, [IN0, IN1, FLOOR + THICK, ROOF - THICK, z - THICK / 2, z + THICK / 2], 'z', [])
  }
  // Steel bands around the walls, and legs
  for (const y of fine ? [0.05, 0.085, 0.12, 0.158] : [0.085]) {
    for (const side of [-1, 1]) {
      const z = side * (DEEP + 0.0008)
      boiler(box(B0 - 0.0016, B1 + 0.0016, y, y + 0.003, z - 0.0008, z + 0.0008), 'paint', COLORS.frame)
    }
    boiler(box(B1, B1 + 0.0016, y, y + 0.003, -DEEP, DEEP), 'paint', COLORS.frame)
  }
  for (const x of [B0 + 0.004, B1 - 0.004])
    for (const z of [-DEEP + 0.004, DEEP - 0.004])
      boiler(box(x - 0.003, x + 0.003, GROUND, FLOOR, z - 0.003, z + 0.003), 'paint', COLORS.frame)

  const tubes = body('tubes', 'tubes')
  const [cold, hot] = [new Color(COLORS.water), new Color(COLORS.steam)]
  const [T0, T1, TZ] = [IN0 + 0.0026, IN1 - 0.0026, DEEP - THICK - 0.0026]
  const [BOTTOM, TOP] = [0.028, 0.133]
  const boil = {
    tint: ({ y }: Vector3, target: Color) =>
      target.lerpColors(cold, hot, Math.min(max((y - 0.04) / 0.08, 0), 1)),
  }
  const pitch = by(0.0135, 0.0052, 0.0044)
  const spots: [number, number][] = []
  const alongX = round((T1 - T0) / pitch)
  const alongZ = round((2 * TZ) / pitch)
  for (let i = 0; i <= alongX; i++)
    for (const side of [-1, 1]) spots.push([T0 + ((T1 - T0) * i) / alongX, side * TZ])
  for (let i = 1; i < alongZ; i++) for (const x of [T0, T1]) spots.push([x, -TZ + (2 * TZ * i) / alongZ])
  // The color changes from point to point, so a tube has several pieces
  const lengths = by(3, 6, 6)
  for (const [x, z] of spots) {
    // The pipe with coal dust and the pipe with water need room
    if (x === T0 && Math.abs(z) < 0.0065) continue
    for (let k = 0; k < lengths; k++)
      tubes(
        new CylinderGeometry(0.0014, 0.0014, (TOP - BOTTOM) / lengths, by(4, 8, 12), 1, true).translate(
          x,
          BOTTOM + ((k + 0.5) * (TOP - BOTTOM)) / lengths,
          z,
        ),
        'paint',
        COLORS.water,
        boil,
      )
  }
  const corners = (y: number): Point[] =>
    [
      [T0, -TZ],
      [T1, -TZ],
      [T1, TZ],
      [T0, TZ],
    ].map(([x, z]) => ({ x: x!, y, z: z! }))
  for (const y of [BOTTOM, TOP]) {
    const ring = corners(y)
    for (const geometry of line([...ring, ring[0]!, ring[1]!], 0.0021, by(6, 14, 22)))
      tubes(geometry, 'paint', y === TOP ? COLORS.steam : COLORS.water)
  }
  for (const z of [-0.022, -0.008, 0.008, 0.022])
    tubes(
      rod({ x: T1, y: TOP, z }, { x: DRUM.x + 0.007, y: DRUM.y - 0.006, z }, 0.0017, by(6, 12, 18)),
      'paint',
      COLORS.steam,
    )

  // --- Drum and steam pipe ---
  const drum = body('steam-pipe', 'drum')
  const ringAt = (outer: number, inner: number, from: number, to: number) => {
    const shape = new Shape().absarc(0, 0, outer, 0, 2 * PI, false)
    if (inner > 0) shape.holes.push(new Path().absarc(0, 0, inner, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth: to - from,
      bevelEnabled: false,
      curveSegments: by(8, 20, 32),
    }).translate(0, 0, from)
  }
  const [DR, LONG] = [DRUM.radius, 0.031]
  // The top of the drum is open where the steam pipe begins
  const shellOf = (from: number, to: number, gap: number) => {
    const shape = new Shape()
    shape.absarc(0, 0, DR, PI / 2 + gap, PI / 2 - gap + 2 * PI, false)
    shape.absarc(0, 0, DR - 0.0016, PI / 2 - gap + 2 * PI, PI / 2 + gap, true)
    shape.closePath()
    return new ExtrudeGeometry(shape, {
      depth: to - from,
      bevelEnabled: false,
      curveSegments: by(14, 36, 60),
    }).translate(DRUM.x, DRUM.y, from)
  }
  drum(shellOf(-PIPE.inner, PIPE.inner, 0.46), 'machined', COLORS.steel)
  for (const side of [-1, 1]) {
    const [from, to] = side < 0 ? [-LONG, -PIPE.inner] : [PIPE.inner, LONG]
    drum(ringAt(DR, DR - 0.0016, from, to).translate(DRUM.x, DRUM.y, 0), 'machined', COLORS.steel)
    drum(
      ringAt(DR, 0, side * LONG - 0.0008, side * LONG + 0.0008).translate(DRUM.x, DRUM.y, 0),
      'machined',
      COLORS.steel,
    )
  }
  const steamWay = rounded(STEAM, 0.014, by(4, 9, 14))
  const pipeWay = rounded(
    [{ x: DRUM.x, y: DRUM.y + DR - 0.0022 }, ...STEAM.slice(1, 4), { x: 0.0004, y: AXIS }],
    0.014,
    by(4, 9, 14),
  )
  drum(pipe(pipeWay, PIPE.outer, PIPE.inner), 'machined', COLORS.steel)
  for (const [x, y, upright] of [
    [DRUM.x, ROOF + 0.001, true],
    [-0.022, 0.13, true],
    [-0.05, 0.186, false],
  ] as const) {
    const flange = ringAt(PIPE.outer + 0.002, PIPE.outer - 0.0004, -0.001, 0.001)
    drum(
      (upright ? flange.rotateX(PI / 2) : flange.rotateY(PI / 2)).translate(x, y, 0),
      'dark-steel',
      COLORS.steel,
    )
  }

  // --- Fire ---
  const flames = by(4, 7, 9)
  const flamesAt: Vector3[] = []
  const profile = (height: number, wide: number) =>
    new LatheGeometry(
      Array.from({ length: by(6, 12, 18) + 1 }, (_, i, { length } = { length: by(6, 12, 18) + 1 }) => {
        const t = i / (length - 1)
        return new Vector2(max(wide * Math.sqrt(t) * (1 - t) ** 0.8 * 1.9, 0), t * height)
      }),
      by(7, 14, 22),
    )
  for (let i = 0; i < flames; i++) {
    const turn = i * 2.4
    const far = i === 0 ? 0 : 0.0075 + 0.0095 * (i / flames)
    const [height, wide] = [0.056 - 0.02 * (i / flames), 0.0092]
    const add = body('fire', `flame-${i}`, {
      unshaded: true,
      morphs: [
        ({ x, y, z }) => new Vector3(x * 0.86 + 0.004 * sin(y * 90 + i) * (y / height), y * 1.38, z * 0.86),
      ],
    })
    add(profile(height, wide), 'flame', COLORS.flame, { smooth: true })
    if (fine) add(profile(height * 0.55, wide * 0.55), 'flame', COLORS.core, { smooth: true })
    flamesAt.push(new Vector3(-0.1 + far * cos(turn), 0.036, -0.004 + far * 0.8 * sin(turn)))
  }

  // --- Chimney with the duct ---
  const stack = body('chimney', 'chimney')
  const [SX, IN, SO] = [STACK.x, 0.0066, 0.0105]
  const upright = (outline: readonly (readonly [number, number])[]) => {
    const points = outline.map(([r, y]) => new Vector2(r, y))
    return solid(new LatheGeometry([...points, points[0]!.clone()], by(14, 36, 60))).translate(SX, 0, 0)
  }
  const chalk = (geometry: BufferGeometry) => stack(geometry, 'paint', COLORS.chimney)
  chalk(
    upright([
      [0.0095, GROUND],
      [0.013, GROUND],
      [SO, DUCT - 0.009],
      [IN, DUCT - 0.009],
    ]),
  )
  chalk(
    upright([
      [IN, DUCT + 0.009],
      [SO, DUCT + 0.009],
      [0.0087, 0.206],
      [IN - 0.0004, 0.206],
    ]),
  )
  stack(
    upright([
      [IN - 0.0004, 0.2063],
      [0.0087, 0.2063],
      [0.0085, 0.216],
      [IN - 0.0005, 0.216],
    ]),
    'paint',
    COLORS.red,
  )
  chalk(
    upright([
      [IN - 0.0005, 0.2163],
      [0.0085, 0.2163],
      [0.0083, STACK.top],
      [IN - 0.0006, STACK.top],
    ]),
  )
  // The room where the duct ends
  const [D0, D1] = [DUCT - 0.0088, DUCT + 0.0088]
  chalk(box(SX - SO, SX - SO + 0.002, D0, D1, -SO, SO))
  for (const side of [-1, 1]) {
    chalk(box(SX - SO + 0.002, SX + SO, D0, D1, side * (SO - 0.001) - 0.001, side * (SO - 0.001) + 0.001))
    const y = DUCT + side * 0.0076
    stack(box(SX + SO, B0 - 0.0003, y - 0.0009, y + 0.0009, -0.0098, 0.0098), 'paint', COLORS.frame)
    const z = side * 0.0092
    stack(
      box(SX + SO, B0 - 0.0003, DUCT - 0.0066, DUCT + 0.0066, z - 0.0006, z + 0.0006),
      'paint',
      COLORS.frame,
    )
  }
  stream(
    'exhaust',
    'exhaust',
    [rounded(EXHAUST, 0.012, 6)],
    by(0.02, 0.0125, 0.0105),
    2,
    ball(0.0044),
    'gas',
    COLORS.smoke,
  )

  // --- Turbine ---
  const [E0, E1, HZ, HT] = [0.062, 0.09, 0.0315, AXIS + 0.032]
  const cone = (x: number) => 0.0135 + (0.0135 * max(x - 0.004, 0)) / (E0 - 0.004)
  const casing = body('turbine-case', 'turbine-case')
  casing(
    turned([
      [0.0006, PIPE.inner],
      [0.0006, 0.0135],
      [0.004, 0.0135],
      [E0 - 0.0004, cone(E0)],
      [E0 - 0.0004, cone(E0) - 0.0018],
      [0.005, 0.0117],
      [0.0028, 0.0117],
      [0.0028, PIPE.inner],
    ]),
    'paint',
    COLORS.casing,
  )
  for (const x of fine ? [0.02, 0.041] : [])
    casing(
      turned([
        [x, cone(x) - 0.0004],
        [x, cone(x) + 0.0022],
        [x + 0.0018, cone(x) + 0.0022],
        [x + 0.0018, cone(x) - 0.0004],
      ]),
      'paint',
      COLORS.casing,
    )
  /** An upright plate across the shaft with a round opening. */
  const gate = (x: number, radius: number) => {
    const shape = new Shape([
      new Vector2(-HZ, 0.046),
      new Vector2(HZ, 0.046),
      new Vector2(HZ, HT),
      new Vector2(-HZ, HT),
    ])
    shape.holes.push(new Path().absarc(0, AXIS, radius, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, { depth: 0.0018, bevelEnabled: false, curveSegments: by(10, 28, 48) })
      .rotateY(PI / 2)
      .translate(x, 0, 0)
  }
  casing(gate(E0, cone(E0) - 0.0018), 'paint', COLORS.casing)
  casing(gate(E1 - 0.0018, 0.0042), 'paint', COLORS.casing)
  casing(box(E0 + 0.0018, E1 - 0.0018, HT - 0.0018, HT, -HZ, HZ), 'paint', COLORS.casing)
  for (const side of [-1, 1])
    casing(
      box(
        E0 + 0.0018,
        E1 - 0.0018,
        0.046,
        HT - 0.0018,
        side * (HZ - 0.0009) - 0.0009,
        side * (HZ - 0.0009) + 0.0009,
      ),
      'paint',
      COLORS.casing,
    )

  const blades = body('blades', 'blades')
  const shaftRod = (from: number, to: number, radius: number) =>
    new CylinderGeometry(radius, radius, to - from, sides).rotateZ(PI / 2).translate((from + to) / 2, 0, 0)
  blades(shaftRod(0.0045, 0.108, 0.0034), 'machined', COLORS.steel)
  blades(shaftRod(0.006, 0.0615, 0.0062), 'machined', COLORS.steel)
  const stages = by(5, 7, 8)
  const each = by(8, 20, 30)
  for (let s = 0; s < stages; s++) {
    const x = 0.0085 + (0.05 * s) / (stages - 1)
    const tip = cone(x - 0.002) - 0.0034
    for (let k = 0; k < each; k++)
      blades(
        new BoxGeometry(by(0.004, 0.0036, 0.0034), tip - 0.0055, 0.0007)
          .rotateY(0.6)
          .translate(x, (tip + 0.0055) / 2, 0)
          .rotateX(((k + s * 0.3) / each) * 2 * PI),
        'machined',
        // One blade of each wheel is orange, so that the turning can be seen
        k === 0 ? COLORS.warm : COLORS.steel,
      )
  }
  for (const [x, r] of [[0.097, 0.0062]] as const) {
    blades(shaftRod(x - 0.002, x + 0.002, r), 'dark-steel', COLORS.steel)
    blades(box(x - 0.0021, x + 0.0021, 0.003, 0.0064, -0.0012, 0.0012), 'paint', COLORS.warm)
  }

  // --- Generator ---
  const [G0, G1, GR] = [0.108, 0.156, 0.0255]
  const housing = body('generator-case', 'generator-case')
  housing(
    turned([
      [G0, 0.0042],
      [G0, GR - 0.002],
      [G0 + 0.002, GR],
      [G1 - 0.002, GR],
      [G1, GR - 0.002],
      [G1, 0.0042],
      [G1 - 0.002, 0.0042],
      [G1 - 0.002, GR - 0.0022],
      [G0 + 0.002, GR - 0.0022],
      [G0 + 0.002, 0.0042],
    ]),
    'paint',
    COLORS.green,
  )
  for (let k = 0; k < by(2, 5, 7); k++) {
    const x = G0 + 0.007 + (0.032 * k) / (by(2, 5, 7) - 1)
    housing(
      turned([
        [x, GR - 0.0004],
        [x, GR + 0.0014],
        [x + 0.0016, GR + 0.0014],
        [x + 0.0016, GR - 0.0004],
      ]),
      'paint',
      COLORS.green,
    )
  }
  const coils = body('coils', 'coils')
  coils(
    turned([
      [G0 + 0.008, 0.0195],
      [G0 + 0.008, 0.0229],
      [G1 - 0.008, 0.0229],
      [G1 - 0.008, 0.0195],
    ]),
    'dark-steel',
    COLORS.dark,
  )
  const bars = by(10, 24, 36)
  for (let k = 0; k < bars; k++)
    coils(
      shaftRod(G0 + 0.0045, G1 - 0.0045, by(0.0018, 0.0013, 0.0011))
        .translate(0, 0.0186, 0)
        .rotateX((k / bars) * 2 * PI)
        .translate(0, AXIS, 0),
      'brass',
      COLORS.copper,
    )
  for (const x of [G0 + 0.004, G1 - 0.0065])
    coils(
      turned([
        [x, 0.0174],
        [x, 0.0202],
        [x + 0.0025, 0.0202],
        [x + 0.0025, 0.0174],
      ]),
      'brass',
      COLORS.copper,
    )
  const magnet = body('magnet', 'magnet')
  for (const [from, color] of [
    [0, COLORS.red],
    [PI, COLORS.blue],
  ] as const) {
    const half = new Shape().absarc(0, 0, 0.0142, from + 0.05, from + PI - 0.05, false)
    half.closePath()
    magnet(
      new ExtrudeGeometry(half, {
        depth: G1 - G0 - 0.018,
        bevelEnabled: false,
        curveSegments: by(8, 20, 32),
      })
        .rotateY(PI / 2)
        .translate(G0 + 0.009, 0, 0),
      'paint',
      color,
    )
  }
  magnet(shaftRod(0.1084, G1 + 0.004, 0.0034), 'machined', COLORS.steel)

  // --- Condenser ---
  const [C0, C1, C2, CZ] = [0.026, 0.1, 0.046, 0.0315]
  const condenser = body('condenser', 'condenser')
  const grey = (geometry: BufferGeometry) => condenser(geometry, 'paint', COLORS.wall)
  const LOW = 0.0105
  wall(grey, [C0, C1, LOW, LOW + 0.0018, -CZ, CZ], 'y', [])
  wall(grey, [C0, C1, C2 - 0.0021, C2 - 0.0003, -CZ, CZ], 'y', [
    [E0 + 0.0018, E1 - 0.0018, -CZ + 0.0018, CZ - 0.0018],
  ])
  wall(grey, [C0, C0 + 0.0018, LOW + 0.0018, C2 - 0.0021, -CZ, CZ], 'x', [
    hole(0, OUTLET, FEED.outer * 0.72),
  ])
  wall(grey, [C1 - 0.0018, C1, LOW + 0.0018, C2 - 0.0021, -CZ, CZ], 'x', [])
  for (const side of [-1, 1]) {
    const z = side * (CZ - 0.0009)
    wall(grey, [C0 + 0.0018, C1 - 0.0018, LOW + 0.0018, C2 - 0.0021, z - 0.0009, z + 0.0009], 'z', [])
  }
  for (const x of [C0 + 0.006, C1 - 0.006])
    grey(box(x - 0.003, x + 0.003, GROUND + 0.0001, LOW, -CZ + 0.003, CZ - 0.003))

  const river = body('river', 'river')
  const [blue, warm] = [new Color(COLORS.water), new Color(COLORS.warm)]
  const heat = {
    tint: ({ x }: Vector3, target: Color) => target.lerpColors(blue, warm, (x - C0) / (C1 - C0)),
  }
  const rows = by(3, 4, 4)
  const across = by(3, 8, 9)
  const cooling = body('cooling-tubes', 'cooling-tubes')
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < across; k++) {
      const [y, z] = [0.026 + (0.0135 * r) / (rows - 1), -0.0255 + (0.051 * k) / (across - 1)]
      for (let s = 0; s < by(1, 4, 4); s++) {
        const [a, b] = [C0 + 0.0022, C1 - 0.0022]
        const [x0, x1] = [a + ((b - a) * s) / by(1, 4, 4), a + ((b - a) * (s + 1)) / by(1, 4, 4)]
        cooling(rod({ x: x0, y, z }, { x: x1, y, z }, 0.0014, by(5, 10, 14)), 'paint', COLORS.water, heat)
      }
    }
  river(box(-0.0298, 0.1518, 0.0041, 0.0066, 0.0452, 0.0678), 'oil', COLORS.water)
  for (const [x, end, color] of [
    [0.0165, C0 - 0.0002, COLORS.water],
    [0.1095, C1 + 0.0002, COLORS.warm],
  ] as const) {
    for (const geometry of line(
      [
        { x, y: 0.0052, z: 0.056 },
        { x, y: 0.031, z: 0.056 },
        { x, y: 0.031, z: -0.012 },
        { x: end, y: 0.031, z: -0.012 },
      ],
      0.0046,
    ))
      river(geometry, 'paint', color)
  }

  // --- Water in the drum, in the condenser and on its way back ---
  const water = body('water', 'water', { unshaded: true })
  const half = new Shape().absarc(0, 0, DR - 0.0019, PI, 2 * PI, false)
  half.closePath()
  water(
    new ExtrudeGeometry(half, {
      depth: 2 * LONG - 0.003,
      bevelEnabled: false,
      curveSegments: by(8, 20, 32),
    }).translate(DRUM.x, DRUM.y - 0.0005, -LONG + 0.0015),
    'paint',
    COLORS.water,
  )
  water(box(C0 + 0.0021, C1 - 0.0021, LOW + 0.0021, POOL, -CZ + 0.0021, CZ - 0.0021), 'paint', COLORS.water)
  const waterWay = rounded(WATER, 0.006, by(3, 6, 8))
  stream(
    'water',
    'water-back',
    [waterWay],
    by(0.012, 0.0075, 0.0068),
    2,
    ball(0.0026),
    'paint',
    COLORS.water,
  )
  stream('water', 'drips', DRIPS, 0.0023, 5, ball(0.0011), 'paint', COLORS.water)
  stream('steam', 'steam', [steamWay], by(0.016, 0.0105, 0.009), 3, ball(0.0036), 'plastic', COLORS.steam)

  const pump = body('pump', 'pump')
  const feed = [{ x: C0 - 0.0004, y: OUTLET }, ...WATER.slice(1, 3), { x: IN1 - 0.001, y: 0.028 }]
  pump(pipe(rounded(feed, 0.006, by(3, 6, 8)), FEED.outer, FEED.inner), 'machined', COLORS.steel)
  const wheel = body('pump', 'pump-wheel')
  const drumOf = (r: number, z0: number, z1: number) =>
    new CylinderGeometry(r, r, z1 - z0, sides).rotateX(PI / 2).translate(-0.014, 0.0195, (z0 + z1) / 2)
  wheel(drumOf(0.0105, -0.007, 0.007), 'paint', COLORS.casing)
  wheel(drumOf(0.0075, 0.007, 0.0085), 'paint', COLORS.casing)
  wheel(drumOf(0.0085, -0.031, -0.0095), 'paint', COLORS.green)
  wheel(drumOf(0.003, -0.0095, -0.007), 'machined', COLORS.steel)

  // --- Transformer and line ---
  const grid = body('transformer', 'transformer')
  grid(box(0.176, 0.202, GROUND, 0.043, -0.017, 0.017), 'paint', COLORS.frame)
  for (let k = 0; k < by(3, 7, 9); k++) {
    const x = 0.1785 + (0.021 * k) / (by(3, 7, 9) - 1)
    for (const side of [-1, 1])
      grid(
        box(x - 0.0006, x + 0.0006, 0.013, 0.039, side * 0.0195 - 0.0025, side * 0.0195 + 0.0025),
        'paint',
        COLORS.frame,
      )
  }
  // The thick cable from the generator
  for (const geometry of line(
    [
      { x: 0.1345, y: 0.0475 },
      { x: 0.1345, y: 0.026 },
      { x: 0.177, y: 0.026 },
    ],
    0.004,
  ))
    grid(geometry, 'paint', COLORS.copper)
  const mast = { x: 0.212, z: -0.036 }
  for (const [dx, dz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const)
    grid(
      rod(
        { x: mast.x + dx * 0.0065, y: GROUND, z: mast.z + dz * 0.0065 },
        { x: mast.x + dx * 0.0012, y: 0.158, z: mast.z + dz * 0.0012 },
        0.0009,
        by(4, 6, 8),
      ),
      'dark-steel',
      COLORS.steel,
    )
  for (let k = 0; k < by(3, 7, 9); k++) {
    const count = by(3, 7, 9)
    const [y0, y1] = [k, k + 1].map((i) => GROUND + (0.15 * i) / count) as [number, number]
    const wide = (y: number) => 0.0065 - (0.0053 * (y - GROUND)) / 0.15
    for (const side of [-1, 1]) {
      const turn = k % 2 ? 1 : -1
      grid(
        rod(
          { x: mast.x - turn * wide(y0), y: y0, z: mast.z + side * wide(y0) },
          { x: mast.x + turn * wide(y1), y: y1, z: mast.z + side * wide(y1) },
          0.0006,
          4,
        ),
        'dark-steel',
        COLORS.steel,
      )
      grid(
        rod(
          { x: mast.x + side * wide(y0), y: y0, z: mast.z - turn * wide(y0) },
          { x: mast.x + side * wide(y1), y: y1, z: mast.z + turn * wide(y1) },
          0.0006,
          4,
        ),
        'dark-steel',
        COLORS.steel,
      )
    }
  }
  ;[0.118, 0.134, 0.15].forEach((y, k) => {
    const z = mast.z + 0.021
    grid(
      box(mast.x - 0.0011, mast.x + 0.0011, y, y + 0.0018, mast.z - 0.004, z + 0.001),
      'dark-steel',
      COLORS.steel,
    )
    grid(
      rod({ x: mast.x, y: y - 0.007, z }, { x: mast.x, y, z }, 0.0014, by(5, 10, 16)),
      'ceramic',
      COLORS.ceramic,
    )
    const from = { x: 0.182 + 0.007 * k, y: 0.0565, z: -0.006 }
    grid(rod({ ...from, y: 0.0428 }, from, 0.0017, by(6, 12, 18)), 'ceramic', COLORS.ceramic)
    for (let d = 0; d < by(0, 3, 4); d++)
      grid(
        new CylinderGeometry(0.0026, 0.0028, 0.0011, by(6, 14, 20)).translate(
          from.x,
          0.0455 + d * 0.0029,
          from.z,
        ),
        'ceramic',
        COLORS.ceramic,
      )
    grid(rod(from, { x: mast.x, y: y - 0.007, z }, 0.0006, by(4, 6, 8)), 'dark-steel', COLORS.steel)
  })

  const X = new Vector3(1, 0, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const turn = {
      position: new Vector3(0, AXIS, 0),
      rotation: new Quaternion().setFromAxisAngle(X, 2 * PI * (turnsAt(phase) % 1)),
    }
    const poses: Record<string, Pose> = { blades: turn, magnet: turn }
    for (let i = 0; i < flames; i++)
      poses[`flame-${i}`] = { position: flamesAt[i]!.clone(), morphs: [flameAt(phase, i)] }
    return poses
  }
  return { bodies, pose, frames: by(56, 112, 112) }
}
