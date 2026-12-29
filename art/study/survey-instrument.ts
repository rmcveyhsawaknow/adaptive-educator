// A total station on a short tripod, its telescope along x, and a prism on a pole. The middle of the telescope is the
// origin. The cut takes away the front half of the housing. How it moves is in survey-instrument-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  RingGeometry,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, workshop, type Point } from './parts.ts'
import {
  besideAt,
  dotAt,
  DOTS,
  FRAMES,
  isShown,
  leanAt,
  PRISM,
  riseAt,
  SHOWN,
  turnAt,
} from './survey-instrument-motion.ts'

const { PI, sin, cos } = Math
const COLORS = {
  legs: 0xe0b02e,
  steel: 0xa9b1b8,
  dark: 0x2c3238,
  housing: 0xb9c2c6,
  green: 0x2f7d5b,
  glass: 0xcfe6ee,
  circle: 0xe9e3cf,
  mark: 0x27303a,
  tube: 0x77828b,
  unit: 0x3f6fae,
  mirror: 0xd6dde2,
  sensor: 0x4d8fd6,
  prism: 0xe2702a,
  red: 0xc8402f,
  white: 0xf1efe8,
  laser: 0xff4030,
  screen: 0x46535c,
  lit: 0x9fe0c0,
  peg: 0xb98a55,
  soil: 0x8d9a5b,
  liquid: 0x7cc46a,
  bubble: 0xf4ffe8,
}
/** Heights: the tribrach stands on the tripod at HEAD, and the ground is at GROUND. */
const [HEAD, GROUND] = [-0.232, -0.56]
const TUBE = 0.025

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, block, extruded } = workshop(tier)
  const round = by(16, 40, 64)
  const disk = (radius: number, y1: number, y2: number, x = 0, z = 0, sides = round) =>
    new CylinderGeometry(radius, radius, y2 - y1, sides).translate(x, (y1 + y2) / 2, z)
  /** A ring that stands up along the telescope: from x1 to x2, between two radii. */
  const sleeve = (inner: number, outer: number, x1: number, x2: number, sides = round) =>
    lathe(
      [
        [inner, x1],
        [outer, x1],
        [outer, x2],
        [inner, x2],
        [inner, x1],
      ],
      sides,
    ).rotateZ(-PI / 2)
  const around = (n: number, start: number) => Array.from({ length: n }, (_, i) => start + (i * 2 * PI) / n)

  // --- Ground, peg and tripod: they never move ---
  const point = body('ground-point')
  point(
    lathe(
      [
        [0, GROUND - 0.03],
        [0.225, GROUND - 0.03],
        [0.24, GROUND - 0.012],
        [0.215, GROUND],
        [0, GROUND],
      ],
      by(12, 36, 60),
    ),
    'leaf',
    COLORS.soil,
  )
  point(new BoxGeometry(0.036, 0.034, 0.036).translate(0, GROUND + 0.0165, 0), 'wood', COLORS.peg)
  point(disk(0.0045, GROUND + 0.0338, GROUND + 0.037, 0, 0, by(8, 18, 26)), 'machined', COLORS.steel)
  const tripod = body('tripod')
  tripod(
    lathe([
      [0.03, HEAD - 0.018],
      [0.082, HEAD - 0.018],
      [0.086, HEAD - 0.012],
      [0.086, HEAD - 0.001],
      [0.03, HEAD - 0.001],
      [0.03, HEAD - 0.018],
    ]),
    'machined',
    COLORS.steel,
  )
  // Two legs stand behind the cut plane, and one in front to the left, so that the point stays in sight
  for (const a of around(3, PI * 0.72)) {
    const [c, s] = [cos(a), sin(a)]
    const top: Point = [c * 0.068, HEAD - 0.02, s * 0.068]
    const foot: Point = [c * 0.2, GROUND + 0.03, s * 0.2]
    for (const side of [-1, 1]) {
      const [dx, dz] = [-s * 0.015 * side, c * 0.015 * side]
      tripod(
        bar(
          [top[0] + dx, top[1], top[2] + dz],
          [foot[0] + dx * 0.6, foot[1] + 0.03, foot[2] + dz * 0.6],
          0.0065,
        ),
        'paint',
        COLORS.legs,
      )
    }
    tripod(
      bar([foot[0] * 0.95, foot[1] + 0.045, foot[2] * 0.95], foot, 0.014, 0.011),
      'dark-steel',
      COLORS.dark,
    )
    tripod(
      bar(foot, [foot[0] * 1.04, GROUND - 0.004, foot[2] * 1.04], 0.008, 0.001),
      'machined',
      COLORS.steel,
    )
    tripod(
      new BoxGeometry(0.03, 0.022, 0.046).rotateY(-a).translate(top[0], top[1] + 0.002, top[2]),
      'dark-steel',
      COLORS.dark,
    )
  }

  // --- Tribrach with its screws ---
  const tribrach = body('tribrach')
  const plate = (reach: number, corner: number) => {
    const shape = new Shape()
    around(3, PI / 2).forEach((a, i) => {
      const [x, y] = [cos(a) * reach, sin(a) * reach]
      if (i) shape.absarc(x, y, corner, a - PI / 3, a + PI / 3, false)
      else {
        shape.moveTo(x + corner * cos(a - PI / 3), y + corner * sin(a - PI / 3))
        shape.absarc(x, y, corner, a - PI / 3, a + PI / 3, false)
      }
    })
    return shape
  }
  tribrach(
    extruded(plate(0.05, 0.018), 0.008)
      .rotateX(-PI / 2)
      .translate(0, HEAD + 0.0045, 0),
    'paint',
    COLORS.dark,
  )
  tribrach(
    extruded(plate(0.046, 0.018), 0.014)
      .rotateX(-PI / 2)
      .translate(0, HEAD + 0.043, 0),
    'paint',
    COLORS.green,
  )
  for (const a of around(3, -PI / 2))
    tribrach(
      disk(0.0135, HEAD + 0.0095, HEAD + 0.0345, cos(a) * 0.05, sin(a) * 0.05, by(12, 30, 44)),
      'rubber',
      COLORS.dark,
    )

  // --- Round bubble, in front ---
  const BUBBLE: Point = [0, HEAD + 0.0505, 0.052]
  const glass = body('bubble')
  glass(
    disk(0.0125, BUBBLE[1] - 0.003, BUBBLE[1] + 0.006, BUBBLE[0], BUBBLE[2], by(12, 30, 44)),
    'machined',
    COLORS.steel,
  )
  glass(
    disk(0.0102, BUBBLE[1] + 0.0062, BUBBLE[1] + 0.0068, BUBBLE[0], BUBBLE[2], by(12, 30, 44)),
    'plastic',
    COLORS.liquid,
  )
  glass(
    new RingGeometry(0.0052, 0.0062, by(14, 30, 44))
      .rotateX(-PI / 2)
      .translate(BUBBLE[0], BUBBLE[1] + 0.0071, BUBBLE[2]),
    'plastic',
    COLORS.mark,
  )
  body('bubble', 'air')(
    new SphereGeometry(0.0042, by(8, 18, 26), by(5, 10, 16)).scale(1, 0.3, 1),
    'plastic',
    COLORS.bubble,
  )

  // --- Flat circle in the foot. It stays with the tribrach ---
  const FLAT = -0.158
  const flat = body('flat-circle')
  flat(disk(0.05, FLAT - 0.0015, FLAT + 0.0015), 'glass', COLORS.circle)
  const marks = by(24, 72, 120)
  for (const a of around(marks, 0))
    flat(
      new BoxGeometry(0.008, 0.0005, 0.0011).translate(0.044, FLAT + 0.0019, 0).rotateY(a),
      'plastic',
      COLORS.mark,
    )
  flat(disk(0.011, HEAD + 0.0503, FLAT - 0.0018, 0, 0, by(12, 26, 40)), 'machined', COLORS.steel)

  // --- Housing, which turns: a foot around the flat circle, a floor and two arms ---
  const housing = body('housing')
  housing(
    lathe([
      [0.02, -0.176],
      [0.057, -0.176],
      [0.06, -0.172],
      [0.06, -0.14],
      [0.055, -0.14],
      [0.055, -0.171],
      [0.02, -0.171],
      [0.02, -0.176],
    ]),
    'paint',
    COLORS.green,
  )
  // The hollow body: a floor, a ceiling and four walls
  for (const y of [-0.1385, -0.0955])
    housing(block(0.13, 0.004, 0.15, 0.0015).translate(0, y, 0), 'paint', COLORS.housing)
  for (const x of [-0.063, 0.063])
    housing(new BoxGeometry(0.004, 0.0385, 0.142).translate(x, -0.117, 0), 'paint', COLORS.housing)
  for (const z of [-0.073, 0.073])
    housing(new BoxGeometry(0.1215, 0.0385, 0.004).translate(0, -0.117, z), 'paint', COLORS.housing)
  const arm = new Shape()
  arm.moveTo(-0.05, -0.0932)
  arm.lineTo(0.05, -0.0932)
  arm.lineTo(0.036, 0.03)
  arm.absarc(0, 0.03, 0.036, 0, PI, false)
  arm.lineTo(-0.05, -0.0932)
  for (const z of [-0.06, 0.06])
    housing(extruded(arm, 0.028, 0.003).translate(0, 0, z), 'paint', COLORS.housing)
  // The handle over the telescope
  for (const z of [-0.06, 0.06]) housing(bar([0, 0.0665, z], [0, 0.082, z], 0.006), 'plastic', COLORS.dark)
  housing(bar([0, 0.088, -0.068], [0, 0.088, 0.068], 0.0075), 'plastic', COLORS.dark)

  const display = body('display')
  display(block(0.008, 0.052, 0.1, 0.002).translate(-0.0705, -0.108, 0), 'plastic', COLORS.dark)
  display(new BoxGeometry(0.0012, 0.03, 0.06).translate(-0.0752, -0.1, -0.012), 'plastic', COLORS.screen)
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 2; k++)
      display(
        new BoxGeometry(0.0016, 0.006, 0.009).translate(-0.0754, -0.091 - i * 0.0095, 0.027 + k * 0.0125),
        'plastic',
        COLORS.white,
      )
  body('display', 'lit', true)(
    new BoxGeometry(0.0012, 0.026, 0.056).translate(-0.0765, -0.1, -0.012),
    'spark',
    COLORS.lit,
  )

  const sensor = body('tilt-sensor')
  sensor(block(0.03, 0.016, 0.022, 0.002).translate(0.028, -0.1282, -0.026), 'plastic', COLORS.unit)
  sensor(
    new BoxGeometry(0.024, 0.0075, 0.0008).translate(0.028, -0.1275, -0.0145),
    'plastic',
    COLORS.sensor,
  )

  // --- Telescope: it tips between the arms ---
  const tube = body('telescope-tube')
  tube(sleeve(TUBE - 0.0025, TUBE, -0.052, 0.058), 'plastic', COLORS.tube)
  tube(sleeve(TUBE + 0.0003, TUBE + 0.004, 0.05, 0.088), 'plastic', COLORS.tube)
  tube(sleeve(0.0125, TUBE, -0.056, -0.0523), 'plastic', COLORS.tube)
  tube(sleeve(0.0125, 0.0155, -0.082, -0.0563), 'rubber', COLORS.dark)
  for (const side of [-1, 1])
    tube(
      new CylinderGeometry(0.009, 0.009, 0.0195, by(10, 22, 32))
        .rotateX(PI / 2)
        .translate(0, 0, side * 0.0355),
      'machined',
      COLORS.steel,
    )
  const lens = (radius: number, thick: number, x: number, sides = round) => {
    const edge = thick * 0.2
    const line = Array.from({ length: 7 }, (_, i): [number, number] => {
      const r = (radius * i) / 6
      return [r, edge + (thick / 2 - edge) * (1 - (r / radius) ** 2)]
    })
    return lathe([...line.map(([r, y]): [number, number] => [r, -y]), ...line.reverse()], sides)
      .rotateZ(-PI / 2)
      .translate(x, 0, 0)
  }
  const lenses = body('lenses')
  lenses(lens(TUBE - 0.0032, 0.011, 0.047), 'glass', COLORS.glass)
  lenses(lens(0.0118, 0.006, -0.066, by(12, 28, 44)), 'glass', COLORS.glass)
  const unit = body('distance-unit')
  // Behind the cut plane, so that both stay whole
  unit(block(0.022, 0.008, 0.014, 0.001).translate(-0.004, -0.0168, -0.0082), 'plastic', COLORS.unit)
  unit(
    new CylinderGeometry(0.004, 0.004, 0.003, by(8, 18, 26)).translate(-0.004, -0.0112, -0.0082),
    'spark',
    COLORS.laser,
  )
  unit(
    new BoxGeometry(0.026, 0.0012, 0.013).rotateZ(-PI / 4).translate(-0.004, 0.0005, -0.0082),
    'machined',
    COLORS.mirror,
  )

  const upright = body('upright-circle')
  upright(
    new CylinderGeometry(0.04, 0.04, 0.0024, round).rotateX(PI / 2).translate(0, 0, -0.0345),
    'glass',
    COLORS.circle,
  )
  for (const a of around(marks, 0))
    upright(
      new BoxGeometry(0.007, 0.001, 0.0005).translate(0.0355, 0, -0.0329).rotateZ(a),
      'plastic',
      COLORS.mark,
    )

  // --- Red beam down to the nail ---
  const plummet = body('plummet', 'plummet', true)
  plummet(
    new CylinderGeometry(0.0011, 0.0011, HEAD - GROUND - 0.041, 6).translate(
      0,
      (HEAD + GROUND + 0.037) / 2,
      0,
    ),
    'spark',
    COLORS.laser,
  )

  // --- Prism on its pole, on higher ground ---
  const [px, py] = PRISM
  const FOOT = GROUND + 0.037 + py
  const prism = body('prism')
  prism(
    lathe(
      [
        [0, GROUND - 0.03],
        [0.1, GROUND - 0.03],
        [0.095, GROUND - 0.005],
        [0.05, FOOT - 0.006],
        [0, FOOT],
      ],
      by(12, 36, 60),
    ).translate(px, 0, 0),
    'leaf',
    COLORS.soil,
  )
  const long = py - 0.034 - FOOT
  for (let i = 0; i < 6; i++)
    prism(
      disk(
        0.0062,
        FOOT + 0.0003 + (long * i) / 6,
        FOOT + 0.0003 + (long * (i + 1)) / 6 - 0.0002,
        px,
        0,
        by(8, 20, 30),
      ),
      'paint',
      i % 2 ? COLORS.white : COLORS.red,
    )
  // The frame faces the telescope
  const facing = new Matrix4().makeRotationZ((riseAt(0.57) * PI) / 180).setPosition(px, py, 0)
  prism(sleeve(0.0215, 0.032, -0.006, 0.014).applyMatrix4(facing), 'plastic', COLORS.prism)
  prism(sleeve(0, 0.0212, 0.0105, 0.0135).applyMatrix4(facing), 'plastic', COLORS.dark)
  // The edges of the glass corner, seen as six fields
  for (const a of around(3, PI / 2))
    prism(
      new BoxGeometry(0.0012, 0.0024, 0.041).rotateX(a).translate(0.0021, 0, 0).applyMatrix4(facing),
      'machined',
      COLORS.dark,
    )
  prism(sleeve(0, 0.0212, 0.0025, 0.0085).applyMatrix4(facing), 'machined', COLORS.mirror)

  for (let i = 0; i < DOTS; i++)
    body('light', `dot-${i}`, true)(
      new SphereGeometry(0.0048, by(8, 14, 20), by(5, 10, 14)),
      'spark',
      COLORS.laser,
    )

  // --- Motion ---
  const FULL = new Vector3(1, 1, 1)
  const foot = new Vector3(0, HEAD, 0)
  const place = (matrix: Matrix4): Pose => {
    const [position, rotation, scale] = [new Vector3(), new Quaternion(), new Vector3()]
    matrix.decompose(position, rotation, scale)
    return { position, rotation }
  }
  const beam = new Vector3(px, py, 0).normalize()
  const [START, END] = [0.092, Math.hypot(px, py) - 0.008]
  const pose = (phase: number): Record<string, Pose> => {
    const lean = (leanAt(phase) * PI) / 180
    // All above the tripod slides and leans on the plate of the tripod
    const stands = new Matrix4()
      .makeTranslation(besideAt(phase), HEAD, 0)
      .multiply(new Matrix4().makeRotationZ(lean))
      .multiply(new Matrix4().makeTranslation(-foot.x, -HEAD, 0))
    const turns = stands.clone().multiply(new Matrix4().makeRotationY((turnAt(phase) * PI) / 180))
    const tips = turns.clone().multiply(new Matrix4().makeRotationZ((riseAt(phase) * PI) / 180))
    const made: Record<string, Pose> = {}
    for (const id of ['tribrach', 'bubble', 'flat-circle', 'plummet']) made[id] = place(stands)
    for (const id of ['housing', 'display', 'tilt-sensor']) made[id] = place(turns)
    for (const id of ['telescope-tube', 'lenses', 'distance-unit', 'upright-circle']) made[id] = place(tips)
    // The bubble runs to the higher side
    made.air = place(
      stands
        .clone()
        .multiply(
          new Matrix4().makeTranslation(BUBBLE[0] + leanAt(phase) * 0.0019, BUBBLE[1] + 0.0078, BUBBLE[2]),
        ),
    )
    made.lit = { ...place(turns), scale: isShown(phase) ? FULL : HIDDEN.scale! }
    for (let i = 0; i < DOTS; i++) {
      const { along, seen } = dotAt(i, phase)
      const far = START + (END - START) * (along < 1 ? along : 2 - along)
      // The way back is drawn a little lower, so that both can be seen
      made[`dot-${i}`] = {
        position: beam
          .clone()
          .multiplyScalar(far)
          .add(new Vector3(0, along < 1 ? 0.006 : -0.006, 0)),
        scale: seen ? FULL : HIDDEN.scale!,
      }
    }
    return made
  }
  return { bodies, pose, frames: FRAMES, jumps: SHOWN.map((t) => Math.round(t * FRAMES) / FRAMES) }
}
