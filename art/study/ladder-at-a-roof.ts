// An extension ladder that leans on the edge of a flat roof. The cut takes away its near rails and the near half of the
// rungs, so the hollow rungs and one of the two locks can be seen. How it moves is in ladder-at-a-roof-motion.ts.
import { CatmullRomCurve3, ExtrudeGeometry, Path, Shape, Vector3 } from 'three'
import {
  awayAt,
  climberAt,
  EDGE,
  FOOT,
  groundStripAt,
  heightStripAt,
  leanAt,
  LIMBS,
  outAt,
  ropeAt,
  RUNG,
  rungAt,
  TOTAL,
} from './ladder-at-a-roof-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop } from './parts.ts'
import { crisp } from './shapes.ts'

const { PI, cos, sin } = Math

const COLORS = {
  rail: 0xe7b23a,
  upper: 0xf3cf6d,
  rung: 0xb9c0c6,
  lock: 0x4b5560,
  rubber: 0x2c3138,
  ground: 0x9aa3a0,
  wall: 0xc98f6b,
  roof: 0x7d8791,
  edge: 0xdde3e8,
  rope: 0x2f6fb5,
  field: 0xe8762d,
  strip: 0x2f7fe0,
  glove: 0xe8762d,
  boot: 0x7a4a2c,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, block, bar, tube } = workshop(tier)
  const curve = by(5, 10, 16)
  /** A block between two corners. */
  const box = (x: readonly [number, number], y: readonly [number, number], z: readonly [number, number], round = 0.0004) =>
    block(x[1] - x[0], y[1] - y[0], z[1] - z[0], round).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2) // prettier-ignore
  /** A hollow rung along z. */
  const rung = (y: number, half: number, radius: number) => {
    const shape = new Shape().absarc(0, 0, radius, 0, 2 * PI, false)
    shape.holes.push(new Path().absarc(0, 0, radius * 0.62, 0, 2 * PI, true))
    return new ExtrudeGeometry(shape, {
      depth: 2 * half,
      bevelEnabled: false,
      curveSegments: curve,
    }).translate(0, y, -half)
  }

  // --- The ladder, drawn upright with its feet at 0. It turns around its feet ---
  const BASE = 12 * FOOT
  const TOP = TOTAL * FOOT
  const FROM = TOP - 11.5 * FOOT
  const WIDE = 0.0235
  const NARROW = 0.0185
  /** The upper section lies in front, on the side of the climber. */
  const AHEAD = -0.0062
  /** From the middle of the lower rails to the back of the upper ones. */
  const REST = -AHEAD - 0.003
  const base = body('base-section')
  for (const side of [-1, 1])
    base(box([-0.0045, 0.0045], [0.006, BASE], side < 0 ? [-WIDE - 0.002, -WIDE + 0.002] : [WIDE - 0.002, WIDE + 0.002]), 'plastic', COLORS.rail) // prettier-ignore
  for (let y = RUNG * FOOT; y < BASE - 0.004; y += RUNG * FOOT)
    base(crisp(rung(y, WIDE - 0.0023, 0.0029)), 'machined', COLORS.rung, { smooth: true })
  const fly = body('fly-section')
  for (const side of [-1, 1])
    fly(box([AHEAD - 0.0042, AHEAD + 0.003], [FROM, TOP], side < 0 ? [-NARROW - 0.0018, -NARROW + 0.0018] : [NARROW - 0.0018, NARROW + 0.0018]), 'plastic', COLORS.upper) // prettier-ignore
  // The rungs of both sections lie side by side, where the locks hold them
  const first = Math.ceil(FROM / (RUNG * FOOT) + 0.2)
  for (let n = first; n * RUNG * FOOT < TOP - 0.004; n++)
    fly(crisp(rung(n * RUNG * FOOT, NARROW - 0.0021, 0.0029).translate(AHEAD, 0, 0)), 'machined', COLORS.rung, { smooth: true }) // prettier-ignore
  const HOOK = first * RUNG * FOOT
  const locks = body('rung-locks')
  for (const side of [-1, 1]) {
    // A hook: a stem on the upper section, and a mouth over the rung of the lower one
    const shape = new Shape()
    shape
      .moveTo(AHEAD - 0.0025, HOOK - 0.011)
      .lineTo(AHEAD + 0.0022, HOOK - 0.011)
      .lineTo(AHEAD + 0.0022, HOOK + 0.0033)
    shape
      .lineTo(-0.0033, HOOK + 0.0033)
      .lineTo(0.0033, HOOK + 0.0033)
      .lineTo(0.0033, HOOK - 0.0035)
    shape
      .lineTo(0.0062, HOOK - 0.0035)
      .lineTo(0.0062, HOOK + 0.0075)
      .lineTo(AHEAD - 0.0025, HOOK + 0.0075)
      .closePath()
    locks(new ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: false }).translate(0, 0, side * 0.0135 - 0.0015), 'dark-steel', COLORS.lock) // prettier-ignore
  }
  body('warning-label')(
    box([-0.0038, 0.0038], [0.15, 0.178], [WIDE + 0.0022, WIDE + 0.0028], 0.0002),
    'paint',
    0xf5f5f0,
  )
  body('warning-label', 'label-band')(box([-0.0038, 0.0038], [0.171, 0.178], [WIDE + 0.0029, WIDE + 0.0034], 0.0002), 'paint', 0xc4372d) // prettier-ignore

  // --- The shoes stay flat on the ground ---
  const feet = body('feet')
  for (const side of [-1, 1]) {
    const z = side * (WIDE + 0.0048)
    feet(box([-0.011, 0.011], [0, 0.0028], [z - 0.0045, z + 0.0045]), 'rubber', COLORS.rubber)
    feet(box([-0.005, 0.005], [0.003, 0.0125], [z - 0.0012, z + 0.0012]), 'machined', COLORS.rung)
    feet(
      bar([0, 0.0085, z + 0.0028], [0, 0.0085, side * (WIDE + 0.0022)], 0.0018),
      'dark-steel',
      COLORS.lock,
    )
  }

  // --- What stays ---
  const HEIGHT = EDGE * FOOT
  const DEEP = 0.06
  body('ground')(
    box([-0.18, 0.15], [-0.012, -0.0004], [-DEEP - 0.01, DEEP + 0.01], 0.001),
    'ceramic',
    COLORS.ground,
  )
  const building = body('building')
  building(box([0.0008, 0.0108], [0, HEIGHT - 0.013], [-DEEP, DEEP]), 'plastic', COLORS.wall)
  building(box([0.0008, 0.15], [HEIGHT - 0.0127, HEIGHT - 0.003], [-DEEP, DEEP]), 'plastic', COLORS.roof)
  // Joints between the rows of blocks
  for (let y = 2 * FOOT; y < HEIGHT - 0.02; y += 2 * FOOT)
    building(box([0.0002, 0.0007], [y, y + 0.0014], [-DEEP, DEEP], 0.0001), 'plastic', 0xa87353)
  body('roof-edge')(box([0, 0.022], [HEIGHT - 0.0028, HEIGHT], [-DEEP, DEEP], 0.0008), 'machined', COLORS.edge) // prettier-ignore

  // --- Ropes from each rail to a ring on the roof ---
  const ropes = body('tie-ropes')
  for (const side of [-1, 1]) {
    const z = side * 0.0222
    const line = (points: [number, number, number][], closed = false) =>
      tube(
        new CatmullRomCurve3(
          points.map((p) => new Vector3(...p)),
          closed,
        ),
        0.0013,
      )
    const y = HEIGHT + 0.0105
    // The rail of the upper section is here between x = -0.0047 and 0.0027, and 0.0167 to 0.0203 from the middle
    ropes(line([[-0.0063, y, z], [-0.0063, y, side * 0.0149], [0.0045, y, side * 0.0149], [0.0045, y, z]], true), 'rubber', COLORS.rope) // prettier-ignore
    ropes(line([[0.0045, y, z], [0.028, HEIGHT + 0.007, side * 0.036], [0.05, HEIGHT + 0.0015, side * 0.046]]), 'rubber', COLORS.rope) // prettier-ignore
    ropes(
      bar([0.05, HEIGHT - 0.0026, side * 0.046], [0.05, HEIGHT + 0.004, side * 0.046], 0.0028),
      'dark-steel',
      COLORS.lock,
    )
  }

  // --- Marks ---
  for (let i = 0; i < 4; i++)
    body('ground-strip', `field-${i}`)(
      box([-0.0135, 0.0135], [0, 0.0012], [-0.006, 0.006], 0.0003),
      'paint',
      i % 2 ? 0xf6b98f : COLORS.field,
    )
  const height = body('height-strip')
  height(box([-0.0015, 0.0015], [0, 3 * FOOT], [-0.0035, 0.0035]), 'paint', COLORS.strip)
  for (let i = 1; i <= 3; i++)
    height(
      box([-0.0024, 0.0024], [i * FOOT - 0.0016, i * FOOT], [-0.008, 0.008], 0.0003),
      'paint',
      COLORS.strip,
    )

  // --- Hands and feet of the climber, drawn around the rung that they hold ---
  for (const limb of LIMBS) {
    const [side, kind] = limb.split('-') as ['left' | 'right', string]
    const z = side === 'left' ? -0.0075 : 0.0075
    if (kind === 'hand') {
      const add = body('gloves', limb)
      add(crisp(bar([0, 0, z - 0.0042], [0, 0, z + 0.0042], 0.0052)), 'rubber', COLORS.glove, {
        smooth: true,
      })
      add(
        box([-0.014, -0.004], [-0.0052, 0.0022], [z - 0.0036, z + 0.0036], 0.0016),
        'rubber',
        COLORS.glove,
      )
      add(box([-0.0195, -0.0143], [-0.006, 0.003], [z - 0.0042, z + 0.0042], 0.0016), 'rubber', 0x3a4048)
    } else {
      const add = body('boots', limb)
      add(
        box([-0.017, 0.0062], [0.0033, 0.0058], [z - 0.0042, z + 0.0042], 0.0009),
        'rubber',
        COLORS.rubber,
      )
      add(box([-0.0165, 0.0055], [0.006, 0.0115], [z - 0.0038, z + 0.0038], 0.0022), 'plastic', COLORS.boot)
      add(box([-0.0165, -0.0058], [0.0117, 0.024], [z - 0.0036, z + 0.0036], 0.002), 'plastic', COLORS.boot)
    }
  }

  const grow = (size: number, position: Vector3): Pose =>
    size < 0.002 ? { position, ...HIDDEN } : { position, scale: new Vector3(size, size, size) }
  const pose = (phase: number): Record<string, Pose> => {
    // The back of the upper rails lies on the roof edge, at x = 0
    const foot = new Vector3(-outAt(phase) * FOOT + REST / cos(leanAt(phase)), 0, 0)
    const lean = leanAt(phase)
    const leaning: Pose = { position: foot, rotation: turned('z', -lean) }
    const poses: Record<string, Pose> = {
      'base-section': leaning,
      'fly-section': { ...leaning },
      'rung-locks': { ...leaning },
      'warning-label': { ...leaning },
      'label-band': { ...leaning },
      feet: { position: foot.clone() },
      'tie-ropes': grow(ropeAt(phase), new Vector3(0.02, HEIGHT, 0).multiplyScalar(1 - ropeAt(phase))),
      'height-strip': grow(heightStripAt(phase), new Vector3(0.0145, HEIGHT + 0.0003, -0.034)),
    }
    for (let i = 0; i < 4; i++)
      poses[`field-${i}`] = grow(groundStripAt(phase), new Vector3(-(i + 0.5) * FOOT, 0, -0.044))
    for (const limb of LIMBS) {
      // Rungs above the start of the upper section are its own, a little nearer to the climber
      const at = rungAt(limb, phase) * RUNG * FOOT
      const near = (at >= HOOK - 0.001 ? AHEAD : 0) - awayAt(limb, phase)
      const place = new Vector3(
        near * cos(lean) + at * sin(lean),
        at * cos(lean) - near * sin(lean),
        0,
      ).add(foot)
      poses[limb] = grow(climberAt(phase), place)
    }
    return poses
  }
  return { bodies, pose, frames: by(120, 200, 240) }
}
