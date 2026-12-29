// A leaf cell in the light. Carbon comes in as carbon dioxide, becomes sugar, and ends as wall or goes out again.
// The cut takes away the front half of the cell. What moves is in plant-cell-motion.ts.
import {
  CylinderGeometry,
  Path,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { between, HIDDEN, smoothPath, workshop, type Point } from './parts.ts'
import {
  CELL,
  CHAIN,
  CHLOROPLAST,
  DRAWN,
  MITO,
  NUCLEUS,
  travel,
  VACUOLE,
  type Traveler,
} from './plant-cell-motion.ts'
import { insideOut } from './shapes.ts'

const { abs, cos, max, PI, sign, sin } = Math
const COLORS = {
  wall: 0xb7a36a,
  face: 0xd9c78f,
  edge: 0xc98f6a,
  chain: 0x5b4636,
  membrane: 0xe9cdb4,
  vacuole: 0x9fcbe6,
  green: 0x58a045,
  stroma: 0xb9d99a,
  disc: 0x226b2c,
  starch: 0xf3ecd9,
  nucleus: 0xb9a3d8,
  dna: 0x5d6f86,
  mito: 0xd9694a,
  fold: 0xf0a58c,
  light: 0xffd23a,
  carbon: 0x33363b,
  oxygen: 0xd23b32,
  hydrogen: 0xf4f6f8,
  ring: 0x7d838b,
  atp: 0xf39a1d,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube, block } = workshop(tier)
  const around = [by(15, 44, 80), by(9, 28, 52)] as const
  /** A closed skin between an egg (soft = 2) and a box (soft = 8 or more) */
  const pillow = (
    [x, y, z]: Point,
    soft: number,
    [w, h]: readonly [number, number] = around,
    down = PI,
  ): BufferGeometry => {
    const made = new SphereGeometry(1, w, h, 0, 2 * PI, 0, down)
    const at = made.attributes.position!
    for (let i = 0; i < at.count; i++) {
      const way = [at.getX(i), at.getY(i), at.getZ(i)] as const
      const far = way.reduce((sum, v) => sum + abs(v) ** soft, 0) ** (-1 / soft)
      at.setXYZ(i, way[0] * far * x, way[1] * far * y, way[2] * far * z)
    }
    made.computeVertexNormals()
    return made
  }
  const less = (half: Point, by: number): Point => [half[0] - by, half[1] - by, half[2] - by]
  const skins = (
    put: ReturnType<typeof body>,
    [x, y, z]: Point,
    half: Point,
    thick: number,
    soft: number,
    colors: readonly [number, number],
    detail: readonly [number, number] = around,
  ) => {
    put(pillow(half, soft, detail).translate(x, y, z), 'membrane', colors[0], { smooth: true })
    put(insideOut(pillow(less(half, thick), soft, detail)).translate(x, y, z), 'membrane', colors[1], {
      smooth: true,
    })
  }

  // --- The wall, with a chain of sugars that shows what it is made of, and the cell membrane inside it.
  // Both have two halves with a face each. The cut takes away the front one.
  const all: Point = [CELL.x, CELL.y, CELL.z]
  const [sides, rings] = [by(20, 72, 112), by(6, 16, 24)]
  const shell = (half: Point, front: boolean, inner: boolean) => {
    const made = pillow([half[0], half[2], half[1]], 7, [sides, rings], PI / 2).rotateX(PI / 2)
    if (!front) made.rotateY(PI)
    return (inner ? insideOut(made) : made).translate(0, CELL.at, 0)
  }
  /** The edge of such a half, corner for corner */
  const rim = (half: Point) =>
    Array.from({ length: sides }, (_, i) => {
      const [x, y] = [cos((2 * PI * i) / sides), sin((2 * PI * i) / sides)]
      const far = (abs(x) ** 7 + abs(y) ** 7) ** (-1 / 7)
      return new Vector2(x * far * half[0], y * far * half[1])
    })
  const halves = (part: string, outside: Point, thick: number, color: number, faceColor: number) => {
    const inside = less(outside, thick)
    for (const front of [false, true]) {
      const put = body(part, front ? `front-${part}` : part)
      for (const inner of [false, true])
        put(shell(inner ? inside : outside, front, inner), 'membrane', color, { smooth: true })
      const face = new Shape(rim(outside))
      face.holes.push(new Path(rim(inside)))
      const flat = new ShapeGeometry(face)
      if (front) flat.rotateY(PI)
      put(flat.translate(0, CELL.at, front ? 0.0002 : -0.0002), 'membrane', faceColor)
    }
  }
  halves('cell-wall', all, CELL.wall, COLORS.wall, COLORS.face)
  halves('cell-membrane', less(all, CELL.wall + 0.0006), 0.0016, COLORS.membrane, COLORS.edge)
  /** Six dark balls in a ring: the six carbon atoms of a sugar */
  const sugar = (put: ReturnType<typeof body>, [x, y, z]: Point) => {
    const r = 0.0038
    put(
      new TorusGeometry(r, 0.0007, by(3, 5, 7), 6).rotateZ(PI / 6).translate(x, y, z),
      'plastic',
      COLORS.ring,
    )
    for (let i = 0; i < 6; i++) {
      const a = (PI / 3) * i + PI / 6
      put(
        new SphereGeometry(0.0015, by(4, 7, 11), by(3, 5, 8)).translate(x + r * cos(a), y + r * sin(a), z),
        'plastic',
        COLORS.carbon,
      )
    }
  }
  const chain = body('cellulose')
  for (let i = 0; i < CHAIN.count; i++) {
    const x = CHAIN.from + CHAIN.step * i
    sugar(chain, [x, CHAIN.y, CHAIN.z])
    if (i > 0)
      chain(
        bar(
          [x - CHAIN.step + 0.0041, CHAIN.y, CHAIN.z],
          [x - 0.0041, CHAIN.y, CHAIN.z],
          0.0008,
          0.0008,
          by(3, 6, 10),
        ),
        'plastic',
        COLORS.oxygen,
      )
  }

  // --- The vacuole
  const { x: vx, y: vy } = VACUOLE
  skins(body('vacuole'), [vx, vy, 0], VACUOLE.half, 0.0016, 3, [COLORS.vacuole, COLORS.vacuole])

  // --- Chloroplasts. One is cut open. The others lie behind it.
  const chloroplast = body('chloroplasts')
  const { x: gx, y: gy, half } = CHLOROPLAST
  skins(chloroplast, [gx, gy, 0], half, 0.0011, 2.6, [COLORS.green, COLORS.green])
  skins(chloroplast, [gx, gy, 0], less(half, 0.0022), 0.0009, 2.6, [COLORS.green, COLORS.stroma])
  const small = [by(7, 18, 32), by(5, 12, 22)] as const
  for (const [x, y, z, lean] of [
    [0.0, 0.172, -0.044, 0.1],
    [-0.105, 0.104, -0.046, 1.2],
    [0.112, 0.116, -0.045, 1.5],
    [-0.02, 0.04, -0.047, -0.2],
    [0.075, 0.176, -0.045, -0.1],
  ] as const)
    chloroplast(
      pillow([0.025, 0.0125, 0.0125], 2.2, small).rotateZ(lean).translate(x, y, z),
      'membrane',
      COLORS.green,
      { smooth: true },
    )

  // --- Thylakoids: flat discs in stacks, behind the cut
  const discs = body('thylakoids')
  const [R, THICK, GAP] = [0.0072, 0.0022, 0.0031]
  const stacks: [number, number, number][] = [
    [-0.036, -0.002, 4],
    [-0.0185, 0.003, 6],
    [0, -0.002, 6],
    [0.0185, 0.003, 6],
    [0.036, -0.002, 4],
  ]
  for (const [x, y, count] of stacks)
    for (let i = 0; i < count; i++)
      discs(
        new CylinderGeometry(R, R, THICK, by(8, 16, 30)).translate(
          gx + x,
          gy + y + (i - (count - 1) / 2) * GAP,
          -R - 0.0008,
        ),
        'membrane',
        COLORS.disc,
      )
  for (const [i, y] of [
    [0, 0.0005],
    [1, 0.0005],
    [2, 0.0005],
    [3, 0.0005],
  ] as const)
    discs(
      block(0.0185, 0.0011, 0.008, 0.0004).translate(gx - 0.027 + i * 0.0183, gy + y, -R - 0.002),
      'membrane',
      COLORS.disc,
    )
  const starch = body('starch')
  for (const [x, y] of [
    [-0.024, -0.0145],
    [0.023, -0.0145],
  ] as const)
    starch(
      pillow([0.0068, 0.0034, 0.0042], 2, small).translate(gx + x, gy + y, -0.0065),
      'ceramic',
      COLORS.starch,
      {
        smooth: true,
      },
    )

  // --- Nucleus with its DNA
  const nucleus = body('nucleus')
  const { x: nx, y: ny, r } = NUCLEUS
  skins(
    nucleus,
    [nx, ny, 0],
    [r, r, r],
    0.0016,
    2,
    [COLORS.nucleus, COLORS.nucleus],
    [by(14, 36, 56), by(10, 24, 38)],
  )
  const count = by(24, 40, 60)
  const thread: Point[] = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    return [
      nx + 0.017 * sin(2 * PI * 2.3 * t + 0.4) * (0.55 + 0.45 * cos(2 * PI * 1.1 * t)),
      ny + 0.017 * cos(2 * PI * 3.1 * t),
      -0.007 - 0.009 * (0.5 + 0.5 * sin(2 * PI * 1.7 * t)),
    ]
  })
  body('nucleus', 'dna')(
    tube(smoothPath(thread), 0.0011, by(18, 90, 170), by(3, 6, 10)),
    'plastic',
    COLORS.dna,
  )

  // --- Mitochondria: a smooth skin, and inside it a second one with deep folds
  const mito = body('mitochondria')
  const place = (g: BufferGeometry, x: number, y: number, z: number, lean: number) =>
    g.rotateZ(PI / 2 + lean).translate(x, y, z)
  const skin = (long: number, wide: number, n = by(6, 16, 24)) =>
    Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = -PI / 2 + (PI * i) / n
      return [max(0, wide * cos(a)), sign(sin(a)) * (long - wide) * (i === n / 2 ? 0 : 1) + wide * sin(a)]
    })
  const { long, wide } = MITO
  mito(place(lathe(skin(long, wide), by(10, 28, 44)), MITO.x, MITO.y, 0, 0), 'membrane', COLORS.mito, {
    smooth: true,
  })
  mito(
    place(insideOut(lathe(skin(long - 0.0012, wide - 0.0012), by(10, 28, 44))), MITO.x, MITO.y, 0, 0),
    'membrane',
    COLORS.mito,
    { smooth: true },
  )
  mito(
    place(lathe(skin(0.021, 0.0095), by(8, 18, 28)), 0.03, 0.115, -0.05, 0.35),
    'membrane',
    COLORS.mito,
    {
      smooth: true,
    },
  )
  const cristae: [number, number][] = [[0, -long + 0.003]]
  const many = by(4, 7, 7)
  const edge = wide - 0.0028
  for (let i = 0; i < many; i++) {
    const at = (v: number) => -long + 0.0085 + ((i + v) / many) * (2 * long - 0.017)
    cristae.push([edge, at(0.08)], [edge, at(0.42)], [0.005, at(0.46)], [0.005, at(0.62)], [edge, at(0.66)])
  }
  cristae.push([edge, long - 0.0088], [0, long - 0.003])
  body('mitochondria', 'folds')(
    place(lathe(cristae, by(8, 20, 38)), MITO.x, MITO.y, 0, 0),
    'membrane',
    COLORS.fold,
  )

  // --- Light on the open chloroplast
  const light = body('light', 'light', true)
  for (const x of [-0.03, 0, 0.03]) {
    const [a, b]: [Point, Point] = [
      [gx + x + 0.022, CELL.at + CELL.y + 0.05, 0.004],
      [gx + x + 0.004, gy + half[1] - 0.004, 0.004],
    ]
    light(bar(a, b, 0.0011), 'plastic', COLORS.light)
    const way = new Vector3(...b)
      .sub(new Vector3(...a))
      .normalize()
      .multiplyScalar(0.008)
    light(bar(b, [b[0] + way.x, b[1] + way.y, b[2]], 0.0032, 0.0001), 'plastic', COLORS.light)
  }

  // --- What travels
  const BIG = 1.45
  const ball = (size: number, x: number, y: number) =>
    new SphereGeometry(size * BIG, by(4, 7, 11), by(3, 5, 8)).translate(x * BIG, y * BIG, 0)
  type Put = ReturnType<typeof body>
  const molecules = {
    carbonDioxide(put: Put, x: number, y: number) {
      put(ball(0.0021, x, y), 'plastic', COLORS.carbon)
      for (const side of [-1, 1]) put(ball(0.0018, x + side * 0.0031, y), 'plastic', COLORS.oxygen)
    },
    water(put: Put, x: number, y: number) {
      put(ball(0.0021, x, y), 'plastic', COLORS.oxygen)
      for (const side of [-1, 1])
        put(ball(0.0013, x + side * 0.0021, y - 0.0016), 'plastic', COLORS.hydrogen)
    },
    oxygen(put: Put, x: number, y: number) {
      for (const side of [-1, 1]) put(ball(0.002, x + side * 0.0016, y), 'plastic', COLORS.oxygen)
    },
  }
  const group = (
    name: Traveler,
    part: string,
    kind: keyof typeof molecules,
    count: number,
    columns: number,
    [stepX, stepY]: readonly [number, number],
  ) => {
    const put = body(part, name, true)
    const rows = count / columns
    for (let i = 0; i < count; i++)
      molecules[kind](
        put,
        ((i % columns) - (columns - 1) / 2) * stepX,
        (Math.floor(i / columns) - (rows - 1) / 2) * stepY,
      )
  }
  group('carbonDioxideIn', 'carbon-dioxide', 'carbonDioxide', DRAWN.carbonDioxideIn, 4, [0.0125, 0.0062])
  group('waterIn', 'water', 'water', DRAWN.waterIn, 4, [0.0095, 0.0062])
  group('oxygenOut', 'oxygen', 'oxygen', DRAWN.oxygenOut, 2, [0.0095, 0.0068])
  group('oxygenOver', 'oxygen', 'oxygen', DRAWN.oxygenOver, 3, [0.0095, 0.0068])
  group(
    'carbonDioxideBack',
    'carbon-dioxide',
    'carbonDioxide',
    DRAWN.carbonDioxideBack,
    3,
    [0.0125, 0.0062],
  )
  group('waterBack', 'water', 'water', DRAWN.waterBack, 3, [0.0095, 0.0062])
  for (const name of ['sugarToWall', 'sugarToPower'] as const) sugar(body('sugar', name, true), [0, 0, 0])
  const atp = body('atp', 'atp', true)
  for (let i = 0; i < 5; i++) {
    const [x, y] = [((i % 3) - 1) * 0.0085 + (i > 2 ? 0.0042 : 0), i > 2 ? -0.0042 : 0.0042]
    for (let k = 0; k < 3; k++) atp(ball(0.0015, x + (k - 1) * 0.0021, y), 'plastic', COLORS.atp)
  }

  // A sugar on its way is drawn larger than the ones in the narrow wall.
  const larger = (name: string, phase: number) =>
    name === 'sugarToPower' ? 1.4 : name === 'sugarToWall' ? 1.4 - 0.4 * between(phase, 0.42, 0.52) : 1
  const pose = (phase: number) =>
    Object.fromEntries(
      Object.entries(travel(phase)).map(([name, { at, size }]): [string, Pose] => {
        const scale = size * larger(name, phase)
        return [
          name,
          size > 0.02 ? { position: new Vector3(...at), scale: new Vector3(scale, scale, scale) } : HIDDEN,
        ]
      }),
    )
  return { bodies, pose, frames: by(90, 140, 200) }
}
