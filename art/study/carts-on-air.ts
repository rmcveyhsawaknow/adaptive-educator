// An air track with two carts, two light gates and a timer. The cut takes away the front half of the hollow beam, so
// that the air inside can be seen. Where the carts are is in carts-on-air-motion.ts.
import { CylinderGeometry, ExtrudeGeometry, Quaternion, Shape, SphereGeometry, Vector3 } from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, workshop, type Point } from './parts.ts'
import {
  backSpringAt,
  blueAt,
  CART,
  FLAG,
  GATES,
  isBroken,
  LAUNCH,
  redAt,
  SQUEEZE,
  squeezeAt,
  START,
  TIMES,
} from './carts-on-air-motion.ts'

const { PI } = Math
const COLORS = {
  beam: 0xc3cad0,
  hole: 0x20262b,
  air: 0x5fb3e6,
  red: 0xc8382c,
  blue: 0x2f6fc0,
  flag: 0x24292e,
  spring: 0xd9a531,
  gate: 0x3a4148,
  light: 0xff3b2f,
  timer: 0x2f6d62,
  lamp: 0x4a2f2b,
  lit: 0xffd23f,
  hose: 0x6b7278,
  blower: 0xe0a13a,
}

/** The beam is a hollow roof: its lower edge, its ridge, half its width, half its length and its wall */
const BOARD = 0
const [BASE, RIDGE, WIDE, LONG, WALL] = [0.052, 0.074, 0.02, 0.17, 0.0016]
const SLOPE = new Vector3(0, WIDE, RIDGE - BASE).normalize()
/** The air cushion between the beam and a cart, and how much higher that sets the cart */
const GAP = 0.0042
const RAISED = 0.003
/** The spring loops of the carts, and the middle of their flags */
const [LOOP, FLAG_Y] = [RIDGE + 0.0095, RIDGE + 0.026]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, block, bar, tube } = workshop(tier)
  const sphere = (r: number) => new SphereGeometry(r, by(6, 10, 16), by(4, 8, 12))
  /** A shape across the track, given as z and y, made long in x */
  const along = (outline: readonly (readonly [number, number])[], long: number) => {
    const shape = new Shape()
    outline.forEach(([z, y], i) => (i ? shape.lineTo(-z, y) : shape.moveTo(-z, y)))
    return new ExtrudeGeometry(shape, { depth: long, bevelEnabled: false })
      .rotateY(PI / 2)
      .translate(-long / 2, 0, 0)
  }

  // --- The beam, in two halves that do not touch, with ends, feet and holes
  const beam = body('beam')
  const inner = WALL / Math.cos(Math.atan2(RIDGE - BASE, WIDE))
  for (const side of [-1, 1]) {
    const near = side * 0.0004
    const top = RIDGE - inner
    const low = BASE + WALL
    const foot = (WIDE * (top - low)) / (RIDGE - BASE)
    beam(
      along(
        [
          [near, RIDGE],
          [side * WIDE, BASE],
          [near, BASE],
          [near, low],
          [side * foot, low],
          [near, top],
        ],
        2 * LONG,
      ),
      'machined',
      COLORS.beam,
    )
    for (const end of [-1, 1])
      beam(
        along(
          [
            [near, top + 0.0008],
            [side * (foot + 0.0008), low - 0.0008],
            [near, low - 0.0008],
          ],
          WALL,
        ).translate(end * (LONG - WALL), 0, 0),
        'machined',
        COLORS.beam,
      )
  }
  // One screw at one end and two at the other, each end with a bar under the beam
  const feet = body('feet')
  for (const [x, places] of [
    [-0.13, [-0.02, 0.02]],
    [0.13, [0]],
  ] as const) {
    feet(block(0.01, 0.005, 0.052, 0.001).translate(x, BASE - 0.0026, 0), 'machined', COLORS.gate)
    for (const z of places) {
      feet(bar([x, BOARD, z], [x, BASE - 0.004, z], 0.003), 'machined', COLORS.gate)
      feet(
        new CylinderGeometry(0.008, 0.008, 0.004, by(10, 20, 32)).translate(x, BOARD + 0.002, z),
        'machined',
        COLORS.gate,
      )
    }
  }
  // Stops at both ends of the beam
  const stops = body('stops')
  for (const end of [-1, 1]) {
    const face = -START.red + CART.half + CART.spring - LAUNCH
    stops(
      block(0.006, 0.026, 0.02, 0.001).translate(end * (face + 0.003), RIDGE + 0.0075, 0),
      'plastic',
      COLORS.gate,
    )
  }
  /** The places of the holes: x, and how far down the slope from the ridge */
  const holes: { at: Vector3; out: Vector3 }[] = []
  for (const side of [-1, 1])
    for (const down of [0.35, 0.72])
      for (let i = 0; i < 20; i++)
        holes.push({
          at: new Vector3(-0.152 + i * 0.016, RIDGE - down * (RIDGE - BASE), side * down * WIDE),
          out: new Vector3(0, SLOPE.y, side * SLOPE.z),
        })
  const dark = body('holes')
  for (const { at, out } of holes)
    dark(
      new CylinderGeometry(0.0011, 0.0011, WALL + 0.0006, by(5, 8, 12))
        .translate(0, -WALL / 2, 0)
        .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), out))
        .translate(...at.toArray()),
      'paint',
      COLORS.hole,
    )

  // --- Air: a blower and a hose, balls that run along inside, and balls that come out of the holes
  const blower = body('blower')
  blower(block(0.036, 0.042, 0.05, 0.004).translate(-0.216, BOARD + 0.021, 0), 'plastic', COLORS.blower)
  blower(
    tube(
      smoothPath([
        [-0.216, BOARD + 0.04, 0],
        [-0.214, BASE + 0.004, 0],
        [-0.198, BASE + 0.0085, 0],
        [-LONG + 0.0005, BASE + 0.007, 0],
      ]),
      0.005,
    ),
    'rubber',
    COLORS.hose,
  )
  const flow = (
    part: string,
    laps: number,
    balls: { at: Vector3; go: Vector3; r: number; end: number }[],
  ) => {
    const add = body(part, part, true)
    for (const { at, r } of balls)
      add(sphere(r).translate(...at.toArray()), 'spark', COLORS.air, { smooth: true })
    const made: Body = bodies.at(-1)!
    made.laps = laps
    made.morphs = [
      (p) => {
        const ball = balls.reduce((a, b) => (p.distanceToSquared(b.at) < p.distanceToSquared(a.at) ? b : a))
        return p.clone().sub(ball.at).multiplyScalar(ball.end).add(ball.at).add(ball.go)
      },
    ]
  }
  const EVERY = 0.02
  flow(
    'air-inside',
    18,
    Array.from({ length: 15 }, (_, i) => ({
      at: new Vector3(-0.158 + i * EVERY, BASE + 0.005 + (i % 3) * 0.0015, i % 2 ? -0.003 : -0.0055),
      go: new Vector3(EVERY, 0, 0),
      r: 0.0022,
      end: 1,
    })),
  )
  flow(
    'air-outside',
    24,
    holes
      .filter((_, i) => i % 2 === 0)
      .map(({ at, out }) => ({
        at: at.clone(),
        go: out
          .clone()
          .multiplyScalar(0.0021)
          .add(new Vector3(0, -out.z, out.y).multiplyScalar(0.012 * Math.sign(at.z))),
        r: 0.0012,
        end: 0.25,
      })),
  )

  // --- Two carts, each a bent plate with a flag and a loop of spring at both ends
  const plate = (() => {
    const lift = GAP / SLOPE.y - RAISED
    const thick = 0.0022 / SLOPE.y
    const reach = 0.62
    const drop = reach * (RIDGE - BASE)
    const outline: [number, number][] = [
      [0, RIDGE + lift],
      [-reach * WIDE, RIDGE + lift - drop],
      [-reach * WIDE, RIDGE + lift + thick - drop],
      [0, RIDGE + lift + thick],
      [reach * WIDE, RIDGE + lift + thick - drop],
      [reach * WIDE, RIDGE + lift - drop],
    ]
    return () => along(outline, 2 * CART.half)
  })()
  for (const [name, color] of [
    ['red', COLORS.red],
    ['blue', COLORS.blue],
  ] as const) {
    const cart = body(`${name}-cart`)
    cart(plate(), 'paint', color)
    cart(block(2 * CART.half, 0.007, 0.007, 0.001).translate(0, RIDGE + 0.0085, 0), 'paint', color)
    const flag = body('flags', `${name}-flag`)
    flag(block(FLAG, 0.018, 0.0014, 0.0004).translate(0, FLAG_Y, 0), 'plastic', COLORS.flag)
    flag(block(0.004, 0.008, 0.0014, 0.0004).translate(0, RIDGE + 0.0145, 0), 'plastic', COLORS.flag)
    const spring = body('springs', `${name}-spring`)
    for (const end of [-1, 1]) {
      const loop = ([0, 0.55, 0.88, 1, 0.88, 0.55, 0] as const).map((out, i): Point => [
        end * (CART.half - 0.0006 + (CART.spring - 0.0002) * out),
        LOOP,
        (i - 3) * (i === 0 || i === 6 ? 0.0022 : 0.0028),
      ])
      spring(tube(smoothPath(loop), 0.0008, by(12, 26, 44), by(4, 7, 10)), 'machined', COLORS.spring)
    }
    // The first shape presses the loop to the other cart, the second one that to the stop
    const toward = name === 'red' ? 1 : -1
    const press = (end: number, by: number) => (p: Vector3) => {
      const out = p.x * end - CART.half
      return out > 0 ? new Vector3(end * (CART.half + out * (1 - by / CART.spring)), p.y, p.z) : p.clone()
    }
    bodies.at(-1)!.morphs = [press(toward, SQUEEZE / 2), press(-toward, LAUNCH)]
  }

  // --- Light gates on posts behind the beam, with cables to a timer in front
  const gates = body('gates')
  for (const x of [GATES.red, GATES.blue]) {
    for (const z of [-0.013, 0.013])
      gates(block(0.007, 0.022, 0.005, 0.001).translate(x, FLAG_Y + 0.006, z), 'plastic', COLORS.gate)
    gates(block(0.007, 0.006, 0.031, 0.001).translate(x, FLAG_Y + 0.018, 0), 'plastic', COLORS.gate)
    gates(bar([x, FLAG_Y + 0.018, -0.014], [x, FLAG_Y + 0.018, -0.053], 0.0024), 'machined', COLORS.gate)
    gates(bar([x, BOARD, -0.053], [x, FLAG_Y + 0.0205, -0.053], 0.003), 'machined', COLORS.gate)
    gates(
      new CylinderGeometry(0.011, 0.011, 0.004, by(10, 20, 32)).translate(x, BOARD + 0.002, -0.053),
      'machined',
      COLORS.gate,
    )
  }
  const TIMER = new Vector3(0.007, BOARD + 0.014, 0.052)
  const timer = body('timer')
  timer(block(0.07, 0.028, 0.026, 0.002).translate(...TIMER.toArray()), 'plastic', COLORS.timer)
  const cables = body('timer', 'cables')
  for (const x of [GATES.red, GATES.blue]) {
    const side = Math.sign(x)
    cables(
      tube(
        smoothPath([
          [x, BOARD + 0.004, -0.046],
          [x, BOARD + 0.0014, -0.03],
          [x, BOARD + 0.0014, 0.03],
          [x - side * 0.012, BOARD + 0.0014, 0.05],
          [TIMER.x + side * 0.034, BOARD + 0.008, 0.052],
        ]),
        0.0012,
        by(14, 34, 60),
        by(4, 7, 10),
      ),
      'rubber',
      COLORS.flag,
    )
  }
  const lampAt = (x: number) =>
    new Vector3(TIMER.x + Math.sign(x) * 0.018, TIMER.y + 0.002, TIMER.z + 0.013)
  const disc = (r: number, thick: number) =>
    new CylinderGeometry(r, r, thick, by(10, 20, 32)).rotateX(PI / 2)
  for (const [name, x] of [
    ['red', GATES.red],
    ['blue', GATES.blue],
  ] as const) {
    timer(disc(0.0058, 0.0012).translate(...lampAt(x).toArray()), 'plastic', COLORS.lamp)
    body('lamps', `${name}-lamp`)(disc(0.0052, 0.0012), 'spark', COLORS.lit)
    body('light-beams', `${name}-light`)(
      new CylinderGeometry(0.001, 0.001, 0.021, by(5, 8, 12)).rotateX(PI / 2),
      'spark',
      COLORS.light,
    )
  }

  const pose = (phase: number) => {
    const poses: Record<string, Pose> = {}
    const squeeze = squeezeAt(phase) / SQUEEZE
    for (const [name, x] of [
      ['red', redAt(phase)],
      ['blue', blueAt(phase)],
    ] as const) {
      const position = new Vector3(x, RAISED, 0)
      poses[`${name}-cart`] = { position }
      poses[`${name}-flag`] = { position }
      poses[`${name}-spring`] = {
        position,
        morphs: [squeeze, name === 'red' ? backSpringAt(phase) / LAUNCH : 0],
      }
    }
    for (const [name, x] of Object.entries(GATES)) {
      const broken = isBroken(phase, x)
      const size = (on: boolean) => new Vector3(1, 1, 1).multiplyScalar(on ? 1 : 1e-5)
      poses[`${name}-light`] = { position: new Vector3(x, FLAG_Y, 0), scale: size(!broken) }
      poses[`${name}-lamp`] = {
        position: lampAt(x).add(new Vector3(0, 0, 0.001)),
        scale: size(broken && phase < TIMES.back),
      }
    }
    return poses
  }
  return { bodies, pose, frames: by(120, 180, 300) }
}
