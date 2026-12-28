// A spectrophotometer for visible light that stands upright, so that the way of the light can be seen from the front.
// The cut takes away the front half of the case and the lid. The way of the light is in open-spectrophotometer-motion.ts.
import { CylinderGeometry, Path, Shape, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'
import {
  chosenAt,
  CHOSEN,
  colorAt,
  COLORS as WAVES,
  CUVETTE,
  DETECTOR,
  DOTS,
  FACING,
  GRATING,
  LAMP,
  MIRROR,
  PLATE,
  stopOf,
  wayOf,
  whiteAt,
  type Place,
} from './open-spectrophotometer-motion.ts'

const { PI, cos, sin } = Math

const COLORS = {
  case: 0xe3e6e4,
  lid: 0x4d6673,
  base: 0x33383c,
  mount: 0x5a6268,
  black: 0x24282b,
  steel: 0xa9b0b5,
  bulb: 0xfff3cf,
  screen: 0x8fd3b0,
  glass: 0xd8ecf2,
  dye: 0xd23a4a,
  white: 0xfff7dc,
  waves: { 410: 0x7a3fd0, 460: 0x2f6fe0, 505: 0x12b89a, 580: 0xe6cf1e, 650: 0xe0402c },
}
/** The plane of the light, behind the cut. */
const Z = -0.013
const BACK = -0.05

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const [WIDE, HIGH, WALL] = [0.172, 0.085, 0.003]
  const at = ([x, y]: Place): Point => [x, y, Z]
  /** A block that holds a part at the back wall. */
  const mount = (
    make: ReturnType<typeof body>,
    x: number,
    y: number,
    w: number,
    h: number,
    from = Z - 0.009,
  ) => make(block(w, h, from - BACK, 0.0006).translate(x, y, (from + BACK) / 2), 'plastic', COLORS.mount)

  // --- Case, with a gap in its top for the cuvette, and the lid over it ---
  const shell = body('case')
  const ring = new Shape()
  const GATE = [CUVETTE[0] - 0.018, CUVETTE[0] + 0.018] as const
  ring.moveTo(-WIDE, -HIGH)
  for (const [x, y] of [
    [WIDE, -HIGH],
    [WIDE, HIGH],
    [GATE[1], HIGH],
    [GATE[1], HIGH - WALL],
    [WIDE - WALL, HIGH - WALL],
    [WIDE - WALL, -HIGH + WALL],
    [-WIDE + WALL, -HIGH + WALL],
    [-WIDE + WALL, HIGH - WALL],
    [GATE[0], HIGH - WALL],
    [GATE[0], HIGH],
    [-WIDE, HIGH],
  ] as const)
    ring.lineTo(x, y)
  ring.closePath()
  shell(extruded(ring, -2 * BACK), 'paint', COLORS.case)
  for (const side of [1, -1])
    shell(
      block(2 * WIDE, 2 * HIGH, WALL, 0.002).translate(0, 0, side * (-BACK + WALL / 2 + 0.0002)),
      'paint',
      COLORS.case,
    )
  const lid = body('lid')
  const hood = new Shape()
  const [l, r, low, top] = [GATE[0] - 0.006, GATE[1] + 0.006, HIGH + 0.0004, HIGH + 0.013]
  for (const [i, [x, y]] of (
    [
      [l, low],
      [l, top],
      [r, top],
      [r, low],
      [r - 0.0025, low],
      [r - 0.0025, top - 0.0025],
      [l + 0.0025, top - 0.0025],
      [l + 0.0025, low],
    ] as const
  ).entries())
    if (i) hood.lineTo(x, y)
    else hood.moveTo(x, y)
  hood.closePath()
  lid(extruded(hood, 0.1024), 'paint', COLORS.lid)
  for (const side of [1, -1])
    lid(
      block(r - l, top - low, 0.0025, 0.0008).translate((l + r) / 2, (low + top) / 2, side * 0.0523),
      'paint',
      COLORS.lid,
    )
  const base = body('base')
  for (const x of [-0.14, 0.14])
    for (const z of [-0.036, 0.036])
      base(
        new CylinderGeometry(0.011, 0.013, 0.01, by(10, 24, 40)).translate(x, -HIGH - 0.0054, z),
        'rubber',
        COLORS.base,
      )

  // --- Screen on top, at the left ---
  const screen = body('screen')
  const tilt = -0.5
  screen(
    block(0.1, 0.052, 0.012, 0.004)
      .rotateX(tilt)
      .translate(-0.095, HIGH + 0.032, -0.012),
    'plastic',
    COLORS.base,
  )
  screen(
    block(0.086, 0.036, 0.0012, 0.0005)
      .translate(0, 0, 0.0069)
      .rotateX(tilt)
      .translate(-0.095, HIGH + 0.032, -0.012),
    'spark',
    COLORS.screen,
  )
  screen(block(0.03, 0.014, 0.012, 0.002).translate(-0.095, HIGH + 0.0073, -0.018), 'plastic', COLORS.base)

  // --- Lamp, lens and first slit ---
  const lamp = body('lamp')
  const [lx, ly] = LAMP
  lamp(
    new SphereGeometry(0.0085, by(12, 24, 40), by(8, 16, 28)).scale(1, 1.15, 1).translate(lx, ly, Z),
    'spark',
    COLORS.bulb,
  )
  lamp(
    new CylinderGeometry(0.0052, 0.0058, 0.011, by(12, 24, 40)).translate(lx, ly - 0.015, Z),
    'machined',
    COLORS.steel,
  )
  mount(lamp, lx, ly - 0.0225, 0.02, 0.004, Z + 0.008)
  const lens = body('lens')
  lens(
    lathe([
      [0, -0.0034],
      [0.006, -0.0026],
      [0.011, -0.0006],
      [0.011, 0.0006],
      [0.006, 0.0026],
      [0, 0.0034],
    ])
      .rotateZ(PI / 2)
      .translate(-0.107, ly, Z),
    'glass',
    COLORS.glass,
    { smooth: true },
  )
  mount(lens, -0.107, ly, 0.005, 0.014, Z - 0.0112)
  /** A black plate with a gap for the light, across a way that runs at `angle`. */
  const slit = (part: string, [x, y]: Place, angle: number, reach: number, gap: number) => {
    const make = body(part)
    for (const side of [1, -1])
      make(
        block(0.0018, reach - gap / 2, 0.02, 0.0004)
          .translate(0, (side * (reach + gap / 2)) / 2, 0)
          .rotateZ(angle)
          .translate(x, y, Z),
        'plastic',
        COLORS.black,
      )
    make(
      block(0.004, 2 * reach, Z - 0.0103 - BACK, 0.0004)
        .rotateZ(angle)
        .translate(x, y, (Z - 0.0103 + BACK) / 2),
      'plastic',
      COLORS.mount,
    )
  }
  const SLIT = -0.075
  slit('first-slit', [SLIT, ly], 0, 0.017, 0.0042)

  // --- Grating: a small mirror with fine lines ---
  const grating = body('grating')
  const face = ([x, y]: Place, angle: number, wide: number, thick: number) => {
    // The front of the plate is at the place where the light meets it
    const back = thick / 2 + 0.0004
    return block(thick, wide, 0.02, 0.0004)
      .rotateZ(angle)
      .translate(x - back * cos(angle), y - back * sin(angle), Z)
  }
  grating(face(GRATING, FACING, 0.036, 0.004), 'machined', COLORS.steel)
  const lines = by(9, 17, 25)
  for (let i = 0; i < lines; i++) {
    const off = (i / (lines - 1) - 0.5) * 0.032
    grating(
      block(0.0005, 0.0006, 0.0196, 0.0001)
        .rotateZ(FACING)
        .translate(
          GRATING[0] - off * sin(FACING) - 0.0003 * cos(FACING),
          GRATING[1] + off * cos(FACING) - 0.0003 * sin(FACING),
          Z,
        ),
      'dark-steel',
      COLORS.mount,
    )
  }
  mount(grating, GRATING[0] + 0.001, GRATING[1] - 0.005, 0.016, 0.008, Z - 0.0104)

  slit('second-slit', PLATE, wayOf(CHOSEN), 0.021, 0.0042)

  // --- Mirror ---
  const mirror = body('mirror')
  mirror(face(MIRROR, -PI / 3, 0.022, 0.003), 'machined', 0xdfe6ea)
  mount(mirror, MIRROR[0] - 0.001, MIRROR[1] + 0.002, 0.01, 0.007, Z - 0.0104)

  // --- Cuvette with the red liquid, in its holder ---
  const cuvette = body('cuvette')
  const [cx, cy] = CUVETTE
  const HALF = 0.008
  const jar = new Shape()
  jar.moveTo(-HALF, -HALF)
  jar.lineTo(HALF, -HALF)
  jar.lineTo(HALF, HALF)
  jar.lineTo(-HALF, HALF)
  jar.closePath()
  const inner = new Path()
  const hole = HALF - 0.0014
  inner.moveTo(-hole, -hole)
  inner.lineTo(-hole, hole)
  inner.lineTo(hole, hole)
  inner.lineTo(hole, -hole)
  inner.closePath()
  jar.holes.push(inner)
  cuvette(
    extruded(jar, 0.05)
      .rotateX(PI / 2)
      .translate(cx, cy + 0.003, Z),
    'glass',
    COLORS.glass,
  )
  cuvette(
    block(2 * hole - 0.0006, 0.034, 2 * hole - 0.0006, 0.0003).translate(cx, cy - 0.0045, Z),
    'oil',
    COLORS.dye,
  )
  const FOOT = cy - 0.0245
  cuvette(block(0.026, 0.005, 0.024, 0.0008).translate(cx, FOOT, Z), 'plastic', COLORS.black)
  mount(cuvette, cx, FOOT, 0.02, 0.005, Z - 0.0124)

  // --- Detector, with its wire to the screen ---
  const detector = body('detector')
  const [dx, dy] = DETECTOR
  detector(block(0.012, 0.03, 0.022, 0.001).translate(dx + 0.0078, dy, Z), 'plastic', COLORS.black)
  detector(block(0.0012, 0.013, 0.013, 0.0003).translate(dx + 0.0011, dy, Z), 'ceramic', 0x3c5a8a)
  mount(detector, dx + 0.0078, dy, 0.008, 0.012, Z - 0.0114)
  detector(
    tube(
      smoothPath([
        [dx + 0.008, dy + 0.0145, Z],
        [dx + 0.006, dy + 0.026, -0.028],
        [dx - 0.012, dy + 0.034, -0.04],
        [0.04, dy + 0.035, -0.042],
        [-0.06, dy + 0.034, -0.042],
        [-0.09, dy + 0.036, -0.032],
        [-0.095, HIGH + 0.004, -0.02],
      ]),
      0.0013,
    ),
    'rubber',
    COLORS.black,
  )

  // --- Light: thin lines that stay, and dots that move along them ---
  const thin = by(5, 8, 12)
  const white = body('white-light', 'white-light', true)
  // Wide in front of the first slit, thin behind it
  white(bar([lx + 0.0092, ly, Z], [SLIT - 0.0012, ly, Z], 0.0032, 0.0032, thin), 'spark', COLORS.white)
  white(bar([SLIT - 0.0012, ly, Z], at(GRATING), 0.0012, 0.0012, thin), 'spark', COLORS.white)
  const colors = body('colors', 'colors', true)
  for (const wave of WAVES) {
    if (wave === CHOSEN) continue
    colors(bar(at(GRATING), at(stopOf(wave)), 0.0012, 0.0012, thin), 'spark', COLORS.waves[wave])
  }
  const chosen = body('chosen-light', 'chosen-light', true)
  const tone = COLORS.waves[CHOSEN]
  chosen(bar(at(GRATING), at(MIRROR), 0.0011, 0.0011, thin), 'spark', tone)
  chosen(bar(at(MIRROR), [cx, cy, Z], 0.0011, 0.0011, thin), 'spark', tone)
  // Behind the liquid, less light is left
  chosen(bar([cx, cy, Z], at(DETECTOR), 0.0006, 0.0006, thin), 'spark', tone)
  const ball = (size: number) => new SphereGeometry(size, by(7, 14, 22), by(5, 10, 16))
  const others = WAVES.filter((wave) => wave !== CHOSEN)
  for (let i = 0; i < DOTS; i++) {
    body('white-light', `white-${i}`, true)(ball(0.002), 'spark', COLORS.white)
    body('chosen-light', `chosen-${i}`, true)(ball(0.002), 'spark', tone)
  }
  for (const wave of others) body('colors', `color-${wave}`, true)(ball(0.002), 'spark', COLORS.waves[wave])

  const put = (place: Place | undefined): Pose =>
    place ? { position: new Vector3(place[0], place[1], Z), scale: new Vector3(1, 1, 1) } : HIDDEN
  const pose = (phase: number) => {
    const made: Record<string, Pose> = {}
    for (let i = 0; i < DOTS; i++) {
      made[`white-${i}`] = put(whiteAt(i, phase))
      made[`chosen-${i}`] = put(chosenAt(i, phase))
    }
    for (const wave of others) made[`color-${wave}`] = put(colorAt(wave, phase))
    return made
  }
  return { bodies, pose, frames: by(100, 100, 200) }
}
