// A gas turbine of a power station, cut open. The shaft lies along x, the air goes to +x, and the cut takes away the
// front half. The rotor stays whole. How everything moves is in gas-turbine-motion.ts.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Quaternion,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { workshop } from './parts.ts'
import {
  ANGLES,
  arrowSize,
  CAN,
  CANS,
  COMPRESSOR,
  EXIT,
  flameAt,
  flowAt,
  innerAt,
  outerAt,
  STAGES,
  TURBINE,
  turnAt,
} from './gas-turbine-motion.ts'

const { PI, cos, sin, max } = Math
const AXIS = 0.112
const COLORS = {
  casing: 0x7d95a3,
  shaft: 0x8b9298,
  cold: 0xb9c4cc,
  coldFixed: 0x5f7fa3,
  hot: 0xd9a066,
  hotFixed: 0x9a6a45,
  can: 0xb0a68f,
  green: 0x4f7d63,
  dark: 0x4a5259,
  fuel: 0xe3b52c,
  flame: 0xff8a1f,
  core: 0xffd45a,
  air: 0x7fbdea,
  gas: 0xf0692e,
  frame: 0x5b6670,
  ground: 0x4b5a50,
}
type Outline = readonly (readonly [number, number])[]

export function build(tier: Tier): StudySource {
  const { by, bodies, body: make, lathe, bar } = workshop(tier)
  const body = (part: string, name: string, unshaded = false) => {
    const add = make(part, name, unshaded)
    return (...[geometry, surface, color, more]: Parameters<typeof add>) =>
      add(geometry, tier === 'low' ? 'paint' : surface, color, more)
  }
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
  const made = (places: number[], index: number[]) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    return solid(geometry)
  }
  /** A closed outline of [x, radius], turned around the shaft. */
  const round = (outline: Outline, sides = by(16, 44, 96)) =>
    solid(
      lathe(
        [...outline, outline[0]!].map(([x, r]) => [r, x] as const),
        sides,
      ),
    ).rotateZ(-PI / 2)
  const ring = (x0: number, x1: number, outer: number, inner: number, sides?: number) =>
    round(
      [
        [x0, inner],
        [x0, outer],
        [x1, outer],
        [x1, inner],
      ],
      sides,
    )
  const lift = (g: BufferGeometry) => g.translate(0, AXIS, 0)
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)

  // --- Rows of blades. A blade follows the way of the flow, so its middle line bends from one angle to the other ---
  const along = by(4, 10, 16)
  const up = by(1, 2, 4)
  const blade = (
    middle: number,
    wide: number,
    [r0, r1]: readonly [number, number],
    angles: readonly [number, number],
    thick: number,
    twist = 0,
  ) => {
    const places: number[] = []
    for (let i = 0; i <= up; i++) {
      const t = i / up
      const radius = r0 + (r1 - r0) * t
      const lean = twist * (t - 0.5)
      // The middle line: x and the way around, with the angle changing evenly from front to back
      const mid: [number, number, number][] = [[0, 0, 0]]
      const M = 24
      for (let k = 1; k <= M; k++) {
        const angle = ((angles[0] + lean + ((angles[1] - angles[0]) * (k - 0.5)) / M) * PI) / 180
        const [x, z] = mid[k - 1]!
        mid.push([x + cos(angle) / M, z + sin(angle) / M, angle])
      }
      mid[0]![2] = mid[1]![2]
      const scale = wide / mid[M]![0]
      for (let k = 0; k < along; k++) {
        const a = (k / along) * 2 * PI
        const s = (1 - cos(a)) / 2
        const [x, z, angle] = mid[Math.round(s * M)]!
        const half =
          Math.sign(sin(a)) * thick * wide * (tier === 'low' ? 0.9 : 1.9 * Math.sqrt(s) * (1.12 - s))
        places.push(
          middle + (x - mid[M]![0] / 2) * scale - sin(angle) * half,
          radius,
          (z - mid[M]![1] / 2) * scale + cos(angle) * half,
        )
      }
    }
    const index: number[] = []
    for (let i = 0; i < up; i++)
      for (let k = 0; k < along; k++) {
        const [a, b] = [i * along + k, i * along + ((k + 1) % along)]
        index.push(a, b, a + along, b, b + along, a + along)
      }
    for (let k = 1; k < along - 1; k++) {
      index.push(0, k + 1, k)
      index.push(up * along, up * along + k, up * along + k + 1)
    }
    return made(places, index)
  }
  type Add = ReturnType<typeof body>
  /** For what does not turn: it is built around the shaft at height 0 and then lifted. */
  const raised =
    (add: Add): Add =>
    (geometry, ...rest) =>
      add(lift(geometry), ...rest)
  const row = (add: Add, count: number, shape: () => BufferGeometry, color: number, half = false) => {
    for (let k = 0; k < count; k++) {
      // Fixed blades stand beside the cut, never in it
      const g = shape().rotateX(((k + (half ? 0.5 : 0)) / count) * 2 * PI)
      add(half ? lift(g) : g, 'paint', color, { crease: 40 })
    }
  }

  const shaft = body('shaft', 'shaft')
  const squeeze = body('compressor-blades', 'compressor-blades')
  const guide = body('compressor-vanes', 'compressor-vanes')
  const power = body('turbine-blades', 'turbine-blades')
  const nozzle = body('turbine-vanes', 'turbine-vanes')

  const GAP = 0.0007
  const pitch = (COMPRESSOR.to - COMPRESSOR.from) / STAGES.compressor
  for (let i = 0; i < STAGES.compressor; i++) {
    const x = COMPRESSOR.from + pitch * (i + 0.27)
    const wide = 0.0036
    row(
      squeeze,
      by(9, 17 + i, 24 + 2 * i),
      () => blade(x, wide, [innerAt(x) - 0.001, outerAt(x) - GAP], ANGLES.rotor, 0.09, -12),
      COLORS.cold,
    )
    const y = x + pitch / 2
    row(
      guide,
      by(8, 16 + i, 26 + 2 * i),
      () => blade(y, wide, [innerAt(y) + GAP, outerAt(y) + 0.0006], ANGLES.stator, 0.09),
      COLORS.coldFixed,
      true,
    )
  }
  const step = (TURBINE.to - TURBINE.from) / STAGES.turbine
  for (let i = 0; i < STAGES.turbine; i++) {
    const y = TURBINE.from + step * (i + 0.25)
    const wide = 0.0066
    row(
      nozzle,
      by(11, 22, 32),
      () => blade(y, wide, [innerAt(y) + GAP, outerAt(y) + 0.0006], ANGLES.nozzle, 0.1),
      COLORS.hotFixed,
      true,
    )
    const x = y + step / 2
    row(
      power,
      by(14, 26, 38),
      () => blade(x, wide, [innerAt(x) - 0.001, outerAt(x) - GAP], ANGLES.bucket, 0.13),
      COLORS.hot,
    )
  }

  // --- Shaft: a drum under each set of blades, and a round bar between them ---
  const drum = (x0: number, x1: number, parts: number): [number, number][] =>
    Array.from({ length: parts + 1 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / parts
      return [x, innerAt(x)]
    })
  const [C0, C1, T0, T1] = [COMPRESSOR.from, COMPRESSOR.to, TURBINE.from + 0.0005, TURBINE.to]
  shaft(
    round([
      [-0.136, 0],
      [-0.136, 0.0085],
      [-0.09, 0.0085],
      [C0 - 0.002, 0.0125],
      ...drum(C0, C1, 3),
      [C1 + 0.003, 0.03],
      [C1 + 0.008, 0.024],
      [T0 - 0.008, 0.024],
      [T0 - 0.003, 0.03],
      ...drum(T0, T1, 2),
      [T1 + 0.002, 0.012],
      [T1 + 0.004, 0.0085],
      [T1 + 0.034, 0.0085],
      [T1 + 0.034, 0],
    ]),
    'machined',
    COLORS.shaft,
  )
  shaft(ring(-0.1315, -0.1285, 0.0145, 0.006), 'machined', COLORS.shaft)
  for (let k = 0; k < by(3, 8, 8); k++)
    shaft(
      bar([-0.1335, 0.0115, 0], [-0.1265, 0.0115, 0], 0.0013, 0.0013, 6).rotateX(
        (k / by(3, 8, 8)) * 2 * PI,
      ),
      'paint',
      COLORS.dark,
    )

  // --- Casing: one wall around the compressor, the cans and the turbine ---
  const W = 0.0032
  const WIDE = CAN.at + CAN.radius + 0.0035
  const wall: [number, number][] = [
    [C0 - 0.0165, 0.082],
    [C0 - 0.0125, 0.0625],
    [C0 - 0.006, 0.0505],
    [C0, outerAt(C0)],
    [C1, outerAt(C1)],
    [C1 + 0.002, outerAt(C1)],
    [C1 + 0.008, WIDE],
    [CAN.neck + 0.004, WIDE],
    [TURBINE.from - 0.0025, outerAt(TURBINE.from)],
    [TURBINE.from, outerAt(TURBINE.from)],
    [TURBINE.to, outerAt(TURBINE.to)],
  ]
  const casing = raised(body('casing', 'casing'))
  casing(
    round([
      ...wall,
      [TURBINE.to, outerAt(TURBINE.to) + W],
      [TURBINE.from, outerAt(TURBINE.from) + W + 0.004],
      [CAN.neck + 0.006, WIDE + W],
      [C1 + 0.0055, WIDE + W],
      [C1 - 0.001, outerAt(C1) + W + 0.001],
      [C0 + 0.001, outerAt(C0) + W],
      [C0 - 0.0035, 0.0525],
      [C0 - 0.0095, 0.064],
      [C0 - 0.0135, 0.082],
    ]),
    'paint',
    COLORS.casing,
  )
  for (const [x, r] of [
    [-0.052, 0.0505],
    [-0.022, 0.049],
  ] as const)
    casing(ring(x, x + 0.003, r + 0.0018, r - 0.0045), 'paint', COLORS.casing)
  // Front wall of the inlet: the air comes in all around, between it and the casing
  const inlet = raised(body('inlet', 'inlet'))
  inlet(
    round([
      [C0 - 0.0355, 0.082],
      [C0 - 0.0335, 0.082],
      [C0 - 0.03, 0.05],
      [C0 - 0.022, 0.032],
      [C0 - 0.011, 0.0225],
      [C0 - 0.0015, 0.0205],
      [C0 - 0.0015, 0.0185],
      [C0 - 0.012, 0.0195],
      [C0 - 0.0235, 0.029],
      [C0 - 0.032, 0.049],
    ]),
    'paint',
    COLORS.casing,
  )
  // Bars across the inlet carry its front wall
  for (let k = 0; k < 6; k++)
    inlet(
      bar([C0 - 0.034, 0.0775, 0], [C0 - 0.0145, 0.0775, 0], 0.0016).rotateX(((k + 0.5) / 6) * 2 * PI),
      'paint',
      COLORS.dark,
    )
  const exhaust = raised(body('exhaust', 'exhaust'))
  exhaust(
    round([
      [T1 + 0.0004, outerAt(T1)],
      [EXIT, outerAt(EXIT)],
      [EXIT, outerAt(EXIT) + W],
      [T1 + 0.0004, outerAt(T1) + W],
    ]),
    'paint',
    COLORS.dark,
  )
  exhaust(
    round([
      [T1 + 0.0045, innerAt(T1)],
      [EXIT - 0.012, innerAt(EXIT - 0.012)],
      [EXIT - 0.004, 0.006],
      [EXIT - 0.004, 0],
      [EXIT - 0.006, 0],
      [EXIT - 0.0135, innerAt(EXIT) - 0.0005],
      [T1 + 0.0045, innerAt(T1) - 0.002],
    ]),
    'paint',
    COLORS.dark,
  )

  // --- Bearings, each held by arms that reach the wall ---
  const bearing = body('bearings', 'bearings')
  for (const [x, inner, r] of [
    [C0 - 0.017, 0.0185, 0.0185],
    [T1 + 0.017, 0.0225, outerAt(T1 + 0.0205)],
  ] as const) {
    bearing(lift(ring(x, x + 0.008, 0.0145, 0.0089)), 'brass', 0xc9a24a)
    if (x > 0)
      for (let k = 0; k < 6; k++)
        bearing(
          lift(
            new BoxGeometry(0.008, r - 0.0135, 0.0022)
              .translate(x + 0.004, (r + 0.0135) / 2, 0)
              .rotateX(((k + 0.5) / 6) * 2 * PI),
          ),
          'paint',
          COLORS.frame,
        )
    else bearing(lift(ring(x + 0.0015, x + 0.0065, inner + 0.0012, 0.0139)), 'paint', COLORS.frame)
  }

  // --- Cans, where the fuel burns. Behind each, a duct leads the gas to its share of the turbine's ring ---
  const cans = body('cans', 'cans')
  const fuel = body('fuel', 'fuel')
  const flame = body('flame', 'flame', true)
  const around = by(8, 24, 40)
  const lengths = by(2, 6, 10)
  const duct = () => {
    const places: number[] = []
    const layer = (t: number, inset: number) => {
      const x = CAN.neck + (TURBINE.from - 0.001 - CAN.neck) * t
      const s = t * t * (3 - 2 * t)
      const [low, high] = [innerAt(TURBINE.from) + 0.0004 + inset, outerAt(TURBINE.from) - 0.0004 - inset]
      const wide = PI / CANS - (0.0006 + inset) / low
      for (let k = 0; k < around; k++) {
        const a = (k / around) * 2 * PI
        const [c, d] = [cos(a), sin(a)]
        const q = max(Math.abs(c), Math.abs(d))
        const circle = [CAN.at + (CAN.radius - inset) * c, (CAN.radius - inset) * d] as const
        const radius = (low + high) / 2 + ((high - low) / 2) * (c / q)
        const angle = wide * (d / q)
        const end = [radius * cos(angle), radius * sin(angle)] as const
        places.push(x, circle[0] + (end[0] - circle[0]) * s, circle[1] + (end[1] - circle[1]) * s)
      }
    }
    for (const inset of [0, 0.0011]) for (let i = 0; i <= lengths; i++) layer(i / lengths, inset)
    const index: number[] = []
    const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, b, d, c)
    const second = (lengths + 1) * around
    for (let k = 0; k < around; k++) {
      const next = (k + 1) % around
      for (let i = 0; i < lengths; i++) {
        const [a, b] = [i * around + k, i * around + next]
        quad(a, b, a + around, b + around)
        quad(second + b, second + a, second + b + around, second + a + around)
      }
      quad(next, k, second + next, second + k)
      const last = lengths * around
      quad(last + k, last + next, second + last + k, second + last + next)
    }
    return made(places, index)
  }
  const HEAD = CAN.head
  for (let k = 0; k < CANS; k++) {
    const angle = (k / CANS) * 2 * PI
    const place = (g: BufferGeometry) => lift(g.translate(0, CAN.at, 0).rotateX(angle))
    cans(
      place(
        round(
          [
            [HEAD - 0.002, 0.0045],
            [HEAD, 0.0085],
            [HEAD + 0.005, CAN.radius],
            [CAN.neck, CAN.radius],
            [CAN.neck, CAN.radius - 0.0011],
            [HEAD + 0.0055, CAN.radius - 0.0011],
            [HEAD + 0.001, 0.0078],
            [HEAD - 0.001, 0.0045],
          ],
          by(8, 28, 48),
        ),
      ),
      'paint',
      COLORS.can,
    )
    if (tier !== 'low')
      for (const x of [0.03, 0.04])
        for (let j = 0; j < 8; j++)
          cans(
            place(
              new CylinderGeometry(0.0013, 0.0013, 0.0003, 12)
                .translate(x, CAN.radius + 0.0001, 0)
                .rotateX(((j + 0.5) / 8) * 2 * PI),
            ),
            'paint',
            COLORS.dark,
          )
    cans(lift(duct().rotateX(angle)), 'paint', COLORS.can, { crease: 50 })
    // Fuel: a pipe comes through the wall to a nozzle in the head of the can
    fuel(
      place(bar([HEAD - 0.0058, 0, 0], [HEAD + 0.0012, 0, 0], 0.0022, 0.0022, by(6, 12, 20))),
      'brass',
      COLORS.fuel,
    )
    fuel(
      place(bar([HEAD - 0.0045, 0, 0], [HEAD - 0.0045, 0.0235, 0], 0.0013, 0.0013, by(5, 10, 14))),
      'paint',
      COLORS.fuel,
    )
    // Flames only where the cut leaves the can or runs through its middle
    if (sin(angle) < 0.01) {
      const tongue = (long: number, wide: number, start: number) =>
        place(
          round(
            [
              [start, 0],
              [start + long * 0.12, wide * 0.75],
              [start + long * 0.35, wide],
              [start + long * 0.65, wide * 0.7],
              [start + long, 0],
            ],
            by(6, 16, 28),
          ),
        ).translate(0, -AXIS, 0)
      flame(tongue(0.03, 0.0066, 0.001), 'plastic', COLORS.flame, { crease: 80 })
    }
  }
  fuel(
    lift(
      round(
        Array.from({ length: by(5, 10, 16) }, (_, i) => {
          const a = (i / by(5, 10, 16)) * 2 * PI
          return [HEAD - 0.0045 + 0.0022 * cos(a), CAN.at + 0.0245 + 0.0022 * sin(a)] as const
        }),
        by(20, 56, 110),
      ),
    ),
    'paint',
    COLORS.fuel,
  )

  // --- Generator ---
  const generator = body('generator', 'generator')
  const G = [-0.2, -0.137] as const
  generator(
    lift(
      round([
        [G[0], 0],
        [G[0], 0.031],
        [G[0] + 0.003, 0.034],
        [G[1] - 0.003, 0.034],
        [G[1], 0.031],
        [G[1], 0],
      ]),
    ),
    'paint',
    COLORS.green,
  )
  for (let k = 0; k < by(2, 5, 7); k++) {
    const x = G[0] + 0.009 + (0.042 * k) / (by(2, 5, 7) - 1)
    generator(lift(ring(x, x + 0.002, 0.0355, 0.0332)), 'paint', COLORS.green)
  }
  generator(box(-0.183, -0.154, AXIS + 0.031, AXIS + 0.043, -0.01, 0.01), 'paint', COLORS.dark)

  // --- Feet and floor ---
  const FLOOR = 0.008
  const stand = body('stand', 'stand')
  stand(box(-0.21, 0.205, 0, FLOOR, -0.062, 0.062), 'rubber', COLORS.ground)
  const foot = (x: number, wide: number, top: number, z: number) => {
    for (const side of [-1, 1])
      stand(bar([x, FLOOR, side * (z + 0.008)], [x, top, side * z], wide), 'paint', COLORS.frame)
  }
  foot(-0.19, 0.0035, AXIS - 0.0285, 0.02)
  foot(-0.147, 0.0035, AXIS - 0.0285, 0.02)
  foot(-0.037, 0.0035, AXIS - 0.0385, 0.0285)
  foot(0.113, 0.0035, AXIS - 0.0445, 0.034)
  foot(0.18, 0.0035, AXIS - 0.0545, 0.0405)

  // --- Air and hot gas: arrows ---
  const flow = (way: 'cold' | 'hot', color: number, spacing: number) => {
    const lanes = by(3, 5, 5)
    const spots = Array.from({ length: lanes }, (_, lane) => {
      const angle = -(PI * lane) / (lanes - 1)
      const spot = (part: number) => {
        const [x, r] = flowAt(way, part)
        const [u, v] = [flowAt(way, part - 0.03), flowAt(way, part + 0.03)]
        const turn = (rr: number) => [rr * cos(angle), rr * sin(angle)] as const
        const [a, b] = [turn(u[1]), turn(v[1])]
        return {
          at: new Vector3(x, AXIS + turn(r)[0], turn(r)[1]),
          size: arrowSize(part),
          rotation: new Quaternion().setFromUnitVectors(
            new Vector3(1, 0, 0),
            new Vector3(v[0] - u[0], b[0] - a[0], b[1] - a[1]).normalize(),
          ),
        }
      }
      return Array.from({ length: spacing }, (_, i) => ({
        from: spot((i + 0.5 * (lane % 2)) / spacing),
        to: spot(Math.min((i + 1 + 0.5 * (lane % 2)) / spacing, 1)),
      }))
    }).flat()
    const add = body(way === 'cold' ? 'air' : 'hot-gas', way, true)
    Object.assign(bodies.at(-1)!, {
      laps: spacing,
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
    for (const { from } of spots) {
      const place = (g: BufferGeometry) =>
        g
          .scale(from.size, from.size, from.size)
          .applyQuaternion(from.rotation)
          .translate(from.at.x, from.at.y, from.at.z)
      add(place(bar([-0.0062, 0, 0], [0.0012, 0, 0], 0.0011, 0.0011, by(4, 8, 14))), 'plastic', color)
      add(
        place(new ConeGeometry(0.0028, 0.0055, by(5, 12, 20)).rotateZ(-PI / 2).translate(0.0036, 0, 0)),
        'plastic',
        color,
      )
    }
  }
  flow('cold', COLORS.air, by(6, 9, 9))
  flow('hot', COLORS.gas, by(6, 9, 9))

  const center = new Vector3(0, AXIS, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const turning = {
      position: center,
      rotation: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), turnAt(phase) % (2 * PI)),
    }
    const size = flameAt(phase)
    return {
      shaft: turning,
      'compressor-blades': turning,
      'turbine-blades': turning,
      flame: { position: new Vector3(HEAD, AXIS, 0), scale: new Vector3(size, 1, 1) },
    }
  }
  return { bodies, pose, frames: by(20, 40, 40) }
}
