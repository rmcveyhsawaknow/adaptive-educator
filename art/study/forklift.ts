// A sit-down counterbalance forklift with a load, one tenth of its size. The forks point to the right. The cut takes
// away the near half of its body. How it moves is in forklift-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { turned, workshop, type Point } from './parts.ts'
import {
  balanceAt,
  FRAMES,
  frontTurnAt,
  HALF_TRACK,
  INCH,
  leanAt,
  liftAt,
  loadAt,
  loadLiftAt,
  PIVOT,
  REAR,
  rearTurnAt,
  steerAt,
  TRUCK,
  WHEEL,
} from './forklift-motion.ts'

const { PI, cos, sin } = Math
const COLORS = {
  body: 0xe2a11f,
  iron: 0x4b5259,
  dark: 0x33393f,
  steel: 0xa9b1b7,
  chrome: 0xd3dade,
  battery: 0x5f7f98,
  cap: 0xc8402f,
  tire: 0x23272b,
  rim: 0xd9d4c6,
  seat: 0x2e3338,
  belt: 0xc8402f,
  pallet: 0xb98a4e,
  carton: 0xcfa671,
  tape: 0xe9d9b4,
  floor: 0x9aa3a8,
  triangle: 0x2f8f6b,
  own: 0x2f6fae,
  load: 0xe07b1f,
  both: 0xc4262e,
}
const AXLE = REAR * INCH

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, bar, block } = workshop(tier)
  const box = (x: number, y: number, z: number, at: Point) => new BoxGeometry(x, y, z).translate(...at)
  /** An outline in x and y, made as wide as the truck asks. */
  const slab = (points: readonly (readonly [number, number])[], wide: number, round = 0.001) => {
    const shape = new Shape()
    points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
    shape.closePath()
    return extruded(shape, wide, round)
  }

  // --- Floor with the triangle between the three points that carry the truck ---
  const floor = body('support-triangle', 'floor')
  floor(box(0.42, 0.006, 0.17, [-0.02, -0.0036, 0]), 'paint', COLORS.floor)
  const triangle = body('support-triangle', 'triangle', true)
  {
    const shape = new Shape()
    shape.moveTo(0, HALF_TRACK)
    shape.lineTo(0, -HALF_TRACK)
    shape.lineTo(AXLE, 0)
    shape.closePath()
    triangle(
      extruded(shape, 0.0008)
        .rotateX(PI / 2)
        .translate(0, 0.0002, 0),
      'plastic',
      COLORS.triangle,
    )
  }

  // --- Body: frame, side panels, hood and dashboard. Closed solids that leave room for battery and axles ---
  const shell = body('body', 'body')
  for (const side of [-1, 1]) {
    shell(
      slab(
        [
          [-0.123, 0.022],
          [-0.042, 0.022],
          [-0.042, 0.05],
          [-0.052, 0.098],
          [-0.123, 0.098],
        ],
        0.004,
      ).translate(0, 0, side * 0.046),
      'paint',
      COLORS.body,
    )
    // Fender around the front wheel
    const round = Array.from({ length: 19 }, (_, i) => ((170 - i * 6) * PI) / 180)
    const at = (r: number, a: number) => [r * cos(a), WHEEL.front + r * sin(a)] as const
    shell(
      slab(
        [...round.map((a) => at(0.0425, a)), ...round.reverse().map((a) => at(0.0375, a))],
        0.0225,
      ).translate(0, 0, side * 0.0468),
      'paint',
      COLORS.body,
    )
    // What holds the tilt cylinder
    shell(box(0.006, 0.0208, 0.012, [-0.03, 0.0324, side * 0.029]), 'paint', COLORS.iron)
  }
  shell(block(0.076, 0.004, 0.096, 0.0015).translate(-0.085, 0.1005, 0), 'paint', COLORS.dark)
  // Floor plate and dashboard in front of the seat
  shell(box(0.058, 0.003, 0.07, [-0.0105, 0.0585, 0]), 'paint', COLORS.dark)
  shell(
    slab(
      [
        [0.006, 0.0605],
        [0.018, 0.0605],
        [0.018, 0.094],
        [0.01, 0.098],
      ],
      0.07,
    ),
    'paint',
    COLORS.body,
  )
  shell(box(0.1505, 0.005, 0.05, [-0.04725, 0.0195, 0]), 'paint', COLORS.iron)

  // --- Counterweight: one block of cast iron, with room for the rear wheels ---
  const weight = body('counterweight', 'counterweight')
  weight(
    slab(
      [
        [-0.211, 0.024],
        [-0.1845, 0.024],
        [-0.1845, 0.059],
        [-0.1255, 0.059],
        [-0.1255, 0.104],
        [-0.196, 0.104],
        [-0.209, 0.094],
        [-0.213, 0.06],
      ],
      0.1,
      0.003,
    ),
    'paint',
    COLORS.iron,
  )

  // --- Battery ---
  const battery = body('battery', 'battery')
  battery(block(0.066, 0.055, 0.082, 0.0015).translate(-0.0875, 0.05, 0), 'paint', COLORS.battery)
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 3; k++) {
      const [x, z] = [-0.0875 + (i - 1.5) * 0.016, (k - 1) * 0.026]
      battery(box(0.0135, 0.006, 0.022, [x, 0.0805, z]), 'paint', COLORS.dark)
      battery(
        new CylinderGeometry(0.0024, 0.0024, 0.003, by(6, 12, 18)).translate(x, 0.085, z),
        'paint',
        COLORS.cap,
      )
    }

  // --- Overhead guard ---
  const guard = body('overhead-guard', 'guard')
  for (const side of [-1, 1]) {
    guard(bar([0.0145, 0.0985, side * 0.034], [-0.012, 0.206, side * 0.038], 0.0028), 'paint', COLORS.dark)
    guard(bar([-0.133, 0.105, side * 0.04], [-0.117, 0.206, side * 0.038], 0.0028), 'paint', COLORS.dark)
    guard(bar([-0.0135, 0.207, side * 0.038], [-0.1185, 0.207, side * 0.038], 0.003), 'paint', COLORS.dark)
  }
  for (let i = 0; i < 8; i++)
    guard(box(0.004, 0.0035, 0.07, [-0.0145 - i * 0.0146, 0.207, 0]), 'paint', COLORS.dark)

  // --- Seat with its belt, and the steering wheel ---
  const seat = body('seat', 'seat')
  seat(block(0.042, 0.013, 0.044, 0.005).translate(-0.082, 0.1095, 0), 'rubber', COLORS.seat)
  seat(
    block(0.011, 0.052, 0.042, 0.005).applyQuaternion(turned('z', 0.16)).translate(-0.1075, 0.139, 0),
    'rubber',
    COLORS.seat,
  )
  // The belt lies across the seat, over both edges
  seat(box(0.005, 0.0014, 0.046, [-0.088, 0.1169, 0]), 'rubber', COLORS.belt)
  for (const side of [-1, 1])
    seat(box(0.005, 0.0115, 0.0014, [-0.088, 0.1119, side * 0.0229]), 'rubber', COLORS.belt)
  seat(bar([0.0095, 0.097, 0], [-0.014, 0.118, 0], 0.0024), 'rubber', COLORS.seat)
  seat(
    new TorusGeometry(0.0155, 0.0019, by(6, 10, 14), by(14, 28, 44))
      .applyQuaternion(
        new Quaternion().setFromUnitVectors(
          new Vector3(0, 0, 1),
          new Vector3(-0.0235, 0.021, 0).normalize(),
        ),
      )
      .translate(-0.015, 0.119, 0),
    'rubber',
    COLORS.seat,
  )
  for (const angle of [0, (2 * PI) / 3, (4 * PI) / 3]) {
    const across = new Vector3(0.021, 0.0235, 0).normalize().multiplyScalar(0.0145 * cos(angle))
    seat(
      bar([-0.015, 0.119, 0], [-0.015 + across.x, 0.119 + across.y, 0.0145 * sin(angle)], 0.0013),
      'rubber',
      COLORS.seat,
    )
  }

  // --- Mast: outer rails that only tilt, inner rails that also rise ---
  const outer = body('mast', 'mast-outer')
  for (const side of [-1, 1]) {
    outer(box(0.011, 0.19, 0.004, [0.037, 0.109, side * 0.0325]), 'paint', COLORS.dark)
    outer(box(0.0024, 0.19, 0.0035, [0.0327, 0.109, side * 0.0287]), 'paint', COLORS.dark)
  }
  outer(box(0.003, 0.008, 0.061, [0.0305, 0.198, 0]), 'paint', COLORS.dark)
  outer(box(0.011, 0.006, 0.061, [0.037, 0.012, 0]), 'paint', COLORS.dark)
  const inner = body('mast', 'mast-inner')
  for (const side of [-1, 1])
    inner(box(0.007, 0.182, 0.0045, [0.0388, 0.111, side * 0.0243]), 'machined', COLORS.steel)
  inner(box(0.0045, 0.008, 0.044, [0.037, 0.198, 0]), 'machined', COLORS.steel)

  // --- Lift cylinder in the middle, and two chains over wheels at the top of the inner rails ---
  const barrel = body('lift-cylinder', 'lift-barrel')
  barrel(
    new CylinderGeometry(0.0055, 0.0055, 0.1, by(10, 24, 36)).translate(0.0375, 0.066, 0),
    'paint',
    COLORS.iron,
  )
  barrel(
    new CylinderGeometry(0.0064, 0.0064, 0.006, by(10, 24, 36)).translate(0.0375, 0.1185, 0),
    'machined',
    COLORS.steel,
  )
  // The fixed ends of the chains
  barrel(box(0.004, 0.004, 0.034, [0.0345, 0.119, 0]), 'machined', COLORS.steel)
  const rod = body('lift-cylinder', 'lift-rod')
  rod(
    new CylinderGeometry(0.0032, 0.0032, 0.1635, by(8, 20, 30)).translate(0.0375, 0.11175, 0),
    'machined',
    COLORS.chrome,
  )
  for (const side of [-1, 1])
    rod(
      new CylinderGeometry(0.0034, 0.0034, 0.004, by(10, 20, 30))
        .rotateX(PI / 2)
        .translate(0.0375, 0.1905, side * 0.0135),
      'machined',
      COLORS.steel,
    )
  rod(bar([0.0375, 0.1905, -0.016], [0.0375, 0.1905, 0.016], 0.0014), 'machined', COLORS.steel)
  const CHAIN = { top: 0.1905, front: 0.0414, back: 0.0336, hook: 0.058, fixed: 0.12 } as const
  for (const [name, x] of [
    ['chain-front', CHAIN.front],
    ['chain-back', CHAIN.back],
  ] as const) {
    const chain = body('lift-cylinder', name)
    for (const side of [-1, 1])
      chain(box(0.0011, 1, 0.003, [x, -0.5, side * 0.0135]), 'machined', COLORS.dark)
  }

  // --- Tilt cylinders between the body and the mast, one on each side ---
  const FROM = { x: -0.03, y: 0.047 }
  const TO = { x: 0.0305, y: 0.051 }
  const LONG = Math.hypot(TO.x - FROM.x, TO.y - FROM.y)
  const pusher = body('tilt-cylinder', 'tilt-barrel')
  const piston = body('tilt-cylinder', 'tilt-rod')
  for (const side of [-1, 1]) {
    pusher(
      new CylinderGeometry(0.0036, 0.0036, LONG * 0.62, by(8, 18, 28))
        .rotateZ(PI / 2)
        .translate(LONG * 0.31, 0, side * 0.032),
      'paint',
      COLORS.iron,
    )
    piston(
      new CylinderGeometry(0.0019, 0.0019, LONG * 0.55, by(6, 14, 20))
        .rotateZ(PI / 2)
        .translate(-LONG * 0.275, 0, side * 0.032),
      'machined',
      COLORS.chrome,
    )
  }

  // --- Carriage with the backrest, and the forks ---
  const carriage = body('carriage', 'carriage')
  for (const y of [0.02, 0.052]) carriage(box(0.0045, 0.009, 0.092, [0.0462, y, 0]), 'paint', COLORS.iron)
  for (const side of [-1, 1]) {
    carriage(box(0.0045, 0.028, 0.006, [0.0462, 0.036, side * 0.02]), 'paint', COLORS.iron)
    // Rollers run between the inner rails
    for (const y of [0.027, 0.05])
      carriage(
        new CylinderGeometry(0.0028, 0.0028, 0.004, by(8, 16, 24))
          .rotateX(PI / 2)
          .translate(0.0402, y, side * 0.0195),
        'paint',
        COLORS.iron,
      )
  }
  // The other ends of the chains
  for (const side of [-1, 1])
    carriage(box(0.0058, 0.006, 0.005, [0.0433, 0.0585, side * 0.0135]), 'paint', COLORS.iron)
  for (let i = 0; i < 6; i++)
    carriage(box(0.003, 0.06, 0.003, [0.0462, 0.086, (i - 2.5) * 0.0178]), 'paint', COLORS.iron)
  carriage(box(0.003, 0.004, 0.092, [0.0462, 0.118, 0]), 'paint', COLORS.iron)
  const forks = body('forks', 'forks')
  for (const side of [-1, 1]) {
    const profile = new Shape()
    profile.moveTo(0.0487, 0.0035)
    profile.lineTo(0.158, 0.0035)
    profile.lineTo(0.158, 0.0045)
    profile.lineTo(0.09, 0.0075)
    profile.lineTo(0.0532, 0.0075)
    profile.lineTo(0.0532, 0.055)
    profile.lineTo(0.0487, 0.055)
    profile.closePath()
    forks(extruded(profile, 0.01, 0.0004).translate(0, 0, side * 0.022), 'machined', COLORS.steel)
  }

  // --- Load: a pallet with cartons, 48 inches deep, so its middle is 24 inches out ---
  const load = body('load', 'load')
  const [NEAR, DEEP, WIDE] = [0.0537, 0.1212, 0.1]
  const mid = NEAR + DEEP / 2
  for (let i = 0; i < 6; i++)
    load(box(0.017, 0.002, WIDE, [NEAR + 0.0085 + i * 0.02084, 0.0145, 0]), 'wood', COLORS.pallet)
  for (const z of [-0.0455, 0, 0.0455]) {
    load(box(DEEP, 0.0138, 0.008, [mid, 0.0065, z]), 'wood', COLORS.pallet)
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      for (const side of [-1, 1]) {
        const at: Point = [NEAR + DEEP * ((i + 0.5) / 3), 0.0158 + 0.0305 * (j + 0.5), side * 0.0249]
        load(box(DEEP / 3 - 0.0008, 0.0299, 0.049, at), 'wood', COLORS.carton)
        load(box(DEEP / 3 - 0.0004, 0.0301, 0.005, [at[0], at[1], at[2]]), 'wood', COLORS.tape)
      }

  // --- Wheels. Five holes in each rim show that they turn ---
  const wheel = (radius: number, wide: number, part: string, name: string, zs: readonly number[]) => {
    const tire = body(part, `${name}-tire`)
    const rim = body(part, `${name}-rim`)
    for (const z of zs) {
      const ring = new Shape().absarc(0, 0, radius, 0, 2 * PI, false) as Shape
      ring.holes.push(new Path().absarc(0, 0, radius * 0.62, 0, 2 * PI, true))
      tire(extruded(ring, wide, 0.0015, by(10, 22, 34)).translate(0, 0, z), 'rubber', COLORS.tire)
      const disk = new Shape().absarc(0, 0, radius * 0.615, 0, 2 * PI, false) as Shape
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI
        disk.holes.push(
          new Path().absarc(radius * 0.38 * cos(a), radius * 0.38 * sin(a), radius * 0.1, 0, 2 * PI, true),
        )
      }
      rim(extruded(disk, wide * 0.7, 0.0005, by(6, 16, 26)).translate(0, 0, z), 'machined', COLORS.rim)
    }
  }
  wheel(WHEEL.front, 0.02, 'front-wheels', 'front', [-HALF_TRACK, HALF_TRACK])
  body('front-wheels', 'front-axle')(bar([0, 0, -0.036], [0, 0, 0.036], 0.0075), 'paint', COLORS.iron)
  const REAR_Z = 0.037
  for (const [name] of [['far'], ['near']] as const)
    wheel(WHEEL.rear, 0.015, 'rear-axle', `rear-${name}`, [0])
  const axle = body('rear-axle', 'rear-axle')
  axle(box(0.012, 0.0125, 0.052, [AXLE, 0.02725, 0]), 'paint', COLORS.iron)
  // The pin in the middle, on which the axle can rock
  axle(bar([AXLE - 0.0115, 0.0365, 0], [AXLE + 0.0115, 0.0365, 0], 0.0042), 'paint', COLORS.iron)
  axle(box(0.01, 0.02, 0.014, [AXLE, 0.048, 0]), 'paint', COLORS.iron)

  // --- Balance points: of the truck, of the load, and of both together with a line to the floor ---
  const ball = (name: string, color: number, radius: number) =>
    body('balance-point', name, true)(
      new SphereGeometry(radius, by(12, 24, 36), by(8, 16, 24)),
      'plastic',
      color,
    )
  ball('ball-truck', COLORS.own, 0.0052)
  ball('ball-load', COLORS.load, 0.0052)
  ball('ball-both', COLORS.both, 0.0068)
  body('balance-point', 'plumb', true)(
    new CylinderGeometry(0.0012, 0.0012, 1, by(6, 10, 14)).translate(0, -0.5, 0),
    'plastic',
    COLORS.both,
  )

  // The middle of the model is a little above the ground
  const DOWN = -0.1
  const shifted = (made: Record<string, Pose>) => {
    for (const { name } of bodies) {
      const now = made[name] ?? {}
      made[name] = {
        ...now,
        position: (now.position ?? new Vector3()).clone().add(new Vector3(0.02, DOWN, 0)),
      }
    }
    return made
  }
  const pose = (phase: number): Record<string, Pose> => {
    const [lift, lean] = [liftAt(phase), leanAt(phase)]
    const rotation = turned('z', lean)
    const pivot = new Vector3(PIVOT.x, PIVOT.y, 0)
    /** Leans with the mast, after it was raised by `up`. */
    const leaning = (up: number, x = 0, y = 0): Pose => ({
      rotation,
      position: new Vector3(x, y + up, 0).sub(pivot).applyQuaternion(rotation).add(pivot),
    })
    const [half, front] = [lift / 2, frontTurnAt(phase)]
    const top = CHAIN.top + half
    const long = (y: number) => new Vector3(1, top - y, 1)
    // The rod of the tilt cylinder holds a point of the mast
    const end = new Vector3(TO.x, TO.y, 0).sub(pivot).applyQuaternion(rotation).add(pivot)
    const aim = turned('z', Math.atan2(end.y - FROM.y, end.x - FROM.x))
    const [bx, by_] = balanceAt(phase)
    const [lx, ly] = loadAt(phase)
    const steer = turned('y', steerAt(phase))
    const rolling = steer.clone().multiply(turned('z', rearTurnAt(phase)))
    const at = (side: number) => ({
      position: new Vector3(AXLE, WHEEL.rear, side * REAR_Z),
      rotation: rolling,
    })
    const roll = { position: new Vector3(0, WHEEL.front, 0), rotation: turned('z', front) }
    return shifted({
      'mast-outer': leaning(0),
      'mast-inner': leaning(half),
      'lift-barrel': leaning(0),
      'lift-rod': leaning(half),
      'chain-front': { ...leaning(half, 0, CHAIN.top), scale: long(CHAIN.hook + lift) },
      'chain-back': { ...leaning(half, 0, CHAIN.top), scale: long(CHAIN.fixed) },
      carriage: leaning(lift),
      forks: leaning(lift),
      load: leaning(loadLiftAt(phase)),
      'tilt-barrel': { position: new Vector3(FROM.x, FROM.y, 0), rotation: aim },
      'tilt-rod': { position: end, rotation: aim },
      'front-tire': roll,
      'front-rim': roll,
      'front-axle': roll,
      'rear-far-tire': at(-1),
      'rear-far-rim': at(-1),
      'rear-near-tire': at(1),
      'rear-near-rim': at(1),
      'ball-truck': { position: new Vector3(TRUCK.at * INCH, TRUCK.high, 0) },
      'ball-load': { position: new Vector3(lx, ly, 0) },
      'ball-both': { position: new Vector3(bx, by_, 0) },
      plumb: { position: new Vector3(bx, by_, 0), scale: new Vector3(1, by_ - 0.0012, 1) },
    })
  }
  return { bodies, pose, frames: FRAMES }
}
