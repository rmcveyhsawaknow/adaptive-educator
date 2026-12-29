// A wind turbine with a gearbox, cut open. The shaft of the blades lies along x, the wind comes from -x, and the cut
// takes away the front half. How everything moves is in wind-turbine-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, workshop } from './parts.ts'
import { airAt, anglesAt, arrowSize, featherAt, RATIO, TEETH } from './wind-turbine-motion.ts'

const { PI, cos, sin, max } = Math

/** Height of the main shaft, and of the fast shaft above it. */
const AXIS = 0.135
const MODULE = 0.000667
const OFFSET = 0.014
const PLANET_WAY = (MODULE * (TEETH.sun + TEETH.planet)) / 2
/** Module of the second pair of gears: their teeth fill the way between the two shafts. */
const FAST = (2 * OFFSET) / (TEETH.wheel + TEETH.pinion)
const BLADES = -0.088
const TOWER = -0.004

const COLORS = {
  white: 0xd3dadd,
  tip: 0xc8402f,
  steel: 0xa4abb0,
  dark: 0x4a5259,
  frame: 0x5b6670,
  gear: 0xc9a24a,
  planet: 0xd98a3c,
  casing: 0x3f6f8f,
  green: 0x4f7d63,
  copper: 0xc67a3a,
  red: 0xc8402f,
  blue: 0x2f6fc4,
  yellow: 0xd9b44a,
  cable: 0xe08a2a,
  air: 0x8fc4ea,
  ground: 0x4b5a50,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body: make, lathe, bar, tube } = workshop(tier)
  // The low tier shows flat colors, so there one surface is enough
  const body = (part: string, name: string, unshaded = false) => {
    const add = make(part, name, unshaded)
    return (...[geometry, surface, color, more]: Parameters<typeof add>) =>
      add(geometry, tier === 'low' ? 'paint' : surface, color, more)
  }
  const curve = by(10, 36, 64)

  /** Turns the faces outward when the solid is inside out. */
  const solid = (geometry: BufferGeometry) => {
    const { position } = geometry.attributes
    const index = geometry.index!
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
    let volume = 0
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
  /** A closed outline of [x, radius], turned around a line along x at the height `y`. */
  const round = (outline: readonly (readonly [number, number])[], y: number, sides = by(12, 44, 80)) =>
    solid(
      lathe(
        [...outline, outline[0]!].map(([x, r]) => [r, x] as const),
        sides,
      ),
    )
      .rotateZ(-PI / 2)
      .translate(0, y, 0)
  /** A disk or a tube along x. */
  const ring = (x0: number, x1: number, outer: number, inner: number, y: number, sides?: number) =>
    inner > 0
      ? round(
          [
            [x0, inner],
            [x0, outer],
            [x1, outer],
            [x1, inner],
          ],
          y,
          sides,
        )
      : new CylinderGeometry(outer, outer, x1 - x0, sides ?? by(10, 28, 48))
          .rotateZ(PI / 2)
          .translate((x0 + x1) / 2, y, 0)
  /** A flat shape across the shaft: its x goes to -z, its thickness from x0 to x1. */
  const across = (shape: Shape, x0: number, x1: number, segments = curve) =>
    new ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: segments })
      .rotateY(PI / 2)
      .translate(x0, 0, 0)
  /** The outline of a gear. A tooth points up when `turn` is 0. */
  const teeth = (path: Path, count: number, module: number, turn: number, inward = false) => {
    const pitch = (module * count) / 2
    const each = (2 * PI) / count
    const [root, tip] = inward
      ? [pitch + 1.2 * module, pitch - 0.95 * module]
      : [pitch - 1.2 * module, pitch + 0.95 * module]
    for (let i = 0; i < count; i++)
      for (const [part, radius] of [
        [-0.31, root],
        [-0.13, tip],
        [0.13, tip],
        [0.31, root],
      ] as const) {
        const at = PI / 2 + turn + (i + part) * each
        if (i === 0 && part === -0.31) path.moveTo(radius * cos(at), radius * sin(at))
        else path.lineTo(radius * cos(at), radius * sin(at))
      }
    path.closePath()
    return path
  }
  const gear = (count: number, module: number, turn: number, x0: number, x1: number, bore = 0) => {
    const shape = teeth(new Shape(), count, module, turn) as Shape
    if (bore > 0) shape.holes.push(new Path().absarc(0, 0, bore, 0, 2 * PI, true))
    return across(shape, x0, x1, by(6, 14, 24))
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)

  // --- Blades. Each is a body of its own, because it turns around its length ---
  const TIP = 0.112
  const count = by(9, 28, 44)
  const sections = by(7, 22, 36)
  const blade = () => {
    const places: number[] = []
    const index: number[] = []
    const radii = Array.from(
      { length: sections + 1 },
      (_, i) => 0.0125 + (TIP - 0.0125) * (i / sections) ** 1.15,
    )
    radii.forEach((r) => {
      const t = (r - 0.0125) / (TIP - 0.0125)
      const wing = Math.min(max((t - 0.03) / 0.17, 0), 1) ** 1.2
      const chord = t < 0.2 ? 0.011 + (0.0175 - 0.011) * wing : 0.0175 - 0.0125 * ((t - 0.2) / 0.8) ** 0.8
      const wide = t > 0.95 ? chord * Math.sqrt(max(1 - ((t - 0.95) / 0.05) ** 2 * 0.8, 0)) : chord
      const thick = 0.42 - 0.26 * t
      // The blade is twisted, because the tip moves faster than the root
      const twist = -((24 * (1 - t) ** 2 + 3) * PI) / 180
      for (let k = 0; k < count; k++) {
        const a = (k / count) * 2 * PI
        const s = (1 - cos(a)) / 2
        const half =
          5 *
          thick *
          (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4)
        const foil = {
          z: wide * (0.3 - s),
          x: wide * (Math.sign(sin(a)) * half + 0.03 * 4 * s * (1 - s)),
        }
        const tube_ = { z: 0.0052 * cos(a), x: 0.0052 * sin(a) }
        const z = tube_.z + (foil.z - tube_.z) * wing
        const x = tube_.x + (foil.x - tube_.x) * wing
        places.push(x * cos(twist) + z * sin(twist), r, -x * sin(twist) + z * cos(twist))
      }
    })
    for (let i = 0; i < sections; i++)
      for (let k = 0; k < count; k++) {
        const [a, b] = [i * count + k, i * count + ((k + 1) % count)]
        index.push(a, b, a + count, b, b + count, a + count)
      }
    for (let k = 1; k < count - 1; k++) {
      index.push(0, k + 1, k)
      index.push(sections * count, sections * count + k, sections * count + k + 1)
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.setIndex(index)
    made.computeVertexNormals()
    return solid(made)
  }
  for (let k = 0; k < 3; k++) {
    const add = body('blades', `blade-${k}`)
    add(blade(), 'plastic', COLORS.white, {
      crease: 50,
      tint: ({ y }, target) => (y > 0.099 ? target.set(COLORS.tip) : target),
    })
    add(
      new CylinderGeometry(0.0052, 0.0052, 0.0045, by(10, 24, 36)).translate(0, 0.0102, 0),
      'machined',
      COLORS.steel,
    )
    // The toothed ring that the motor in the hub turns
    add(
      new CylinderGeometry(0.0074, 0.0074, 0.0016, by(10, 30, 48)).translate(0, 0.0086, 0),
      'paint',
      COLORS.steel,
    )
  }

  // --- Hub: a round cover, and the motors that turn the blades ---
  const hub = body('hub', 'hub')
  const HR = 0.0205
  const nose = by(6, 12, 20)
  const dome = (radius: number, reach: number) =>
    Array.from({ length: nose + 1 }, (_, i) => {
      const a = (i / nose) * (PI / 2)
      return [BLADES - 0.008 - reach * cos(a), radius * sin(a)] as const
    })
  hub(
    round(
      [
        ...dome(HR, 0.018),
        [BLADES + 0.0125, HR],
        [BLADES + 0.0125, 0.0068],
        [BLADES + 0.0109, 0.0068],
        [BLADES + 0.0109, HR - 0.0016],
        ...dome(HR - 0.0016, 0.0164).reverse(),
      ],
      0,
    ),
    'plastic',
    COLORS.white,
  )
  const pitch = body('pitch-motors', 'pitch-motors')
  for (let k = 0; k < 3; k++) {
    const turn = (g: BufferGeometry) => g.rotateX((k * 2 * PI) / 3).translate(BLADES, 0, 0)
    pitch(turn(bar([-0.0088, 0.0015, 0], [-0.0088, 0.0072, 0], 0.0021)), 'paint', COLORS.yellow)
    pitch(turn(bar([-0.0088, 0.0072, 0], [-0.0088, 0.0094, 0], 0.0013)), 'machined', COLORS.steel)
  }
  pitch(ring(BLADES - 0.0112, BLADES - 0.0066, 0.0024, 0, 0), 'paint', COLORS.dark)
  pitch(ring(BLADES - 0.0066, BLADES + 0.0105, 0.0032, 0, 0), 'paint', COLORS.steel)

  // --- Main shaft with its bearing ---
  const main = body('main-shaft', 'main-shaft')
  main(ring(BLADES + 0.0128, BLADES + 0.0158, 0.0115, 0, 0), 'machined', COLORS.steel)
  main(ring(BLADES + 0.0158, -0.0145, 0.0058, 0, 0), 'machined', COLORS.steel)
  main(box(-0.0365, -0.0325, 0.0052, 0.0066, -0.0014, 0.0014), 'paint', COLORS.red)
  for (let k = 0; k < by(2, 6, 6); k++)
    main(
      bar([BLADES + 0.0158, 0.0088, 0], [BLADES + 0.0172, 0.0088, 0], 0.0011, 0.0011, 6).rotateX(
        (k * PI) / 3,
      ),
      'paint',
      COLORS.dark,
    )
  const bearing = body('main-bearing', 'main-bearing')
  bearing(ring(-0.0555, -0.0435, 0.0122, 0.0094, AXIS), 'paint', COLORS.casing)
  for (const x of [-0.0525, -0.0465])
    for (let k = 0; k < by(5, 14, 16); k++)
      bearing(
        new CylinderGeometry(0.0015, 0.0015, 0.0042, by(5, 10, 16))
          .rotateZ(PI / 2)
          .translate(x, 0.0076, 0)
          .rotateX((k / by(5, 14, 16)) * 2 * PI)
          .translate(0, AXIS, 0),
        'machined',
        COLORS.steel,
      )
  bearing(box(-0.0555, -0.0435, 0.1075, 0.1235, -0.0085, 0.0085), 'paint', COLORS.casing)

  // --- Gearbox ---
  const [GX0, GX1, GR] = [-0.0165, 0.0315, 0.0222]
  const gearcase = body('gearbox', 'gearbox')
  const plate = (radius: number, hole: number, up: number, x0: number, x1: number) => {
    const shape = new Shape().absarc(0, 0, radius, 0, 2 * PI, false) as Shape
    shape.holes.push(new Path().absarc(0, up, hole, 0, 2 * PI, true))
    return across(shape, x0, x1).translate(0, AXIS, 0)
  }
  gearcase(plate(GR, 0.0064, 0, GX0, GX0 + 0.0018), 'paint', COLORS.casing)
  gearcase(ring(GX0 + 0.0018, GX1 - 0.0018, GR, GR - 0.0017, AXIS), 'paint', COLORS.casing)
  gearcase(plate(GR, 0.0031, OFFSET, GX1 - 0.0018, GX1), 'paint', COLORS.casing)
  const RING = [-0.0072, 0.0008] as const
  const inner = new Shape().absarc(0, 0, GR - 0.002, 0, 2 * PI, false) as Shape
  inner.holes.push(teeth(new Path(), TEETH.ring, MODULE, 0, true))
  gearcase(across(inner, ...RING).translate(0, AXIS, 0), 'machined', COLORS.steel)
  const arms = body('gears', 'arms')
  arms(ring(-0.0142, -0.0112, 0.0155, 0, 0), 'machined', COLORS.steel)
  for (let k = 0; k < 3; k++)
    arms(
      ring(-0.0112, 0.0018, 0.0021, 0, PLANET_WAY, by(6, 16, 24)).rotateX((k * 2 * PI) / 3),
      'paint',
      COLORS.steel,
    )
  for (let k = 0; k < 3; k++) {
    const planet = body('gears', `planet-${k}`)
    planet(gear(TEETH.planet, MODULE, PI / TEETH.planet, RING[0], RING[1], 0.0023), 'brass', COLORS.planet)
  }
  const sun = body('gears', 'sun')
  sun(gear(TEETH.sun, MODULE, 0, RING[0], RING[1]), 'brass', COLORS.gear)
  sun(ring(RING[1], 0.0294, 0.0034, 0, 0), 'machined', COLORS.steel)
  sun(gear(TEETH.wheel, FAST, 0, 0.0118, 0.0192), 'brass', COLORS.gear)

  // --- Fast shaft, brake and generator ---
  const HIGH = AXIS + OFFSET
  const fast = body('fast-shaft', 'fast-shaft')
  fast(gear(TEETH.pinion, FAST, PI / TEETH.pinion, 0.0112, 0.0198), 'brass', COLORS.planet)
  fast(ring(0.0045, 0.0112, 0.0022, 0, 0), 'machined', COLORS.steel)
  fast(ring(0.0198, 0.0562, 0.0022, 0, 0), 'machined', COLORS.steel)
  fast(box(0.049, 0.0525, 0.0018, 0.0033, -0.0009, 0.0009), 'paint', COLORS.red)
  const disk = body('brake', 'brake-disk')
  disk(ring(0.0405, 0.0423, 0.0105, 0.0023, 0), 'machined', COLORS.steel)
  const brake = body('brake', 'brake')
  for (const x of [0.0377, 0.0428])
    brake(box(x, x + 0.0023, HIGH - 0.0112, HIGH - 0.005, -0.004, 0.004), 'paint', COLORS.red)
  brake(box(0.0377, 0.0451, HIGH - 0.0145, HIGH - 0.0112, -0.004, 0.004), 'paint', COLORS.red)
  brake(box(0.0395, 0.0433, 0.1075, HIGH - 0.0145, -0.003, 0.003), 'paint', COLORS.dark)

  const [E0, E1, ER] = [0.0565, 0.1015, 0.0185]
  const casing = body('generator-case', 'generator-case')
  casing(
    round(
      [
        [E0, 0.0027],
        [E0, ER - 0.0015],
        [E0 + 0.0015, ER],
        [E1 - 0.0015, ER],
        [E1, ER - 0.0015],
        [E1, 0.0027],
        [E1 - 0.0015, 0.0027],
        [E1 - 0.0015, ER - 0.0016],
        [E0 + 0.0015, ER - 0.0016],
        [E0 + 0.0015, 0.0027],
      ],
      HIGH,
    ),
    'paint',
    COLORS.green,
  )
  for (let k = 0; k < by(2, 5, 7); k++) {
    const x = E0 + 0.006 + (0.0315 * k) / (by(2, 5, 7) - 1)
    casing(ring(x, x + 0.0014, ER + 0.0012, ER - 0.0004, HIGH), 'paint', COLORS.green)
  }
  const coils = body('coils', 'coils')
  coils(ring(E0 + 0.007, E1 - 0.007, 0.0166, 0.0138, HIGH), 'paint', COLORS.dark)
  const bars = by(10, 24, 36)
  for (let k = 0; k < bars; k++)
    coils(
      ring(E0 + 0.0042, E1 - 0.0042, by(0.0015, 0.0011, 0.0009), 0, 0.0132, by(4, 8, 12))
        .rotateX((k / bars) * 2 * PI)
        .translate(0, HIGH, 0),
      'brass',
      COLORS.copper,
    )
  for (const x of [E0 + 0.0036, E1 - 0.0058])
    coils(ring(x, x + 0.0022, 0.0146, 0.0121, HIGH), 'brass', COLORS.copper)
  const magnet = body('magnets', 'magnets')
  for (let k = 0; k < 4; k++) {
    const part = new Shape()
    const [a, b] = [(k * PI) / 2 + 0.07, ((k + 1) * PI) / 2 - 0.07]
    part.absarc(0, 0, 0.0112, a, b, false)
    part.absarc(0, 0, 0.0046, b, a, true)
    part.closePath()
    magnet(across(part, E0 + 0.0085, E1 - 0.0085, by(5, 12, 20)), 'paint', k % 2 ? COLORS.blue : COLORS.red)
  }
  magnet(ring(0.0566, E1 + 0.002, 0.0022, 0, 0), 'machined', COLORS.steel)
  magnet(ring(E0 + 0.009, E1 - 0.009, 0.0044, 0, 0), 'machined', COLORS.steel)

  // --- Frame that carries everything ---
  const FLOOR = 0.1025
  const frame = body('frame', 'frame')
  for (const z of [-0.0145, 0.0085])
    frame(box(-0.0605, 0.105, FLOOR, 0.107, z, z + 0.006), 'paint', COLORS.frame)
  for (const x of [-0.0545, -0.021, 0.034, 0.0585, 0.093])
    frame(box(x, x + 0.007, FLOOR + 0.0004, 0.1066, -0.0085, 0.0085), 'paint', COLORS.frame)
  for (const x of [-0.0125, 0.0235])
    for (const z of [-0.0135, 0.0095])
      frame(box(x, x + 0.005, 0.1072, 0.1185, z, z + 0.004), 'paint', COLORS.frame)
  for (const x of [0.0605, 0.0925])
    for (const z of [-0.0125, 0.0095])
      frame(box(x, x + 0.005, 0.1072, 0.1352, z, z + 0.003), 'paint', COLORS.frame)

  // --- Cover ---
  const cover = body('nacelle', 'nacelle')
  const [N0, N1, LOW, HIGHT, WIDE] = [-0.066, 0.1115, 0.0965, 0.177, 0.0285]
  const outline = <T extends Path>(path: T, inset: number) => {
    const r = 0.011 - inset
    const [x0, x1, y0, y1] = [-WIDE + inset, WIDE - inset, LOW + inset, HIGHT - inset]
    path.moveTo(x0 + r, y0)
    path.absarc(x1 - r, y0 + r, r, -PI / 2, 0, false)
    path.absarc(x1 - r, y1 - r, r, 0, PI / 2, false)
    path.absarc(x0 + r, y1 - r, r, PI / 2, PI, false)
    path.absarc(x0 + r, y0 + r, r, PI, 1.5 * PI, false)
    path.closePath()
    return path
  }
  const WALL = 0.0016
  const shell = outline(new Shape(), 0)
  shell.holes.push(outline(new Path(), WALL))
  cover(across(shell, N0 + WALL, N1 - WALL, by(4, 10, 16)), 'plastic', COLORS.white)
  const front = outline(new Shape(), 0)
  front.holes.push(new Path().absarc(0, AXIS, 0.0068, 0, 2 * PI, true))
  cover(across(front, N0, N0 + WALL, by(4, 10, 16)), 'plastic', COLORS.white)
  cover(across(outline(new Shape(), 0), N1 - WALL, N1, by(4, 10, 16)), 'plastic', COLORS.white)

  // --- Yaw: a toothed ring on the tower and two motors ---
  const upright = (outline_: readonly (readonly [number, number])[], x: number) =>
    solid(lathe([...outline_, outline_[0]!], by(16, 48, 80))).translate(x, 0, 0)
  const yaw = body('yaw-drive', 'yaw-drive')
  for (const side of [-1, 1]) {
    const x = TOWER + side * 0.0145
    yaw(bar([x, 0.0984, 0], [x, 0.1115, 0], 0.0034), 'paint', COLORS.yellow)
    yaw(bar([x, 0.0905, 0], [x, 0.0984, 0], 0.0014), 'machined', COLORS.steel)
    yaw(bar([x, 0.0905, 0], [x, 0.0938, 0], 0.0024, 0.0024, by(8, 12, 12)), 'brass', COLORS.gear)
  }
  const wheel = new Shape()
  teeth(wheel, by(24, 48, 48), 0.0238 / by(24, 48, 48), 0)
  wheel.holes.push(new Path().absarc(0, 0, 0.0092, 0, 2 * PI, true))
  yaw(
    new ExtrudeGeometry(wheel, { depth: 0.0028, bevelEnabled: false, curveSegments: curve })
      .rotateX(-PI / 2)
      .translate(TOWER, 0.0907, 0),
    'machined',
    COLORS.steel,
  )
  yaw(
    upright(
      [
        [0.0092, 0.0938],
        [0.0112, 0.0938],
        [0.0112, 0.0962],
        [0.0092, 0.0962],
      ],
      TOWER,
    ),
    'paint',
    COLORS.dark,
  )

  // --- Tower, stand and cable ---
  const GROUND = 0.006
  body('tower', 'tower')(
    upright(
      [
        [0.0155, GROUND + 0.0003],
        [0.0118, 0.0904],
        [0.0102, 0.0904],
        [0.0139, GROUND + 0.0003],
      ],
      TOWER,
    ),
    'plastic',
    COLORS.white,
  )
  const base = body('base', 'base')
  base(
    new CylinderGeometry(0.05, 0.053, GROUND, by(24, 56, 96)).translate(TOWER, GROUND / 2, 0),
    'rubber',
    COLORS.ground,
  )
  const cable = body('cable', 'cable')
  cable(
    tube(
      smoothPath([
        [0.0835, 0.1312, -0.004],
        [0.081, 0.119, -0.006],
        [0.058, 0.1096, -0.0066],
        [0.02, 0.1096, -0.0066],
        [0.001, 0.109, -0.005],
        [TOWER + 0.001, 0.099, -0.001],
        [TOWER, 0.08, 0],
        [TOWER, 0.04, 0],
        [TOWER, GROUND + 0.0004, 0],
      ]),
      0.0014,
    ),
    'rubber',
    COLORS.cable,
  )

  // --- Wind sensors on the roof ---
  const sensor = body('wind-sensors', 'wind-sensors')
  const ROOF = HIGHT + 0.0002
  sensor(bar([0.091, ROOF, 0], [0.091, ROOF + 0.0125, 0], 0.0009), 'paint', COLORS.dark)
  sensor(bar([0.091, ROOF + 0.0072, -0.009], [0.091, ROOF + 0.0072, 0.009], 0.0007), 'paint', COLORS.dark)
  sensor(bar([0.091, ROOF + 0.0072, -0.009], [0.091, ROOF + 0.0125, -0.009], 0.0007), 'paint', COLORS.dark)
  sensor(box(0.084, 0.0975, ROOF + 0.0125, ROOF + 0.0135, -0.0004, 0.0004), 'paint', COLORS.red)
  sensor(box(0.0935, 0.099, ROOF + 0.011, ROOF + 0.0175, -0.0004, 0.0004), 'paint', COLORS.red)
  const cups = body('wind-sensors', 'cups')
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * PI) / 3
    const [x, z] = [0.0042 * cos(a), 0.0042 * sin(a)]
    cups(bar([0, 0, 0], [x, 0, z], 0.0004, 0.0004, 5), 'paint', COLORS.dark)
    cups(new SphereGeometry(0.0014, by(6, 12, 18), by(4, 8, 12)).translate(x, 0, z), 'paint', COLORS.dark)
  }

  // --- Wind: arrows that slow down and spread behind the blades ---
  const spacing = by(6, 9, 9)
  const lanes = [
    { y: AXIS + 0.082, z: 0 },
    { y: AXIS + 0.058, z: -0.05 },
    { y: AXIS + 0.004, z: -0.078 },
    { y: AXIS - 0.058, z: -0.055 },
    { y: AXIS - 0.082, z: 0 },
  ]
  const spots = lanes.flatMap(({ y, z }, lane) => {
    const spot = (part: number) => {
      const x = airAt(part)
      const wide = 1 + 0.2 * Math.min(max((x - BLADES + 0.03) / 0.09, 0), 1)
      return { at: new Vector3(x, AXIS + (y - AXIS) * wide, z * wide), size: arrowSize(part) }
    }
    return Array.from({ length: spacing }, (_, i) => ({
      from: spot((i + 0.5 * (lane % 2)) / spacing),
      to: spot(Math.min((i + 1 + 0.5 * (lane % 2)) / spacing, 1)),
    }))
  })
  const air = body('wind', 'wind', true)
  Object.assign(bodies.at(-1)!, {
    laps: spacing,
    morphs: [
      (point: Vector3) => {
        const near = spots.reduce((best, one) =>
          point.distanceToSquared(one.from.at) < point.distanceToSquared(best.from.at) ? one : best,
        )
        return point
          .sub(near.from.at)
          .multiplyScalar(near.to.size / near.from.size)
          .add(near.to.at)
      },
    ],
  })
  for (const { from } of spots) {
    const place = (g: BufferGeometry) =>
      g.scale(from.size, from.size, from.size).translate(from.at.x, from.at.y, from.at.z)
    air(place(bar([-0.01, 0, 0], [0.002, 0, 0], 0.0014, 0.0014, by(4, 10, 16))), 'plastic', COLORS.air)
    air(
      place(new ConeGeometry(0.0036, 0.0075, by(5, 14, 22)).rotateZ(-PI / 2).translate(0.0055, 0, 0)),
      'plastic',
      COLORS.air,
    )
  }

  const [X, Y] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0)]
  const spin = (angle: number) => new Quaternion().setFromAxisAngle(X, angle % (2 * PI))
  const pose = (phase: number): Record<string, Pose> => {
    const { arms: a, planet, sun: s, pinion } = anglesAt(phase)
    const slow = { position: new Vector3(0, AXIS, 0), rotation: spin(a) }
    const quick = { position: new Vector3(0, HIGH, 0), rotation: spin(pinion) }
    const poses: Record<string, Pose> = {
      hub: slow,
      'pitch-motors': slow,
      'main-shaft': slow,
      arms: slow,
      sun: { position: new Vector3(0, AXIS, 0), rotation: spin(s) },
      'fast-shaft': quick,
      'brake-disk': quick,
      magnets: quick,
      cups: {
        position: new Vector3(0.091, ROOF + 0.0132, -0.009),
        rotation: new Quaternion().setFromAxisAngle(Y, 2 * PI * 9 * phase),
      },
    }
    for (let k = 0; k < 3; k++) {
      const at = (k * 2 * PI) / 3
      poses[`blade-${k}`] = {
        position: new Vector3(BLADES, AXIS, 0),
        rotation: spin(a + at).multiply(
          new Quaternion().setFromAxisAngle(Y, (-PI / 2) * 0.96 * featherAt(phase)),
        ),
      }
      poses[`planet-${k}`] = {
        position: new Vector3(0, AXIS + PLANET_WAY * cos(a + at), PLANET_WAY * sin(a + at)),
        rotation: spin(at + planet),
      }
    }
    return poses
  }
  return { bodies, pose, frames: by(8, 20, 20) * RATIO }
}
