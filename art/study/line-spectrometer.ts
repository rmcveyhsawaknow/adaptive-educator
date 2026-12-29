// A grating spectrometer on a stand, with a hydrogen lamp in front of its slit. The cut takes away the upper half of both
// tubes, at the height of the light. Where the telescope is, and what it sees, is in line-spectrometer-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop, type Point } from './parts.ts'
import {
  angleOf,
  COLLIMATOR,
  CROSS,
  EYEPIECE,
  HIGH,
  LAMP,
  LINES,
  OBJECTIVE,
  seenAt,
  SLIT,
  telescopeAt,
} from './line-spectrometer-motion.ts'

const { cos, PI, sin } = Math
const COLORS = {
  base: 0x3a4147,
  metal: 0xb9c1c6,
  tube: 0x2d4a5e,
  ring: 0xc9a24a,
  scale: 0xe9ebe6,
  tick: 0x23282c,
  glass: 0xd3e8f0,
  frame: 0x4a545b,
  grating: 0xbcd6e6,
  box: 0x5b6a72,
  switch: 0xd9a531,
  lamp: 0xf08bb0,
  mixed: 0xf3a9c4,
  wire: 0x1d2124,
  waves: { 410.2: 0x7a3fd0, 434: 0x3d4fe0, 486.1: 0x12b0b0, 656.3: 0xe0402c },
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, block } = workshop(tier)
  const lying = (geometry: BufferGeometry) => geometry.rotateZ(-PI / 2)
  /** A hollow tube along x */
  const pipe = (from: number, to: number, inner: number, outer: number) =>
    lying(
      lathe([
        [inner, from],
        [outer, from],
        [outer, to],
        [inner, to],
        [inner, from],
      ]),
    ).translate(0, HIGH, 0)
  const lens = (x: number, r: number, thick: number) =>
    lying(
      lathe([
        [0, -thick],
        [r * 0.55, -thick * 0.72],
        [r, -thick * 0.15],
        [r, thick * 0.15],
        [r * 0.55, thick * 0.72],
        [0, thick],
      ]),
    ).translate(x, HIGH, 0)

  // --- Stand: a round foot with a pillar, and a leg to the post of the collimator
  const stand = body('stand')
  stand(
    lathe([
      [0, 0],
      [0.052, 0],
      [0.052, 0.008],
      [0.046, 0.012],
      [0.014, 0.016],
      [0.011, 0.02],
      [0.011, 0.062],
      [0, 0.062],
    ]),
    'paint',
    COLORS.base,
  )
  stand(block(0.075, 0.01, 0.022, 0.002).translate(-0.08, 0.007, 0), 'paint', COLORS.base)
  stand(bar([-0.108, 0.01, 0], [-0.108, HIGH - 0.0118, 0], 0.0055), 'machined', COLORS.metal)

  // --- Scale of angles: a disc with a mark every five degrees on the finer copies, and long marks every ten
  const TOP = 0.0885
  const scale = body('scale')
  scale(
    lathe(
      [
        [0.0075, 0.084],
        [0.055, 0.084],
        [0.055, TOP],
        [0.0075, TOP],
        [0.0075, 0.084],
      ],
      by(28, 64, 96),
    ),
    'plastic',
    COLORS.scale,
  )
  // Its collar sits on the rod of the table.
  scale(
    lathe([
      [0.0056, 0.0785],
      [0.0095, 0.0785],
      [0.0095, 0.0868],
      [0.0056, 0.0868],
      [0.0056, 0.0785],
    ]),
    'machined',
    COLORS.metal,
  )
  const step = by(10, 5, 5)
  for (let angle = 0; angle < 360; angle += step) {
    const isTen = angle % 10 === 0
    const long = isTen ? 0.014 : 0.006
    scale(
      new BoxGeometry(long, 0.0004, isTen ? 0.0008 : 0.0004)
        .translate(0.0542 - long / 2, TOP + 0.0002, 0)
        .rotateY((-angle * PI) / 180),
      'plastic',
      COLORS.tick,
    )
  }

  // --- Table with the grating in its frame
  const table = body('table')
  table(bar([0, 0.0625, 0], [0, 0.109, 0], 0.0055), 'machined', COLORS.metal)
  table(
    lathe([
      [0, 0.109],
      [0.021, 0.109],
      [0.021, 0.1125],
      [0, 0.1125],
    ]),
    'machined',
    COLORS.metal,
  )
  for (const side of [-1, 1])
    table(
      block(0.005, 0.036, 0.003, 0.0006).translate(0, HIGH + 0.0006, side * 0.0135),
      'plastic',
      COLORS.frame,
    )
  table(block(0.005, 0.003, 0.024, 0.0006).translate(0, 0.1142, 0), 'plastic', COLORS.frame)
  const grating = body('grating')
  grating(block(0.0014, 0.0325, 0.0236, 0.0002).translate(0, 0.1321, 0), 'glass', COLORS.grating)
  const lines = by(5, 9, 13)
  for (let i = 0; i < lines; i++)
    grating(
      new BoxGeometry(0.0003, 0.029, 0.0003).translate(0.0009, 0.1321, (i / (lines - 1) - 0.5) * 0.02),
      'machined',
      0x8fa9ba,
    )

  // --- Collimator: the slit, the tube and its lens
  const collimator = body('collimator')
  collimator(pipe(SLIT + 0.004, COLLIMATOR + 0.004, 0.0098, 0.0116), 'paint', COLORS.tube)
  collimator(pipe(COLLIMATOR - 0.004, COLLIMATOR + 0.0045, 0.0117, 0.0132), 'machined', COLORS.ring)
  const slit = body('slit')
  for (const side of [-1, 1])
    slit(block(0.0016, 0.022, 0.0098, 0.0003).translate(SLIT, HIGH, side * 0.0056), 'plastic', COLORS.wire)
  slit(pipe(SLIT + 0.0009, SLIT + 0.0039, 0.0098, 0.013), 'machined', COLORS.ring)
  body('collimator-lens')(lens(COLLIMATOR, 0.0096, 0.0026), 'glass', COLORS.glass, { smooth: true })

  // --- Telescope. It is made pointing along x and turns around the pillar.
  const tele = (part: string, name = part, unshaded = false) => body(part, name, unshaded)
  const tube = tele('telescope')
  tube(pipe(OBJECTIVE - 0.004, EYEPIECE - 0.012, 0.0098, 0.0116), 'paint', COLORS.tube)
  tube(pipe(OBJECTIVE - 0.0045, OBJECTIVE + 0.004, 0.0117, 0.0132), 'machined', COLORS.ring)
  const arm = tele('arm')
  arm(
    lathe([
      [0.0118, 0.066],
      [0.017, 0.066],
      [0.017, 0.076],
      [0.0062, 0.076],
      [0.0062, 0.072],
      [0.0118, 0.072],
      [0.0118, 0.066],
    ]).translate(0, 0.0002, 0),
    'machined',
    COLORS.metal,
  )
  arm(block(0.115, 0.007, 0.012, 0.001).translate(0.073, 0.071, 0), 'machined', COLORS.metal)
  arm(bar([0.125, 0.0735, 0], [0.125, HIGH - 0.0118, 0], 0.0055), 'machined', COLORS.metal)
  arm(block(0.003, 0.018, 0.005, 0.0004).translate(0.0578, 0.0815, 0), 'machined', COLORS.metal)
  arm(block(0.013, 0.0016, 0.0022, 0.0004).translate(0.0527, 0.0912, 0), 'paint', 0xc8382c)
  tele('telescope-lens')(lens(OBJECTIVE, 0.0096, 0.0026), 'glass', COLORS.glass, { smooth: true })
  const cross = tele('cross-hairs')
  cross(
    lying(new TorusGeometry(0.0085, 0.0011, by(5, 8, 10), by(16, 28, 44)).rotateX(PI / 2)).translate(
      CROSS,
      HIGH,
      0,
    ),
    'machined',
    COLORS.ring,
  )
  cross(bar([CROSS, HIGH - 0.0082, 0], [CROSS, HIGH + 0.0082, 0], 0.0003), 'dark-steel', COLORS.wire)
  cross(bar([CROSS, HIGH, -0.0082], [CROSS, HIGH, 0.0082], 0.0003), 'dark-steel', COLORS.wire)
  const eyepiece = tele('eyepiece')
  eyepiece(pipe(EYEPIECE - 0.0118, EYEPIECE + 0.005, 0.0076, 0.0094), 'rubber', COLORS.wire)
  tele('eyepiece', 'eyepiece-lens')(lens(EYEPIECE, 0.0074, 0.0024), 'glass', COLORS.glass, { smooth: true })

  // --- Lamp in its box with the power supply
  const box = body('power-supply')
  box(block(0.056, 0.048, 0.075, 0.003).translate(LAMP - 0.014, 0.024, -0.012), 'plastic', COLORS.box)
  box(block(0.02, 0.17, 0.014, 0.002).translate(LAMP, 0.133, -0.034), 'plastic', COLORS.box)
  for (const y of [0.0545, 0.2095])
    box(
      block(0.02, y > 0.1 ? 0.014 : 0.0128, 0.0415, 0.002).translate(LAMP, y, -0.0205),
      'plastic',
      COLORS.box,
    )
  box(block(0.012, 0.007, 0.004, 0.0008).translate(LAMP - 0.02, 0.03, 0.0272), 'plastic', COLORS.switch)
  const lamp = body('lamp')
  const outline = (r: number, wide: number, low: number, high: number): [number, number][] => [
    [0, low],
    [wide, low],
    [wide, 0.087],
    [r, 0.097],
    [r, 0.163],
    [wide, 0.173],
    [wide, high],
    [0, high],
  ]
  lamp(lathe(outline(0.0028, 0.0062, 0.0612, 0.2022)).translate(LAMP, 0, 0), 'glass', COLORS.glass)
  for (const y of [0.0632, 0.2002])
    lamp(
      new CylinderGeometry(0.0066, 0.0066, 0.0046, by(12, 24, 40)).translate(LAMP, y, 0),
      'machined',
      COLORS.metal,
    )
  const glow = body('gas', 'gas', true)
  glow(lathe(outline(0.0018, 0.0046, 0.066, 0.197)).translate(LAMP, 0, 0), 'spark', COLORS.lamp)

  // --- Light. In front of the slit it spreads, in the tube it is made parallel, behind the grating it is split.
  const thin = by(3, 7, 10)
  const ray = (from: Point, to: Point, r = 0.0007) => bar(from, to, r, r, thin)
  const mixed = body('mixed-light', 'mixed-light', true)
  mixed(ray([LAMP + 0.003, HIGH, 0], [SLIT, HIGH, 0]), 'spark', COLORS.mixed)
  for (const z of [-0.0078, 0, 0.0078]) {
    mixed(ray([SLIT, HIGH, 0], [COLLIMATOR, HIGH, z]), 'spark', COLORS.mixed)
    mixed(ray([COLLIMATOR, HIGH, z], [-0.0008, HIGH, z]), 'spark', COLORS.mixed)
    mixed(ray([0.0012, HIGH, z], [OBJECTIVE - 0.006, HIGH, z]), 'spark', COLORS.mixed)
  }
  const colors = body('colors', 'colors', true)
  for (const nm of LINES) {
    const a = (angleOf(nm) * PI) / 180
    const far = OBJECTIVE - 0.006
    colors(
      ray([0.0012 * cos(a), HIGH, 0.0012 * sin(a)], [far * cos(a), HIGH, far * sin(a)], 0.0012),
      'spark',
      COLORS.waves[nm],
    )
  }
  const inside = (name: string, color: number) => {
    const add = body('seen-light', name, true)
    for (const z of [-0.0078, 0, 0.0078]) {
      add(ray([OBJECTIVE, HIGH, z], [CROSS, HIGH, 0]), 'spark', color)
      add(ray([CROSS, HIGH, 0], [EYEPIECE, HIGH, -z * 0.3]), 'spark', color)
    }
    add(new SphereGeometry(0.0017, by(7, 12, 18), by(5, 8, 12)).translate(CROSS, HIGH, 0), 'spark', color)
    add(
      new CylinderGeometry(0.0009, 0.0009, 0.011, thin).translate(CROSS - 0.0008, HIGH, 0),
      'spark',
      color,
    )
  }
  inside('seen-all', COLORS.mixed)
  for (const nm of LINES) inside(`seen-${nm}`, COLORS.waves[nm])

  const pose = (phase: number) => {
    // The telescope swings toward the learner.
    const at: Pose = { position: new Vector3(), rotation: turned('y', (-telescopeAt(phase) * PI) / 180) }
    const seen = seenAt(phase)
    const poses: Record<string, Pose> = {}
    for (const name of ['telescope', 'arm', 'telescope-lens', 'cross-hairs', 'eyepiece', 'eyepiece-lens'])
      poses[name] = at
    for (const what of ['all', ...LINES])
      poses[`seen-${what}`] = seen === what ? { ...at, scale: new Vector3(1, 1, 1) } : HIDDEN
    return poses
  }
  return { bodies, pose, frames: by(80, 120, 180) }
}
