// A young bush bean in a block of soil, about as large as a real one. Its stem and tubes are thicker than real ones.
// The cut takes away the front half of the soil, the stem and one pod. How the water moves is in bean-plant-motion.ts.
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Quaternion,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  along,
  BLADES,
  dropAt,
  dropSize,
  holeAt,
  midrib,
  onLeaf,
  SIDES,
  smooth,
  SPLIT,
  stalkOf,
  SOIL,
  STEM,
  TAP,
  TUBES,
  tubeAt,
  vaporSize,
  VEINS,
  veinOf,
  WAYS,
  type Blade,
  type Place,
} from './bean-plant-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'

const { PI, cos, sin, max } = Math

const COLORS = {
  soil: 0x6b4a34,
  pebble: 0x8a6a4e,
  stem: 0x8db35c,
  root: 0xe3d3b4,
  hair: 0xf3ead6,
  tube: 0x9fc9dd,
  leaf: 0x4b8a38,
  vein: 0xb5d488,
  hole: 0x1f3d1c,
  rim: 0xcfe6a4,
  petal: 0xefd9ec,
  inner: 0xd9a9d2,
  pod: 0x86ad4c,
  seed: 0xe9dcc0,
  water: 0x2f86d6,
  vapor: 0x8cc8ee,
}

/** The same numbers each time, so that the files do not change without a reason. */
function dice(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, unshaded = false) => {
    const made: Body = { part, name, pieces: [], unshaded }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, more: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...more })
  }

  /** A closed limb along a line. With `inner` it is hollow. */
  function limb(
    line: readonly Place[],
    radius: (share: number) => number,
    sides: number,
    inner?: number,
    every = 1,
  ): BufferGeometry {
    const points = line
      .filter((_, i) => i % every === 0 || i === line.length - 1)
      .map((p) => new Vector3(...p))
    const places: number[] = []
    const index: number[] = []
    const skins = inner === undefined ? [radius] : [radius, (s: number) => radius(s) - inner]
    for (const skin of skins)
      points.forEach((point, i) => {
        const ahead = points[Math.min(i + 1, points.length - 1)]!.clone()
          .sub(points[max(i - 1, 0)]!)
          .normalize()
        const aside = new Vector3(0, 0, 1).cross(ahead).normalize()
        const over = ahead.clone().cross(aside)
        for (let k = 0; k < sides; k++) {
          const turn = (k / sides) * 2 * PI
          const r = skin(i / (points.length - 1))
          places.push(
            ...point
              .clone()
              .addScaledVector(aside, r * cos(turn))
              .addScaledVector(over, r * sin(turn))
              .toArray(),
          )
        }
      })
    const ring = points.length * sides
    skins.forEach((_, s) => {
      for (let i = 0; i < points.length - 1; i++)
        for (let k = 0; k < sides; k++) {
          const [a, b] = [s * ring + i * sides + k, s * ring + i * sides + ((k + 1) % sides)]
          const quad = [a, b, a + sides, b, b + sides, a + sides]
          index.push(...(s ? quad.reverse() : quad))
        }
    })
    // The ends: a ring between the two skins, or a flat lid
    for (const [i, flip] of [
      [0, false],
      [points.length - 1, true],
    ] as const) {
      const faces: number[] = []
      if (skins.length > 1)
        for (let k = 0; k < sides; k++) {
          const [a, b] = [i * sides + k, i * sides + ((k + 1) % sides)]
          faces.push(a, a + ring, b, b, a + ring, b + ring)
        }
      else for (let k = 1; k < sides - 1; k++) faces.push(i * sides, i * sides + k + 1, i * sides + k)
      index.push(...(flip ? faces.reverse() : faces))
    }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.setIndex(index)
    made.computeVertexNormals()
    return made
  }

  // --- Soil: a hollow block, so that its cut shows brown walls and the roots in front of them ---
  const soil = body('soil', 'soil')
  const { x: X, deep: DEEP, z: Z, wall: WALL } = SOIL
  const block = (inset: number, r: number) => {
    const [x, low, high] = [X - inset, -DEEP + inset, -inset]
    const shape = new Shape()
    shape.moveTo(-x + r, low)
    shape.lineTo(x - r, low)
    shape.absarc(x - r, low + r, r, -PI / 2, 0)
    shape.lineTo(x, high - r)
    shape.absarc(x - r, high - r, r, 0, PI / 2)
    shape.lineTo(-x + r, high)
    shape.absarc(-x + r, high - r, r, PI / 2, PI)
    shape.lineTo(-x, low + r)
    shape.absarc(-x + r, low + r, r, PI, 1.5 * PI)
    return shape
  }
  const slab = (shape: Shape, from: number, to: number) =>
    new ExtrudeGeometry(shape, {
      depth: to - from,
      bevelEnabled: false,
      curveSegments: by(3, 6, 10),
    }).translate(0, 0, from)
  const earth = (point: Vector3, color: Color) =>
    color.offsetHSL(
      0,
      0,
      0.035 * sin(point.x * 190 + 3 * sin(point.y * 120)) * cos(point.y * 160 + point.z * 90),
    )
  const frame = block(0, 0.012)
  frame.holes.push(
    new Path(
      block(WALL, 0.009)
        .getPoints(by(3, 6, 10))
        .reverse(),
    ),
  )
  soil(slab(frame, -Z, Z), 'wood', COLORS.soil, { tint: earth })
  soil(slab(block(0, 0.012), -Z - WALL, -Z), 'wood', COLORS.soil, { tint: earth })
  soil(slab(block(0, 0.012), Z, Z + WALL), 'wood', COLORS.soil, { tint: earth })
  const roll = dice(41)
  const pebble = (x: number, y: number, z: number, size: number) =>
    soil(
      new IcosahedronGeometry(size, by(0, 1, 2))
        .scale(1, 0.7, 0.9)
        .rotateZ(roll() * PI)
        .translate(x, y, z),
      'wood',
      roll() < 0.5 ? COLORS.pebble : COLORS.soil,
    )
  // Crumbs on the ground and on the wall behind the roots
  for (let i = 0; i < by(12, 45, 120); i++) {
    const [x, z] = [(roll() * 2 - 1) * (X - 0.014), (roll() * 2 - 1) * (Z - 0.006)]
    if (Math.hypot(x, z) > 0.016) pebble(x, 0.0006, z, 0.0018 + roll() * 0.003)
  }
  for (let i = 0; i < by(6, 50, 160); i++)
    pebble(
      (roll() * 2 - 1) * (X - 0.014),
      -0.014 - roll() * (DEEP - 0.026),
      -Z + 0.001,
      0.002 + roll() * 0.0035,
    )

  // --- Roots ---
  const roots = body('roots', 'roots')
  const round = by(6, 14, 22)
  roots(
    limb(TAP, (s) => 0.0076 * (1 - s) ** 0.7 + 0.0014, round),
    'skin',
    COLORS.root,
  )
  for (const side of SIDES)
    roots(
      limb(side, (s) => 0.0036 * (1 - s) + 0.0012, by(5, 10, 16), undefined, by(3, 1, 1)),
      'skin',
      COLORS.root,
    )
  const hairs = body('root-hairs', 'root-hairs')
  const grow = dice(7)
  for (const side of SIDES)
    for (let i = 0; i < by(4, 38, 100); i++) {
      const share = 0.45 + 0.5 * grow()
      const from = along(side, share)
      const turn = grow() * 2 * PI
      const long = 0.006 + 0.006 * grow()
      const thin = 0.0036 * (1 - share) + 0.0008
      const way = (r: number, bend: number): Place => [
        from[0] + bend * 0.002,
        from[1] + r * sin(turn),
        from[2] + r * cos(turn),
      ]
      hairs(
        limb(
          [way(thin, 0), way(thin + long * 0.5, grow() - 0.5), way(thin + long, grow() - 0.5)],
          (s) => 0.00042 * (1.2 - s),
          by(3, 4, 6),
        ),
        'membrane',
        COLORS.hair,
      )
    }

  // --- Stem and leaf stalks, hollow, with the tubes for water in them ---
  const stem = body('stem', 'stem')
  const rings = by(4, 14, 28)
  const up = Array.from({ length: rings }, (_, i): Place => [
    0,
    -0.0062 + (i / (rings - 1)) * (STEM.top + 0.0062),
    0,
  ])
  stem(
    limb(up, (s) => STEM.outer * (1 - 0.12 * s), by(14, 32, 52), STEM.outer - STEM.inner),
    'leaf',
    COLORS.stem,
    { crease: 50 },
  )
  for (const { from, via, at } of BLADES)
    stem(
      limb(smooth([from, via, at], by(3, 7, 12)), () => 0.0031, by(6, 14, 26), 0.0011),
      'leaf',
      COLORS.stem,
      { crease: 50 },
    )
  // The knot at the top, where the stalks of the upper leaf begin
  stem(
    new SphereGeometry(0.0092, by(8, 24, 40), by(4, 14, 24)).scale(1, 0.55, 1).translate(0, STEM.top, 0),
    'leaf',
    COLORS.stem,
  )
  const tubes = body('water-tubes', 'water-tubes')
  const pipe = (line: readonly Place[], r: number, every = 1) =>
    tubes(
      limb(line, () => r, by(4, 8, 14), undefined, every),
      'vessel',
      COLORS.tube,
    )
  for (let i = 0; i < TUBES; i++)
    pipe(
      [-0.004, STEM.top - 0.008].map((y) => tubeAt(i, y)),
      0.0012,
    )
  pipe(TAP.slice(0, -2), 0.0013, by(3, 1, 1))
  for (const side of SIDES) pipe(side.slice(0, -4), 0.00075, by(4, 1, 1))
  BLADES.forEach((_, leaf) => pipe(stalkOf(leaf), 0.0011, by(3, 1, 1)))
  for (let i = 0; i < TUBES; i++) pipe([SPLIT, tubeAt(i, -0.004)], 0.0011)

  // --- Leaves ---
  const leaves = body('leaves', 'leaves')
  const veins = body('veins', 'veins')
  const holes = body('leaf-holes', 'leaf-holes')
  const blade = (leaf: Blade) => {
    const [long, across] = [by(8, 20, 40), by(6, 14, 24)]
    const thick = 0.0005
    const places: number[] = []
    const index: number[] = []
    for (const up of [thick, -thick])
      for (let i = 0; i <= long; i++)
        for (let k = 0; k <= across; k++) places.push(...onLeaf(leaf, i / long, (k / across) * 2 - 1, up))
    const row = across + 1
    const half = (long + 1) * row
    for (let i = 0; i < long; i++)
      for (let k = 0; k < across; k++) {
        const a = i * row + k
        // `aside` is `out` across `face`, so this order faces up
        index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row)
        index.push(half + a, half + a + row, half + a + 1, half + a + 1, half + a + row, half + a + row + 1)
      }
    for (let i = 0; i < long; i++)
      for (const [k, flip] of [
        [0, false],
        [across, true],
      ] as const) {
        const a = i * row + k
        const quad = [a, a + row, half + a, a + row, half + a + row, half + a]
        index.push(...(flip ? quad.reverse() : quad))
      }
    const made = new BufferGeometry()
    made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    made.setIndex(index)
    made.computeVertexNormals()
    return made
  }
  for (const leaf of BLADES) {
    leaves(blade(leaf), 'leaf', COLORS.leaf, { crease: 60 })
    veins(
      limb(midrib(leaf, 0.0006), (s) => 0.0011 * (1 - 0.7 * s), by(4, 8, 12), undefined, by(2, 1, 1)),
      'leaf',
      COLORS.vein,
    )
    for (const vein of VEINS) {
      veins(
        limb(
          veinOf(leaf, vein, 0.0006),
          (s) => 0.0007 * (1 - 0.5 * s),
          by(3, 6, 10),
          undefined,
          by(3, 1, 1),
        ),
        'leaf',
        COLORS.vein,
      )
      const [at, over] = [
        new Vector3(...holeAt(leaf, vein, 0.0008)),
        new Vector3(...holeAt(leaf, vein, 0.01)),
      ]
      const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), over.sub(at).normalize())
      const put = (geometry: BufferGeometry) => geometry.applyQuaternion(turn).translate(at.x, at.y, at.z)
      holes(
        put(new TorusGeometry(0.0017, 0.0006, by(3, 5, 10), by(5, 12, 26)).scale(1, 0.8, 1)),
        'leaf',
        COLORS.rim,
      )
      holes(put(new CircleGeometry(0.0013, by(5, 12, 22)).scale(1, 0.75, 1)), 'rubber', COLORS.hole)
    }
  }

  // --- A flower and a pod with seeds, each on a stalk from where a leaf joins the stem. The pod lies in the cut ---
  const flower = body('flower', 'flower')
  flower(
    limb(
      smooth(
        [
          [0.0088, 0.08, 0],
          [0.021, 0.115, 0.001],
          [0.034, 0.152, 0.003],
          [0.042, 0.163, 0.004],
        ],
        by(3, 6, 10),
      ),
      () => 0.0014,
      by(6, 10, 16),
    ),
    'leaf',
    COLORS.stem,
  )
  const petal = (x: number, y: number, z: number, size: Place, turn: number, color: number) =>
    flower(
      new SphereGeometry(1, by(8, 18, 34), by(5, 12, 22))
        .scale(...size)
        .rotateZ(turn)
        .translate(0.046 + x, 0.164 + y, 0.005 + z),
      'membrane',
      color,
    )
  petal(0.002, 0.009, -0.002, [0.0115, 0.0095, 0.0016], 0.15, COLORS.petal)
  petal(-0.0045, -0.001, 0.003, [0.0058, 0.0082, 0.0017], 0.5, COLORS.inner)
  petal(0.0075, -0.001, 0.003, [0.0058, 0.0082, 0.0017], -0.5, COLORS.inner)
  petal(0.0015, -0.003, 0.005, [0.0032, 0.006, 0.003], 0, COLORS.petal)
  petal(-0.002, 0, -0.003, [0.004, 0.004, 0.0032], 0, COLORS.stem)

  const POD = smooth(
    [
      [-0.03, 0.184, 0],
      [-0.044, 0.174, 0],
      [-0.057, 0.154, 0],
      [-0.063, 0.128, 0],
    ],
    10,
  )
  const pod = body('pod', 'pod')
  const fat = (s: number) => 0.0014 + 0.0066 * sin(PI * (0.06 + 0.88 * s)) ** 0.55
  pod(
    limb(
      smooth(
        [
          [-0.0088, 0.072, 0],
          [-0.017, 0.12, 0],
          [-0.0225, 0.168, 0],
          [-0.03, 0.184, 0],
        ],
        by(3, 6, 10),
      ),
      () => 0.0015,
      by(6, 10, 16),
    ),
    'leaf',
    COLORS.stem,
  )
  pod(limb(POD, fat, by(10, 28, 44), 0.0011, by(3, 1, 1)), 'leaf', COLORS.pod, { crease: 60 })
  const seeds = body('seeds', 'seeds')
  for (const share of [0.17, 0.34, 0.51, 0.68, 0.84]) {
    const [at, next] = [along(POD, share), along(POD, share + 0.04)]
    seeds(
      new SphereGeometry(1, by(8, 18, 32), by(5, 12, 22))
        .scale(0.0056, 0.0042, 0.0038)
        .rotateZ(Math.atan2(next[1] - at[1], next[0] - at[0]))
        .translate(...(at as [number, number, number])),
      'ceramic',
      COLORS.seed,
    )
  }

  // --- Water, and the vapor that it turns into ---
  WAYS.forEach((_, i) => {
    body('water', `drop-${i}`, true)(
      new SphereGeometry(0.0037, by(6, 14, 26), by(5, 10, 18)),
      'blood',
      COLORS.water,
    )
    const puff = body('vapor', `vapor-${i}`, true)
    for (const [x, y, z, r] of [
      [0, 0, 0, 0.0068],
      [0.007, 0.003, 0, 0.005],
      [-0.006, 0.004, 0.001, 0.0047],
    ] as const)
      puff(new SphereGeometry(r, by(5, 12, 22), by(4, 8, 16)).translate(x, y, z), 'gas', COLORS.vapor)
  })

  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    WAYS.forEach((_, i) => {
      const position = new Vector3(...dropAt(i, phase).at)
      const size = (share: number) => new Vector3(1, 1, 1).multiplyScalar(max(share, 1e-3))
      made[`drop-${i}`] = { position, scale: size(dropSize(i, phase)) }
      made[`vapor-${i}`] = { position, scale: size(vaporSize(i, phase)) }
    })
    return made
  }
  return { bodies, pose, frames: by(36, 80, 140) }
}
