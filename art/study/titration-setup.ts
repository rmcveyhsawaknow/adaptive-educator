// A titration: a burette with a base over a beaker with an acid, a magnetic stirrer and a pH meter.
// The cut takes away the front half of the burette, the beaker, the liquid and the case of the stirrer.
import { CylinderGeometry, Quaternion, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, smoothPath, turned, workshop } from './parts.ts'
import { baseAt, cloudAt, dropAt, FULL, isPink, sampleAt, spinAt, tapAt } from './titration-setup-motion.ts'

const { PI } = Math
const COLORS = {
  glass: 0xdfeef2,
  base: 0x6fb2e2,
  acid: 0xe3eef0,
  pink: 0xf08cb8,
  steel: 0xaab2b8,
  dark: 0x2c3236,
  case: 0xe6e8e4,
  plate: 0x4b545b,
  tap: 0x2f6fae,
  bar: 0xf7f7f4,
  magnet: 0xb8342c,
  silver: 0xc9ced2,
  screen: 0x8fd3b0,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube, block } = workshop(tier)
  const cylinder = (r: number, h: number, sides = by(18, 40, 64)) => new CylinderGeometry(r, r, h, sides)
  /** The burette, and the electrode beside it */
  const [BX, EX] = [0.016, -0.02]
  const ROD = { x: 0.1, z: -0.052 }

  // --- Stand ---
  const stand = body('stand')
  stand(block(0.215, 0.012, 0.15, 0.004).translate(0.028, 0.0062, -0.005), 'paint', COLORS.plate)
  stand(cylinder(0.005, 0.56, by(10, 20, 32)).translate(ROD.x, 0.2925, ROD.z), 'machined', COLORS.steel)
  const holder = (name: string, y: number, x: number, r: number) => {
    const make = body('clamps', name)
    make(block(0.022, 0.02, 0.022, 0.003).translate(ROD.x, y, ROD.z), 'paint', COLORS.dark)
    make(bar([ROD.x - 0.011, y, ROD.z], [x, y, ROD.z], 0.0032), 'machined', COLORS.steel)
    make(bar([x, y, ROD.z - 0.0032], [x, y, -r - 0.001], 0.0032), 'machined', COLORS.steel)
    make(
      lathe(
        [
          [r, -0.006],
          [r + 0.0028, -0.006],
          [r + 0.0028, 0.006],
          [r, 0.006],
          [r, -0.006],
        ],
        by(18, 36, 60),
      ).translate(x, y, 0),
      'rubber',
      COLORS.dark,
    )
  }
  holder('upper-clamp', 0.43, BX, 0.0074)
  holder('lower-clamp', 0.208, EX, 0.0074)

  // --- Stirrer: a hollow case with a motor and a magnet ---
  const [LOW, TOP] = [0.0126, 0.056]
  const stirrer = body('stirrer')
  const [W, D, T] = [0.128, 0.112, 0.003]
  stirrer(block(W, T, D, 0.001).translate(0, LOW + T / 2, 0), 'paint', COLORS.case)
  stirrer(block(W, T, D, 0.001).translate(0, TOP - T / 2, 0), 'paint', COLORS.case)
  const tall = TOP - LOW - 2 * T - 0.0004
  const middle = (TOP + LOW) / 2
  for (const side of [1, -1]) {
    stirrer(block(T, tall, D, 0.0005).translate(side * (W / 2 - T / 2), middle, 0), 'paint', COLORS.case)
    stirrer(
      block(W - 2 * T - 0.0004, tall, T, 0.0005).translate(0, middle, side * (D / 2 - T / 2)),
      'paint',
      COLORS.case,
    )
  }
  const knob = cylinder(0.009, 0.01, by(14, 28, 44)).rotateX(PI / 2)
  stirrer(knob.translate(0.042, middle, D / 2 + 0.0052), 'plastic', COLORS.dark)
  const motor = body('motor')
  motor(cylinder(0.016, 0.019).translate(0, LOW + T + 0.0097, 0), 'machined', COLORS.steel)
  motor(
    cylinder(0.0025, 0.005, by(10, 16, 24)).translate(0, LOW + T + 0.0219, 0),
    'machined',
    COLORS.silver,
  )
  const magnet = body('magnet')
  magnet(block(0.044, 0.007, 0.012, 0.001), 'paint', COLORS.magnet)
  const MAGNET = LOW + T + 0.0282

  // --- Beaker, sample and stirring bar ---
  const FLOOR = TOP + 0.0024
  const [IN, OUT, RIM] = [0.0375, 0.0393, TOP + 0.082]
  body('beaker')(
    lathe([
      [0, TOP + 0.0003],
      [OUT - 0.002, TOP + 0.0003],
      [OUT, TOP + 0.0023],
      [OUT, RIM - 0.002],
      [OUT + 0.0014, RIM],
      [IN + 0.0006, RIM],
      [IN, RIM - 0.002],
      [IN, FLOOR],
      [0, FLOOR],
    ]),
    'glass',
    COLORS.glass,
  )
  const pour = () =>
    lathe([
      [0, 0],
      [IN - 0.0004, 0],
      [IN - 0.0004, 1],
      [0, 1],
    ])
  body('sample', 'clear-sample')(pour(), 'oil', COLORS.acid)
  body('sample', 'pink-sample')(pour(), 'oil', COLORS.pink)
  const stir = body('stir-bar')
  stir(cylinder(0.0034, 0.019, by(10, 20, 32)).rotateZ(PI / 2), 'plastic', COLORS.bar, { smooth: true })
  for (const side of [1, -1])
    stir(
      new SphereGeometry(0.0034, by(10, 20, 32), by(6, 12, 20)).translate(side * 0.0095, 0, 0),
      'plastic',
      COLORS.bar,
      { smooth: true },
    )
  body('pink-cloud')(
    new SphereGeometry(0.0085, by(12, 24, 36), by(8, 16, 24)).scale(1, 0.75, 1),
    'oil',
    COLORS.pink,
    { smooth: true },
  )

  // --- Burette, its base and its tap ---
  const [TIP, TAP, BODY] = [0.158, 0.186, 0.205]
  const burette = body('burette')
  const END = BODY + FULL + 0.03
  burette(
    lathe(
      [
        [0.0011, TIP],
        [0.0018, TIP],
        [0.0032, TAP - 0.0072],
        [0.0032, TAP + 0.0072],
        [0.0068, BODY],
        [0.0068, END],
        [0.0055, END],
        [0.0055, BODY + 0.001],
        [0.0018, TAP + 0.0072],
        [0.0018, TAP - 0.0072],
        [0.0011, TIP],
      ],
      by(16, 36, 60),
    ).translate(BX, 0, 0),
    'glass',
    COLORS.glass,
  )
  for (let i = 0; i <= 10; i++) {
    const y = BODY + 0.004 + (i / 10) * (FULL - 0.004)
    burette(
      lathe(
        [
          [0.00685, y],
          [0.0072, y],
          [0.0072, y + 0.0009],
          [0.00685, y + 0.0009],
          [0.00685, y],
        ],
        by(14, 30, 48),
      ).translate(BX, 0, 0),
      'plastic',
      COLORS.dark,
    )
  }
  body('base', 'base')(
    lathe(
      [
        [0, 0],
        [0.0052, 0],
        [0.0052, 1],
        [0, 1],
      ],
      by(14, 30, 48),
    ),
    'oil',
    COLORS.base,
  )
  // The neck above the tap and the tip under it are always full
  const still = body('base', 'base-below')
  still(
    lathe(
      [
        [0, TAP + 0.0066],
        [0.0016, TAP + 0.0073],
        [0.0051, BODY + 0.0012],
        [0, BODY + 0.0012],
      ],
      by(12, 24, 40),
    ).translate(BX, 0, 0),
    'oil',
    COLORS.base,
  )
  still(
    lathe(
      [
        [0, TIP + 0.0002],
        [0.0009, TIP + 0.0002],
        [0.0015, TAP - 0.0072],
        [0, TAP - 0.0066],
      ],
      by(12, 24, 40),
    ).translate(BX, 0, 0),
    'oil',
    COLORS.base,
  )
  const tap = body('tap')
  tap(cylinder(0.0062, 0.024, by(12, 26, 40)).rotateX(PI / 2), 'plastic', COLORS.tap)
  tap(block(0.034, 0.007, 0.005, 0.0015).translate(0, 0, 0.0148), 'plastic', COLORS.tap)
  body('drop')(
    new SphereGeometry(0.0024, by(10, 18, 28), by(8, 14, 22)).scale(1, 1.2, 1),
    'oil',
    COLORS.base,
    { smooth: true },
  )

  // --- Electrode and meter ---
  const [BULB, CAP] = [FLOOR + 0.02, 0.216]
  const electrode = body('electrode')
  electrode(
    lathe(
      [
        [0, BULB - 0.0052],
        [0.0032, BULB - 0.004],
        [0.0048, BULB],
        [0.004, BULB + 0.004],
        [0.006, BULB + 0.007],
        [0.006, CAP - 0.02],
        [0.0054, CAP - 0.02],
        [0.0054, BULB + 0.0074],
        [0.0034, BULB + 0.004],
        [0.0042, BULB],
        [0.0028, BULB - 0.0034],
        [0, BULB - 0.0045],
      ],
      by(14, 32, 52),
    ).translate(EX, 0, 0),
    'glass',
    COLORS.glass,
    { smooth: true },
  )
  electrode(cylinder(0.007, 0.026, by(14, 28, 44)).translate(EX, CAP - 0.007, 0), 'plastic', COLORS.dark)
  const wire = body('silver-wire')
  wire(bar([EX, BULB - 0.001, 0], [EX, CAP - 0.0205, 0], 0.0009), 'machined', COLORS.silver)
  const meter = body('meter')
  const MX = -0.15
  meter(block(0.084, 0.12, 0.03, 0.006).translate(MX, 0.0602, -0.02), 'plastic', COLORS.dark)
  meter(
    block(0.066, 0.04, 0.0012, 0.0004)
      .translate(0, 0.026, 0.0158)

      .translate(MX, 0.0602, -0.02),
    'spark',
    COLORS.screen,
  )
  for (const x of [-0.02, 0, 0.02])
    meter(
      block(0.013, 0.009, 0.003, 0.001)
        .translate(x, -0.022, 0.0168)

        .translate(MX, 0.0602, -0.02),
      'plastic',
      COLORS.steel,
    )
  meter(
    tube(
      smoothPath([
        [EX, CAP + 0.004, 0],
        [EX - 0.006, CAP + 0.024, 0],
        [EX - 0.045, CAP + 0.02, -0.004],
        [EX - 0.09, 0.17, -0.014],
        [MX + 0.01, 0.14, -0.02],
        [MX, 0.1195, -0.02],
      ]),
      0.0017,
    ),
    'rubber',
    COLORS.dark,
  )

  const place = (x: number, y: number, more: Omit<Pose, 'position'> = {}): Pose => ({
    position: new Vector3(x, y, 0),
    ...more,
  })
  const upright = (height: number) => ({ scale: new Vector3(1, height, 1) })
  const spin = (phase: number): Quaternion => turned('y', spinAt(phase))
  const pose = (phase: number) => {
    const level = sampleAt(phase)
    const fall = dropAt(phase)
    const cloud = cloudAt(phase)
    const liquid = place(0, FLOOR + 0.0002, upright(level))
    return {
      base: place(BX, BODY + 0.0014, upright(baseAt(phase))),
      'clear-sample': isPink(phase) ? HIDDEN : liquid,
      'pink-sample': isPink(phase) ? liquid : HIDDEN,
      tap: place(BX, TAP, { rotation: turned('z', tapAt(phase)) }),
      drop:
        fall === undefined
          ? HIDDEN
          : place(BX, TIP - 0.003 - fall * (TIP - 0.003 - FLOOR - level), { scale: new Vector3(1, 1, 1) }),
      'pink-cloud': cloud
        ? place(BX, FLOOR + level - 0.0075, { scale: new Vector3(cloud, cloud, cloud) })
        : HIDDEN,
      'stir-bar': place(0, FLOOR + 0.0042, { rotation: spin(phase) }),
      magnet: place(0, MAGNET, { rotation: spin(phase) }),
    }
  }
  return { bodies, pose, frames: by(120, 120, 240) }
}
