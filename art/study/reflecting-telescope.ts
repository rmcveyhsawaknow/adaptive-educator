// A reflecting telescope on a wooden mount, with its two mirrors and the way of the light. The places are in
// reflecting-telescope-motion.ts.
import {
  BufferGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three'
import { FRAMES, JUMPS, weightsAt } from './flow.ts'
import { flow } from './flow-shapes.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { workshop } from './parts.ts'
import {
  END,
  FACE,
  HIGH,
  IMAGE,
  LENS,
  MIRROR,
  PIVOT,
  rise,
  SMALL,
  TUBE,
  TURN,
  WAYS,
} from './reflecting-telescope-motion.ts'

const { PI, cos, sin } = Math
const COLORS = {
  tube: 0x2c5a8c,
  inside: 0x23272d,
  rim: 0x1c2229,
  glass: 0xb9d9d6,
  silver: 0xe9eef2,
  cell: 0x59626c,
  screw: 0xc9a24a,
  vane: 0x3b434c,
  steel: 0xaab3ba,
  dark: 0x2a2f36,
  lens: 0xa9d5ee,
  finder: 0x8b949c,
  wood: 0xb98a58,
  ground: 0x9a6f45,
  bearing: 0x4b535b,
  image: 0xffd23f,
}
const LIGHT: Record<string, number> = {
  starlight: 0xf5b81f,
  'gathered-light': 0xf0803c,
  'turned-light': 0xd9362b,
  'light-to-the-eye': 0x7a3fc0,
}

export function build(tier: Tier): StudySource {
  const shop = workshop(tier)
  const { by, bodies, body, lathe, bar, block, extruded } = shop
  const around = by(24, 64, 110)
  /** Sets a shape of the upright telescope in its place on the mount. */
  const up = (geometry: BufferGeometry) =>
    geometry.translate(0, -PIVOT, 0).rotateZ(TURN).translate(0, HIGH, 0)
  /** A shape turned around the axis of the eyepiece. Its outline is a list of radius and x. */
  const across = (outline: readonly (readonly [number, number])[], sides = by(12, 32, 56)) =>
    lathe(outline, sides)
      .rotateZ(-PI / 2)
      .translate(0, SMALL, 0)

  // --- Tube, with a gap for the eyepiece, and a black lining ---
  const tube = body('tube')
  const gap = 0.0165
  const wall = (inner: number, outer: number, from: number, to: number, start = 0, length = 2 * PI) =>
    new LatheGeometry(
      [
        [inner, from],
        [outer, from],
        [outer, to],
        [inner, to],
        [inner, from],
      ].map(([r, y]) => new Vector2(r, y)),
      Math.max(6, Math.round((around * length) / (2 * PI))),
      start,
      length,
    )
  const open = 2 * Math.asin(gap / TUBE)
  for (const [inner, outer, color] of [
    [TUBE - 0.0012, TUBE, COLORS.tube],
    [TUBE - 0.0026, TUBE - 0.0014, COLORS.inside],
  ] as const) {
    const surface = color === COLORS.tube ? 'paint' : 'rubber'
    tube(up(wall(inner, outer, -0.03, SMALL - gap)), surface, color)
    tube(up(wall(inner, outer, SMALL + gap, END)), surface, color)
    // LatheGeometry starts at +z, and +x is a quarter turn on
    tube(up(wall(inner, outer, SMALL - gap, SMALL + gap, PI / 2 + open / 2, 2 * PI - open)), surface, color)
  }
  for (const y of [-0.03, END - 0.006])
    tube(up(wall(TUBE + 0.0002, TUBE + 0.0026, y, y + 0.006)), 'dark-steel', COLORS.rim)

  // --- Main mirror: a thick glass with a silver face, on its cell with three screws ---
  const face = Array.from({ length: by(6, 12, 20) + 1 }, (_, i) => {
    const r = (MIRROR * i) / by(6, 12, 20)
    return [r, FACE + rise(r)] as const
  })
  const mirror = body('main-mirror')
  const back = FACE - 0.014
  mirror(
    up(
      lathe(
        [[0, back], [MIRROR, back], ...[...face].reverse().map(([r, y]) => [r, y - 0.0004] as const)],
        around,
      ),
    ),
    'ceramic',
    COLORS.glass,
  )
  mirror(
    up(
      lathe(
        [
          [0, FACE - 0.0003],
          ...face.slice(1).map(([r, y]) => [r, y - 0.0003] as const),
          ...[...face].reverse(),
        ],
        around,
      ),
    ),
    'machined',
    COLORS.silver,
  )
  const cell = body('mirror-cell')
  cell(
    up(
      lathe(
        [
          [0, -0.012],
          [TUBE - 0.002, -0.012],
          [TUBE - 0.002, -0.006],
          [0, -0.006],
        ],
        around,
      ),
    ),
    'cast',
    COLORS.cell,
  )
  for (let i = 0; i < 3; i++) {
    const turn = PI / 2 + (i / 3) * 2 * PI
    const [x, z] = [0.038 * cos(turn), 0.038 * -sin(turn)]
    cell(up(bar([x, -0.0055, z], [x, back - 0.0003, z], 0.003)), 'brass', COLORS.screw)
    cell(up(bar([x, -0.021, z], [x, -0.0125, z], 0.0055)), 'brass', COLORS.screw)
  }

  // --- Small mirror, on a holder with four thin vanes ---
  const small = body('small-mirror')
  // A slice through a round bar at 45 degrees looks round from the main mirror
  const slice = (thick: number, off: number) =>
    new CylinderGeometry(0.0125, 0.0125, thick, by(14, 36, 60))
      .translate(0, off, 0)
      .scale(Math.SQRT2, 1, 1)
      // Its face looks down to the main mirror and over to the eyepiece
      .rotateZ(PI + PI / 4)
      .translate(0, SMALL, 0)
  small(up(slice(0.0035, -0.00215)), 'ceramic', COLORS.glass)
  small(up(slice(0.0004, -0.0002)), 'machined', COLORS.silver)
  const vanes = body('vanes')
  // The stem runs along the middle of the tube. Its lower end is cut at 45 degrees, and sits in the glass.
  const stem = new CylinderGeometry(0.0062, 0.0062, 0.036, by(10, 24, 40)).translate(0, SMALL + 0.018, 0)
  const points = stem.getAttribute('position')
  for (let i = 0; i < points.count; i++)
    if (points.getY(i) < SMALL + 0.01) points.setY(i, SMALL + 0.0045 + points.getX(i))
  stem.computeVertexNormals()
  vanes(up(stem), 'dark-steel', COLORS.vane)
  for (let i = 0; i < 4; i++) {
    const turn = PI / 4 + (i / 4) * 2 * PI
    const long = TUBE - 0.002
    vanes(
      up(
        block(long - 0.004, 0.011, 0.0008, 0.0002)
          .translate((long + 0.004) / 2, 0, 0)
          .rotateY(-turn)
          .translate(0, SMALL + 0.026, 0),
      ),
      'dark-steel',
      COLORS.vane,
    )
  }

  // --- Focuser: a foot on the tube, a pipe, and a knob on each side ---
  const focuser = body('focuser')
  focuser(
    up(
      across([
        [0.0142, TUBE - 0.0035],
        [0.0215, TUBE - 0.0035],
        [0.0215, TUBE + 0.005],
        [0.0172, TUBE + 0.0075],
        [0.0172, IMAGE + 0.006],
        [0.0142, IMAGE + 0.006],
        [0.0142, TUBE - 0.0035],
      ]),
    ),
    'dark-steel',
    COLORS.dark,
  )
  // The knobs sit on one shaft, in a block below the pipe
  const [shaftX, shaftY] = [TUBE + 0.0145, SMALL - 0.0185]
  focuser(up(block(0.01, 0.008, 0.026, 0.001).translate(shaftX, shaftY, 0)), 'dark-steel', COLORS.dark)
  focuser(up(bar([shaftX, shaftY, -0.0235], [shaftX, shaftY, 0.0235], 0.0017)), 'machined', COLORS.steel)
  for (const side of [1, -1])
    focuser(
      up(
        new CylinderGeometry(0.0055, 0.0055, 0.006, by(10, 24, 40))
          .rotateX(PI / 2)
          .translate(shaftX, shaftY, side * 0.0235),
      ),
      'rubber',
      COLORS.rim,
    )

  // --- Eyepiece: a barrel, and two lenses in it ---
  body('eyepiece')(
    up(
      across([
        [0.0112, IMAGE - 0.004],
        [0.0139, IMAGE - 0.004],
        [0.0139, IMAGE + 0.0064],
        [0.0165, IMAGE + 0.0068],
        [0.0165, LENS + 0.014],
        [0.0125, LENS + 0.018],
        [0.0085, LENS + 0.018],
        [0.0112, LENS + 0.012],
        [0.0112, IMAGE - 0.004],
      ]),
    ),
    'plastic',
    COLORS.dark,
  )
  const lenses = body('lenses', 'lenses', true)
  for (const [x, thick] of [
    [LENS, 0.0048],
    [LENS + 0.0072, 0.0034],
  ] as const)
    lenses(
      up(
        new SphereGeometry(1, by(12, 28, 48), by(8, 16, 26))
          .scale(thick / 2, 0.0108, 0.0108)
          .translate(x, SMALL, 0),
      ),
      'glass',
      COLORS.lens,
      { smooth: true },
    )
  const image = body('image', 'image', true)
  image(up(new IcosahedronGeometry(0.0022, by(1, 2, 3)).translate(IMAGE, SMALL, 0)), 'spark', COLORS.image)

  // --- Finder: a small telescope beside the tube, on the far side ---
  const finder = body('finder')
  const beside = (geometry: BufferGeometry) => up(geometry.translate(0.052, 0, -0.058))
  finder(
    beside(
      lathe(
        [
          [0, 0.262],
          [0.0062, 0.262],
          [0.0072, 0.282],
          [0.0072, 0.35],
          [0.0112, 0.372],
          [0.0112, 0.4],
          [0.0098, 0.4],
          [0.0098, 0.394],
          [0, 0.394],
        ],
        by(10, 24, 40),
      ),
    ),
    'paint',
    COLORS.finder,
  )
  for (const y of [0.3, 0.342]) {
    finder(
      beside(
        new TorusGeometry(0.0092, 0.0016, by(4, 8, 12), by(12, 28, 48)).rotateX(PI / 2).translate(0, y, 0),
      ),
      'dark-steel',
      COLORS.dark,
    )
    const out = 1 / Math.hypot(0.052, 0.058)
    finder(
      up(
        bar(
          [0.052 * out * (TUBE + 0.0002), y, -0.058 * out * (TUBE + 0.0002)],
          [0.052 * out * 0.0682, y, -0.058 * out * 0.0682],
          0.0026,
        ),
      ),
      'dark-steel',
      COLORS.dark,
    )
  }

  // --- Mount: two side boards with a round notch, a front board, and two round boards that turn on each other ---
  const mount = body('mount')
  const [wide, top, foot] = [0.086, HIGH - 0.006, 0.028]
  const notch = 0.0375
  for (const side of [1, -1]) {
    const board = new Shape()
    board.moveTo(-wide, foot)
    board.lineTo(wide, foot)
    board.lineTo(wide * 0.8, top)
    const edge = Math.acos((HIGH - top) / notch)
    board.lineTo(notch * sin(edge), top)
    board.absarc(0, HIGH, notch, -PI / 2 + edge, -PI / 2 - edge, true)
    board.lineTo(-wide * 0.8, top)
    board.closePath()
    mount(extruded(board, 0.011, 0.0012).translate(0, 0, side * 0.0745), 'wood', COLORS.wood)
  }
  mount(block(0.01, 0.092, 0.142, 0.0008).translate(-0.0735, foot + 0.0455, 0), 'wood', COLORS.wood)
  mount(
    lathe(
      [
        [0, 0.0145],
        [0.118, 0.0145],
        [0.118, foot - 0.0003],
        [0, foot - 0.0003],
      ],
      around,
    ),
    'wood',
    COLORS.wood,
  )
  mount(
    lathe(
      [
        [0, 0],
        [0.124, 0],
        [0.124, 0.0115],
        [0, 0.0115],
      ],
      around,
    ),
    'wood',
    COLORS.ground,
  )
  mount(bar([0, 0.0116, 0], [0, 0.0144, 0], 0.03), 'plastic', COLORS.silver)
  const pivots = body('pivots')
  for (const side of [1, -1])
    pivots(
      new CylinderGeometry(0.0372, 0.0372, 0.0226, by(20, 44, 72))
        .rotateX(PI / 2)
        .translate(0, HIGH, side * 0.0702),
      'plastic',
      COLORS.bearing,
    )

  // --- The way of the light ---
  for (const [part, ways] of Object.entries(WAYS))
    flow(
      shop,
      part,
      ways,
      LIGHT[part]!,
      part === 'starlight' ? 0.013 : part === 'gathered-light' ? 0.0115 : 0.0072,
    )

  const pose = (phase: number): Record<string, Pose> =>
    Object.fromEntries(Object.keys(WAYS).map((part) => [`${part}-heads`, { morphs: weightsAt(phase) }]))
  return { bodies, pose, frames: FRAMES, jumps: JUMPS }
}
