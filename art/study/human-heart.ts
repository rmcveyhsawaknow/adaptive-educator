// A human heart of about twelve centimeters, seen from the front. x points to its left side, which is on the learner's
// right, y up and z to the learner. The cut takes away the front. It goes through all four spaces and
// both valves between them. Lengths are in
// meters. The spaces are made first, and the muscle is what lies around them. How it beats is in human-heart-motion.ts.
import {
  Box3,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Quaternion,
  Vector3,
} from 'three'
import { beat } from './human-heart-motion.ts'
import type { Body, Piece, StudySource, Tier } from './kit.ts'
import {
  any,
  ball,
  both,
  carved,
  cone,
  egg,
  grown,
  half,
  melt,
  outward,
  settle,
  surfaceOf,
  tube,
  without,
} from './solid.ts'
import type { At, Solid } from './solid.ts'

const { PI, cos, exp, hypot, max, min, sin, sqrt } = Math

/** Two parts that touch would flicker where they are cut. */
const GAP = 0.00025

const COLORS = {
  muscle: 0x8a2a24,
  inner: 0x9a3c34,
  fat: 0xd8b070,
  aorta: 0xa83a2e,
  artery: 0x4a5c9c,
  vein: 0x43548f,
  redVein: 0xa8443a,
  coronary: 0xa01814,
  valve: 0xe6cfae,
  red: 0x960f12,
  blue: 0x24387c,
}

// --- Valves: a ring, the way the blood goes, and how many flaps ---

interface Valve {
  at: At
  way: At
  radius: number
  flaps: 2 | 3
  /** How long the flaps are, for each meter of the radius. */
  long: number
}

const VALVES = {
  tricuspid: { at: [-0.028, 0.008, -0.003], way: [0.6, -0.78, 0.15], radius: 0.0125, flaps: 3, long: 1.05 },
  mitral: { at: [0.017, 0.0165, -0.008], way: [-0.12, -1, 0.12], radius: 0.0115, flaps: 2, long: 1.15 },
  pulmonary: { at: [0.012, 0.033, 0.007], way: [0.18, 1, -0.15], radius: 0.0102, flaps: 3, long: 0.95 },
  aortic: { at: [-0.004, 0.028, -0.006], way: [-0.25, 1, 0.2], radius: 0.0098, flaps: 3, long: 0.95 },
} satisfies Record<string, Valve>

const hole = ({ at, way, radius }: Valve, before: number, after: number): Solid => {
  const long = hypot(...way)
  const along = (by: number): At => at.map((n, i) => n + (way[i] / long) * by) as unknown as At
  return both(
    tube([along(-before), along((after - before) / 2), along(after)], radius, false),
    half(along(after), way),
    half(along(-before), way.map((n) => -n) as unknown as At),
  )
}
/** The side of a valve that the blood comes from, and the side that it goes to. */
const before = ({ at, way }: Valve) => half(at, way)
const after = ({ at, way }: Valve) => half(at, way.map((n) => -n) as unknown as At)

// --- The great vessels ---

const WALL = 0.0018
const aortaLine: At[] = [
  VALVES.aortic.at,
  [-0.009, 0.045, -0.001],
  [-0.011, 0.062, 0],
  [-0.004, 0.077, -0.008],
  [0.01, 0.081, -0.025],
  [0.02, 0.072, -0.042],
  [0.023, 0.05, -0.052],
  [0.023, 0.012, -0.053],
]
const trunkLine: At[] = [
  VALVES.pulmonary.at,
  [0.016, 0.046, 0.004],
  [0.019, 0.055, -0.005],
  [0.019, 0.059, -0.017],
]
const insideAorta = any(
  tube(aortaLine, 0.0108),
  tube(
    [
      [-0.004, 0.077, -0.008],
      [-0.01, 0.092, -0.008],
      [-0.015, 0.106, -0.006],
    ],
    0.0052,
  ),
  tube(
    [
      [0.004, 0.081, -0.018],
      [0.003, 0.094, -0.016],
      [0.001, 0.108, -0.013],
    ],
    0.0036,
  ),
  tube(
    [
      [0.012, 0.081, -0.028],
      [0.016, 0.094, -0.027],
      [0.021, 0.107, -0.024],
    ],
    0.0042,
  ),
)
const insideArtery = any(
  tube(trunkLine, 0.0108),
  tube(
    [
      [0.019, 0.058, -0.015],
      [0.034, 0.06, -0.026],
      [0.054, 0.055, -0.031],
    ],
    0.0077,
  ),
  tube(
    [
      [0.019, 0.058, -0.015],
      [0.002, 0.058, -0.0265],
      [-0.025, 0.056, -0.028],
      [-0.052, 0.052, -0.029],
    ],
    0.0077,
  ),
)
const insideUpper = tube(
  [
    [-0.032, 0.095, 0],
    [-0.033, 0.06, 0],
    [-0.036, 0.03, -0.004],
  ],
  0.0088,
)
const insideLower = tube(
  [
    [-0.034, -0.044, -0.027],
    [-0.036, -0.012, -0.025],
    [-0.036, 0.014, -0.013],
  ],
  0.0102,
)
const insideVeins = any(
  tube(
    [
      [0.026, 0.033, -0.024],
      [0.043, 0.039, -0.031],
      [0.06, 0.042, -0.034],
    ],
    0.0052,
  ),
  tube(
    [
      [0.026, 0.026, -0.024],
      [0.043, 0.022, -0.033],
      [0.059, 0.018, -0.037],
    ],
    0.005,
  ),
  tube(
    [
      [0.012, 0.034, -0.027],
      [-0.016, 0.037, -0.034],
      [-0.052, 0.04, -0.038],
    ],
    0.0052,
  ),
  tube(
    [
      [0.012, 0.026, -0.027],
      [-0.016, 0.022, -0.035],
      [-0.052, 0.018, -0.039],
    ],
    0.005,
  ),
)

// --- The four spaces ---

const ventricleCore = cone([0.012, 0.006, -0.011], 0.0185, [0.028, -0.038, 0], 0.0055)
const leftVentricle = melt(
  0.006,
  both(ventricleCore, after(VALVES.mitral)),
  both(cone([0.003, 0.008, -0.008], 0.0105, VALVES.aortic.at, 0.0098), before(VALVES.aortic)),
)
const rightCore = melt(
  0.012,
  cone([-0.02, -0.002, 0.002], 0.0175, [0.013, -0.037, 0.0075], 0.0075),
  cone([-0.006, 0.002, 0.012], 0.0145, VALVES.pulmonary.at, 0.0102),
)
const wallOf = (inside: Solid) => grown(inside, WALL + GAP)
const rightVentricle = both(
  without(rightCore, 0.0095, leftVentricle),
  without(before(VALVES.pulmonary), 0.0012, wallOf(insideAorta)),
  after(VALVES.tricuspid),
)
const rightAtrium = both(
  without(
    melt(0.008, egg([-0.037, 0.021, -0.005], [0.0165, 0.02, 0.017]), ball([-0.027, 0.034, 0.004], 0.008)),
    0.0012,
    wallOf(insideAorta),
  ),
  before(VALVES.tricuspid),
)
/**
 * The stem of the left coronary artery. It leaves the aorta and runs behind the pulmonary artery, close to it and in
 * the wall of the left atrium, to the front.
 */
const STEM = 0.0018
const stemLine = (
  [
    [0.0005, 0.043, -0.007],
    [0.008, 0.044, -0.009],
    [0.015, 0.044, -0.0105],
    [0.023, 0.044, -0.008],
    [0.0285, 0.042, -0.002],
  ] as const
).map((at) => settle(wallOf(insideArtery), new Vector3(...at), STEM + 0.0003))
const leftAtrium = both(
  without(
    egg([0.021, 0.031, -0.013], [0.019, 0.0145, 0.018]),
    0.0026,
    wallOf(insideAorta),
    wallOf(insideArtery),
    tube(
      stemLine.map(({ x, y, z }): At => [x, y, z]),
      STEM,
    ),
  ),
  before(VALVES.mitral),
)

/** The outside of the heart, without the vessels. */
const outside = melt(
  0.007,
  grown(ventricleCore, 0.0115),
  grown(rightCore, 0.004),
  grown(egg([-0.037, 0.021, -0.005], [0.0165, 0.02, 0.017]), 0.0028),
  grown(ball([-0.027, 0.034, 0.004], 0.008), 0.0025),
  grown(egg([0.021, 0.031, -0.013], [0.019, 0.0145, 0.018]), 0.0026),
  // The left auricle, a small pouch of the left atrium that lies against the pulmonary artery
  cone([0.034, 0.033, -0.012], 0.008, [0.036, 0.03, 0.002], 0.0055),
)
const spaces = [rightAtrium, rightVentricle, leftAtrium, leftVentricle]
const vessels = [insideAorta, insideArtery, insideUpper, insideLower, insideVeins].map(wallOf)
const holes = Object.values(VALVES).map((valve: Valve) => hole(valve, 0.003, 0.003))
const wall = without(carved(0.003, outside, GAP, ...vessels), GAP, ...spaces, ...holes)
/** Between the two ventricles. */
const middle = both(
  (x, y, z) => leftVentricle(x, y, z) - 0.0118,
  (x, y, z) => rightVentricle(x, y, z) - 0.0118,
  half([0, 0.012, 0], [0, 1, 0]),
  // Under the outer layer, which runs over it without a seam
  (x, y, z) => outside(x, y, z) + 0.0035,
)

// --- How it squeezes ---

const near = (distance: number, reach: number) => exp(-((distance / reach) ** 2))
const push = new Vector3()

/** Where a point goes when the ventricles squeeze: in, and up toward the valves, which stay where they are. */
function squeezeVentricles(point: Vector3): Vector3 {
  const { x, y, z } = point
  const share = min(1, max(0, (0.012 - y) / 0.03))
  if (share === 0) return point
  const w = share * share * (3 - 2 * share)
  // The line from the middle of the valves to the tip of the heart
  const t = min(1, max(0, (0.01 - y) / 0.055))
  const [ax, az] = [-0.004 + 0.032 * t, -0.002 + 0.006 * t]
  point.set(x + (ax - x) * 0.1 * w, y + 0.0045 * w * t, z + (az - z) * 0.1 * w)
  for (const [space, depth] of [
    [leftVentricle, 0.0031],
    [rightVentricle, 0.003],
  ] as const) {
    const d = space(x, y, z)
    outward(space, push.set(x, y, z), push)
    // Where a space is thin, its two walls would pass through each other. This finds how far its middle is.
    let deep = 0
    for (let by = d + 0.0005; by < d + 0.0045; by += 0.0005)
      deep = max(deep, -space(x - push.x * by, y - push.y * by, z - push.z * by))
    point.addScaledVector(push, -min(depth, deep * 0.75) * w * near(d, 0.0075))
  }
  return point
}

const rightShape = egg([-0.037, 0.021, -0.005], [0.0165, 0.02, 0.017])
const leftShape = egg([0.021, 0.031, -0.013], [0.019, 0.0145, 0.018])

function squeezeAtria(point: Vector3): Vector3 {
  const { x, y, z } = point
  const share = min(1, max(0, (y - 0.012) / 0.014))
  if (share === 0) return point
  // The plain shapes without the dents that the vessels make, because at the edge of a dent the direction jumps.
  for (const space of [rightShape, leftShape]) {
    const d = space(x, y, z)
    if (d > 0.02) continue
    point.addScaledVector(outward(space, push.set(x, y, z), push), -0.0024 * share * near(d, 0.009))
  }
  return point
}

// --- The flaps of the valves ---

/** Coordinates in which a valve lies flat, with the blood going up along y. */
function frame({ at, way }: Valve) {
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...way).normalize())
  const back = turn.clone().invert()
  const from = new Vector3(...at)
  return {
    out: (point: Vector3) => point.applyQuaternion(turn).add(from),
    into: (point: Vector3) => point.sub(from).applyQuaternion(back),
  }
}

const THICK = 0.0006

/** Where a place on a flap is. `u` runs from -1 to 1 across the flap, `v` from the ring to the edge. */
function flapAt({ radius, flaps, long }: Valve, flap: number, u: number, v: number, open: number): Vector3 {
  const width = PI / flaps
  const center = flap * width * 2 + PI / 2
  const around = center + u * width * 0.985
  const ring = radius * 0.97
  const [rx, rz] = [cos(around) * ring, sin(around) * ring]
  // Shut, the edges meet along lines from the ring to the middle, or for two flaps along one line. The flaps bulge back.
  const shut =
    flaps === 2
      ? new Vector3(rx, 0, rz * (1 - v) + Math.sign(rz) * 0.0002)
      : new Vector3(rx * (1 - v * 0.97), 0, rz * (1 - v * 0.97))
  shut.y = -sin(v * PI * 0.85) * radius * 0.32 + v * radius * 0.12
  // Open, each hangs along the way of the blood, narrower at its edge.
  const narrow = center + u * width * (0.96 - 0.42 * v * v)
  const lean = ring * (1 - 0.1 * v)
  const wide = new Vector3(cos(narrow) * lean, v * radius * long * (1 - 0.25 * u * u), sin(narrow) * lean)
  return shut.lerp(wide, open)
}

/** The flaps, shut, and the shape they take when they are open. */
function valveShape(valve: Valve, across: number, along: number) {
  const { out } = frame(valve)
  const positions: number[] = []
  const opened = new Map<string, Vector3>()
  const index: number[] = []
  const key = (p: Vector3) =>
    p
      .toArray()
      .map((n) => Math.round(n * 1e7))
      .join()
  for (let flap = 0; flap < valve.flaps; flap++) {
    const start = positions.length / 3
    const columns = across + 1
    for (const side of [0, 1])
      for (let j = 0; j <= along; j++)
        for (let i = 0; i <= across; i++) {
          const [u, v] = [(i / across) * 2 - 1, j / along]
          const place = (open: number) => {
            const at = flapAt(valve, flap, u, v, open)
            const du = flapAt(valve, flap, min(1, u + 0.01), v, open).sub(
              flapAt(valve, flap, max(-1, u - 0.01), v, open),
            )
            const dv = flapAt(valve, flap, u, min(1, v + 0.01), open).sub(
              flapAt(valve, flap, u, max(0, v - 0.01), open),
            )
            const normal = dv.cross(du)
            // Near the middle the flap has no width, so it has no direction there either.
            if (normal.lengthSq() < 1e-18) normal.set(0, 1, 0)
            // The edge and the sides are closed, because both faces meet there.
            const rim = min(1, (1 - v) * 4, (1 - Math.abs(u)) * 5)
            return out(
              at.addScaledVector(normal.normalize(), (side ? 0.5 : -0.5) * THICK * (0.3 + 0.7 * sqrt(rim))),
            )
          }
          const at = place(0)
          positions.push(at.x, at.y, at.z)
          opened.set(key(new Vector3(...positions.slice(-3).map(Math.fround))), place(1))
        }
    const layer = columns * (along + 1)
    const face = (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d)
    for (let j = 0; j < along; j++)
      for (let i = 0; i < across; i++) {
        const a = start + j * columns + i
        face(a, a + 1, a + 1 + columns, a + columns)
        face(a + layer, a + layer + columns, a + layer + columns + 1, a + layer + 1)
      }
    for (let i = 0; i < across; i++) {
      const [a, b] = [start + i, start + along * columns + i]
      face(a, a + layer, a + layer + 1, a + 1)
      face(b, b + 1, b + 1 + layer, b + layer)
    }
    for (let j = 0; j < along; j++) {
      const [a, b] = [start + j * columns, start + j * columns + across]
      face(a, a + columns, a + columns + layer, a + layer)
      face(b, b + layer, b + layer + columns, b + columns)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  return { geometry, open: (point: Vector3) => opened.get(key(point)) }
}

/** The ring that the flaps grow from. */
function ringShape(valve: Valve, segments: number): BufferGeometry {
  const { out } = frame(valve)
  const points = Array.from({ length: segments }, (_, i) => {
    const angle = (i / segments) * PI * 2
    return out(new Vector3(cos(angle) * valve.radius, 0, sin(angle) * valve.radius))
  })
  return pipe(new CatmullRomCurve3(points, true), () => 0.0007, segments, 6, true)
}

/** A thin tube of its own width at each place, for the small arteries. */
function pipe(
  curve: CatmullRomCurve3,
  radius: (t: number) => number,
  segments: number,
  sides: number,
  closed = false,
): BufferGeometry {
  const { normals, binormals } = curve.computeFrenetFrames(segments, closed)
  const positions: number[] = []
  const index: number[] = []
  for (let i = 0; i <= segments; i++) {
    const at = curve.getPointAt(i / segments)
    for (let j = 0; j < sides; j++) {
      const angle = (j / sides) * PI * 2
      const p = at
        .clone()
        .addScaledVector(normals[i], cos(angle) * radius(i / segments))
        .addScaledVector(binormals[i], sin(angle) * radius(i / segments))
      positions.push(p.x, p.y, p.z)
      if (i === segments) continue
      const [a, b] = [i * sides + j, i * sides + ((j + 1) % sides)]
      index.push(a, b, b + sides, a, b + sides, a + sides)
    }
  }
  if (!closed)
    for (const [start, isEnd] of [
      [0, false],
      [segments * sides, true],
    ] as const)
      for (let j = 1; j < sides - 1; j++)
        index.push(...(isEnd ? [start, start + j, start + j + 1] : [start, start + j + 1, start + j]))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  return geometry
}

// --- The arteries on the outside ---

/** They lie on the heart and on the large vessels that they pass. */
const surface = any(outside, wallOf(insideAorta), wallOf(insideArtery))

interface Branch {
  points: At[]
  from: number
  to: number
}

const CORONARY: Branch[] = [
  // Left: down the front between the ventricles, with two side branches
  {
    points: [
      [0.027, 0.036, 0.002],
      [0.026, 0.029, 0.012],
      [0.025, 0.018, 0.019],
      [0.021, 0, 0.022],
      [0.023, -0.02, 0.022],
      [0.03, -0.038, 0.018],
      [0.035, -0.048, 0.006],
    ],
    from: 0.0018,
    to: 0.0008,
  },
  {
    points: [
      [0.022, 0.008, 0.021],
      [0.034, -0.004, 0.014],
      [0.042, -0.02, 0.006],
      [0.043, -0.032, 0],
    ],
    from: 0.0011,
    to: 0.0005,
  },
  {
    points: [
      [0.022, -0.014, 0.022],
      [0.034, -0.026, 0.014],
      [0.041, -0.038, 0.006],
    ],
    from: 0.001,
    to: 0.0005,
  },
  // Left: round to the back between the atrium and the ventricle
  {
    points: [
      [0.025, 0.029, 0.013],
      [0.036, 0.021, 0.006],
      [0.043, 0.014, -0.008],
      [0.038, 0.01, -0.03],
      [0.022, 0.006, -0.042],
    ],
    from: 0.0014,
    to: 0.0007,
  },
  {
    points: [
      [0.043, 0.012, -0.012],
      [0.046, -0.006, -0.016],
      [0.044, -0.024, -0.012],
    ],
    from: 0.0009,
    to: 0.0005,
  },
  // Right: round between the right atrium and the right ventricle
  {
    points: [
      [-0.013, 0.037, 0.011],
      [-0.017, 0.029, 0.014],
      [-0.028, 0.012, 0.02],
      [-0.039, -0.004, 0.012],
      [-0.041, -0.012, -0.002],
      [-0.028, -0.014, -0.02],
      [-0.006, -0.012, -0.032],
    ],
    from: 0.0017,
    to: 0.0008,
  },
  {
    points: [
      [-0.034, 0.002, 0.017],
      [-0.026, -0.012, 0.018],
      [-0.01, -0.028, 0.019],
    ],
    from: 0.0009,
    to: 0.0005,
  },
  {
    points: [
      [-0.041, -0.01, 0.003],
      [-0.03, -0.024, 0.006],
      [-0.008, -0.036, 0.01],
      [0.014, -0.046, 0.01],
    ],
    from: 0.0011,
    to: 0.0005,
  },
]

function onSurface({ points, from, to }: Branch): {
  curve: CatmullRomCurve3
  radius: (t: number) => number
} {
  const radius = (t: number) => from + (to - from) * t
  const rough = new CatmullRomCurve3(points.map((at) => new Vector3(...at)))
  const count = 28
  const line = rough
    .getSpacedPoints(count)
    .map((point, i) => settle(surface, point, radius(i / count) * 0.45))
  return { curve: new CatmullRomCurve3(line), radius }
}

// --- Color ---

/** A pattern without a direction, between about -1 and 1. */
const noise = (x: number, y: number, z: number) =>
  (sin(x * 310 + sin(y * 270) * 1.7) +
    sin(y * 390 + sin(z * 330) * 1.9) +
    sin(z * 350 + sin(x * 290) * 1.6)) /
  3

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const step = by(0.0016, 0.001, 0.0007)
  const everything = new Box3(new Vector3(-0.064, -0.066, -0.072), new Vector3(0.066, 0.112, 0.042))
  const boxOf = (from: At, to: At) => new Box3(new Vector3(...from), new Vector3(...to))
  const bodies: Body[] = []
  const squeezes = [squeezeVentricles, squeezeAtria]
  const add = (part: string, pieces: Piece[], more: Partial<Body> = {}) =>
    bodies.push({ part, name: part, pieces, morphs: squeezes, ...more })
  const solid = (
    from: Solid,
    box: Box3,
    triangles: number,
    surface: Piece['surface'],
    color: number,
    tint?: Piece['tint'],
  ): Piece => ({
    geometry: surfaceOf(from, box, step, triangles),
    surface,
    color,
    tint,
    smooth: true,
  })

  const lines = CORONARY.map(onSurface)
  const stem = new CatmullRomCurve3([...stemLine, lines[0].curve.points[0]])
  lines.push({ curve: stem, radius: () => STEM })
  const beside = lines.flatMap(({ curve }) => curve.getSpacedPoints(24))
  const fat = new Color(COLORS.fat)
  const inner = new Color(COLORS.inner)
  /** Muscle in slightly different reds, some fat along the arteries, and a paler lining inside. */
  const painted = (point: Vector3, color: Color) => {
    const { x, y, z } = point
    const spots = noise(x, y, z)
    color.multiplyScalar(1 + spots * 0.09)
    if (outside(x, y, z) < -0.0012) return color.lerp(inner, 0.6)
    const away = min(...beside.map((place) => place.distanceTo(point)))
    const share = min(1, max(0, 1.1 - away / 0.0045 + spots * 0.55))
    return color.lerp(fat, share * 0.62)
  }
  const mottled = (point: Vector3, color: Color) =>
    color.multiplyScalar(1 + noise(point.x * 1.4, point.y * 1.4, point.z * 1.4) * 0.05)

  add('muscle', [
    solid(
      without(wall, GAP, middle),
      boxOf([-0.062, -0.066, -0.046], [0.054, 0.056, 0.036]),
      by(2650, 16000, 68000),
      'muscle',
      COLORS.muscle,
      painted,
    ),
  ])
  add('septum', [
    solid(
      both(wall, middle),
      boxOf([-0.03, -0.06, -0.034], [0.036, 0.02, 0.03]),
      by(420, 3000, 10000),
      'muscle',
      COLORS.inner,
      mottled,
    ),
  ])
  for (const [part, space, color, box] of [
    ['right-atrium', rightAtrium, COLORS.blue, boxOf([-0.058, -0.004, -0.026], [-0.012, 0.046, 0.016])],
    ['right-ventricle', rightVentricle, COLORS.blue, boxOf([-0.042, -0.05, -0.02], [0.026, 0.038, 0.032])],
    ['left-atrium', leftAtrium, COLORS.red, boxOf([-0.004, 0.012, -0.04], [0.042, 0.05, 0.004])],
    ['left-ventricle', leftVentricle, COLORS.red, boxOf([-0.016, -0.048, -0.034], [0.036, 0.032, 0.012])],
  ] as const)
    add(part, [solid(grown(space, -by(0.0014, 0.0006, 0.0006)), box, by(330, 2400, 8000), 'blood', color)])

  for (const [part, inside, spaces, blood, color, triangles] of [
    ['upper-vena-cava', insideUpper, [rightAtrium], COLORS.blue, COLORS.vein, by(230, 1500, 5200)],
    ['lower-vena-cava', insideLower, [rightAtrium], COLORS.blue, COLORS.vein, by(230, 1500, 5200)],
    ['pulmonary-artery', insideArtery, [rightVentricle], COLORS.blue, COLORS.artery, by(560, 3800, 13000)],
    ['pulmonary-veins', insideVeins, [leftAtrium], COLORS.red, COLORS.redVein, by(560, 3400, 11000)],
    ['aorta', insideAorta, [leftVentricle], COLORS.red, COLORS.aorta, by(700, 5000, 17000)],
  ] as const) {
    const box = new Box3().copy(everything)
    const others = part === 'aorta' ? [] : [wallOf(insideAorta)]
    // The coarse grid of the low tier would tear a thin wall, so there the vessel is solid and the blood lies in it.
    const lining = tier === 'low' ? [] : [inside]
    add(part, [
      solid(
        without(grown(inside, WALL), GAP, ...lining, ...spaces, ...others),
        box,
        triangles,
        'vessel',
        color,
        mottled,
      ),
      solid(
        without(grown(inside, -by(0.0008, GAP, GAP)), GAP, ...spaces, ...others),
        box,
        Math.round(triangles * 0.42),
        'blood',
        blood,
      ),
    ])
  }

  const [segments, sides] = [by(9, 28, 60), by(4, 8, 14)]
  add(
    'coronary-arteries',
    lines.map(({ curve, radius }) => ({
      geometry: pipe(curve, radius, segments, sides),
      surface: 'vessel',
      color: COLORS.coronary,
      crease: 80,
    })),
  )

  for (const [name, valve] of Object.entries(VALVES)) {
    const { geometry, open } = valveShape(valve, by(4, 10, 20), by(3, 8, 14))
    const { into, out } = frame(valve)
    const opened = (point: Vector3) => {
      const exact = open(point)
      if (exact) return point.copy(exact)
      // The ring stays, and so does the direction of a point just beside the flap.
      return out(into(point))
    }
    bodies.push({
      part: `${name}-valve`,
      name: `${name}-valve`,
      pieces: [
        { geometry, surface: 'membrane', color: COLORS.valve, crease: 70 },
        {
          geometry: ringShape(valve, by(12, 28, 56)),
          surface: 'membrane',
          color: COLORS.valve,
          crease: 80,
        },
      ],
      morphs: [opened],
    })
  }

  return {
    bodies,
    frames: 80,
    pose(phase) {
      const { atria, ventricles, inlets, outlets } = beat(phase)
      const pose: Record<string, { morphs: number[] }> = {}
      for (const { name } of bodies) pose[name] = { morphs: [ventricles, atria] }
      for (const name of ['tricuspid-valve', 'mitral-valve']) pose[name] = { morphs: [inlets] }
      for (const name of ['pulmonary-valve', 'aortic-valve']) pose[name] = { morphs: [outlets] }
      return pose
    },
  }
}
