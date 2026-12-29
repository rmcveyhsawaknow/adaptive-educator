// A city street with all that lies below it. The front is at +z, the river at +x, and the cut takes away the front half.
// Solid things such as soil are made of two halves that meet at the cut, so their own color shows there.
// How the rain moves is in city-street-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { dropAt, type Flow, wetAt } from './city-street-motion.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'

const { PI, max, sin } = Math

const COLORS = {
  wall: 0xc98f66,
  floor: 0xd9d2c3,
  roof: 0x6b6f73,
  glass: 0x34506a,
  door: 0x3d5a4a,
  asphalt: 0x4a4d52,
  line: 0xf0ead8,
  sidewalk: 0xb9b6ae,
  grass: 0x6da04b,
  loose: 0x4b3425,
  gravel: 0xa39c8f,
  soil: 0x8a6242,
  sand: 0x9fb0a6,
  rock: 0x77787c,
  river: 0x3d86c8,
  water: 0x2f8fe0,
  concrete: 0xa9a7a1,
  clay: 0xb0603f,
  used: 0x7a6a3c,
  inside: 0x2a211d,
  wet: 0x33475a,
  pipe: 0x2c6fb5,
  trunk: 0x6f4b2d,
  leaves: 0x4f8a3f,
  light: 0x6fa84e,
  bloom: 0xd9628a,
  yellow: 0xe5b93c,
  steel: 0x5b6166,
  wood: 0x6f4b2d,
}

type Point = [number, number]

export function build(tier: Tier): StudySource {
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  // The low tier shows flat colors, so there one surface is enough, and each body is drawn at once
  const plain = (surface: Surface) => (tier === 'low' ? 'paint' : surface)
  const body = (part: string, name = part) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface: plain(surface), color, crease })
  }
  type Add = ReturnType<typeof body>
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)

  const [LEFT, RIGHT, DEEP] = [-0.18, 0.18, 0.07]
  /** The street level. */
  const TOP = 0.105
  /** Where the cut is. The storm pipe is as wide as the gap up to 0, so it lies open in front of the soil. */
  const CUT = -0.0066
  /** Both halves of a thing that keeps the same outline from front to back. */
  const halves = (add: Add, outline: Point[], surface: Surface, color: number, deep = DEEP) => {
    const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
    for (const [from, to] of [
      [CUT + 0.00005, deep],
      [-deep, CUT - 0.00012],
    ] as Point[])
      add(
        new ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false }).translate(0, 0, from),
        surface,
        color,
        30,
      )
  }
  const slab = (
    add: Add,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    surface: Surface,
    color: number,
  ) =>
    halves(
      add,
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      surface,
      color,
    )

  // --- Where things are, from left to right ---
  const HOUSE = { x0: -0.176, x1: -0.104, floor: 0.077 }
  const STREET = { x0: -0.084, x1: -0.018, top: TOP - 0.002 }
  const WALK = 0.002
  const BOWL = { x0: 0.032, x1: 0.084, deep: 0.011 }
  const BANK = { x0: 0.12, x1: 0.139 }
  const RIVER = 0.055
  /** The top of the groundwater. It leans toward the river. */
  const wetFrom = (x: number) => 0.067 - (0.012 * (x - LEFT)) / (BANK.x1 - LEFT)
  /** The ground of the park, with the bowl of the rain garden. */
  const parkAt = (x: number) => {
    const t = (x - BOWL.x0) / (BOWL.x1 - BOWL.x0)
    return TOP - (t > 0 && t < 1 ? BOWL.deep * sin(PI * t) ** 1.4 : 0)
  }
  const points = (x0: number, x1: number, count: number, at: (x: number) => number) =>
    Array.from({ length: count + 1 }, (_, i): Point => {
      const x = x0 + ((x1 - x0) * i) / count
      return [x, at(x)]
    })
  const fine = by(12, 28, 48)

  // --- Stand ---
  body('base')(
    box(LEFT - 0.004, RIGHT + 0.004, 0, 0.006, -DEEP - 0.004, DEEP + 0.004),
    'rubber',
    COLORS.wood,
  )

  // --- The ground ---
  slab(body('rock'), LEFT, RIGHT, 0.0062, 0.02, 'cast', COLORS.rock)
  const bed: Point = [0.142, 0.038]
  halves(
    body('groundwater'),
    [[LEFT, 0.0201], [RIGHT, 0.0201], [RIGHT, bed[1]], bed, [BANK.x1, RIVER], [LEFT, wetFrom(LEFT)]],
    'cast',
    COLORS.sand,
  )
  const GRASS = 0.0026
  const [LOOSE, GRAVEL] = [0.009, 0.005]
  /** The lower edge of the layers of the rain garden. */
  const under = (x: number) => {
    const t = (x - BOWL.x0) / (BOWL.x1 - BOWL.x0)
    return parkAt(x) - GRASS - (t > 0 && t < 1 ? (LOOSE + GRAVEL) * sin(PI * t) ** 0.6 : 0)
  }
  halves(
    body('soil'),
    [
      [LEFT, wetFrom(LEFT) + 0.0001],
      [BANK.x1, RIVER + 0.0001],
      [BANK.x0, TOP - GRASS],
      ...points(BOWL.x0, BOWL.x1, fine, under).reverse(),
      [0, TOP - GRASS],
      [0, TOP - 0.004],
      [STREET.x1, TOP - 0.004],
      [STREET.x1, STREET.top - 0.008],
      [STREET.x0, STREET.top - 0.008],
      [STREET.x0, TOP - 0.004],
      [HOUSE.x1 + 0.0001, TOP - 0.004],
      [HOUSE.x1 + 0.0001, HOUSE.floor - 0.0001],
      [HOUSE.x0 - 0.0001, HOUSE.floor - 0.0001],
      [HOUSE.x0 - 0.0001, TOP],
      [LEFT, TOP],
    ],
    'cast',
    COLORS.soil,
  )
  const river = body('river')
  halves(
    river,
    [
      [BANK.x1 + 0.0002, RIVER],
      [bed[0] + 0.0002, bed[1] + 0.0002],
      [RIGHT, bed[1] + 0.0002],
      [RIGHT, RIVER],
    ],
    'paint',
    COLORS.river,
  )

  // --- Park ---
  const park = body('park')
  const strip = (x0: number, x1: number, count: number, high: (x: number) => number, thick: number) => [
    ...points(x0, x1, count, (x) => high(x) - thick),
    ...points(x0, x1, count, high).reverse(),
  ]
  halves(park, strip(0.0001, BOWL.x0, 1, parkAt, GRASS), 'leaf', COLORS.grass)
  halves(park, strip(BOWL.x1, BANK.x0, 1, parkAt, GRASS), 'leaf', COLORS.grass)
  halves(
    park,
    [
      [BANK.x0, TOP - GRASS],
      [BANK.x1 - 0.002, RIVER + 0.006],
      [BANK.x1 + 0.0004, RIVER + 0.006],
      [BANK.x0 + 0.001, TOP],
      [BANK.x0, TOP],
    ],
    'leaf',
    COLORS.grass,
  )

  // --- Rain garden: loose soil on gravel, with plants ---
  const garden = body('rain-garden')
  const share = (x: number) => sin(PI * ((x - BOWL.x0) / (BOWL.x1 - BOWL.x0))) ** 0.6
  const [g0, g1] = [BOWL.x0 + 0.0004, BOWL.x1 - 0.0004]
  halves(garden, strip(g0, g1, fine, parkAt, GRASS), 'leaf', COLORS.light)
  halves(
    garden,
    [
      ...points(g0, g1, fine, (x) => parkAt(x) - GRASS - LOOSE * share(x)),
      ...points(g0, g1, fine, (x) => parkAt(x) - GRASS - 0.0001).reverse(),
    ],
    'cast',
    COLORS.loose,
  )
  halves(
    garden,
    [
      ...points(g0, g1, fine, (x) => under(x) + 0.0001),
      ...points(g0, g1, fine, (x) => parkAt(x) - GRASS - LOOSE * share(x) - 0.0001).reverse(),
    ],
    'cast',
    COLORS.gravel,
  )
  /** Numbers that look random and are the same each time. */
  const mix = (n: number) => {
    const s = sin(n * 127.1 + 11.7) * 43758.5453
    return s - Math.floor(s)
  }
  const plants = by(16, 46, 90)
  for (let i = 0; i < plants; i++) {
    const x = BOWL.x0 + 0.004 + mix(i) * (BOWL.x1 - BOWL.x0 - 0.008)
    const side = i % 2 ? 1 : -1
    const z = side * (0.0085 + mix(i + 300) * (DEEP - 0.0125))
    const tall = 0.007 + 0.009 * mix(i + 600)
    const y = parkAt(x) - 0.0006
    const blades = by(1, 3, 5)
    for (let b = 0; b < blades; b++) {
      const lean = (mix(i * 7 + b) - 0.5) * 0.7
      garden(
        new ConeGeometry(0.0009, tall, by(4, 5, 7))
          .translate(0, tall / 2, 0)
          .rotateZ(lean)
          .rotateX(((b - (blades - 1) / 2) / blades) * 0.6)
          .translate(x, y, z),
        'leaf',
        b % 2 ? COLORS.leaves : COLORS.grass,
      )
    }
    if (i % 3 === 0)
      garden(
        new SphereGeometry(0.0015, by(6, 10, 14), by(4, 7, 10)).translate(x, y + tall * 0.98, z),
        'leaf',
        i % 2 ? COLORS.bloom : COLORS.yellow,
      )
  }

  // --- Trees with their roots ---
  const trees = body('trees')
  const tree = (x: number, z: number, tall: number, seed: number) => {
    trees(
      new CylinderGeometry(0.0016, 0.0026, tall, by(7, 14, 22)).translate(x, TOP + tall / 2 - 0.0005, z),
      'wood',
      COLORS.trunk,
    )
    const balls = by(4, 7, 11)
    for (let k = 0; k < balls; k++) {
      const turn = (2 * PI * k) / balls + seed
      const out = k === 0 ? 0 : 0.0085
      trees(
        new SphereGeometry(
          k === 0 ? 0.0125 : 0.0078 + 0.002 * mix(seed + k),
          by(8, 16, 26),
          by(6, 12, 18),
        ).translate(
          x + out * Math.cos(turn),
          TOP + tall + 0.005 + (k === 0 ? 0.004 : 0.005 * (mix(seed + k * 3) - 0.4)),
          z + out * sin(turn),
        ),
        'leaf',
        k % 3 === 1 ? COLORS.light : COLORS.leaves,
      )
    }
    const roots = by(4, 7, 10)
    for (let k = 0; k < roots; k++) {
      const long = 0.013 + 0.006 * mix(seed + k * 5)
      trees(
        new ConeGeometry(0.0009, long, by(4, 7, 10))
          .rotateX(PI)
          .translate(0, -long / 2, 0)
          .rotateZ(0.95)
          .rotateY((2 * PI * k) / roots + seed)
          .translate(x, TOP - 0.001, z),
        'wood',
        COLORS.trunk,
      )
    }
  }
  tree(0.016, -0.036, 0.03, 1)
  tree(0.102, -0.045, 0.026, 2.3)
  tree(0.016, 0.045, 0.028, 3.7)
  tree(0.102, 0.036, 0.032, 5.1)

  // --- Street and sidewalks ---
  const street = body('street')
  slab(street, STREET.x0, STREET.x1, STREET.top - 0.008, STREET.top - 0.004, 'cast', COLORS.gravel)
  slab(street, STREET.x0, STREET.x1, STREET.top - 0.0039, STREET.top, 'cast', COLORS.asphalt)
  slab(street, HOUSE.x1 + 0.0002, STREET.x0 - 0.0001, TOP - 0.0039, TOP + WALK, 'cast', COLORS.sidewalk)
  slab(street, STREET.x1 + 0.0001, 0, TOP - 0.0039, TOP + WALK, 'cast', COLORS.sidewalk)
  const middle = (STREET.x0 + STREET.x1) / 2
  for (let k = 0; k < 4; k++) {
    const z = 0.0075 + k * 0.0165
    for (const [a, b] of [
      [z, z + 0.009],
      [-z - 0.009, -z],
    ] as Point[])
      street(
        box(middle - 0.0007, middle + 0.0007, STREET.top, STREET.top + 0.0002, a, b),
        'paint',
        COLORS.line,
      )
  }

  // --- House ---
  const house = body('building')
  const TALL = 0.021
  const FLOORS = 4
  const THIN = 0.0016
  const SIDE = 0.064
  const { x0, x1 } = HOUSE
  const eaves = TOP + WALK + FLOORS * TALL
  const both = (a0: number, a1: number, y0: number, y1: number, z0: number, z1: number, color: number) => {
    // What reaches the middle ends at the cut
    const near = z0 < 0.001
    house(box(a0, a1, y0, y1, near ? CUT + 0.00005 : z0, z1), 'cast', color)
    house(box(a0, a1, y0, y1, -z1, near ? CUT - 0.00012 : -z0), 'cast', color)
  }
  for (const x of [x0, x1 - THIN]) {
    both(x, x + THIN, HOUSE.floor, TOP + WALK, 0.0001, SIDE, COLORS.concrete)
    both(x, x + THIN, TOP + WALK, eaves, 0.0001, SIDE, COLORS.wall)
  }
  both(x0 + THIN, x1 - THIN, HOUSE.floor, TOP + WALK, SIDE - THIN, SIDE, COLORS.concrete)
  both(x0 + THIN, x1 - THIN, TOP + WALK, eaves, SIDE - THIN, SIDE, COLORS.wall)
  both(x0 + THIN, x1 - THIN, HOUSE.floor, HOUSE.floor + 0.0016, 0.0001, SIDE - THIN, COLORS.concrete)
  for (let f = 0; f < FLOORS; f++) {
    const y = TOP + WALK + f * TALL
    both(x0 + THIN, x1 - THIN, y - 0.0012, y, 0.0001, SIDE - THIN, COLORS.floor)
    // A wall between two rooms
    both(-0.141, -0.14, y, y + TALL - 0.0012, 0.012, SIDE - THIN, COLORS.floor)
  }
  both(x0 - 0.001, x1 + 0.001, eaves, eaves + 0.0018, 0.0001, SIDE + 0.001, COLORS.roof)
  for (const x of [x0 - 0.001, x1])
    both(x, x + 0.001, eaves + 0.0018, eaves + 0.005, 0.0001, SIDE + 0.001, COLORS.roof)
  both(x0, x1, eaves + 0.0018, eaves + 0.005, SIDE, SIDE + 0.001, COLORS.roof)
  const windows = by(3, 4, 4)
  for (let f = 0; f < FLOORS; f++)
    for (let k = 0; k < windows; k++) {
      const y = TOP + WALK + f * TALL + 0.006
      const z = 0.0085 + (k * (SIDE - 0.0105)) / windows
      const wide = 0.0085
      const door = f === 0 && k === 1
      const low = door ? TOP + WALK + 0.0003 : y
      const tone = door ? COLORS.door : COLORS.glass
      if (tier !== 'low')
        both(
          x1,
          x1 + 0.0005,
          low - (door ? 0 : 0.0008),
          y + 0.0118,
          z - 0.0008,
          z + wide + 0.0008,
          COLORS.line,
        )
      both(x1, x1 + 0.0008, low, y + 0.011, z, z + wide, tone)
      const across = x0 + 0.006 + (k * (x1 - x0 - 0.008)) / windows
      both(across, across + 0.01, y, y + 0.011, SIDE, SIDE + 0.0006, COLORS.glass)
    }
  // The pipe that brings the rain down from the roof
  for (const z of [-0.0615, 0.0615])
    house(
      new CylinderGeometry(0.0011, 0.0011, eaves - TOP - WALK, by(6, 12, 18)).translate(
        x1 + 0.0019,
        (eaves + TOP + WALK) / 2,
        z,
      ),
      'dark-steel',
      COLORS.steel,
    )

  // --- Pipes ---
  const curve = by(8, 18, 28)
  /** A pipe along z, from one end to the other. `open` leaves out the front half. */
  const ring = (radius: number, wall: number, long: number, open = false) => {
    const shape = new Shape()
    const inner = radius - wall
    if (open) {
      shape.absarc(0, 0, radius, PI, 2 * PI, false)
      shape.absarc(0, 0, inner, 2 * PI, PI, true)
    } else {
      shape.absarc(0, 0, radius, 0, 2 * PI, false)
      const hole = new Path()
      hole.absarc(0, 0, inner, 0, 2 * PI, true)
      shape.holes.push(hole)
    }
    return new ExtrudeGeometry(shape, { depth: long, bevelEnabled: false, curveSegments: curve })
  }
  const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]
  const far = ([ax, ay]: Point, [bx, by_]: Point) => Math.hypot(bx - ax, by_ - ay)
  /** Lays a pipe between two places, with its open side to the front. */
  const lay = (geometry: BufferGeometry, [ax, ay]: Point, [bx, by_]: Point, z = 0) =>
    geometry
      .applyMatrix4(new Matrix4().makeBasis(Y, Z, X))
      .rotateZ(Math.atan2(by_ - ay, bx - ax))
      .translate(ax, ay, z)

  const INLET = { x: STREET.x1 - 0.0062, y: 0.076 }
  const [IN, OUT]: [Point, Point] = [
    [INLET.x + 0.0035, INLET.y + 0.003],
    [0.1385, 0.0625],
  ]
  body('storm-pipe')(lay(ring(0.0062, 0.0011, far(IN, OUT), true), IN, OUT), 'cast', COLORS.concrete, 35)
  const drain = body('drain')
  drain(
    ring(0.0052, 0.0011, STREET.top - INLET.y + 0.0038, true)
      .applyMatrix4(new Matrix4().makeBasis(X.clone().negate(), Z, Y))
      .translate(INLET.x, INLET.y - 0.004, 0),
    'cast',
    COLORS.concrete,
    35,
  )
  drain(
    new CylinderGeometry(0.0052, 0.0052, 0.0012, curve * 2, 1, false, PI / 2, PI).translate(
      INLET.x,
      INLET.y - 0.0045,
      0,
    ),
    'cast',
    COLORS.concrete,
    35,
  )
  for (let k = -2; k <= 2; k++)
    drain(
      box(
        INLET.x + k * 0.002 - 0.0005,
        INLET.x + k * 0.002 + 0.0005,
        STREET.top + 0.0001,
        STREET.top + 0.0012,
        -0.0062,
        0.0062,
      ),
      'dark-steel',
      COLORS.steel,
    )
  for (const z of [-0.0068, 0.0061])
    drain(
      box(INLET.x - 0.0052, INLET.x + 0.0052, STREET.top + 0.0001, STREET.top + 0.0012, z, z + 0.0007),
      'dark-steel',
      COLORS.steel,
    )

  // Two pipes that run along the street. What is inside the sewer shows at the cut
  const SEWER: Point = [-0.052, 0.0815]
  const MAIN: Point = [-0.075, 0.0945]
  const sewer = body('sewer')
  const main = body('water-pipe')
  const END = DEEP - 0.001
  for (const [from, to] of [
    [CUT + 0.0001, END],
    [-END, CUT - 0.00002],
  ] as Point[]) {
    sewer(ring(0.0072, 0.0013, to - from).translate(...SEWER, from), 'cast', COLORS.clay, 35)
    main(
      new CylinderGeometry(0.0024, 0.0024, to - from, curve * 2)
        .rotateX(PI / 2)
        .translate(...MAIN, (from + to) / 2),
      'paint',
      COLORS.pipe,
    )
  }
  const dark = (from: number, to: number, color: number) => {
    const shape = new Shape()
    shape.absarc(0, 0, 0.0059, from, to, false)
    sewer(
      new ExtrudeGeometry(shape, { depth: 0.00006, bevelEnabled: false, curveSegments: curve }).translate(
        ...SEWER,
        CUT - 0.0001,
      ),
      'paint',
      color,
    )
  }
  dark(-0.35, PI + 0.35, COLORS.inside)
  dark(PI + 0.35, 2 * PI - 0.35, COLORS.used)

  // The house has a pipe for clean water and one for used water. Both lie in front of the cut soil
  const home = body('house-pipes')
  const rod = (radius: number, from: Point, to: Point, z: number, color: number) =>
    home(
      new CylinderGeometry(radius, radius, far(from, to), by(8, 18, 28))
        .rotateZ(Math.atan2(to[1] - from[1], to[0] - from[0]) - PI / 2)
        .translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, z),
      'paint',
      color,
    )
  const [Z1, Z2] = [CUT + 0.0012, CUT + 0.0026]
  rod(0.0011, [HOUSE.x1 - 0.0075, MAIN[1]], [MAIN[0], MAIN[1]], Z1, COLORS.pipe)
  rod(0.0011, [HOUSE.x1 - 0.0075, MAIN[1] - 0.0011], [HOUSE.x1 - 0.0075, eaves - 0.014], Z1, COLORS.pipe)
  rod(0.0024, [HOUSE.x1 - 0.016, 0.0866], [SEWER[0] - 0.006, SEWER[1] + 0.0022], Z2, COLORS.clay)
  rod(0.0024, [HOUSE.x1 - 0.016, 0.0846], [HOUSE.x1 - 0.016, eaves - 0.014], Z2, COLORS.clay)

  // --- Water that moves ---
  const drop = (radius: number, long = 1) =>
    new SphereGeometry(radius, by(8, 16, 24), by(6, 12, 18)).scale(long, 1, 1)
  type Mover = { name: string; flow: Flow; index: number; count: number; way: (t: number) => Vector3 }
  const movers: Mover[] = []

  const SETS = 3
  const SKY = 0.24
  const FALL = 0.034
  for (let s = 0; s < SETS; s++) {
    const name = `rain-${s}`
    const rain = body('rain', name)
    const many = by(26, 60, 100)
    for (let i = 0; i < many; i++) {
      const n = i + s * 400
      const x = LEFT + 0.004 + mix(n) * (RIGHT - LEFT - 0.008)
      const z = (i % 2 ? 1 : -1) * (0.0085 + mix(n + 1000) * (DEEP - 0.0115))
      const ground = x < x1 + 0.004 ? eaves + 0.006 : x > BANK.x0 ? RIVER + 0.05 : TOP + 0.002
      const free = 0.225 - FALL - ground
      const y = ground + 0.004 + mix(n + 2000) * max(free, 0.002)
      rain(
        new CylinderGeometry(0.00035, 0.00055, 0.0075, by(4, 5, 7)).translate(x, y, z),
        'paint',
        COLORS.water,
      )
    }
    movers.push({
      name,
      flow: 'rain',
      index: s,
      count: SETS,
      way: (t) => new Vector3(0, FALL * (1 - t), 0),
    })
  }

  const wet = body('runoff', 'wet')
  slab(
    wet,
    STREET.x0 + 0.0002,
    STREET.x1 - 0.0002,
    STREET.top + 0.0002,
    STREET.top + 0.0007,
    'paint',
    COLORS.wet,
  )
  const RUNS = 4
  for (let s = 0; s < RUNS; s++) {
    const name = `run-${s}`
    const run = body('runoff', name)
    for (const z of [-0.055, -0.04, -0.025, -0.0115, 0.014, 0.03, 0.05])
      run(
        drop(0.0021, 1.9)
          .scale(1, 0.6, 1)
          .translate(0, STREET.top + 0.0009, z),
        'paint',
        COLORS.water,
      )
    movers.push({
      name,
      flow: 'runoff',
      index: s,
      count: RUNS,
      way: (t) => new Vector3(STREET.x0 + 0.004 + t * (INLET.x - STREET.x0 - 0.006), 0, 0),
    })
  }

  const PIPES = 6
  for (let s = 0; s < PIPES; s++) {
    const name = `pipe-${s}`
    body('pipe-water', name)(drop(0.0031, 1.7), 'paint', COLORS.water)
    movers.push({
      name,
      flow: 'pipe',
      index: s,
      count: PIPES,
      way: (t) => {
        if (t < 0.15) return new Vector3(INLET.x, STREET.top - (t / 0.15) * (STREET.top - IN[1] + 0.001), 0)
        const u = (t - 0.15) / 0.85
        return new Vector3(
          INLET.x + u * (OUT[0] + 0.006 - INLET.x),
          IN[1] - 0.001 + u * (OUT[1] - IN[1] - 0.004),
          0,
        )
      },
    })
  }

  const SOAKS = 6
  /** In front of the storm pipe, which they pass on their way down. */
  const SOAK = 0.0026
  for (let s = 0; s < SOAKS; s++) {
    const name = `soak-${s}`
    body('soaking-water', name)(drop(0.0024), 'paint', COLORS.water)
    // From the bowl down to the groundwater, and then along it to the river
    const x = 0.046 + 0.008 * (s % 4)
    movers.push({
      name,
      flow: 'soak',
      index: s,
      count: SOAKS,
      way: (t) => {
        const [high, low] = [parkAt(x) - 0.004, wetFrom(x) - 0.004]
        if (t < 0.5) return new Vector3(x, high + (low - high) * (t / 0.5), SOAK)
        const u = (t - 0.5) / 0.5
        const along = x + u * (BANK.x1 + 0.002 - x)
        return new Vector3(along, wetFrom(along) - 0.004, SOAK)
      },
    })
  }

  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {}
    for (const { name, flow, index, count, way } of movers) {
      const { way: t, seen } = dropAt(flow, phase, index, count)
      const size = max(seen, 1e-4)
      poses[name] = { position: way(t), scale: new Vector3(size, size, size) }
      // Rain leaves upward, back into the sky
      if (flow === 'rain')
        poses[name] = {
          position: way(t).add(new Vector3(0, SKY * (1 - size), 0)),
          scale: size < 0.02 ? new Vector3(size, size, size) : new Vector3(1, size, 1),
        }
    }
    const depth = max(wetAt(phase), 1e-4)
    poses.wet = {
      // A dry street hides it
      position: new Vector3(0, (STREET.top + 0.0002) * (1 - depth) - 0.002 * (1 - depth), 0),
      scale: new Vector3(1, depth, 1),
    }
    return poses
  }
  return { bodies, pose, frames: by(80, 160, 200) }
}
