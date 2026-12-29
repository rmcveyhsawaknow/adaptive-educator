// A dynamic microphone on a stand, joined by a cable to a digital oscilloscope. The cut takes away the front half of the
// microphone and the front of the oscilloscope. Its screen stays. What moves is in sound-scope-motion.ts.
import {
  BoxGeometry,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './parts.ts'
import {
  AXIS,
  COIL,
  CREST,
  crestsAt,
  DIAPHRAGM,
  diaphragmAt,
  EACH,
  GROUPS,
  groupsAt,
  isDrawn,
  MAGNET,
  traceAt,
} from './sound-scope-motion.ts'

const { PI } = Math
const COLORS = {
  sound: 0x7fb2dd,
  grille: 0xa7afb5,
  mic: 0x2b3136,
  diaphragm: 0xe8dcb8,
  coil: 0xc7702f,
  magnet: 0x7d868d,
  pole: 0xb23a34,
  stand: 0x4a545b,
  cable: 0x24292e,
  case: 0xd9dcd6,
  foot: 0x33383c,
  board: 0x2f6d55,
  chip: 0x23282c,
  amplifier: 0x6a4a9c,
  converter: 0x2f6fc0,
  memory: 0xb07a1e,
  gold: 0xd8b04a,
  screen: 0x10181c,
  grid: 0x3b5058,
  trace: 0xffd23f,
  signal: 0xffd23f,
  knob: 0x5b656c,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, block, tube, extruded } = workshop(tier)
  /** Turned around the axis of the microphone, which runs along x. Its outline is a list of radius and x. */
  const along = (outline: readonly (readonly [number, number])[], sides?: number) =>
    lathe(outline, sides)
      .rotateZ(-PI / 2)
      .translate(0, AXIS, 0)
  const ringOf = (inner: number, outer: number, from: number, to: number) =>
    along([
      [inner, from],
      [outer, from],
      [outer, to],
      [inner, to],
      [inner, from],
    ])
  const sphere = (r: number) => new SphereGeometry(r, by(6, 10, 16), by(4, 7, 11))

  // --- Sound: crests that come from the left. All are drawn once, and move by one distance over and over.
  const sound = body('sound', 'sound', true)
  for (let i = 0; i < 3; i++)
    sound(
      new TorusGeometry(0.021, 0.0011, by(4, 7, 9), by(18, 36, 56))
        .rotateY(PI / 2)
        .translate(-0.28 + i * CREST, AXIS, 0),
      'spark',
      COLORS.sound,
    )

  // --- Microphone: grille, case, diaphragm, coil and magnet
  const grille = body('grille')
  const [ball, HEAD] = [0.024, -0.1655]
  const wire = (geometry: BufferGeometry) => grille(geometry, 'machined', COLORS.grille)
  const hoops = by(4, 7, 9)
  for (let i = 0; i < hoops; i++) {
    const a = 0.25 + (i / (hoops - 1)) * 1.55
    wire(
      new TorusGeometry(ball * Math.sin(a), 0.0005, by(3, 5, 6), by(14, 30, 48))
        .rotateY(PI / 2)
        .translate(HEAD - ball * Math.cos(a), AXIS, 0),
    )
  }
  const ribs = by(6, 12, 20)
  for (let i = 0; i < ribs; i++)
    wire(
      new TorusGeometry(ball, 0.0005, by(3, 5, 6), by(7, 14, 22), PI / 2 + 0.2)
        .rotateZ(PI / 2 - 0.2)
        .rotateX(((i + 0.5) / ribs) * 2 * PI)
        .translate(HEAD, AXIS, 0),
    )
  body('mic-case')(
    along([
      [0.0212, -0.162],
      [0.0245, -0.162],
      [0.0245, -0.155],
      [0.0205, -0.125],
      [0.0142, -0.085],
      [0.0142, -0.074],
      [0.0021, -0.074],
      [0.0021, -0.0755],
      [0.0125, -0.0765],
      [0.0125, -0.085],
      [0.0188, -0.1255],
      [0.0212, -0.154],
      [0.0212, -0.162],
    ]),
    'paint',
    COLORS.mic,
  )
  const holder = body('mic-case', 'holder')
  holder(ringOf(0.0176, 0.0212, -0.158, -0.1545), 'plastic', COLORS.chip)
  holder(ringOf(0.0176, 0.0212, -0.1628, -0.1617), 'plastic', COLORS.chip)
  holder(ringOf(0.0164, 0.0211, -0.147, -0.142), 'plastic', COLORS.chip)

  const X = DIAPHRAGM
  body('diaphragm')(
    along([
      [0, X - 0.0038],
      [0.005, X - 0.003],
      [0.0088, X],
      [0.0125, X - 0.0014],
      [0.0183, X],
      [0.0183, X + 0.0005],
      [0.0125, X - 0.0009],
      [0.0088, X + 0.0008],
      [0.005, X - 0.0024],
      [0, X - 0.0032],
    ]),
    'plastic',
    COLORS.diaphragm,
  )
  const coil = body('coil')
  coil(ringOf(COIL.inner, COIL.inner + 0.0003, COIL.from, COIL.to), 'plastic', COLORS.diaphragm)
  const turns = by(5, 8, 12)
  for (let i = 0; i < turns; i++)
    coil(
      new TorusGeometry((COIL.inner + COIL.outer) / 2 + 0.0002, 0.00035, by(4, 6, 8), by(18, 36, 56))
        .rotateY(PI / 2)
        .translate(COIL.to - 0.0005 - i * (0.0085 / turns), AXIS, 0),
      'machined',
      COLORS.coil,
    )
  // From the edge of the diaphragm, two wires run past the magnet to the cable, behind the cut.
  const leads = body('coil', 'leads')
  for (const side of [-1, 1]) {
    const out = (x: number, r: number): Point => [x, AXIS + side * r * 0.94, -r * 0.34]
    const lead = smoothPath([
      out(-0.1585, 0.0172),
      out(-0.13, 0.0172),
      out(-0.11, 0.0125),
      out(-0.09, 0.0065),
      out(-0.0745, 0.001),
    ])
    leads(tube(lead, 0.0004, by(8, 20, 30)), 'machined', COLORS.coil)
  }
  const magnet = body('magnet')
  magnet(
    along([
      [0, -0.1555],
      [MAGNET.pole, -0.1555],
      [MAGNET.pole, MAGNET.back],
      [0, MAGNET.back],
    ]),
    'paint',
    COLORS.pole,
  )
  magnet(
    along([
      [MAGNET.inner, MAGNET.front],
      [MAGNET.outer, MAGNET.front],
      [MAGNET.outer, MAGNET.back + 0.004],
      [0, MAGNET.back + 0.004],
      [0, MAGNET.back + 0.0002],
      [MAGNET.inner, MAGNET.back + 0.0002],
      [MAGNET.inner, MAGNET.front],
    ]),
    'machined',
    COLORS.magnet,
  )

  const stand = body('stand')
  stand(
    lathe([
      [0, 0],
      [0.036, 0],
      [0.036, 0.005],
      [0.03, 0.009],
      [0, 0.009],
    ]).translate(-0.107, 0, 0),
    'paint',
    COLORS.stand,
  )
  stand(bar([-0.107, 0.009, 0], [-0.107, AXIS - 0.0192, 0], 0.004), 'machined', COLORS.stand)
  stand(ringOf(0.0186, 0.0206, -0.112, -0.102), 'paint', COLORS.stand)

  // --- Cable
  const way: Point[] = [
    [-0.0745, AXIS, 0],
    [-0.055, AXIS - 0.004, 0],
    [-0.035, 0.07, -0.01],
    [-0.02, 0.026, -0.022],
    [0.002, 0.026, -0.03],
    [0.0165, 0.034, -0.03],
  ]
  const path = smoothPath(way)
  body('cable')(tube(path, 0.0021, by(14, 40, 70)), 'rubber', COLORS.cable)
  body('cable')(bar([0.008, 0.034, -0.03], [0.0238, 0.034, -0.03], 0.0052), 'machined', COLORS.magnet)

  // --- Oscilloscope: case, screen and the board with its chips
  const [LEFT, RIGHT, LOW, TOP, BACK, FRONT] = [0.02, 0.21, 0.012, 0.135, -0.085, 0.02]
  const box = body('case')
  const [cx, cy] = [(LEFT + RIGHT) / 2, (LOW + TOP) / 2]
  const outline = (w: number, h: number) => {
    const made = new Shape()
    made.moveTo(-w / 2, -h / 2)
    made.lineTo(w / 2, -h / 2)
    made.lineTo(w / 2, h / 2)
    made.lineTo(-w / 2, h / 2)
    made.closePath()
    return made
  }
  const hole = (x: number, y: number, w: number, h: number) => {
    const made = new Path()
    made.moveTo(x - w / 2, y - h / 2)
    made.lineTo(x - w / 2, y + h / 2)
    made.lineTo(x + w / 2, y + h / 2)
    made.lineTo(x + w / 2, y - h / 2)
    made.closePath()
    return made
  }
  const [WIDE, HIGH] = [RIGHT - LEFT, TOP - LOW]
  const walls = outline(WIDE, HIGH)
  walls.holes.push(hole(0, 0, WIDE - 0.005, HIGH - 0.005))
  box(extruded(walls, FRONT - BACK).translate(cx, cy, (FRONT + BACK) / 2), 'paint', COLORS.case)
  box(
    block(WIDE - 0.0052, HIGH - 0.0052, 0.0025, 0.0005).translate(cx, cy, BACK + 0.0013),
    'paint',
    COLORS.case,
  )
  const SCREEN = { x: 0.08, y: 0.09, w: 0.094, h: 0.064 }
  const front = outline(WIDE - 0.0052, HIGH - 0.0052)
  front.holes.push(hole(SCREEN.x - cx, SCREEN.y - cy, SCREEN.w + 0.001, SCREEN.h + 0.001))
  box(extruded(front, 0.0025).translate(cx, cy, FRONT - 0.0013), 'paint', COLORS.case)
  for (const x of [LEFT + 0.02, RIGHT - 0.02])
    for (const z of [BACK + 0.015, -0.012])
      body('case')(bar([x, 0, z], [x, LOW, z], 0.006), 'rubber', COLORS.foot)
  const knobs = body('knobs')
  for (const [x, y, r] of [
    [0.156, 0.108, 0.0095],
    [0.187, 0.108, 0.0095],
    [0.156, 0.075, 0.0095],
    [0.187, 0.075, 0.0065],
  ] as const) {
    knobs(bar([x, y, FRONT], [x, y, FRONT + 0.009], r, r * 0.9, by(12, 24, 36)), 'plastic', COLORS.knob)
    knobs(
      new BoxGeometry(0.0012, r * 0.8, 0.0006).translate(x, y + r * 0.45, FRONT + 0.0093),
      'plastic',
      COLORS.case,
    )
  }

  const board = body('board')
  const PLATE = -0.03
  board(block(0.176, 0.106, 0.0016, 0.0003).translate(cx, cy, PLATE), 'plastic', COLORS.board)
  for (const x of [LEFT + 0.012, RIGHT - 0.012])
    for (const y of [LOW + 0.014, TOP - 0.014])
      board(bar([x, y, BACK + 0.0026], [x, y, PLATE - 0.0008], 0.0022), 'machined', COLORS.magnet)
  const ROW = 0.036
  const lane = (from: number, to: number) =>
    board(
      new BoxGeometry(to - from, 0.0012, 0.0004).translate((from + to) / 2, ROW, PLATE + 0.001),
      'machined',
      COLORS.gold,
    )
  const chip = (part: string, x: number, color: number, w = 0.02) => {
    const add = body(part)
    add(block(w, 0.016, 0.005, 0.0006).translate(x, ROW, PLATE + 0.0034), 'plastic', color)
    const legs = by(4, 6, 8)
    for (let i = 0; i < legs; i++)
      for (const side of [-1, 1])
        add(
          new BoxGeometry(0.0011, 0.003, 0.0008).translate(
            x + ((i + 0.5) / legs - 0.5) * (w - 0.002),
            ROW + side * 0.0093,
            PLATE + 0.0013,
          ),
          'plastic',
          COLORS.magnet,
        )
  }
  lane(0.0236, 0.046)
  lane(0.066, 0.088)
  lane(0.108, 0.13)
  lane(0.15, 0.172)
  chip('amplifier', 0.056, COLORS.amplifier)
  chip('converter', 0.098, COLORS.converter)
  chip('memory', 0.14, COLORS.memory)
  chip('processor', 0.184, COLORS.chip, 0.024)

  const screen = body('screen')
  const FACE = 0.0165
  screen(
    block(SCREEN.w, SCREEN.h, 0.005, 0.0008).translate(SCREEN.x, SCREEN.y, FACE - 0.0026),
    'plastic',
    COLORS.screen,
  )
  for (const x of [SCREEN.x - 0.036, SCREEN.x + 0.036])
    screen(
      bar([x, SCREEN.y + 0.02, PLATE + 0.0009], [x, SCREEN.y + 0.02, FACE - 0.005], 0.002),
      'machined',
      COLORS.magnet,
    )
  const SQUARE = 0.0085
  for (let i = -5; i <= 5; i++)
    screen(
      new BoxGeometry(0.0003, 7 * SQUARE, 0.0002).translate(SCREEN.x + i * SQUARE, SCREEN.y, FACE + 0.0001),
      'spark',
      COLORS.grid,
    )
  for (let i = 0; i <= 7; i++)
    screen(
      new BoxGeometry(10 * SQUARE, 0.0003, 0.0002).translate(
        SCREEN.x,
        SCREEN.y + (i - 3.5) * SQUARE,
        FACE + 0.0001,
      ),
      'spark',
      COLORS.grid,
    )
  /** A place on the screen, across from 0 to 1 */
  const spot = (across: number): Point => [
    SCREEN.x + (across - 0.5) * 10 * SQUARE,
    SCREEN.y + 2.5 * SQUARE * traceAt(across),
    FACE + 0.0008,
  ]
  const many = GROUPS * EACH
  for (let g = 0; g < GROUPS; g++) {
    const add = body('points', `points-${g}`, true)
    for (let i = 0; i < EACH; i++)
      add(sphere(0.0011).translate(...spot((g * EACH + i + 0.5) / many)), 'spark', COLORS.trace)
  }
  const line = body('trace', 'trace', true)
  const fine = by(40, 80, 120)
  for (let i = 0; i < fine; i++)
    line(bar(spot(i / fine), spot((i + 1) / fine), 0.0005, 0.0005, by(3, 5, 6)), 'spark', COLORS.trace)

  // --- The signal on its way, drawn as dots
  const DOTS = 3
  for (let i = 0; i < DOTS; i++) body('signal', `signal-${i}`, true)(sphere(0.0036), 'spark', COLORS.signal)
  for (let i = 0; i < DOTS; i++) body('signal', `inside-${i}`, true)(sphere(0.0016), 'spark', COLORS.signal)

  const pose = (phase: number) => {
    const swing: Pose = { position: new Vector3(diaphragmAt(phase), 0, 0) }
    const poses: Record<string, Pose> = {
      sound: { position: new Vector3(crestsAt(phase), 0, 0) },
      diaphragm: swing,
      coil: swing,
    }
    const shown = groupsAt(phase)
    const on: Pose = { scale: new Vector3(1, 1, 1) }
    for (let g = 0; g < GROUPS; g++) poses[`points-${g}`] = g < shown ? on : HIDDEN
    poses.trace = isDrawn(phase) ? on : HIDDEN
    for (let i = 0; i < DOTS; i++) {
      const t = (4 * phase + i / DOTS) % 1
      poses[`signal-${i}`] = {
        position: path.getPointAt(Math.min(0.88, t * 0.88)),
        scale: new Vector3(1, 1, 1),
      }
      poses[`inside-${i}`] = {
        position: new Vector3(0.028 + t * 0.148, ROW, PLATE + 0.0088),
        scale: new Vector3(1, 1, 1).multiplyScalar(0.028 + t * 0.148 < 0.056 ? 0.7 : 1.5),
      }
    }
    return poses
  }
  return { bodies, pose, frames: by(120, 180, 240) }
}
