// A heat pump beside the wall of a house, cut open. All pipes lie in the plane z = 0, and the cut takes away the front
// half. How everything moves is in heat-pump-motion.ts.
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
import { workshop } from './parts.ts'
import {
  along,
  COMPRESSOR,
  EXPANSION,
  lengthOf,
  orbitAt,
  PIPES,
  REVERSER,
  rounded,
  SCROLL,
  sizeAt,
  wallAt,
  WAYS,
  type Spot,
} from './heat-pump-motion.ts'

const { PI, cos, sin } = Math
const COLORS = {
  case: 0xbfc8cc,
  dark: 0x4a5259,
  copper: 0xc67a3a,
  brass: 0xc9a24a,
  shell: 0x39424a,
  steel: 0xa4abb0,
  fixed: 0x5f7fa3,
  moving: 0xe0a13a,
  slide: 0xf2f2ec,
  fins: 0xc9d1d6,
  cold: 0x2f7fe0,
  cool: 0x5fc3e8,
  hot: 0xe0402a,
  warm: 0xf09a3a,
  air: 0x8fc4ea,
  chilled: 0x2f66b8,
  room: 0xf0cf8a,
  heated: 0xe8622e,
  siding: 0xa9634a,
  wool: 0xe6cf6e,
  board: 0xdcdcd4,
  ground: 0x4b5a50,
  floor: 0xb08a5c,
}
type Outline = readonly (readonly [number, number])[]
const TUBE = { outer: 0.0046, inner: 0.0036 }

export function build(tier: Tier): StudySource {
  const { by, bodies, body: make, lathe, bar } = workshop(tier)
  const body = (part: string, name: string, unshaded = false) => {
    const add = make(part, name, unshaded)
    return (...[geometry, surface, color, more]: Parameters<typeof add>) =>
      add(geometry, tier === 'low' ? 'paint' : surface, color, more)
  }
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
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** A closed outline of [radius, height], turned around the line x = `x`. */
  const round = (outline: Outline, x: number, sides = by(14, 40, 72)) =>
    solid(lathe([...outline, outline[0]!], sides)).translate(x, 0, 0)

  // --- Pipes: hollow, so that the cut shows what flows in them ---
  const pipe = (points: readonly Spot[]) => {
    const steps = rounded(points, 0.0055, by(2, 5, 8))
    const sides = by(6, 14, 24)
    const places: number[] = []
    const index: number[] = []
    const [here, way, side, up] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
    for (const radius of [TUBE.outer, TUBE.inner])
      steps.forEach((step, i) => {
        const [a, b] = [steps[Math.max(i - 1, 0)]!, steps[Math.min(i + 1, steps.length - 1)]!]
        way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
        side.crossVectors(new Vector3(0, 0, 1), way).normalize()
        up.crossVectors(way, side)
        for (let k = 0; k < sides; k++) {
          const t = (k / sides) * 2 * PI
          here
            .set(...step)
            .addScaledVector(side, radius * cos(t))
            .addScaledVector(up, radius * sin(t))
          places.push(here.x, here.y, here.z)
        }
      })
    const second = steps.length * sides
    const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, b, d, c)
    for (let k = 0; k < sides; k++) {
      const next = (k + 1) % sides
      for (let i = 0; i < steps.length - 1; i++) {
        const [a, b] = [i * sides + k, i * sides + next]
        quad(a, b, a + sides, b + sides)
        quad(second + b, second + a, second + b + sides, second + a + sides)
      }
      quad(next, k, second + next, second + k)
      const last = (steps.length - 1) * sides
      quad(last + k, last + next, second + last + k, second + last + next)
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.setIndex(index)
    made.computeVertexNormals()
    return solid(made)
  }
  body('outdoor-coil', 'outdoor-coil')(pipe(PIPES['outdoor-coil']), 'brass', COLORS.copper)
  body('indoor-coil', 'indoor-coil')(pipe(PIPES['indoor-coil']), 'brass', COLORS.copper)
  const pipes = body('pipes', 'pipes')
  for (const name of ['cold', 'suction', 'discharge', 'hot', 'liquid'] as const)
    pipes(pipe(PIPES[name]), 'brass', COLORS.copper)
  const fins = body('fins', 'fins')
  const plates = by(7, 15, 22)
  for (const [x0, x1] of [
    [-0.197, -0.158],
    [0.049, 0.088],
  ] as const)
    for (let i = 0; i < plates; i++) {
      const y = 0.044 + (0.077 * i) / (plates - 1)
      fins(box(x0, x1, y, y + 0.0007, -0.036, -0.0002), 'paint', COLORS.fins)
    }

  // --- Compressor: a steel can with a motor below and two scrolls above ---
  const { x: CX, bottom, top, radius: CR } = COMPRESSOR
  body('compressor', 'compressor')(
    round(
      [
        [0, bottom],
        [CR - 0.004, bottom],
        [CR, bottom + 0.004],
        [CR, top - 0.006],
        [CR - 0.006, top],
        [TUBE.outer, top + 0.0008],
        [TUBE.outer, top - 0.0008],
        [CR - 0.0068, top - 0.0016],
        [CR - 0.0016, top - 0.0067],
        [CR - 0.0016, bottom + 0.0047],
        [CR - 0.0047, bottom + 0.0016],
        [0, bottom + 0.0016],
      ],
      CX,
    ),
    'paint',
    COLORS.shell,
  )
  /** The back half of a ring around the compressor's middle, with its two flat faces. */
  const half = (
    add: ReturnType<typeof body>,
    r0: number,
    r1: number,
    y0: number,
    y1: number,
    color: number,
  ) => {
    const outline: Outline = [
      [r0, y0],
      [r1, y0],
      [r1, y1],
      [r0, y1],
    ]
    const sides = by(8, 24, 40)
    const places: number[] = []
    const index: number[] = []
    for (let i = 0; i <= sides; i++) {
      const a = PI + (i / sides) * PI
      for (const [r, y] of outline) places.push(r * cos(a), y, r * sin(a))
    }
    for (let i = 0; i < sides; i++)
      for (let k = 0; k < 4; k++) {
        const [a, b] = [i * 4 + k, i * 4 + ((k + 1) % 4)]
        index.push(a, b, a + 4, b, b + 4, a + 4)
      }
    index.push(0, 2, 1, 0, 3, 2)
    const last = sides * 4
    index.push(last, last + 1, last + 2, last, last + 2, last + 3)
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.setIndex(index)
    made.computeVertexNormals()
    add(solid(made).translate(CX, 0, 0), 'paint', color)
  }
  const motor = body('motor', 'motor')
  half(motor, 0.0084, 0.0168, 0.0455, 0.0645, COLORS.dark)
  half(motor, 0.0092, 0.0152, 0.0415, 0.0453, COLORS.copper)
  half(motor, 0.0092, 0.0152, 0.0647, 0.0685, COLORS.copper)
  const rotor = body('motor', 'rotor')
  rotor(
    new CylinderGeometry(0.0076, 0.0076, 0.019, by(12, 28, 44)).translate(0, 0.055, 0),
    'paint',
    COLORS.steel,
  )
  rotor(
    new CylinderGeometry(0.0026, 0.0026, 0.0345, by(8, 16, 24)).translate(0, 0.0578, 0),
    'machined',
    COLORS.steel,
  )
  rotor(box(-0.0011, 0.0011, 0.0452, 0.0648, 0.0068, 0.0079), 'paint', COLORS.hot)
  // The pin at the top of the shaft stands beside the middle and moves the scroll in a circle
  rotor(
    new CylinderGeometry(0.0018, 0.0018, 0.003, by(8, 14, 20)).translate(SCROLL.orbit, 0.0762, 0),
    'machined',
    COLORS.steel,
  )

  /** The parts of a scroll's wall that lie behind the cut. `half` turns it by half a turn. */
  const wall = (add: ReturnType<typeof body>, turned: number, y0: number, y1: number, color: number) => {
    const steps = by(40, 120, 220)
    const rolls = Array.from(
      { length: steps + 1 },
      (_, i) => SCROLL.from + ((SCROLL.to - SCROLL.from) * i) / steps,
    )
    let run: number[] = []
    const done = () => {
      if (run.length > 1) {
        const at = (roll: number, side: number) => {
          const [u, v] = wallAt(roll, side)
          return [u * turned, v * turned] as const
        }
        const shape = new Shape()
        run.forEach((roll, i) => {
          const [u, v] = at(roll, 1)
          if (i === 0) shape.moveTo(u, -v)
          else shape.lineTo(u, -v)
        })
        for (const roll of [...run].reverse()) {
          const [u, v] = at(roll, -1)
          shape.lineTo(u, -v)
        }
        shape.closePath()
        add(
          new ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false })
            .rotateX(-PI / 2)
            .translate(0, y0, 0),
          'paint',
          color,
        )
      }
      run = []
    }
    for (const roll of rolls)
      if (wallAt(roll, 0)[1] * turned <= 0.0002) run.push(roll)
      else done()
    done()
  }
  const fixed = body('scrolls', 'fixed-scroll')
  half(fixed, 0.0022, 0.0172, 0.0925, 0.0965, COLORS.fixed)
  bodies.at(-1)!.pieces.forEach(({ geometry }) => geometry.translate(-CX, 0, 0))
  wall(fixed, 1, 0.0828, 0.0926, COLORS.fixed)
  bodies.at(-1)!.pieces.forEach(({ geometry }) => geometry.translate(CX, 0, 0))
  const moving = body('scrolls', 'moving-scroll')
  half(moving, 0, 0.0142, 0.0782, 0.0815, COLORS.moving)
  bodies.at(-1)!.pieces.forEach(({ geometry }) => geometry.translate(-CX, 0, 0))
  wall(moving, -1, 0.0814, 0.092, COLORS.moving)

  // --- The two valves ---
  const { x: RX, y: RY, radius: RR, half: RH } = REVERSER
  const reverser = body('reversing-valve', 'reversing-valve')
  const sleeve = (outline: Outline, y: number) =>
    solid(
      lathe(
        [...outline, outline[0]!].map(([x, r]) => [r, x] as const),
        by(12, 32, 56),
      ),
    )
      .rotateZ(-PI / 2)
      .translate(0, y, 0)
  reverser(
    sleeve(
      [
        [RX - RH, 0],
        [RX - RH, RR],
        [RX + RH, RR],
        [RX + RH, 0],
        [RX + RH - 0.0016, 0],
        [RX + RH - 0.0016, RR - 0.0014],
        [RX - RH + 0.0016, RR - 0.0014],
        [RX - RH + 0.0016, 0],
      ],
      RY,
    ),
    'brass',
    COLORS.brass,
  )
  // The slide is a cup with its opening down. It joins two of the three lower pipes.
  const slide = body('slide', 'slide')
  const cup = (path: Shape | Path, wide: number, high: number) => {
    const r = high * 0.75
    path.moveTo(-wide, 0)
    path.lineTo(-wide, high - r)
    path.absarc(-wide + r, high - r, r, PI, PI / 2, true)
    path.lineTo(wide - r, high)
    path.absarc(wide - r, high - r, r, PI / 2, 0, true)
    path.lineTo(wide, 0)
  }
  const bow = new Shape()
  cup(bow, 0.0118, 0.0088)
  bow.lineTo(0.0104, 0)
  bow.lineTo(0.0104, 0.0032)
  bow.absarc(0.0062, 0.0032, 0.0042, 0, PI / 2, false)
  bow.lineTo(-0.0062, 0.0074)
  bow.absarc(-0.0062, 0.0032, 0.0042, PI / 2, PI, false)
  bow.lineTo(-0.0104, 0)
  bow.closePath()
  slide(
    new ExtrudeGeometry(bow, {
      depth: 0.0052,
      bevelEnabled: false,
      curveSegments: by(4, 10, 16),
    }).translate(RX - REVERSER.port / 2, RY - 0.0062, -0.0054),
    'paint',
    COLORS.slide,
  )
  const { x: EX, y: EY, half: EH } = EXPANSION
  body('expansion-valve', 'expansion-valve')(
    sleeve(
      [
        [EX - EH, TUBE.inner],
        [EX - EH, 0.0066],
        [EX - EH + 0.002, 0.0084],
        [EX + EH - 0.002, 0.0084],
        [EX + EH, 0.0066],
        [EX + EH, TUBE.inner],
        [EX + 0.0032, TUBE.inner],
        [EX + 0.0012, 0.0008],
        [EX - 0.0012, 0.0008],
        [EX - 0.0032, TUBE.inner],
      ],
      EY,
    ),
    'brass',
    COLORS.brass,
  )

  // --- Fans ---
  const fan = (part: string, name: string, count: number, radius: number, hub: number, depth: number) => {
    const add = body(part, name)
    add(new CylinderGeometry(hub, hub, depth, by(10, 24, 36)), 'paint', COLORS.dark)
    for (let k = 0; k < count; k++) {
      const long = radius - hub + 0.001
      const g = new BoxGeometry(long, 0.0011, radius * 0.62, by(1, 5, 8), 1, 1)
      const { position } = g.attributes
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i)
        const t = (x + long / 2) / long
        const wide = 0.55 + 0.45 * t
        const z = position.getZ(i) * wide
        const lean = 0.75 - 0.4 * t
        const y = position.getY(i)
        position.setXYZ(i, hub - 0.001 + long * t, z * sin(lean) + y, z * cos(lean))
      }
      g.computeVertexNormals()
      add(g.rotateY((k / count) * 2 * PI), 'plastic', COLORS.dark)
    }
  }
  const OUTFAN = new Vector3(-0.128, 0.1665, 0)
  const INFAN = new Vector3(0.112, 0.082, 0)
  fan('fans', 'outdoor-fan', 4, 0.032, 0.0078, 0.009)
  fan('fans', 'indoor-fan', 5, 0.034, 0.0085, 0.012)

  // --- The two cases ---
  const T = 0.0018
  const outer = body('outdoor-case', 'outdoor-case')
  const [X0, X1, Y0, Y1, Z] = [-0.206, -0.048, 0.016, 0.1775, 0.044]
  outer(box(X0, X1, Y0, Y0 + T, -Z, Z), 'paint', COLORS.case)
  outer(box(X1 - T, X1, Y0 + T, Y1 - T, -Z, Z), 'paint', COLORS.case)
  for (const z of [-Z, Z - T]) outer(box(X0 + T, X1 - T, Y0 + T, Y1 - T, z, z + T), 'paint', COLORS.case)
  const slats = (
    add: ReturnType<typeof body>,
    x: number,
    y0: number,
    y1: number,
    wide: number,
    color: number,
  ) => {
    const count = by(6, 12, 16)
    for (let i = 0; i < count; i++) {
      const y = y0 + ((y1 - y0 - 0.0045) * i) / (count - 1)
      add(box(x, x + T, y, y + 0.0045, -wide, wide), 'paint', color)
    }
    for (const z of [-wide, wide - 0.004]) add(box(x, x + T * 0.9, y0, y1, z, z + 0.004), 'paint', color)
  }
  slats(outer, X0, Y0 + T, Y1 - T, Z, COLORS.case)
  const lid = new Shape()
  lid.moveTo(X0, -Z)
  lid.lineTo(X1, -Z)
  lid.lineTo(X1, Z)
  lid.lineTo(X0, Z)
  lid.closePath()
  lid.holes.push(new Path().absarc(OUTFAN.x, 0, 0.0345, 0, 2 * PI, true))
  outer(
    new ExtrudeGeometry(lid, { depth: T, bevelEnabled: false, curveSegments: by(10, 28, 48) })
      .rotateX(-PI / 2)
      .translate(0, Y1 - T, 0),
    'paint',
    COLORS.case,
  )
  for (const radius of [0.012, 0.023, 0.0345])
    outer(
      round(
        [
          [radius - 0.0007, Y1 + 0.0002],
          [radius + 0.0007, Y1 + 0.0002],
          [radius + 0.0007, Y1 + 0.0014],
          [radius - 0.0007, Y1 + 0.0014],
        ],
        OUTFAN.x,
        by(14, 40, 64),
      ),
      'paint',
      COLORS.dark,
    )
  for (const angle of [PI / 4, -PI / 4])
    outer(
      new BoxGeometry(0.07, 0.0011, 0.0016).rotateY(angle).translate(OUTFAN.x, Y1 + 0.0022, 0),
      'paint',
      COLORS.dark,
    )
  const inner = body('indoor-case', 'indoor-case')
  const [I0, I1, J0, J1] = [0.041, 0.134, 0.014, 0.158]
  inner(box(I0, I1, J0, J0 + T, -Z, Z), 'plastic', COLORS.board)
  inner(box(I0, I1, J1 - T, J1, -Z, Z), 'plastic', COLORS.board)
  for (const z of [-Z, Z - T]) inner(box(I0 + T, I1 - T, J0 + T, J1 - T, z, z + T), 'plastic', COLORS.board)
  slats(inner, I0, J0 + T, J1 - T, Z, COLORS.board)
  slats(inner, I1 - T, J0 + T, J1 - T, Z, COLORS.board)

  // --- The wall of the house, cut where the pipes pass, and the ground ---
  const house = body('house-wall', 'house-wall')
  const layer = (x0: number, x1: number, color: number) => {
    const holes = [0.025, EXPANSION.y]
    let y = 0.0082
    for (const hole of holes) {
      house(box(x0, x1, y, hole - 0.005, -0.056, 0), 'paint', color)
      house(box(x0, x1, hole - 0.005, hole + 0.005, -0.056, -0.0049), 'paint', color)
      y = hole + 0.005
    }
    house(box(x0, x1, y, 0.222, -0.056, 0), 'paint', color)
  }
  layer(-0.011, -0.007, COLORS.siding)
  layer(-0.007, 0.007, COLORS.wool)
  layer(0.007, 0.01, COLORS.board)
  const base = body('base', 'base')
  base(box(-0.225, -0.0002, 0, 0.008, -0.062, 0.062), 'rubber', COLORS.ground)
  base(box(0, 0.16, 0, 0.0079, -0.062, 0.062), 'paint', COLORS.floor)
  for (const [x0, x1] of [
    [-0.2, -0.188],
    [-0.066, -0.054],
    [0.046, 0.056],
    [0.119, 0.129],
  ] as const)
    base(box(x0, x1, 0.008, x0 < 0 ? 0.0158 : 0.0138, -0.04, 0.04), 'paint', COLORS.dark)
  // Feet of the compressor
  for (const x of [CX - 0.011, CX + 0.011])
    base(bar([x, 0.018, -0.006], [x, 0.0368, -0.006], 0.0022), 'paint', COLORS.dark)

  // --- What flows: small balls of refrigerant, and arrows of air ---
  const flow = (
    part: string,
    name: string,
    points: readonly Spot[],
    spacing: number,
    draw: () => BufferGeometry[],
    colorAt: (share: number) => number,
    lanes: readonly (readonly [number, number])[] = [[0, 0]],
    ends = 0.03,
  ) => {
    const count = Math.round(lengthOf(points) / spacing)
    const spots = lanes.flatMap(([shift, z], lane) => {
      const spot = (share: number) => {
        const [here, a, b] = [share, share - 0.02, share + 0.02].map(
          (s) => new Vector3(...along(points, s)),
        )
        const way = b!.sub(a!).normalize()
        const beside = new Vector3(-way.y, way.x, 0)
        return {
          at: here!.addScaledVector(beside, shift).add(new Vector3(0, 0, z)),
          size: sizeAt(share, ends),
          rotation: new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), way),
        }
      }
      return Array.from({ length: count }, (_, i) => {
        const share = (i + 0.5 * (lane % 2)) / count
        return { share, from: spot(share), to: spot(Math.min(share + 1 / count, 1)) }
      })
    })
    const add = body(part, name, true)
    Object.assign(bodies.at(-1)!, {
      laps: LAPS,
      morphs: [
        (point: Vector3) => {
          const near = spots.reduce((best, one) =>
            point.distanceToSquared(one.from.at) < point.distanceToSquared(best.from.at) ? one : best,
          )
          return point
            .sub(near.from.at)
            .applyQuaternion(near.from.rotation.clone().invert())
            .multiplyScalar(near.to.size / near.from.size)
            .applyQuaternion(near.to.rotation)
            .add(near.to.at)
        },
      ],
    })
    for (const { share, from } of spots)
      for (const g of draw())
        add(
          g
            .scale(from.size, from.size, from.size)
            .applyQuaternion(from.rotation)
            .translate(from.at.x, from.at.y, from.at.z),
          'plastic',
          colorAt(share),
          { smooth: part === 'refrigerant' },
        )
  }
  const LAPS = 10
  const ball = () => [new SphereGeometry(0.0029, by(5, 10, 14), by(3, 7, 10))]
  const arrow = () => [
    bar([-0.009, 0, 0], [0.002, 0, 0], 0.0016, 0.0016, by(4, 8, 14)),
    new ConeGeometry(0.0042, 0.008, by(5, 12, 20)).rotateZ(-PI / 2).translate(0.0058, 0, 0),
  ]
  const spacing = by(0.019, 0.0115, 0.0115)
  flow(
    'refrigerant',
    'cold-side',
    WAYS.cold,
    spacing,
    ball,
    (s) => (s < 0.62 ? COLORS.cool : COLORS.cold),
    undefined,
    0.03,
  )
  flow(
    'refrigerant',
    'hot-side',
    WAYS.hot,
    spacing,
    ball,
    (s) => (s < 0.62 ? COLORS.hot : COLORS.warm),
    undefined,
    0.02,
  )
  const lanes = [
    [0.022, -0.016],
    [0, -0.026],
    [-0.022, -0.016],
  ] as const
  flow(
    'outdoor-air',
    'outdoor-air',
    WAYS.outside,
    0.03,
    arrow,
    (s) => (s < 0.36 ? COLORS.air : COLORS.chilled),
    lanes,
    0.1,
  )
  flow(
    'room-air',
    'room-air',
    WAYS.inside,
    0.03,
    arrow,
    (s) => (s < 0.66 ? COLORS.room : COLORS.heated),
    lanes,
    0.1,
  )

  const Y = new Vector3(0, 1, 0)
  const flat = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -PI / 2)
  const pose = (phase: number): Record<string, Pose> => {
    const { x, z, angle } = orbitAt(phase)
    const spin = (turns: number) =>
      new Quaternion().setFromAxisAngle(Y, (2 * PI * turns * phase) % (2 * PI))
    return {
      rotor: {
        position: new Vector3(CX, 0, 0),
        rotation: new Quaternion().setFromAxisAngle(Y, -angle % (2 * PI)),
      },
      'moving-scroll': { position: new Vector3(CX + x, 0, z) },
      'outdoor-fan': { position: OUTFAN, rotation: spin(2) },
      'indoor-fan': { position: INFAN, rotation: flat.clone().multiply(spin(2)) },
    }
  }
  return { bodies, pose, frames: by(24, 60, 60) }
}
