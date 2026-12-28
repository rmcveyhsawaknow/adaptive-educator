// A pumping engine after James Watt, small enough for a table. The front is at +z, and the cut takes away the front half.
// How it runs is in beam-engine-motion.ts.
import {
  BoxGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  ARM,
  balanceValveAt,
  belowAt,
  between,
  liftAt,
  steamValveAt,
  STROKE,
  tiltAt,
  TIMES,
} from './beam-engine-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, cos, sin } = Math

const COLORS = {
  iron: 0x59646c,
  steel: 0xa4abb0,
  copper: 0xb8703c,
  brick: 0xa65f45,
  stone: 0x8d8474,
  wood: 0x8a5f38,
  plank: 0x6f4b2d,
  brass: 0xc9a24a,
  water: 0x3d86c8,
  steam: 0xf1f3f5,
  fire: 0xff8a2a,
  flame: 0xffd257,
  coal: 0x26272a,
}

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  // The low tier shows flat colors, so there one surface is enough, and each body is drawn at once
  const plain = (surface: Surface) => (tier === 'low' && surface !== 'spark' ? 'paint' : surface)
  const body = (part: string, name: string, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface: plain(surface), color, crease })
  }
  const round = by(14, 32, 56)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const rod = (x: number, y0: number, y1: number, r: number, sides = by(8, 18, 28)) =>
    new CylinderGeometry(r, r, y1 - y0, sides).translate(x, (y0 + y1) / 2, 0)
  /** A solid turned around an upright axis at x. The outline runs once around the material. */
  const turned = (x: number, outline: [number, number][]) =>
    new LatheGeometry(
      [...outline, outline[0]!].map(([r, y]) => new Vector2(r, y)),
      round,
    ).translate(x, 0, 0)
  /** The back half of a column, for water that is seen in the cut. */
  const half = (x: number, y0: number, y1: number, r: number) => {
    const shape = new Shape()
    shape.moveTo(r, 0)
    shape.absarc(0, 0, r, 0, PI)
    shape.closePath()
    return new ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: by(8, 16, 28) })
      .rotateX(-PI / 2)
      .translate(x, y0, -0.0004)
  }
  /** Turns a surface inside out. */
  const inward = (geometry: BufferGeometry) => {
    const index = geometry.index!
    for (let i = 0; i < index.count; i += 3) {
      const [a, b] = [index.getX(i), index.getX(i + 1)]
      index.setX(i, b)
      index.setX(i + 1, a)
    }
    geometry.computeVertexNormals()
    return geometry
  }
  const line = (points: [number, number][]) => {
    // Extra points beside each corner keep the bends small
    const path: Vector3[] = []
    points.forEach(([x, y], i) => {
      const here = new Vector3(x, y, 0)
      const [before, after] = [points[i - 1], points[i + 1]]
      if (!before || !after) return void path.push(here)
      for (const [nx, ny] of [before, after]) {
        const other = new Vector3(nx, ny, 0)
        path.push(here.clone().lerp(other, Math.min(0.006 / here.distanceTo(other), 0.45)))
      }
    })
    return new CatmullRomCurve3(path, false, 'centripetal')
  }

  // --- Where things stand ---
  const [CYL, WALL, PUMP, AIR, BOIL, SIDE] = [-0.06, 0.04, 0.14, -0.012, -0.16, -0.101]
  const PIVOT = 0.268
  const [FLOOR, ROOF, BORE] = [0.088, 0.171, 0.026]
  const PISTON = FLOOR + 0.005

  const base = body('base', 'base')
  base(box(-0.208, 0.186, 0, 0.012, -0.05, 0.05), 'rubber', COLORS.plank)

  // --- Boiler, its bricks and the fire ---
  const boiler = body('boiler', 'boiler')
  boiler(
    turned(BOIL, [
      [0.0001, 0.046],
      [0.034, 0.042],
      [0.036, 0.075],
      [0.034, 0.1],
      [0.024, 0.122],
      [0.0001, 0.131],
      [0.0001, 0.1285],
      [0.0226, 0.12],
      [0.0315, 0.0988],
      [0.0335, 0.075],
      [0.0318, 0.0455],
      [0.0001, 0.049],
    ]),
    'brass',
    COLORS.copper,
    35,
  )
  for (const y of [0.075, 0.1])
    boiler(
      new TorusGeometry(y > 0.09 ? 0.0342 : 0.0362, 0.0013, by(4, 8, 12), round)
        .rotateX(PI / 2)
        .translate(BOIL, y, 0),
      'brass',
      COLORS.copper,
      60,
    )
  const oven = body('oven', 'oven')
  const front = new Shape()
  front.moveTo(-0.042, 0)
  front.lineTo(0.042, 0)
  front.lineTo(0.042, 0.03)
  front.lineTo(-0.042, 0.03)
  front.closePath()
  const door = new Path()
  door.moveTo(-0.022, 0.003)
  door.lineTo(-0.022, 0.016)
  door.absarc(0, 0.016, 0.022, PI, 0, true)
  door.lineTo(0.022, 0.003)
  door.closePath()
  // The arch must stay below the top of the bricks
  front.holes.push(door)
  const rows = by(2, 4, 5)
  for (let i = 0; i < rows; i++) {
    const deep = 0.08 / rows
    oven(
      new ExtrudeGeometry(front, { depth: deep * 0.96, bevelEnabled: false, curveSegments: by(6, 12, 20) })
        .scale(1, 0.77, 1)
        .translate(BOIL, 0.012, -0.04 + i * deep),
      'rubber',
      i % 2 ? COLORS.brick : 0x9a563e,
    )
  }
  for (const x of [-0.04, 0.04])
    oven(box(BOIL + x - 0.003, BOIL + x + 0.003, 0.035, 0.066, -0.04, 0.04), 'rubber', COLORS.brick)
  oven(box(BOIL - 0.043, BOIL + 0.043, 0.035, 0.066, -0.044, -0.038), 'rubber', COLORS.brick)
  const coals = body('fire', 'coals')
  for (let i = 0; i < by(8, 16, 26); i++)
    coals(
      new SphereGeometry(0.0036, by(5, 8, 10), by(4, 6, 8)).translate(
        BOIL + ((i * 0.618) % 1) * 0.032 - 0.016,
        0.0165 + (i % 3) * 0.0012,
        ((i * 0.38) % 1) * 0.05 - 0.028,
      ),
      'rubber',
      i % 3 ? COLORS.coal : 0xc2411f,
    )
  const FLAMES = by(1, 3, 3)
  for (let k = 0; k < FLAMES; k++) {
    const flame = body('fire', `flame-${k}`, true)
    for (const z of [-0.018, 0.006]) {
      flame(new ConeGeometry(0.0055, 0.015, by(6, 12, 18)).translate(0, 0.0075, z), 'spark', COLORS.fire)
      flame(
        new ConeGeometry(0.003, 0.009, by(6, 12, 18)).translate(0, 0.0045, z + 0.004),
        'spark',
        COLORS.flame,
      )
    }
  }
  const boiling = body('boiler-water', 'boiler-water')
  boiling(half(BOIL, 0.05, 0.088, 0.0312), 'ceramic', COLORS.water, 40)

  // --- Cylinder with its feet and lid ---
  const cylinder = body('cylinder', 'cylinder')
  const [IN, OUT, LIP] = [BORE + 0.0006, BORE + 0.0045, BORE + 0.009]
  cylinder(
    turned(CYL, [
      [0.0001, FLOOR - 0.006],
      [LIP, FLOOR - 0.006],
      [LIP, FLOOR],
      [OUT, FLOOR + 0.002],
      [OUT, ROOF - 0.002],
      [LIP, ROOF],
      [LIP, ROOF + 0.006],
      [0.0036, ROOF + 0.006],
      [0.0036, ROOF],
      [IN, ROOF],
      [IN, FLOOR],
      [0.0001, FLOOR],
    ]),
    'cast',
    COLORS.iron,
    30,
  )
  const bolts = by(6, 10, 12)
  for (let i = 0; i < bolts; i++) {
    const at = ((i + 0.5) / bolts) * 2 * PI
    cylinder(
      new CylinderGeometry(0.0019, 0.0019, 0.004, 6).translate(
        CYL + (BORE + 0.0066) * cos(at),
        ROOF + 0.0078,
        (BORE + 0.0066) * sin(at),
      ),
      'machined',
      COLORS.steel,
    )
  }
  const legs = body('base', 'legs')
  for (const x of [-0.029, 0.029])
    legs(box(CYL + x - 0.004, CYL + x + 0.004, 0.012, FLOOR - 0.006, -0.044, -0.036), 'rubber', COLORS.wood)
  legs(box(CYL - 0.034, WALL - 0.013, FLOOR - 0.011, FLOOR - 0.006, -0.044, -0.014), 'rubber', COLORS.wood)

  const piston = body('piston', 'piston')
  piston(rod(CYL, 0, 0.008, BORE, round), 'machined', COLORS.steel, 40)
  piston(
    new TorusGeometry(BORE - 0.0008, 0.0016, by(5, 8, 12), round).rotateX(PI / 2).translate(CYL, 0.004, 0),
    'brass',
    COLORS.brass,
    60,
  )
  piston(rod(CYL, 0.008, 0.092, 0.0032), 'machined', COLORS.steel)
  piston(rod(CYL, 0.088, 0.096, 0.0055), 'brass', COLORS.brass)

  // --- Pipes with three valves ---
  const pipes = body('pipes', 'pipes')
  const PIPE = [0.0068, 0.0052] as const
  const routes: [number, number][][] = [
    [
      [BOIL, 0.126],
      [BOIL, 0.163],
      [SIDE, 0.163],
      [CYL - OUT, 0.163],
    ],
    [
      [SIDE, 0.163],
      [SIDE, 0.096],
    ],
    [
      [CYL - OUT, 0.096],
      [SIDE, 0.096],
      [SIDE, 0.039],
      [CYL - 0.0145, 0.039],
    ],
  ]
  for (const route of routes) {
    const path = line(route)
    pipes(new TubeGeometry(path, by(14, 40, 60), PIPE[0], by(10, 20, 28)), 'brass', COLORS.copper, 50)
    pipes(
      inward(new TubeGeometry(path, by(14, 40, 60), PIPE[1], by(10, 20, 28))),
      'brass',
      COLORS.copper,
      50,
    )
  }
  const places = {
    'steam-valve': [-0.122, 0.163, 0],
    'balance-valve': [SIDE, 0.13, PI / 2],
    'exhaust-valve': [SIDE, 0.071, PI / 2],
  } as const
  for (const id of ['steam-valve', 'balance-valve', 'exhaust-valve'] as const) {
    const valve = body(id, id)
    // A round plate on an axle. Closed, it stands across the pipe.
    valve(
      new CylinderGeometry(0.0052, 0.0052, 0.0016, by(12, 24, 36)).rotateZ(PI / 2),
      'machined',
      0xd8b04a,
      40,
    )
    valve(
      new CylinderGeometry(0.0014, 0.0014, 0.03, by(6, 12, 16)).rotateX(PI / 2),
      'machined',
      COLORS.steel,
    )
    valve(box(-0.0125, 0.0125, -0.0016, 0.0016, -0.0165, -0.0145), 'machined', COLORS.steel)
  }

  // --- Tank with cold water, condenser and air pump ---
  const tank = body('tank', 'tank')
  const [T0, T1, TOP] = [-0.088, 0.012, 0.066]
  for (const [x0, x1, z0, z1] of [
    [T0, T0 + 0.004, -0.032, 0.032],
    [T1 - 0.004, T1, -0.032, 0.032],
    [T0 + 0.004, T1 - 0.004, -0.032, -0.028],
    [T0 + 0.004, T1 - 0.004, 0.028, 0.032],
  ] as const)
    tank(box(x0, x1, 0.012, TOP, z0, z1), 'rubber', COLORS.wood)
  const cold = body('cold-water', 'cold-water')
  cold(box(T0 + 0.0045, T1 - 0.0045, 0.0125, 0.06, -0.0275, -0.0145), 'ceramic', COLORS.water)
  const vessel = (part: string, x: number, r: number, low: number, high: number, open: number) =>
    body(part, part)(
      turned(x, [
        [0.0001, low - 0.002],
        [r + 0.002, low - 0.002],
        [r + 0.002, high + 0.002],
        [open, high + 0.002],
        [open, high],
        [r, high],
        [r, low],
        [0.0001, low],
      ]),
      'cast',
      0x7b878e,
      30,
    )
  vessel('condenser', CYL, 0.0125, 0.019, 0.055, 0.0001)
  vessel('air-pump', AIR, 0.0095, 0.019, 0.06, 0.003)
  const link = line([
    [CYL + 0.0125, 0.0225],
    [AIR - 0.0095, 0.0225],
  ])
  pipes(new TubeGeometry(link, by(3, 6, 10), 0.0032, by(8, 14, 20)), 'brass', COLORS.copper, 50)
  const bucket = body('air-rod', 'air-bucket')
  bucket(rod(AIR, 0, 0.005, 0.0092, round), 'brass', COLORS.brass, 40)
  bucket(rod(AIR, 0.005, PIVOT - 0.05, 0.0018), 'machined', COLORS.steel)
  const drops = body('drops', 'drops', true)
  for (let i = 0; i < 9; i++)
    drops(
      new SphereGeometry(0.0018, by(6, 12, 18), by(5, 8, 12))
        .scale(1, 1.3, 1)
        .translate(((i * 0.618) % 1) * 0.018 - 0.009, (i / 9) * 0.026, -0.002 + (i % 3) * 0.002),
      'ceramic',
      COLORS.water,
    )
  body('drops', 'pool')(half(CYL, 0.0192, 0.0252, 0.0122), 'ceramic', COLORS.water, 40)

  // --- Wall and beam ---
  const wall = body('wall', 'wall')
  const courses = by(5, 10, 12)
  const tall = (PIVOT - 0.016 - 0.012) / courses
  for (let i = 0; i < courses; i++) {
    const y = 0.012 + i * tall
    const shift = i % 2 ? 0.006 : 0
    for (const [z0, z1] of [
      [-0.026, -0.008 + shift],
      [-0.0075 + shift, 0.026],
    ] as const)
      wall(box(WALL - 0.013, WALL + 0.013, y, y + tall * 0.97, z0, z1), 'rubber', COLORS.stone)
  }
  wall(box(WALL - 0.008, WALL + 0.008, PIVOT - 0.017, PIVOT - 0.004, -0.018, 0.018), 'cast', COLORS.iron)

  const beam = body('beam', 'beam')
  const bar = new Shape()
  bar.moveTo(-ARM + 0.012, -0.006)
  bar.lineTo(0, -0.0095)
  bar.lineTo(ARM - 0.012, -0.006)
  bar.lineTo(ARM - 0.012, 0.006)
  bar.lineTo(0, 0.0095)
  bar.lineTo(-ARM + 0.012, 0.006)
  bar.closePath()
  const solid = (shape: Shape, deep: number, bevel: number) =>
    new ExtrudeGeometry(shape, {
      depth: deep - 2 * bevel,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: by(1, 2, 3),
      curveSegments: by(8, 18, 30),
    }).translate(0, 0, -deep / 2 + bevel)
  beam(solid(bar, 0.016, 0.001), 'rubber', COLORS.wood)
  const OPEN = 0.36
  for (const side of [0, PI]) {
    const head = new Shape()
    head.moveTo(ARM * cos(-OPEN), ARM * sin(-OPEN))
    head.absarc(0, 0, ARM, -OPEN, OPEN, false)
    head.lineTo((ARM - 0.013) * cos(OPEN * 0.8), (ARM - 0.013) * sin(OPEN * 0.8))
    head.absarc(0, 0, ARM - 0.013, OPEN * 0.8, -OPEN * 0.8, true)
    head.closePath()
    beam(solid(head, 0.014, 0.0008).rotateZ(side), 'rubber', COLORS.plank)
  }
  beam(
    new CylinderGeometry(0.0045, 0.0045, 0.044, by(10, 20, 32)).rotateX(PI / 2),
    'machined',
    COLORS.steel,
  )
  for (const x of [-0.05, 0.05])
    beam(box(x - 0.003, x + 0.003, -0.0092, 0.0092, -0.0088, 0.0088), 'cast', COLORS.iron)
  // The chains lie on the round ends of the beam, so the rods hang straight down
  for (const [name, x] of [
    ['chain-left', WALL - ARM],
    ['chain-right', WALL + ARM],
  ] as const) {
    const chain = body('beam', name)
    const links = by(4, 8, 10)
    for (let i = 0; i < links; i++)
      chain(
        box(
          x - 0.0014,
          x + 0.0014,
          -(i + 0.94) / links,
          -i / links,
          i % 2 ? -0.0045 : -0.0025,
          i % 2 ? 0.0045 : 0.0025,
        ),
        'dark-steel',
        0x3d444a,
      )
  }

  // --- Mine pump ---
  const pump = body('pump', 'pump')
  const [PR, SPOUT] = [0.0145, 0.118]
  pump(
    turned(PUMP, [
      [PR, 0.012],
      [PR + 0.0035, 0.012],
      [PR + 0.0035, 0.132],
      [PR + 0.0055, 0.134],
      [PR + 0.0055, 0.138],
      [PR, 0.138],
    ]),
    'rubber',
    COLORS.wood,
    30,
  )
  for (const y of [0.03, 0.07, 0.11])
    pump(
      new TorusGeometry(PR + 0.0036, 0.0013, by(4, 8, 12), round).rotateX(PI / 2).translate(PUMP, y, 0),
      'dark-steel',
      COLORS.iron,
      60,
    )
  pump(
    box(PUMP + PR + 0.002, PUMP + 0.043, SPOUT - 0.004, SPOUT - 0.001, -0.007, 0.007),
    'rubber',
    COLORS.wood,
  )
  for (const z of [-0.0085, 0.0065])
    pump(
      box(PUMP + PR + 0.002, PUMP + 0.043, SPOUT - 0.004, SPOUT + 0.007, z, z + 0.002),
      'rubber',
      COLORS.wood,
    )
  const plunger = body('pump-rod', 'pump-rod')
  plunger(rod(PUMP, 0, 0.006, PR - 0.0004, round), 'machined', COLORS.steel, 40)
  plunger(rod(PUMP, 0.006, 0.158, 0.003), 'machined', COLORS.steel)
  plunger(rod(PUMP, 0.116, 0.14, 0.0165, round), 'cast', COLORS.iron, 40)
  const column = body('mine-water', 'column')
  column(half(PUMP, 0, 1, PR - 0.0006), 'ceramic', COLORS.water, 40)
  body('mine-water', 'below')(half(PUMP, 0, 1, PR - 0.0006), 'ceramic', COLORS.water, 40)
  const stream = body('mine-water', 'stream')
  stream(
    box(PUMP + PR, PUMP + 0.043, SPOUT - 0.001, SPOUT + 0.0035, -0.006, 0.006),
    'ceramic',
    COLORS.water,
  )
  stream(box(PUMP + 0.041, PUMP + 0.0445, 0.02, SPOUT + 0.0035, -0.0045, 0.0045), 'ceramic', COLORS.water)

  // --- Steam: balls in fixed places in the cylinder, and some on their way through the pipes ---
  const LAYERS = by(4, 6, 6)
  const [S0, S1] = [FLOOR + 0.005, ROOF - 0.004]
  const heights = Array.from({ length: LAYERS }, (_, i) => S0 + (i / (LAYERS - 1)) * (S1 - S0))
  const ball = () => new SphereGeometry(0.0027, by(7, 14, 20), by(5, 10, 14))
  heights.forEach((_, i) => {
    const layer = body('steam', `steam-${i}`, true)
    for (let k = 0; k < 6; k++) {
      const at = ((k + (i % 2) / 2) / 6) * 2 * PI
      const r = k % 2 ? 0.02 : 0.0115
      layer(ball().translate(r * cos(at), ((k % 3) - 1) * 0.0018, r * sin(at)), 'ceramic', COLORS.steam)
    }
  })
  const clouds = body('steam', 'steam-boiler', true)
  for (let k = 0; k < 9; k++)
    clouds(
      ball().translate(
        BOIL + 0.02 * cos(k * 2.4) * (k % 2 ? 1 : 0.5),
        0.095 + (k % 4) * 0.0065,
        -0.004 - (k % 3) * 0.004,
      ),
      'ceramic',
      COLORS.steam,
    )
  const flows = [
    { name: 'in', path: line(routes[0]!), from: TIMES.open, to: TIMES.low, rounds: 3 },
    {
      name: 'out',
      path: line(routes[2]!),
      from: TIMES.open,
      to: 0.24,
      rounds: 1,
    },
    {
      name: 'over',
      path: line([
        [CYL - OUT, 0.163],
        [SIDE, 0.163],
        [SIDE, 0.096],
        [CYL - OUT, 0.096],
      ]),
      from: TIMES.up - 0.03,
      to: TIMES.high,
      rounds: 3,
    },
  ]
  const EACH = by(2, 4, 4)
  for (const { name } of flows)
    for (let i = 0; i < EACH; i++) body('steam', `flow-${name}-${i}`, true)(ball(), 'ceramic', COLORS.steam)

  const Z = new Vector3(0, 0, 1)
  const size = (s: number) => new Vector3(1, 1, 1).multiplyScalar(Math.max(s, 1e-5))
  const pose = (phase: number): Record<string, Pose> => {
    const lift = liftAt(phase)
    const [rise, other] = [lift * STROKE, (1 - lift) * STROKE]
    const made: Record<string, Pose> = {
      piston: { position: new Vector3(0, PISTON + rise, 0) },
      beam: {
        position: new Vector3(WALL, PIVOT, 0),
        rotation: new Quaternion().setFromAxisAngle(Z, -tiltAt(phase)),
      },
      'air-bucket': { position: new Vector3(0, 0.024 + rise * ((WALL - AIR) / ARM), 0) },
      'pump-rod': { position: new Vector3(0, 0.034 + other, 0) },
    }
    const hang = (top: number) => ({
      position: new Vector3(0, PIVOT, 0),
      scale: new Vector3(1, PIVOT - top, 1),
    })
    made['chain-left'] = hang(PISTON + rise + 0.095)
    made['chain-right'] = hang(0.034 + other + 0.156)
    const water = 0.034 + other
    made['column'] = {
      position: new Vector3(0, water + 0.0062, 0),
      scale: new Vector3(1, SPOUT + 0.002 - water - 0.0062, 1),
    }
    made['below'] = { position: new Vector3(0, 0.0125, 0), scale: new Vector3(1, water - 0.0127, 1) }
    const runs = between(phase, 0.13, 0.18) - between(phase, 0.42, 0.47)
    made['stream'] = { scale: runs > 0.03 ? new Vector3(1, 1, runs) : size(0) }

    for (const [id, open] of [
      ['steam-valve', steamValveAt(phase)],
      ['exhaust-valve', steamValveAt(phase)],
      ['balance-valve', balanceValveAt(phase)],
    ] as const) {
      const [x, y, along] = places[id]
      made[id] = {
        position: new Vector3(x, y, 0),
        rotation: new Quaternion().setFromAxisAngle(Z, along + (open * PI) / 2),
      }
    }
    // Steam fills the space above the piston at all times, and the space below it only until the condenser takes it
    const [low, high] = [PISTON + rise, PISTON + rise + 0.008]
    heights.forEach((y, i) => {
      const above = between(y - high, 0.0005, 0.005)
      const below = between(low - y, 0.0005, 0.005) * belowAt(phase)
      made[`steam-${i}`] = { position: new Vector3(CYL, y, 0), scale: size(Math.max(above, below)) }
    })
    for (const { name, path, from, to, rounds } of flows)
      for (let i = 0; i < EACH; i++) {
        const t = (phase - from) / (to - from)
        const along = t * rounds + i / EACH
        const share = rounds === 1 ? t * 1.6 - (i / EACH) * 0.6 : along % 1
        const seen = t > 0 && t < 1 && share > 0.02 && share < 0.98
        const edge = seen ? Math.min(1, share / 0.1, (1 - share) / 0.1, t / 0.08, (1 - t) / 0.08) : 0
        made[`flow-${name}-${i}`] = {
          position: path.getPointAt(Math.min(Math.max(share, 0), 1)),
          scale: size(edge),
        }
      }
    const falls = between(phase, 0.05, 0.12) - between(phase, 0.4, 0.5)
    made['drops'] = { position: new Vector3(CYL, 0.026, 0), scale: size(falls) }
    for (let k = 0; k < FLAMES; k++)
      made[`flame-${k}`] = {
        position: new Vector3(BOIL - 0.011 + k * 0.011, 0.018, 0),
        scale: new Vector3(1, 0.85 + 0.2 * sin(2 * PI * (4 * phase + k / FLAMES)), 1),
      }
    return made
  }
  return { bodies, pose, frames: by(60, 100, 120) }
}
