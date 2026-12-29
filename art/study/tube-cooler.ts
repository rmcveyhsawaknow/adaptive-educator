// A shell and tube cooler. Hot water runs through a bundle of tubes, and cold water zigzags around them. The cut takes
// away the front half of the shell and of the heads. One tube at the front is always open, so that the hot water in it
// can be seen. The sizes and the motion are in tube-cooler-motion.ts.
import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { workshop } from './parts.ts'
import {
  COLD,
  coldAt,
  COLUMNS,
  DROP,
  EDGE,
  FRAMES,
  HOT,
  hotAt,
  isDirty,
  JUMPS,
  NOZZLE,
  PLATES,
  ROWS,
  shareOf,
  SHELL,
  TUBE,
  ZONES,
} from './tube-cooler-motion.ts'

const { PI, asin, acos, sin } = Math
/** One millimeter, in meters of the model */
const S = 0.0009
const COLORS = {
  shell: 0x5f7f92,
  head: 0x8a6a5c,
  sheet: 0xb9c1c8,
  bolt: 0x3f474f,
  plate: 0xd9c48a,
  hot: 0xd9402c,
  mild: 0xeeaa55,
  bore: 0x4a2a22,
  foot: 0x3f4a54,
  dirt: 0x6b4423,
  coldDrops: [0x1f5fd6, 0x2f9fe0, 0x3cc7b4],
  hotDrops: [0xe0301e, 0xf0702a, 0xf5b040],
}
type Line = [x: number, r: number][]

export function build(tier: Tier): StudySource {
  const { by, bodies, body: plain } = workshop(tier)
  const round = by(20, 48, 80)
  const body = (part: string, name = part, unshaded = false) => {
    const add = plain(part, name, unshaded)
    return (
      geometry: BufferGeometry,
      surface: Piece['surface'],
      color: number,
      more: Partial<Piece> = {},
    ) => add(geometry.scale(S, S, S), surface, color, more)
  }
  /** Turned around the long axis. The outline is a closed list of places along it and radii. */
  const turned = (line: Line, sides = round, start = 0, length = 2 * PI) =>
    new LatheGeometry(
      line.map(([x, r]) => new Vector2(r, x)),
      sides,
      start,
      length,
    ).rotateZ(-PI / 2)
  /** A closed piece of a ring around the long axis. The gap is around the angle `at`, 0 is up. */
  const ring = (x1: number, x2: number, inner: number, outer: number, at = 0, gap = 0) => {
    const shape = new Shape()
    if (gap) {
      const middle = PI / 2 + at
      shape.absarc(0, 0, outer, middle + gap, middle - gap + 2 * PI, false)
      shape.absarc(0, 0, inner, middle - gap + 2 * PI, middle + gap, true)
    } else {
      shape.absarc(0, 0, outer, 0, 2 * PI, false)
      const hole = new Path()
      hole.absarc(0, 0, inner, 0, 2 * PI, true)
      shape.holes.push(hole)
    }
    return new ExtrudeGeometry(shape, { depth: x2 - x1, bevelEnabled: false, curveSegments: round / 2 })
      .rotateY(PI / 2)
      .translate(x1, 0, 0)
  }
  const { inside, wall, half, sheet } = SHELL
  const outside = inside + wall
  const FLANGE = 118

  // --- The shell, with an opening for each of the two short pipes ---
  const shell = body('shell')
  const hole = NOZZLE.inside - 2
  const gap = asin(hole / outside)
  const a = NOZZLE.x - hole
  const b = NOZZLE.x + hole
  for (const [x1, x2, at] of [
    [-half, -b, undefined],
    [-b, -a, 0],
    [-a, a, undefined],
    [a, b, PI],
    [b, half, undefined],
  ] as const)
    shell(ring(x1, x2, inside, outside, at, at === undefined ? 0 : gap), 'paint', COLORS.shell)
  shell(ring(-half, -half + 16, outside - 1, FLANGE), 'paint', COLORS.shell)
  shell(ring(half - 16, half, outside - 1, FLANGE), 'paint', COLORS.shell)

  const pipes = body('cold-pipes')
  for (const up of [1, -1])
    pipes(
      new LatheGeometry(
        (
          [
            [NOZZLE.inside, 87],
            [28, 87],
            [28, 122],
            [42, 122],
            [42, 131],
            [NOZZLE.inside, 131],
            [NOZZLE.inside, 87],
          ] as const
        ).map(([r, y]) => new Vector2(r, y)),
        by(16, 32, 48),
      )
        .rotateX(up > 0 ? 0 : PI)
        .translate(-up * NOZZLE.x, 0, 0),
      'paint',
      COLORS.shell,
    )

  // --- The heads ---
  const heads = body('heads')
  const end = half + sheet
  for (const side of [-1, 1]) {
    const line: Line = [
      [end, inside],
      [end, FLANGE],
      [end + 16, FLANGE],
      [end + 16, outside],
      [end + 50, outside],
      [end + 84, 28],
      [end + 118, 28],
      [end + 118, 42],
      [end + 127, 42],
      [end + 127, 20],
      [end + 82, 20],
      [end + 48, inside],
      [end, inside],
    ]
    const head = turned(line)
    heads(side > 0 ? head : head.rotateY(PI), 'paint', COLORS.head)
  }
  const bolts = body('bolts')
  for (const side of [-1, 1])
    for (let i = 0; i < 12; i++)
      bolts(
        new CylinderGeometry(4.5, 4.5, 62, 6)
          .rotateZ(PI / 2)
          .translate(side * (half + 7), 107, 0)
          .rotateX(((i + 0.5) * PI) / 6),
        'dark-steel',
        COLORS.bolt,
      )

  // --- What is inside ---
  const sheets = body('tube-sheets')
  for (const side of [-1, 1])
    sheets(
      new CylinderGeometry(FLANGE - 0.5, FLANGE - 0.5, sheet - 0.4, round)
        .rotateZ(PI / 2)
        .translate(side * (half + sheet / 2), 0, 0),
      'machined',
      COLORS.sheet,
    )
  const tubes = body('tubes')
  const [hot, mild] = [new Color(COLORS.hot), new Color(COLORS.mild)]
  const long = end + 1.5
  const cooling = (point: Vector3, target: Color) =>
    target.copy(hot).lerp(mild, Math.min(1, Math.max(0, (point.x / S + long) / (2 * long))))
  const sides = by(8, 16, 26)
  /** The front half of this tube is left out. */
  const isOpen = (y: number, z: number) => y === 0 && z === COLUMNS.at(-1)
  for (const y of ROWS)
    for (const z of COLUMNS) {
      if (isOpen(y, z)) {
        const line: Line = [[-long, TUBE.inside]]
        for (let i = 0; i <= 6; i++) line.push([-long + (i * long) / 3, TUBE.outside])
        for (let i = 6; i >= 0; i--) line.push([-long + (i * long) / 3, TUBE.inside])
        tubes(turned(line, sides, PI / 2, PI).translate(0, y, z), 'machined', COLORS.hot, { tint: cooling })
        continue
      }
      tubes(
        new CylinderGeometry(TUBE.outside, TUBE.outside, 2 * long, sides, 6)
          .rotateZ(-PI / 2)
          .translate(0, y, z),
        'machined',
        COLORS.hot,
        { tint: cooling },
      )
      for (const side of [-1, 1])
        tubes(
          new CylinderGeometry(TUBE.inside, TUBE.inside, 0.6, sides)
            .rotateZ(PI / 2)
            .translate(side * (long + 0.3), y, z),
          'machined',
          COLORS.bore,
        )
    }
  const dirt = body('dirt')
  dirt(
    turned(
      [
        [-half + 2, 4.9],
        [-half + 2, TUBE.inside - 0.1],
        [half - 2, TUBE.inside - 0.1],
        [half - 2, 4.9],
        [-half + 2, 4.9],
      ],
      sides,
      PI / 2,
      PI,
    ).translate(0, 0, COLUMNS.at(-1)!),
    'paint',
    COLORS.dirt,
  )
  const plates = body('plates')
  for (const { x, gap: side } of PLATES) {
    // A disk without a piece above (gap 1) or below (gap -1)
    const radius = inside - 0.6
    const angle = PI / 2 - acos(EDGE / radius)
    const shape = new Shape()
    if (side > 0) shape.absarc(0, 0, radius, PI - angle, 2 * PI + angle, false)
    else shape.absarc(0, 0, radius, -angle, PI + angle, false)
    plates(
      new ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false, curveSegments: round })
        .rotateY(PI / 2)
        .translate(x - 2, 0, 0),
      'brass',
      COLORS.plate,
    )
  }

  const feet = body('feet')
  for (const x of [-82, 82]) {
    const [deep, low] = [70, -204]
    const shape = new Shape()
    // It holds the shell from below, so its upper edge is round.
    const angle = asin(deep / outside)
    shape.moveTo(-deep, low)
    shape.lineTo(deep, low)
    shape.absarc(0, 0, outside + 0.2, -PI / 2 + angle, -PI / 2 - angle, true)
    feet(
      new ExtrudeGeometry(shape, { depth: 24, bevelEnabled: false, curveSegments: round / 3 })
        .rotateY(PI / 2)
        .translate(x - 12, 0, 0),
      'paint',
      COLORS.foot,
    )
  }

  // --- Water ---
  const arrow = (at: [number, number], turn: number, color: number, add: ReturnType<typeof body>) => {
    for (const piece of [
      new CylinderGeometry(5, 5, 34, by(8, 14, 20)).translate(0, 17, 0),
      new ConeGeometry(12, 20, by(10, 18, 28)).translate(0, 44, 0),
    ])
      add(piece.rotateZ(turn).translate(at[0], at[1], 0), 'paint', color)
  }
  const tip = end + 127
  const hotArrows = body('hot-arrows', 'hot-arrows', true)
  arrow([-tip - 62, 0], -PI / 2, COLORS.hotDrops[0]!, hotArrows)
  arrow([tip + 8, 0], -PI / 2, COLORS.hotDrops[2]!, hotArrows)
  const coldArrows = body('cold-arrows', 'cold-arrows', true)
  arrow([NOZZLE.x, -200], 0, COLORS.coldDrops[0]!, coldArrows)
  arrow([-NOZZLE.x, 140], 0, COLORS.coldDrops[2]!, coldArrows)
  const kinds = [
    { kind: 'cold', count: COLD / ZONES, colors: COLORS.coldDrops },
    { kind: 'hot', count: HOT / ZONES, colors: COLORS.hotDrops },
  ] as const
  const ball = () => new SphereGeometry(DROP, by(8, 14, 20), by(6, 10, 14))
  for (const { kind, count, colors } of kinds)
    for (let zone = 0; zone < ZONES; zone++)
      for (let i = 0; i < count; i++)
        body(`${kind}-drops`, `${kind}-${zone}-${i}`, true)(ball(), 'paint', colors[zone]!, {
          smooth: true,
        })

  const pose = (phase: number): Record<string, Pose> => {
    const poses: Record<string, Pose> = {
      dirt: { scale: isDirty(phase) ? new Vector3(1, 1, 1) : new Vector3(1e-5, 1e-5, 1e-5) },
    }
    for (const { kind, count } of kinds)
      for (let zone = 0; zone < ZONES; zone++)
        for (let i = 0; i < count; i++) {
          const share = shareOf(kind, zone, i, phase)
          const at: [number, number, number] =
            kind === 'cold' ? coldAt(share).at : [hotAt(share), 0, COLUMNS.at(-1)! + 0.2]
          // It grows at the start of its way and shrinks at the end.
          const size = Math.max(1e-5, sin(PI * Math.min(0.5, Math.min(share, 1 - share) * 14)))
          poses[`${kind}-${zone}-${i}`] = {
            position: new Vector3(...at).multiplyScalar(S),
            scale: new Vector3(size, size, size),
          }
        }
    return poses
  }
  return { bodies: bodies as Body[], pose, frames: FRAMES, jumps: JUMPS }
}
