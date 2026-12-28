// A metronome as a small model. The cut takes away the front of the case, so that the spring, the wheels and the
// lower weight show. How it moves is in metronome-motion.ts.
import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  ABOVE,
  armAt,
  dotAt,
  dotPlace,
  escapeAt,
  FAST,
  SLOW,
  springAt,
  stopOutline,
  TEETH,
  weightAt,
  wheelOutline,
} from './metronome-motion.ts'
import { turned, workshop, type Point } from './parts.ts'

const { PI, atan2, cos, sin } = Math

const COLORS = {
  wood: 0x8a4a26,
  shelf: 0x6d3a1e,
  scale: 0xf3ead2,
  ink: 0x2b2a27,
  steel: 0xb4bac0,
  weight: 0xc8372d,
  low: 0x8b9299,
  brass: 0xd9ae4a,
  escape: 0xe0902c,
  stop: 0x2f6fb0,
  spring: 0x5b6d7d,
  board: 0xe4d7bd,
  empty: 0xb9ab90,
  slow: 0x2f6fb0,
  fast: 0xd8632b,
}

/** The axle of the arm, the wheel below it, and the wheel at the spring. */
const P = { x: 0, y: 0.08 }
const E = { x: 0, y: P.y - ABOVE }
const MODULE = 0.0009
const WAY = (205 * PI) / 180
const APART = (MODULE * (TEETH.pinion + TEETH.spring)) / 2
const S = { x: E.x + APART * cos(WAY), y: E.y + APART * sin(WAY) }
/** The case gets narrower toward the top. Its upper part lies behind the arm. */
const [FLOOR, SHELF, TOP] = [0.01, 0.094, 0.215]
const wide = (y: number) => 0.058 - 0.17 * (y - FLOOR)
const deep = (y: number) => 0.9 * wide(y)
const Z = { escape: -0.004, spring: -0.0115, arm: 0.0085, scale: 0.002 }

/** A closed solid with four corners below and four above. Each four go around in the same direction. */
function wedge(below: readonly Point[], above: readonly Point[]): BufferGeometry {
  const corners = [...below, ...above].map((p) => new Vector3(...p))
  const middle = corners.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(8)
  const places: number[] = []
  for (const [a, b, c, d] of [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
  ] as const) {
    const [p, q, r, s] = [corners[a]!, corners[b]!, corners[c]!, corners[d]!]
    const out = q.clone().sub(p).cross(r.clone().sub(p)).dot(p.clone().sub(middle)) > 0
    for (const v of out ? [p, q, r, p, r, s] : [p, r, q, p, s, r]) places.push(v.x, v.y, v.z)
  }
  const made = new BufferGeometry()
  made.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
  made.computeVertexNormals()
  return made
}
/** A wall between two heights. Its sides are given for each height: from and to in x, and from and to in z. */
const wall = (y0: number, y1: number, sides: (y: number) => readonly [number, number, number, number]) => {
  const four = (y: number): Point[] => {
    const [x0, x1, z0, z1] = sides(y)
    return [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1],
    ]
  }
  return wedge(four(y0), four(y1))
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, block } = workshop(tier)
  const shapeOf = (points: readonly (readonly [number, number])[]) =>
    new Shape(points.map(([x, y]) => new Vector2(x, y)))
  const disc = (r: number, thick: number, z: number, sides = by(16, 34, 52)) =>
    new CylinderGeometry(r, r, thick, sides).rotateX(PI / 2).translate(0, 0, z)
  const gear = (teeth: number, thick: number, first: number) => {
    const [root, tip] = [(MODULE * (teeth - 2.2)) / 2, (MODULE * (teeth + 1.8)) / 2]
    const points = Array.from({ length: teeth }, (_, i) =>
      (
        [
          [-0.27, root],
          [-0.13, tip],
          [0.13, tip],
          [0.27, root],
        ] as const
      ).map(([share, r]) => {
        const turn = first + ((i + share) / teeth) * 2 * PI
        return [r * cos(turn), r * sin(turn)] as const
      }),
    ).flat()
    return extruded(shapeOf(points), thick, 0, 1)
  }

  // --- Case ---
  const shell = body('case')
  const thick = 0.0035
  const front = (y: number) => (y > SHELF ? Z.scale - 0.0012 : deep(y))
  for (const [from, to] of [
    [FLOOR, SHELF],
    [SHELF + 1e-5, TOP],
  ] as const) {
    for (const side of [1, -1])
      shell(
        wall(from, to, (y) => [
          side * (wide(y) - thick),
          side * wide(y),
          -deep(y),
          front(to === TOP ? TOP : y),
        ]),
        'wood',
        COLORS.wood,
      )
    shell(
      wall(from, to, (y) => [-wide(y) + thick, wide(y) - thick, -deep(y), -deep(y) + thick]),
      'wood',
      COLORS.wood,
    )
  }
  shell(
    wall(FLOOR, SHELF, (y) => [-wide(y) + thick, wide(y) - thick, deep(y) - thick, deep(y)]),
    'wood',
    COLORS.wood,
  )
  // The shelf has a gap for the arm
  for (const side of [1, -1])
    shell(
      wall(SHELF, SHELF + 0.004, () => [side * 0.0085, side * wide(SHELF), Z.scale + 0.0002, deep(SHELF)]),
      'wood',
      COLORS.shelf,
    )
  shell(
    wall(TOP, TOP + 0.006, (y) => {
      const w = wide(TOP) + 0.003 - (y - TOP) * 0.6
      return [-w, w, -deep(TOP) - 0.003, Z.scale + 0.0012]
    }),
    'wood',
    COLORS.shelf,
  )
  const base = body('base')
  base(block(0.132, FLOOR - 0.001, 0.118, 0.002).translate(0, (FLOOR - 0.001) / 2, 0), 'wood', COLORS.shelf)

  // --- Plate with marks behind the arm ---
  const plate = body('scale')
  plate(
    wall(SHELF + 0.004, TOP, (y) => [
      -wide(y) + thick,
      wide(y) - thick,
      Z.scale - 0.0024,
      Z.scale - 0.0012,
    ]),
    'ceramic',
    COLORS.scale,
  )
  for (let i = 0; i < 15; i++) {
    const y = SHELF + 0.016 + i * 0.0068
    for (const side of [1, -1])
      plate(
        block(i % 2 ? 0.006 : 0.01, 0.0011, 0.0005, 0.0001).translate(side * 0.009, y, Z.scale - 0.0011),
        'paint',
        COLORS.ink,
      )
  }

  // --- Arm with its two weights. It turns around z, with its axle at 0 ---
  const arm = body('arm')
  arm(bar([0, -0.036, Z.arm], [0, 0.129, Z.arm], 0.0012), 'machined', COLORS.steel)
  arm(bar([0, 0, -0.02], [0, 0, Z.arm + 0.002], 0.0018), 'machined', COLORS.steel)
  body('low-weight')(disc(0.0095, 0.006, Z.arm).translate(0, -0.0445, 0), 'machined', COLORS.low)
  body('weight')(
    extruded(
      shapeOf([
        [-0.0085, 0.0075],
        [-0.0055, -0.0075],
        [0.0055, -0.0075],
        [0.0085, 0.0075],
      ]),
      0.0075,
      0.0006,
    ).translate(0, 0, Z.arm),
    'paint',
    COLORS.weight,
  )
  const stop = body('stop')
  for (const side of [1, -1] as const)
    stop(extruded(shapeOf(stopOutline(side)), 0.0034, 0, 1).translate(0, 0, Z.escape), 'paint', COLORS.stop)

  // --- Wheels and spring ---
  const escape = body('escape-wheel')
  const rim = shapeOf(wheelOutline())
  // Seven holes, so that the wheel looks the same after each second tooth
  for (let i = 0; i < 7; i++) {
    const turn = ((i + 0.5) / 7) * 2 * PI
    rim.holes.push(new Path().absarc(0.0078 * cos(turn), 0.0078 * sin(turn), 0.0023, 0, 2 * PI, true))
  }
  escape(extruded(rim, 0.003, 0, by(5, 12, 18)).translate(0, 0, Z.escape), 'paint', COLORS.escape)
  const toEscape = atan2(E.y - S.y, E.x - S.x)
  escape(
    gear(TEETH.pinion, 0.006, toEscape + PI + PI / TEETH.pinion).translate(0, 0, Z.spring),
    'machined',
    COLORS.steel,
  )
  escape(bar([0, 0, -0.02], [0, 0, 0.001], 0.0014), 'machined', COLORS.steel)
  const drum = body('spring', 'drum')
  drum(gear(TEETH.spring, 0.003, toEscape).translate(0, 0, Z.spring), 'brass', COLORS.brass)
  drum(disc(0.0185, 0.013, Z.spring - 0.0085), 'brass', COLORS.brass)
  // The wound steel band, drawn on the front of its drum
  const turns = 5
  const pieces = by(40, 90, 150)
  const band = Array.from({ length: pieces + 1 }, (_, i): Point => {
    const share = i / pieces
    const [r, turn] = [0.0016 + 0.0151 * share, share * turns * 2 * PI]
    return [r * cos(turn), r * sin(turn), Z.spring + 0.0019]
  })
  const coil = body('spring', 'coil')
  band
    .slice(1)
    .forEach((to, i) => coil(bar(band[i]!, to, 0.0006, 0.0006, by(3, 5, 7)), 'machined', COLORS.spring))

  // --- Key ---
  const key = body('key')
  const out = deep(S.y)
  key(bar([S.x, S.y, Z.spring], [S.x, S.y, out + 0.008], 0.0017), 'machined', COLORS.steel)
  for (const side of [1, -1])
    key(
      block(0.0085, 0.009, 0.0022, 0.003).translate(S.x + side * 0.0052, S.y, out + 0.0085),
      'machined',
      COLORS.steel,
    )

  // --- Dots that show the clicks, on a board in front ---
  const [NEAR, FAR] = [0.098, 0.082]
  base(block(0.132, 0.004, 0.042, 0.001).translate(0, 0.002, 0.0885), 'wood', COLORS.board)
  const dots = SLOW + FAST
  for (let i = 0; i < dots; i++) {
    const part = i < SLOW ? 'slow-dots' : 'fast-dots'
    const [x, z] = [dotPlace(i), i < SLOW ? FAR : NEAR]
    body(part, `place-${i}`)(
      lathe(
        [
          [0, 0.0038],
          [0.0034, 0.0038],
          [0.0034, 0.0044],
          [0, 0.0044],
        ],
        by(10, 18, 28),
      ).translate(x, 0, z),
      'paint',
      COLORS.empty,
    )
    body(part, `dot-${i}`)(
      new SphereGeometry(0.0046, by(10, 18, 28), by(6, 12, 18)),
      'paint',
      i < SLOW ? COLORS.slow : COLORS.fast,
    )
  }

  const pose = (phase: number): Record<string, Pose> => {
    const at = (x: number, y: number, turn: number): Pose => ({
      position: new Vector3(x, y, 0),
      rotation: turned('z', turn),
    })
    const lean = armAt(phase)
    const far = weightAt(phase)
    const made: Record<string, Pose> = {
      arm: at(P.x, P.y, lean),
      stop: at(P.x, P.y, lean),
      'low-weight': at(P.x, P.y, lean),
      weight: at(P.x - far * sin(lean), P.y + far * cos(lean), lean),
      'escape-wheel': at(E.x, E.y, escapeAt(phase)),
      drum: at(S.x, S.y, springAt(phase)),
      coil: at(S.x, S.y, springAt(phase)),
    }
    for (let i = 0; i < dots; i++) {
      const size = 1e-4 + dotAt(i, phase)
      made[`dot-${i}`] = {
        position: new Vector3(dotPlace(i), 0.0046, i < SLOW ? FAR : NEAR),
        scale: new Vector3(size, size, size),
      }
    }
    return made
  }
  return { bodies, pose, frames: 320 }
}
