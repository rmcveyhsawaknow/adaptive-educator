// A flashlight for two D batteries, in its real size, lying along x. The cut takes away the front half of its shell.
// How it is switched is in flashlight-motion.ts.
import {
  ConeGeometry,
  CylinderGeometry,
  CurvePath,
  LineCurve3,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { dotAt, DOTS, GAP, lightAt, PIECE, SLIDE, switchAt } from './flashlight-motion.ts'
import { HIDDEN, smoothPath, vector, workshop, type Point } from './shapes.ts'

const { PI, cos, sin, sqrt } = Math

const COLORS = {
  case: 0xc23b2e,
  head: 0x2a2f36,
  metal: 0xc9a24a,
  steel: 0xb4babf,
  label: 0x24508c,
  band: 0xe8c04a,
  mark: 0xffffff,
  mirror: 0xd6dbe0,
  glass: 0xdfeef5,
  filament: 0xff9a2e,
  glow: 0xffd95e,
  beam: 0xffe9a0,
  current: 0xffd21f,
  button: 0x2a2f36,
  wood: 0xb98a55,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const alongX = <T extends { rotateZ(a: number): T }>(geometry: T) => geometry.rotateZ(-PI / 2)

  // --- Shell. The wall is 2 mm thick, with a slot for the switch at the top ---
  const [INNER, OUTER] = [0.0192, 0.0212]
  const [TAIL, NECK] = [-0.0795, 0.067]
  const SLOT = [-0.027, 0.019] as const
  const shell = body('case')
  const ring = (from: number, to: number) =>
    alongX(
      lathe([
        [INNER, from],
        [OUTER, from],
        [OUTER, to],
        [INNER, to],
        [INNER, from],
      ]),
    )
  shell(ring(TAIL, SLOT[0]), 'plastic', COLORS.case)
  shell(ring(SLOT[1], NECK), 'plastic', COLORS.case)
  shell(
    alongX(
      lathe([
        [0, TAIL - 0.003],
        [OUTER - 0.002, TAIL - 0.003],
        [OUTER, TAIL - 0.001],
        [OUTER, TAIL],
        [0, TAIL],
      ]),
    ),
    'plastic',
    COLORS.case,
  )
  const open = 0.17
  const slotted = new Shape()
  slotted.absarc(0, 0, OUTER, PI / 2 + open, 2.5 * PI - open)
  slotted.absarc(0, 0, INNER, 2.5 * PI - open, PI / 2 + open, true)
  slotted.closePath()
  shell(
    extruded(slotted, SLOT[1] - SLOT[0], 0, by(20, 48, 80))
      .rotateY(PI / 2)
      .translate((SLOT[0] + SLOT[1]) / 2, 0, 0),
    'plastic',
    COLORS.case,
  )
  // Ribs for the hand
  for (const x of [-0.068, -0.06, -0.052, -0.044, 0.03, 0.038])
    shell(
      alongX(
        lathe([
          [OUTER - 0.0004, x],
          [OUTER + 0.0012, x + 0.001],
          [OUTER + 0.0012, x + 0.003],
          [OUTER - 0.0004, x + 0.004],
          [OUTER - 0.0004, x],
        ]),
      ),
      'plastic',
      COLORS.case,
    )
  const head = body('head')
  head(
    alongX(
      lathe([
        [0.0205, 0.0674],
        [0.0232, 0.0674],
        [0.0312, 0.084],
        [0.0312, 0.107],
        [0.0265, 0.107],
        [0.0265, 0.1055],
        [0.0292, 0.1055],
        [0.0292, 0.085],
        [0.0205, 0.0674],
      ]),
    ),
    'plastic',
    COLORS.head,
  )
  body('lens')(
    alongX(
      lathe([
        [0, 0.1025],
        [0.0287, 0.1025],
        [0.0287, 0.1045],
        [0, 0.1045],
      ]),
    ),
    'glass',
    COLORS.glass,
  )

  // --- Two batteries in a row, with the plus ends toward the bulb ---
  const cell = body('batteries')
  for (const x of [-0.062, -0.0008]) {
    cell(
      alongX(
        lathe([
          [0, x],
          [0.0125, x],
          [0.0125, x + 0.0006],
          [0.0158, x + 0.0012],
          [0.0158, x + 0.003],
        ]),
      ),
      'machined',
      COLORS.steel,
    )
    cell(
      new CylinderGeometry(0.0162, 0.0162, 0.036, by(18, 48, 80))
        .rotateZ(PI / 2)
        .translate(x + 0.021, 0, 0),
      'paint',
      COLORS.label,
    )
    cell(
      new CylinderGeometry(0.0162, 0.0162, 0.0165, by(18, 48, 80))
        .rotateZ(PI / 2)
        .translate(x + 0.0473, 0, 0),
      'paint',
      COLORS.band,
    )
    cell(
      alongX(
        lathe([
          [0.0158, x + 0.0555],
          [0.0158, x + 0.057],
          [0.0045, x + 0.0575],
          [0.0045, x + 0.0607],
          [0, x + 0.0609],
        ]),
      ),
      'machined',
      COLORS.steel,
    )
    // Plus and minus signs on the front
    const front = 0.0162
    cell(block(0.0065, 0.0016, 0.0006, 0.0001).translate(x + 0.0473, 0, front), 'paint', COLORS.label)
    cell(block(0.0016, 0.0065, 0.0006, 0.0001).translate(x + 0.0473, 0, front), 'paint', COLORS.label)
    cell(block(0.0065, 0.0016, 0.0006, 0.0001).translate(x + 0.01, 0, front), 'paint', COLORS.mark)
  }

  const spring = body('spring')
  const turns = 5
  const coil: Point[] = Array.from({ length: turns * 16 + 1 }, (_, i) => {
    const [at, share] = [(i / 16) * 2 * PI, i / (turns * 16)]
    const r = 0.0125 - 0.0065 * share
    return [-0.0778 + 0.0148 * share, r * cos(at), r * sin(at)]
  })
  spring(tube(smoothPath(coil), 0.0007, by(50, 200, 320), by(4, 8, 12)), 'machined', COLORS.steel)

  // --- The metal strip along the top, with its gap, and the ring around the foot of the bulb ---
  const STRIP = 0.0174
  const strip = body('strip')
  const flat = (from: number, to: number) =>
    block(to - from, 0.001, 0.009, 0.0002).translate((from + to) / 2, STRIP, 0)
  const FRONT = 0.0655
  strip(flat(-0.0786, GAP[0]), 'brass', COLORS.metal)
  strip(flat(GAP[1], FRONT), 'brass', COLORS.metal)
  strip(
    block(0.0006, STRIP + 0.013, 0.009, 0.0002).translate(-0.0786, (STRIP - 0.013) / 2, 0),
    'brass',
    COLORS.metal,
  )
  strip(
    block(0.0006, STRIP - 0.0052, 0.009, 0.0002).translate(FRONT, (STRIP + 0.0052) / 2, 0),
    'brass',
    COLORS.metal,
  )
  strip(
    alongX(
      lathe([
        [0.0051, FRONT - 0.001],
        [0.0066, FRONT - 0.001],
        [0.0066, FRONT + 0.001],
        [0.0051, FRONT + 0.001],
        [0.0051, FRONT - 0.001],
      ]),
    ),
    'brass',
    COLORS.metal,
  )

  // --- Switch: a button on top, and a metal piece below it that slides along the strip ---
  const middle = (PIECE[0] + PIECE[1]) / 2
  const button = body('switch')
  button(block(0.02, 0.004, 0.011, 0.0012).translate(middle, OUTER + 0.0024, 0), 'rubber', COLORS.button)
  for (let i = -2; i <= 2; i++)
    button(
      block(0.0016, 0.0012, 0.009, 0.0004).translate(middle + i * 0.0035, OUTER + 0.0048, 0),
      'rubber',
      COLORS.button,
    )
  button(block(0.012, 0.0036, 0.0045, 0.0004).translate(middle, 0.0209, 0), 'plastic', COLORS.button)
  body('metal-piece')(
    block(PIECE[1] - PIECE[0], 0.0012, 0.0075, 0.0002).translate(middle, STRIP + 0.0011, 0),
    'machined',
    COLORS.steel,
  )

  // --- Bulb. Its wire stands where the mirror gathers the light ---
  const WIRE = 0.079
  const bulb = body('bulb')
  bulb(
    alongX(
      lathe([
        [0, 0.0602],
        [0.0018, 0.0604],
        [0.002, 0.0618],
        [0.0046, 0.0625],
        [0.0048, 0.0735],
        [0, 0.0735],
      ]),
    ),
    'brass',
    COLORS.metal,
  )
  bulb(
    new SphereGeometry(0.0058, by(14, 32, 52), by(10, 22, 36))
      .scale(1.15, 1, 1)
      .translate(WIRE - 0.0002, 0, 0),
    'glass',
    COLORS.glass,
    { smooth: true },
  )
  const hot = body('thin-wire')
  for (const side of [1, -1])
    hot(bar([0.0733, 0.0016 * side, 0], [WIRE, 0.0026 * side, 0], 0.00028), 'machined', COLORS.steel)
  const loops: Point[] = Array.from({ length: 65 }, (_, i) => {
    const at = (i / 64) * 8 * 2 * PI
    return [WIRE + 0.0006 * cos(at), 0.0026 - 0.0052 * (i / 64), 0.0006 * sin(at)]
  })
  hot(tube(smoothPath(loops), 0.0002, by(64, 160, 260), by(4, 6, 8)), 'spark', COLORS.filament)
  body('light', 'glow', true)(new SphereGeometry(0.0046, by(12, 24, 36), by(8, 16, 24)), 'gas', COLORS.glow)

  // --- Mirror. A bowl whose shape sends the light of the wire straight ahead ---
  const RIM = 0.0275
  const REACH = 0.0998 - WIRE
  const FOCUS = (-REACH + sqrt(REACH * REACH + RIM * RIM)) / 2
  const bowl = (r: number) => WIRE - FOCUS + (r * r) / (4 * FOCUS)
  const steps = by(8, 18, 30)
  const curve = Array.from({ length: steps + 1 }, (_, i) => 0.0062 + ((RIM - 0.0062) * i) / steps)
  body('mirror')(
    alongX(
      lathe([
        ...curve.map((r) => [r, bowl(r)] as const),
        ...[...curve].reverse().map((r) => [r + 0.0004, bowl(r) - 0.0012] as const),
        [curve[0]!, bowl(curve[0]!)],
      ]),
    ),
    'machined',
    COLORS.mirror,
  )

  // --- Light: rays from the wire to the mirror and straight ahead, and the beam in front of the lens ---
  const rays = body('light', 'rays', true)
  for (const side of [1, -1])
    for (const r of [0.0125, 0.0215]) {
      const y = side * r
      rays(
        bar([WIRE, side * 0.001, 0.0002], [bowl(r) + 0.0004, y, 0.0002], 0.0005, 0.0005, by(5, 8, 12)),
        'spark',
        COLORS.glow,
      )
      rays(
        bar([bowl(r) + 0.0004, y, 0.0002], [0.158, y, 0.0002], 0.0005, 0.0005, by(5, 8, 12)),
        'spark',
        COLORS.glow,
      )
      rays(
        new ConeGeometry(0.0019, 0.006, by(6, 12, 18)).rotateZ(-PI / 2).translate(0.161, y, 0.0002),
        'spark',
        COLORS.glow,
      )
    }
  body('light', 'beam', true)(
    alongX(new CylinderGeometry(0.0335, 0.0262, 0.06, by(18, 40, 64), 1, false)).translate(0.138, 0, 0),
    'gas',
    COLORS.beam,
  )

  // The board is long enough for the beam, so that the whole beam fits into the picture
  const stand = body('stand')
  stand(block(0.25, 0.006, 0.05, 0.002).translate(0.045, -0.037, 0), 'wood', COLORS.wood)
  for (const x of [-0.056, 0.05]) {
    const cradle = new Shape()
    cradle.moveTo(-0.017, -0.0345)
    cradle.lineTo(0.017, -0.0345)
    cradle.lineTo(0.017, -0.0136)
    cradle.absarc(0, 0, 0.0217, -0.68, -PI + 0.68, true)
    cradle.lineTo(-0.017, -0.0136)
    cradle.closePath()
    stand(
      extruded(cradle, 0.008, 0.0004)
        .rotateY(PI / 2)
        .translate(x - 0.002, 0, 0),
      'wood',
      COLORS.wood,
    )
  }

  // --- Current. The dots go out of the plus end, through the bulb, along the strip and back into the minus end ---
  const front = 0.0045
  const loop: Point[] = [
    [-0.062, 0, 0],
    [0.0602, 0, 0],
    [0.0735, -0.0016, 0.0008],
    [WIRE, -0.0026, 0.0008],
    [WIRE, 0.0026, 0.0008],
    [0.0735, 0.0016, 0.0008],
    [FRONT, 0.0058, 0.003],
    [FRONT, STRIP, front],
    [GAP[1], STRIP, front],
    [GAP[1] - 0.001, STRIP + 0.0005, front],
    [GAP[0] + 0.001, STRIP + 0.0005, front],
    [GAP[0], STRIP, front],
    [-0.0782, STRIP, front],
    [-0.0782, 0.0125, 0.002],
    [-0.0705, 0.0095, 0.002],
    [-0.062, 0.006, 0],
    [-0.062, 0, 0],
  ]
  const path = new CurvePath<Vector3>()
  loop.slice(1).forEach((to, i) => path.add(new LineCurve3(vector(loop[i]!), vector(to))))
  for (let i = 0; i < DOTS; i++)
    body('current', `dot-${i}`)(
      new SphereGeometry(0.0014, by(7, 14, 20), by(5, 10, 14)),
      'spark',
      COLORS.current,
    )

  const pose = (phase: number): Record<string, Pose> => {
    const moved = { position: new Vector3(switchAt(phase) * SLIDE, 0, 0) }
    const light = lightAt(phase)
    const made: Record<string, Pose> = { switch: moved, 'metal-piece': moved }
    const shown = light > 0.02
    made['glow'] = {
      position: new Vector3(WIRE, 0, 0),
      scale: shown ? new Vector3(light, light, light) : HIDDEN.scale!,
    }
    // They grow from the bulb, so that the light seems to go forward
    const from = new Vector3(WIRE * (1 - light), 0, 0)
    for (const name of ['rays', 'beam'])
      made[name] = shown
        ? { position: from, scale: new Vector3(light, light, light) }
        : { ...HIDDEN, position: new Vector3(WIRE, 0, 0) }
    for (let i = 0; i < DOTS; i++) {
      const at = dotAt(i, phase)
      made[`dot-${i}`] = { position: path.getPointAt(at) }
    }
    return made
  }
  return { bodies, pose, frames: 100 }
}
