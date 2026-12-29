// A microcontroller on a circuit board, with a sensor on its left and a load on its right. The cut takes away the black
// top of the chip. When each part works is in controller-board-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CurvePath,
  CylinderGeometry,
  LineCurve3,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, vector, workshop, type Point } from './parts.ts'
import {
  dotAt,
  DOTS,
  DRIVE,
  FRAMES,
  isLit,
  isWithin,
  levelAt,
  LIT,
  turnsAt,
  type Block,
} from './controller-board-motion.ts'

const { PI } = Math
const COLORS = {
  board: 0x1f5f8a,
  trace: 0xbfe0f0,
  load: 0xd98a3a,
  lid: 0x23272c,
  frame: 0x3a4048,
  pin: 0xb9c0c7,
  pad: 0xc9a24a,
  gold: 0xe0b548,
  silicon: 0x7f8fb0,
  strip: 0x2a2f35,
  hole: 0xc9a24a,
  can: 0xc4cad0,
  regulator: 0x2d2a33,
  tab: 0xaab2ba,
  button: 0xc23b33,
  sensor: 0xe4e7ea,
  tube: 0xd6ecf7,
  water: 0x2f8fdc,
  transistor: 0x33302c,
  diode: 0x1f1f22,
  band: 0xe8ebee,
  motor: 0xb4bcc4,
  disk: 0xe8b93a,
  mark: 0x23272c,
  terminal: 0x2f8a55,
  dot: 0xd23f9d,
  arrow: 0xd63a2e,
  stand: 0x8a6b4a,
}
/** The blocks on the silicon: middle, size and color. */
export const BLOCKS: Record<
  Block,
  { at: readonly [number, number]; size: readonly [number, number]; color: number; lit: number }
> = {
  converter: { at: [-0.0165, 0], size: [0.011, 0.028], color: 0x2f6fb0, lit: 0x6fc3ff },
  processor: { at: [0, 0.0005], size: [0.018, 0.016], color: 0xc9762a, lit: 0xffc266 },
  memories: { at: [0, 0.0155], size: [0.018, 0.01], color: 0x7a4fb5, lit: 0xcfa4ff },
  timer: { at: [0.0165, 0], size: [0.011, 0.028], color: 0x2f8a55, lit: 0x7dffab },
  watchdog: { at: [0, -0.0145], size: [0.018, 0.009], color: 0xa3323c, lit: 0xff6a5c },
}
type Spot = readonly [x: number, y: number]
const [WIDE, HIGH] = [0.38, 0.23]
/** Heights above the back of the board: its face, the seat of the silicon, and the top of the chip */
const [FACE, SEAT, TOP] = [0.004, 0.0084, 0.0146]
const CHIP: Spot = [-0.022, 0.012]
const HALF = 0.041
const TUBE: Spot = [-0.156, 0.03]
const TUBE_HIGH = 0.13
const TUBE_Z = 0.022
const INPUT = -0.098
const OUTPUT = 0.055
const TRANSISTOR: Spot = [0.092, -0.052]
const DIODE: Spot = [0.105, 0.03]
const MOTOR: Spot = [0.15, 0.03]
const SUPPLY: Spot = [0.128, 0.09]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, block, bar } = workshop(tier)
  const round = by(12, 28, 44)
  const slab = (w: number, h: number, from: number, to: number, x: number, y: number) =>
    new BoxGeometry(w, h, to - from).translate(x, y, (from + to) / 2)
  /** A round body that points at the viewer. */
  const drum = (radius: number, from: number, to: number, x: number, y: number, sides = round) =>
    new CylinderGeometry(radius, radius, to - from, sides).rotateX(PI / 2).translate(x, y, (from + to) / 2)

  // --- Board and stand ---
  body('board')(block(WIDE, HIGH, FACE, 0.006).translate(0, 0, FACE / 2), 'plastic', COLORS.board)
  const stand = body('stand')
  stand(block(0.28, 0.014, 0.1, 0.003).translate(0, -HIGH / 2 - 0.0074, 0), 'wood', COLORS.stand)
  for (const x of [-0.09, 0.09])
    stand(block(0.014, 0.15, 0.01, 0.002).translate(x, -HIGH / 2 + 0.075, -0.0055), 'wood', COLORS.stand)

  // --- Wires on the board ---
  const wires = (name: string, color: number, wide: number) => {
    const add = body(name)
    return (points: readonly Spot[]) => {
      for (let i = 1; i < points.length; i++) {
        const [[a, b], [c, d]] = [points[i - 1]!, points[i]!]
        add(
          slab(
            Math.abs(c - a) + wide,
            Math.abs(d - b) + wide,
            FACE + 0.0001,
            FACE + 0.0008,
            (a + c) / 2,
            (b + d) / 2,
          ),
          'paint',
          color,
        )
      }
    }
  }
  const SENSE: readonly Spot[] = [
    [TUBE[0], TUBE[1] - TUBE_HIGH / 2 - 0.012],
    [-0.12, TUBE[1] - TUBE_HIGH / 2 - 0.012],
    [-0.12, CHIP[1]],
    [CHIP[0] - HALF - 0.006, CHIP[1]],
  ]
  const PULSE: readonly Spot[] = [
    [CHIP[0] + HALF + 0.006, CHIP[1]],
    [0.071, CHIP[1]],
    [0.071, TRANSISTOR[1]],
    [TRANSISTOR[0] - 0.012, TRANSISTOR[1]],
  ]
  const signal = wires('signal-wires', COLORS.trace, 0.0022)
  signal(SENSE)
  signal(PULSE)
  // The crystal, the button and the regulator each have their own way to the chip.
  for (const x of [-0.006, 0.006])
    signal([
      [CHIP[0] + x, CHIP[1] - HALF - 0.005],
      [CHIP[0] + x, -0.062],
    ])
  signal([
    [CHIP[0] - 0.025, CHIP[1] - HALF - 0.005],
    [CHIP[0] - 0.025, -0.09],
    [-0.085, -0.09],
  ])
  signal([
    [CHIP[0], CHIP[1] + HALF + 0.005],
    [CHIP[0], 0.09],
    [-0.07, 0.09],
  ])
  const load = wires('load-wires', COLORS.load, 0.006)
  /** From the supply through the motor and the transistor, back to the supply. */
  load([
    [SUPPLY[0] - 0.009, SUPPLY[1]],
    [SUPPLY[0] - 0.009, 0.062],
    [DIODE[0], 0.062],
    [DIODE[0], 0.056],
  ])
  // The trace stops under the diode, or it would lead the current past the motor
  load([
    [DIODE[0], 0.004],
    [DIODE[0], -0.012],
    [MOTOR[0], -0.012],
    [MOTOR[0], 0.01],
  ])
  load([
    [DIODE[0], 0.062],
    [MOTOR[0], 0.062],
    [MOTOR[0], 0.05],
  ])
  load([
    [DIODE[0], -0.012],
    [DIODE[0], TRANSISTOR[1] + 0.01],
  ])
  load([
    [TRANSISTOR[0] + 0.012, TRANSISTOR[1]],
    [0.182, TRANSISTOR[1]],
    [0.182, SUPPLY[1]],
    [SUPPLY[0] + 0.009, SUPPLY[1]],
  ])

  // --- The chip ---
  const [cx, cy] = CHIP
  const chip = body('chip')
  chip(block(2 * HALF, 2 * HALF, 0.0016, 0.002).translate(cx, cy, FACE + 0.0017), 'plastic', COLORS.lid)
  const threads = body('gold-wires')
  const PINS = by(7, 10, 10)
  for (const side of [0, 1, 2, 3]) {
    const place = (along: number, out: number): Spot => {
      const [x, y] = [
        [along, out],
        [out, along],
        [along, -out],
        [-out, along],
      ][side]! as [number, number]
      return [cx + x, cy + y]
    }
    const lying = side % 2 === 0
    const [rx, ry] = place(0, HALF - 0.0015)
    chip(
      slab(lying ? 2 * HALF : 0.003, lying ? 0.003 : 2 * HALF - 0.006, SEAT - 0.004, SEAT, rx, ry),
      'plastic',
      COLORS.frame,
    )
    for (let i = 0; i < PINS; i++) {
      const along = (i - (PINS - 1) / 2) * (tier === 'low' ? 0.0105 : 0.0074)
      const leg = (from: number, to: number, w: number, z0: number, z1: number, color: number) => {
        const [x, y] = place(along, (from + to) / 2)
        chip(slab(lying ? w : to - from, lying ? to - from : w, z0, z1, x, y), 'plastic', color)
      }
      leg(HALF + 0.0001, HALF + 0.003, 0.0028, FACE + 0.002, FACE + 0.0032, COLORS.pin)
      leg(HALF + 0.003, HALF + 0.0062, 0.0028, FACE + 0.0009, FACE + 0.0032, COLORS.pin)
      leg(HALF - 0.0078, HALF - 0.0034, 0.0028, SEAT - 0.004, SEAT - 0.002, COLORS.pad)
      const near = place(along * 0.62, 0.0232)
      const far = place(along, HALF - 0.0056)
      const middle = place(along * 0.74, 0.0275)
      threads(
        tube(
          smoothPath([
            [near[0], near[1], SEAT - 0.0004],
            [middle[0], middle[1], SEAT + 0.0014],
            [far[0], far[1], SEAT - 0.0021],
          ]),
          0.00042,
          by(3, 12, 20),
          by(3, 5, 7),
        ),
        'brass',
        COLORS.gold,
      )
    }
  }
  body('silicon')(
    slab(0.049, 0.049, SEAT - 0.0058 + 0.0004, SEAT - 0.0006, cx, cy),
    'plastic',
    COLORS.silicon,
  )
  for (const [id, { at, size, color, lit }] of Object.entries(BLOCKS)) {
    body(id)(slab(size[0], size[1], SEAT - 0.0005, SEAT + 0.0002, cx + at[0], cy + at[1]), 'plastic', color)
    body(id, `${id}-lit`, true)(
      new BoxGeometry(size[0] + 0.001, size[1] + 0.001, 0.0012).translate(cx + at[0], cy + at[1], 0),
      'spark',
      lit,
    )
  }
  const lid = body('chip-top')
  lid(
    block(2 * HALF, 2 * HALF, TOP - SEAT - 0.0004, 0.002).translate(cx, cy, (TOP + SEAT + 0.0004) / 2),
    'plastic',
    COLORS.lid,
  )
  lid(
    drum(0.0026, TOP + 0.0001, TOP + 0.0005, cx - 0.033, cy + 0.033, by(10, 18, 26)),
    'plastic',
    COLORS.band,
  )

  // --- Rows of pins for the wires from outside ---
  const strips = body('pin-rows')
  for (const x of [INPUT, OUTPUT]) {
    strips(block(0.011, 0.084, 0.0085, 0.001).translate(x, cy, FACE + 0.0052), 'plastic', COLORS.strip)
    for (let i = 0; i < 8; i++)
      strips(
        slab(0.0044, 0.0044, FACE + 0.0095, FACE + 0.0101, x, cy + (i - 3.5) * 0.0101),
        'plastic',
        COLORS.hole,
      )
  }

  // --- What the chip needs to run ---
  const crystal = body('crystal')
  crystal(block(0.026, 0.012, 0.007, 0.006).translate(cx, -0.066, FACE + 0.0042), 'machined', COLORS.can)
  const regulator = body('regulator')
  regulator(
    block(0.024, 0.018, 0.007, 0.001).translate(-0.08, 0.086, FACE + 0.0046),
    'plastic',
    COLORS.regulator,
  )
  regulator(slab(0.019, 0.008, FACE + 0.0002, FACE + 0.003, -0.08, 0.099), 'plastic', COLORS.tab)
  for (const x of [-0.087, -0.08, -0.073])
    regulator(slab(0.003, 0.007, FACE + 0.0002, FACE + 0.0022, x, 0.0735), 'plastic', COLORS.tab)
  const button = body('reset-button')
  button(block(0.02, 0.02, 0.006, 0.001).translate(-0.092, -0.09, FACE + 0.0033), 'plastic', COLORS.can)
  button(drum(0.0062, FACE + 0.0064, FACE + 0.0105, -0.092, -0.09), 'plastic', COLORS.button)

  // --- The sensor: a tube with water ---
  const [tx, ty] = TUBE
  const foot = ty - TUBE_HIGH / 2
  const sensor = body('level-sensor')
  sensor(
    block(0.036, 0.024, 0.03, 0.002).translate(tx, foot - 0.0125, FACE + 0.0153),
    'plastic',
    COLORS.sensor,
  )
  sensor(
    block(0.03, 0.007, 0.028, 0.002).translate(tx, ty + TUBE_HIGH / 2 + 0.004, TUBE_Z - 0.003),
    'plastic',
    COLORS.sensor,
  )
  body('level-sensor', 'tube', true)(
    new CylinderGeometry(0.0125, 0.0125, TUBE_HIGH, round, 1, true).translate(tx, ty, TUBE_Z),
    'glass',
    COLORS.tube,
  )
  body('water')(
    new CylinderGeometry(0.0108, 0.0108, 1, round).translate(0, 0.5, 0),
    'plastic',
    COLORS.water,
  )

  // --- The load and its switch ---
  const [sx, sy] = TRANSISTOR
  const transistor = body('transistor')
  transistor(
    block(0.024, 0.022, 0.009, 0.001).translate(sx, sy, FACE + 0.0056),
    'plastic',
    COLORS.transistor,
  )
  transistor(
    block(0.024, 0.012, 0.0032, 0.001).translate(sx, sy - 0.0175, FACE + 0.0025),
    'plastic',
    COLORS.tab,
  )
  transistor(
    drum(0.0032, FACE + 0.0042, FACE + 0.0046, sx, sy - 0.0185, by(10, 18, 26)),
    'plastic',
    COLORS.strip,
  )
  const diode = body('diode')
  const DZ = FACE + 0.0068
  diode(
    bar([DIODE[0], DIODE[1] - 0.011, DZ], [DIODE[0], DIODE[1] + 0.011, DZ], 0.0055, 0.0055, by(10, 20, 30)),
    'plastic',
    COLORS.diode,
  )
  diode(
    bar(
      [DIODE[0], DIODE[1] + 0.0055, DZ],
      [DIODE[0], DIODE[1] + 0.0085, DZ],
      0.0058,
      0.0058,
      by(10, 20, 30),
    ),
    'plastic',
    COLORS.band,
  )
  for (const s of [-1, 1])
    diode(
      bar(
        [DIODE[0], DIODE[1] + s * 0.011, DZ],
        [DIODE[0], DIODE[1] + s * 0.026, FACE + 0.001],
        0.0013,
        0.0013,
        by(5, 8, 12),
      ),
      'plastic',
      COLORS.pin,
    )
  const [mx, my] = MOTOR
  const motor = body('motor')
  motor(drum(0.025, FACE + 0.0012, FACE + 0.03, mx, my), 'plastic', COLORS.motor)
  motor(drum(0.009, FACE + 0.03, FACE + 0.033, mx, my), 'plastic', COLORS.frame)
  motor(drum(0.0028, FACE + 0.033, FACE + 0.0365, mx, my, by(8, 16, 24)), 'plastic', COLORS.pin)
  const disk = body('motor', 'disk')
  disk(drum(0.019, 0.0365, 0.0395, 0, 0), 'plastic', COLORS.disk)
  for (const s of [-1, 1]) disk(slab(0.004, 0.009, 0.0395, 0.0403, 0, s * 0.0115), 'plastic', COLORS.mark)
  const supply = body('supply')
  supply(
    block(0.036, 0.017, 0.015, 0.001).translate(SUPPLY[0], SUPPLY[1] + 0.0045, FACE + 0.0086),
    'plastic',
    COLORS.terminal,
  )
  for (const s of [-1, 1])
    supply(
      drum(0.0045, FACE + 0.0162, FACE + 0.0172, SUPPLY[0] + s * 0.009, SUPPLY[1] + 0.0045, by(10, 18, 26)),
      'plastic',
      COLORS.can,
    )

  // --- What moves: dots for the signals, and arrows for the large current ---
  for (let i = 0; i < DOTS; i++)
    body('signals', `dot-${i}`, true)(
      new SphereGeometry(0.0042, by(8, 14, 20), by(5, 10, 14)),
      'spark',
      COLORS.dot,
    )
  const arrows = body('load-current', 'load-current', true)
  const arrow = (x: number, y: number, way: 'up' | 'down' | 'left' | 'right') => {
    const angle = { up: 0, down: PI, left: PI / 2, right: -PI / 2 }[way]
    for (const piece of [
      new CylinderGeometry(0.0019, 0.0019, 0.011, by(6, 12, 18)).translate(0, -0.0045, 0),
      new ConeGeometry(0.0052, 0.009, by(8, 16, 24)).translate(0, 0.0055, 0),
    ])
      arrows(piece.rotateZ(angle).translate(x, y, 0), 'spark', COLORS.arrow)
  }
  arrow(SUPPLY[0] - 0.009, 0.074, 'down')
  arrow(0.131, 0.062, 'right')
  arrow(0.131, -0.012, 'left')
  arrow(DIODE[0], -0.028, 'down')
  arrow(0.142, sy, 'right')
  arrow(0.182, 0.0, 'up')

  const way = (spots: readonly Spot[]) => {
    const path = new CurvePath<Vector3>()
    // Over the rows of pins, the dots have to pass in front of them
    const points = spots.map(([x, y]): Point => [x, y, FACE + 0.0155])
    for (let i = 1; i < points.length; i++)
      path.add(new LineCurve3(vector(points[i - 1]!), vector(points[i]!)))
    return path
  }
  const ways = { sense: way(SENSE), pulse: way(PULSE) }
  const SHOWN = new Vector3(1, 1, 1)
  const show = (shown: boolean, z: number): Pose => ({
    position: new Vector3(0, 0, z),
    scale: shown ? SHOWN : HIDDEN.scale!,
  })
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {
      water: {
        position: new Vector3(tx, foot + 0.0005, TUBE_Z),
        scale: new Vector3(1, levelAt(phase) * TUBE_HIGH, 1),
      },
      disk: { position: new Vector3(mx, my, FACE), rotation: turned('z', -turnsAt(phase) * 2 * PI) },
      'load-current': show(isWithin(DRIVE, phase), FACE + 0.0062),
    }
    for (const id of Object.keys(LIT) as Block[]) made[`${id}-lit`] = show(isLit(id, phase), SEAT + 0.0002)
    for (let i = 0; i < DOTS; i++) {
      const dot = dotAt(i, phase)
      made[`dot-${i}`] = {
        position: ways[dot.id].getPointAt(dot.along),
        scale: dot.seen ? SHOWN : HIDDEN.scale!,
      }
    }
    return made
  }
  const jumps = [...Object.values(LIT).flat(), ...DRIVE]
  return {
    bodies,
    pose,
    frames: FRAMES,
    jumps: [...new Set(jumps)].map((t) => Math.round(t * FRAMES) / FRAMES),
  }
}
