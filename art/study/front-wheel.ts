// The right front wheel of a car with its spring, steering and drive shaft, seen from the front of the car. The car is
// on the left, the front is toward z. One inch of the real car is 0.0105 m here. The cut takes away the front half
// through the middle of the drive shaft. How it moves is in front-wheel-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  ARM,
  armAt,
  AXLE,
  BALL,
  HINGE,
  INNER,
  liftAt,
  PINION,
  RACK,
  rackAt,
  shaftAt,
  spinAt,
  steerAt,
  tieRodAt,
} from './front-wheel-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { smoothPath, turned, workshop, type Point } from './parts.ts'

const { PI, cos, sin } = Math
/** Meters for one inch. */
const S = 0.0105
/** Half of the gap between the two halves of what crosses the cut. */
const GAP = 0.02
/** The spring stands between these heights at rest. */
const SPRING = [22.4, 33.4] as const
/** The height of the tie rod, and of the piston in the shock absorber. */
const TIE = 11
const PISTON = 21

const COLORS = {
  car: 0x4d7688,
  tire: 0x2b3035,
  rim: 0xc3c9ce,
  disc: 0xaab2b8,
  caliper: 0xb8433a,
  pads: 0xd9b13b,
  hub: 0xe3e6e8,
  knuckle: 0x7d8a94,
  arm: 0x5f9a72,
  ball: 0xe0a82e,
  spring: 0x2f6fc4,
  tube: 0xd98f3c,
  rod: 0xe3e6e8,
  piston: 0x39424a,
  oil: 0xe8c55a,
  shaft: 0x8a5a9c,
  joint: 0xb07cc4,
  rubber: 0x3a3f45,
  steer: 0x2f9e8a,
  road: 0x8d8f8a,
}
type Range = readonly [number, number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, tube, lathe, bar } = workshop(tier)
  const round = by(14, 28, 44)
  const part = (id: string, name = id) => {
    const add = body(id, name)
    return (geometry: BufferGeometry, color: number, surface: Surface = 'paint') =>
      add(geometry.scale(S, S, S), surface, color)
  }
  type Add = ReturnType<typeof part>
  const box = (x: Range, y: Range, z: Range) =>
    new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate(
      (x[0] + x[1]) / 2,
      (y[0] + y[1]) / 2,
      (z[0] + z[1]) / 2,
    )
  /** What crosses the cut comes in two halves, so that the cut face keeps its color. */
  const halves = (add: Add, x: Range, y: Range, z: number, color: number, surface?: Surface) => {
    add(box(x, y, [-z, -GAP]), color, surface)
    add(box(x, y, [GAP, z]), color, surface)
  }
  /** A ring around y, or around x with `across`. */
  const ring = (inner: number, outer: number, y: Range) =>
    lathe([[inner, y[0]], [outer, y[0]], [outer, y[1]], [inner, y[1]], [inner, y[0]]], round) // prettier-ignore
  const across = (geometry: BufferGeometry) => geometry.rotateZ(-PI / 2)
  const rod = (from: Point, to: Point, radius: number, end = radius) => bar(from, to, radius, end, round)

  // --- The car: only the pieces that hold the wheel ---
  const car = part('car')
  halves(car, [-5, 5], [34.6, 35.6], 5, COLORS.car)
  halves(car, [-4, 4], [33.9, 34.55], 4, COLORS.car)
  halves(car, [-17.4, -15.6], [4.2, 6.7], 8.5, COLORS.car)
  const gearbox = part('gearbox')
  gearbox(across(ring(2.2, 4.4, [-24, -18.4])).translate(0, AXLE, 0), COLORS.car, 'cast')
  gearbox(across(ring(0, 4.4, [-24.9, -24.05])).translate(0, AXLE, 0), COLORS.car, 'cast')

  // --- The road ---
  halves(part('road'), [1, 12.5], [-1.2, 0], 6, COLORS.road)

  // --- What goes up and down with the wheel and turns with the steering. Heights from the middle of the wheel ---
  const knuckle = part('knuckle')
  knuckle(across(ring(1.62, 2.9, [2.3, 3.9])), COLORS.knuckle, 'cast')
  halves(knuckle, [1.75, 2.25], [2.5, 3.35], 1.5, COLORS.knuckle, 'cast')
  halves(knuckle, [-1.7, 2.25], [3.4, 5.4], 1.7, COLORS.knuckle, 'cast')
  halves(knuckle, [1.75, 2.25], [-5.35, -2.5], 1.5, COLORS.knuckle, 'cast')
  halves(knuckle, [-1.2, 2.25], [-6.1, -5.4], 1.2, COLORS.knuckle, 'cast')
  knuckle(box([1.2, 2.25], [-1.4, -0.6], [ARM[1] - 0.7, -1.2]), COLORS.knuckle, 'cast')
  const ball = part('ball-joint')
  ball(new SphereGeometry(0.85, round, by(10, 18, 28)).translate(0, BALL - AXLE, 0), COLORS.ball, 'brass')
  ball(rod([0, BALL - AXLE, 0], [0, -5.2, 0], 0.4), COLORS.ball, 'brass')

  const damper = part('damper')
  damper(ring(1.15, 1.4, [4.1, 14.4]), COLORS.tube)
  damper(ring(0, 1.4, [3.45, 4.05]), COLORS.tube)
  damper(ring(0.5, 1.4, [14.45, 14.9]), COLORS.tube)
  damper(ring(1.42, 3.1, [SPRING[0] - AXLE - 0.45, SPRING[0] - AXLE - 0.05]), COLORS.tube)
  part('oil')(rod([0, 4.1, 0], [0, 13.4, 0], 1.08), COLORS.oil, 'gas')

  const caliper = part('caliper')
  const pads = part('caliper', 'pads')
  for (const [add, x, r, color] of [
    [caliper, [2.45, 2.95], [3.9, 6.6], COLORS.caliper],
    [caliper, [4.75, 5.25], [4.3, 6.6], COLORS.caliper],
    [caliper, [2.95, 4.75], [6.05, 6.6], COLORS.caliper],
    [pads, [2.98, 3.2], [3.9, 5.75], COLORS.pads],
    [pads, [4.5, 4.72], [4.3, 5.75], COLORS.pads],
  ] as const)
    add(box(x, r, [-2, 2]).rotateX(-1), color)

  // --- What turns with the wheel. Around x, from the middle of the outer joint ---
  const hub = part('hub')
  hub(rod([1.7, 0, 0], [4.9, 0, 0], 1.5), COLORS.hub, 'machined')
  hub(rod([4.9, 0, 0], [5.5, 0, 0], 3), COLORS.hub, 'machined')
  for (let i = 0; i < 5; i++) {
    const [y, z] = [2.2 * cos((i / 5) * 2 * PI + 0.3), 2.2 * sin((i / 5) * 2 * PI + 0.3)]
    hub(rod([5.5, y, z], [7.1, y, z], 0.27), COLORS.hub, 'machined')
    hub(new CylinderGeometry(0.5, 0.5, 0.6, 6).rotateZ(PI / 2).translate(6.65, y, z), COLORS.piston)
  }
  const disc = part('disc')
  disc(across(ring(3.45, 5.8, [3.25, 3.62])), COLORS.disc, 'machined')
  disc(across(ring(3.45, 5.8, [4.08, 4.45])), COLORS.disc, 'machined')
  disc(across(ring(3.1, 3.42, [3.25, 5.9])), COLORS.disc, 'machined')
  disc(across(ring(0.9, 3.42, [5.52, 5.9])), COLORS.disc, 'machined')
  const vanes = by(10, 20, 30)
  for (let i = 0; i < vanes; i++)
    disc(box([3.62, 4.08], [3.5, 5.7], [-0.1, 0.1]).rotateX(((i + 0.5) / vanes) * 2 * PI), COLORS.disc)
  const wheel = part('wheel')
  wheel(across(ring(1, 7.7, [5.95, 6.32])), COLORS.rim, 'machined')
  wheel(across(ring(7.35, 7.75, [3.9, 10.4])), COLORS.rim, 'machined')
  const tire = part('tire')
  const side = [[7.8, 4], [8.6, 3.55], [10.6, 3.5], [11.7, 4], [12, 5], [12, 9.4], [11.7, 10.4], [10.6, 10.9], [8.6, 10.85], [7.8, 10.4], [8.4, 10.1], [10.6, 10.2], [11.2, 9.4], [11.2, 5], [10.6, 4.2], [8.4, 4.3], [7.8, 4]] as const // prettier-ignore
  tire(across(lathe(side, by(24, 48, 72))), COLORS.tire, 'rubber')

  // --- The drive shaft with a joint at each end ---
  const outer = part('joints', 'outer-joint')
  outer(
    across(lathe([[1.75, -1.2], [2.12, -0.6], [2.2, 0], [2.12, 0.7], [1.7, 1.4], [0.6, 1.7], [0.6, 1.4], [1.35, 1.1], [1.72, 0.6], [1.8, 0], [1.72, -0.5], [1.45, -1.2], [1.75, -1.2]], round)), // prettier-ignore
    COLORS.joint,
    'machined',
  )
  const inner = part('joints', 'inner-joint')
  inner(across(ring(1.65, 2.05, [-2, 1.5])), COLORS.joint, 'machined')
  inner(across(ring(0, 2.05, [-2.5, -2.05])), COLORS.joint, 'machined')
  inner(rod([-2.5, 0, 0], [-6, 0, 0], 0.8), COLORS.joint, 'machined')
  const shaft = part('shaft')
  shaft(rod([INNER - 0.4, 0, 0], [0.4, 0, 0], 0.55), COLORS.shaft, 'machined')
  /** Balls around the shaft. They carry the turn from one side of a joint to the other. */
  const balls = (add: Add, x: number, count: number, r: number, far: number) => {
    add(rod([x - 0.45, 0, 0], [x + 0.45, 0, 0], far - 0.25), COLORS.shaft, 'machined')
    for (let i = 0; i < count; i++) {
      const at = (i / count) * 2 * PI + 0.2
      add(
        new SphereGeometry(r, by(10, 16, 24), by(6, 10, 16)).translate(x, far * cos(at), far * sin(at)),
        COLORS.ball,
        'brass',
      )
    }
  }
  balls(part('balls', 'outer-balls'), 0, 6, 0.42, 1.32)
  balls(part('balls', 'inner-balls'), INNER, 3, 0.55, 1.08)
  const boots = part('boots')
  /** A rubber sleeve with folds, open at both ends. */
  const boot = (from: number, to: number, wide: number, narrow: number) => {
    const folds = 4
    const line = Array.from({ length: folds * 2 + 1 }, (_, i): [number, number] => {
      const t = i / (folds * 2)
      return [wide + (narrow - wide) * t + (i % 2 ? 0.28 : -0.05), from + (to - from) * t]
    })
    const inside = line.map(([r, y]): [number, number] => [r - 0.16, y]).reverse()
    const outline = [...line, ...inside, line[0]!]
    boots(across(lathe(from < to ? outline : outline.reverse(), round)), COLORS.rubber, 'rubber')
  }
  boot(INNER + 1.3, INNER + 5.2, 2.05, 0.75)
  boot(-1, -4.6, 2.15, 0.75)

  // --- What carries the wheel: the lower arm around its hinge, the spring, and the rod in the shock absorber ---
  const arm = part('arm')
  const long = -HINGE[0]
  for (const way of [-1, 1]) {
    arm(rod([0, 0, way * 6.6], [long - 1.4, BALL - HINGE[1], way * 0.75], 0.85, 0.7), COLORS.arm, 'cast')
    arm(
      new CylinderGeometry(1.15, 1.15, 2.2, round).rotateX(PI / 2).translate(0, 0, way * 6.6),
      COLORS.rubber,
    )
  }
  arm(ring(0.95, 1.5, [-0.75, 0.6]).translate(long, BALL - HINGE[1], 0), COLORS.arm, 'cast')
  const spring = part('spring')
  const turns = 5.5
  const count = by(66, 132, 220)
  const coil = Array.from({ length: count + 1 }, (_, i): Point => {
    const t = i / count
    return [2.55 * cos(t * turns * 2 * PI), (SPRING[1] - SPRING[0]) * t, -2.55 * sin(t * turns * 2 * PI)]
  })
  spring(tube(smoothPath(coil), 0.32, count, by(5, 8, 12)), COLORS.spring)
  const piston = part('piston')
  piston(rod([0, PISTON, 0], [0, 34.2, 0], 0.42), COLORS.rod, 'machined')
  piston(rod([0, PISTON - 0.5, 0], [0, PISTON + 0.5, 0], 1.12), COLORS.piston)
  for (let i = 0; i < 8; i++)
    piston(
      rod([1.0 * cos((i * PI) / 4), PISTON - 0.52, sin((i * PI) / 4)], [cos((i * PI) / 4), PISTON + 0.52, sin((i * PI) / 4)], 0.17), // prettier-ignore
      COLORS.oil,
    )

  // --- The steering: the tie rod, the rack and the small gear that moves it ---
  const { wheel: held, rack: end } = tieRodAt(0)
  const length = Math.hypot(held[0] - end[0], held[1] - end[1])
  const tie = part('tie-rod')
  tie(rod([0, 0, 0], [-length, 0, 0], 0.42), COLORS.steer, 'machined')
  tie(rod([-1, 0, 0], [-3.4, 0, 0], 0.62), COLORS.steer)
  tie(new SphereGeometry(0.85, round, by(10, 16, 24)), COLORS.ball, 'brass')
  tie(new SphereGeometry(0.8, round, by(10, 16, 24)).translate(-length, 0, 0), COLORS.ball, 'brass')
  const rack = part('rack')
  const teeth = 12
  const pitch = (2 * PI * PINION) / teeth
  rack(rod([RACK[0], TIE, RACK[1]], [-25, TIE, RACK[1]], 0.6), COLORS.steer, 'machined')
  rack(box([-24, -14.2], [TIE + 0.4, TIE + 0.72], [RACK[1] - 0.6, RACK[1] + 0.6]), COLORS.steer, 'machined')
  for (let x = -23.8; x < -14.4; x += pitch)
    rack(box([x, x + pitch * 0.5], [TIE + 0.7, TIE + 0.98], [RACK[1] - 0.6, RACK[1] + 0.6]), COLORS.steer)
  const pinion = part('pinion')
  pinion(
    new CylinderGeometry(PINION - 0.14, PINION - 0.14, 1.4, round).rotateX(PI / 2),
    COLORS.ball,
    'brass',
  )
  for (let i = 0; i < teeth; i++)
    pinion(box([-0.13, 0.13], [PINION - 0.2, PINION + 0.12], [-0.7, 0.7]).rotateZ((i / teeth) * 2 * PI), COLORS.ball, 'brass') // prettier-ignore
  pinion(rod([0, 0, -0.7], [0, 0, -6], 0.42), COLORS.ball, 'brass')
  pinion(new TorusGeometry(0.42, 0.14, by(5, 8, 12), round).translate(0, 0, -5.6), COLORS.piston)

  const at = (x: number, y: number, z: number) => new Vector3(x * S, y * S, z * S)
  const pose = (phase: number): Record<string, Pose> => {
    const [lift, steer, spin] = [liftAt(phase), steerAt(phase), spinAt(phase) % (2 * PI)]
    const middle = at(0, AXLE + lift, 0)
    const steered = { position: middle, rotation: turned('y', steer) }
    const turning = { position: middle, rotation: turned('y', steer).multiply(turned('x', spin)) }
    const sloped = turned('z', shaftAt(lift)).multiply(turned('x', spin))
    const { wheel, rack: moved } = tieRodAt(steer)
    const from = new Vector3(wheel[0], TIE + lift, wheel[1])
    const way = from
      .clone()
      .sub(new Vector3(moved[0], TIE, moved[1]))
      .normalize()
    return {
      road: { position: at(0, lift, 0) },
      knuckle: steered,
      'ball-joint': steered,
      damper: steered,
      oil: steered,
      caliper: steered,
      pads: steered,
      hub: turning,
      disc: turning,
      wheel: turning,
      tire: turning,
      'outer-joint': turning,
      'inner-joint': { position: at(INNER, AXLE, 0), rotation: turned('x', spin) },
      shaft: { position: middle, rotation: sloped },
      boots: { position: middle, rotation: sloped },
      // The balls stand half way between the two sides of the joint
      'outer-balls': {
        position: middle,
        rotation: turned('y', steer / 2).multiply(turned('z', shaftAt(lift) / 2)).multiply(turned('x', spin)), // prettier-ignore
      },
      'inner-balls': { position: middle, rotation: sloped },
      arm: { position: at(HINGE[0], HINGE[1], 0), rotation: turned('z', armAt(lift)) },
      spring: {
        position: at(0, SPRING[0] + lift, 0),
        scale: new Vector3(1, (SPRING[1] - SPRING[0] - lift) / (SPRING[1] - SPRING[0]), 1),
      },
      'tie-rod': {
        position: at(from.x, from.y, from.z),
        rotation: new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), way),
      },
      rack: { position: at(rackAt(steer), 0, 0) },
      pinion: {
        position: at(-19.2, TIE + 0.84 + PINION, RACK[1]),
        // The rack moves the teeth at the lower side of the gear along with it
        rotation: turned('z', rackAt(steer) / PINION),
      },
    }
  }
  return { bodies, pose, frames: by(200, 240, 280) }
}
