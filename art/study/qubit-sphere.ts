// One qubit as a sphere of states: a glass ball on a stand with an arrow in it, and two columns that show the chances
// of a measurement. The axis from 1 to 0 is y. The cut takes away the front half of the ball, where z is above 0.
// How the arrow turns is in qubit-sphere-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  LatheGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { arrowAt, chanceOfZero, flashAt, MEASURED } from './qubit-sphere-motion.ts'

const { PI, cos, sin } = Math
const RADIUS = 0.08
const WALL = 0.0014
/** The columns beside the ball. */
const COLUMN = { zero: 0.13, one: 0.168, radius: 0.0125, from: -0.062, high: 0.125 }

const COLORS = {
  glass: 0xcfe4f2,
  arrow: 0xe0a02c,
  axis: 0x7d868c,
  ring: 0x5b7fa6,
  zero: 0x2f7fd0,
  one: 0xd8553b,
  stand: 0x59646c,
  mark: 0x4f9a5b,
  flash: 0xfff1b8,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const round = by(28, 72, 128)
  const thin = by(8, 20, 32)

  const bodies: Body[] = []
  const body = (part: string, name = part) => {
    const made: Body = { part, name, pieces: [] }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, smooth = false) =>
      void made.pieces.push({ geometry, surface, color, smooth })
  }
  const post = (radius: number, from: number, to: number, x = 0, sides = thin) =>
    new CylinderGeometry(radius, radius, to - from, sides).translate(x, (from + to) / 2, 0)
  /** The digits 0 and 1, standing upright. */
  const digit = (value: 0 | 1, high: number, x: number, y: number): BufferGeometry[] =>
    value === 0
      ? [
          new TorusGeometry(high * 0.4, high * 0.1, by(5, 10, 14), by(14, 32, 48))
            .scale(0.72, 1, 1)
            .translate(x, y, 0),
        ]
      : [
          new BoxGeometry(high * 0.2, high, high * 0.2).translate(x, y, 0),
          new BoxGeometry(high * 0.52, high * 0.18, high * 0.2).translate(x, y - high * 0.41, 0),
          new BoxGeometry(high * 0.3, high * 0.18, high * 0.2)
            .rotateZ(0.6)
            .translate(x - high * 0.17, y + high * 0.33, 0),
        ]

  // --- The ball ---
  const ball = body('sphere')
  const arc = by(14, 32, 56)
  const wall = [
    ...Array.from({ length: arc + 1 }, (_, i) => {
      const a = -PI / 2 + (i / arc) * PI
      return new Vector2(Math.max(RADIUS * cos(a), 0), RADIUS * sin(a))
    }),
    ...Array.from({ length: arc + 1 }, (_, i) => {
      const a = PI / 2 - (i / arc) * PI
      return new Vector2(Math.max((RADIUS - WALL) * cos(a), 0), (RADIUS - WALL) * sin(a))
    }),
  ]
  ball(new LatheGeometry(wall, round), 'glass', COLORS.glass)

  // A ring on three legs, so that the end of the 1 can be seen
  const stand = body('stand')
  const hold = { y: -0.0705, radius: 0.0398 }
  stand(
    new TorusGeometry(hold.radius, 0.0018, by(5, 10, 14), round).rotateX(PI / 2).translate(0, hold.y, 0),
    'dark-steel',
    COLORS.stand,
  )
  for (let i = 0; i < 3; i++) {
    const a = PI / 2 + PI / 3 + (i * 2 * PI) / 3
    stand(
      post(0.0018, -0.121, hold.y - 0.001).translate(hold.radius * cos(a), 0, hold.radius * sin(a)),
      'dark-steel',
      COLORS.stand,
    )
  }
  stand(new CylinderGeometry(0.05, 0.052, 0.006, round).translate(0, -0.124, 0), 'dark-steel', COLORS.stand)

  // --- Inside ---
  const inner = RADIUS - WALL - 0.0006
  const axis = body('axis')
  axis(post(0.0011, -inner, inner), 'machined', COLORS.axis)
  const equator = body('equator')
  equator(
    new TorusGeometry(inner - 0.0016, 0.0013, by(5, 10, 14), round).rotateX(PI / 2),
    'paint',
    COLORS.ring,
  )
  // Marks every quarter of the way around. The first one, on the right, is where the phase is 0.
  for (let i = 0; i < 4; i++)
    equator(
      new BoxGeometry(i ? 0.007 : 0.014, 0.0022, 0.0022)
        .translate(inner - (i ? 0.006 : 0.0095), 0, 0)
        .rotateY((-i * PI) / 2),
      'paint',
      i ? COLORS.ring : COLORS.mark,
    )
  const arrow = body('arrow')
  const long = inner - 0.003
  arrow(post(0.0028, 0, long - 0.016), 'brass', COLORS.arrow)
  arrow(new ConeGeometry(0.0075, 0.018, thin).translate(0, long - 0.009, 0), 'brass', COLORS.arrow)
  arrow(new SphereGeometry(0.0048, thin, by(6, 12, 18)), 'brass', COLORS.arrow, true)

  // --- The two ends ---
  const top = body('zero')
  top(post(0.0035, RADIUS + 0.0002, RADIUS + 0.005), 'paint', COLORS.zero)
  for (const one of digit(0, 0.022, 0, RADIUS + 0.017)) top(one, 'paint', COLORS.zero)
  const low = body('one')
  low(post(0.0035, -RADIUS - 0.005, -RADIUS - 0.0002), 'paint', COLORS.one)
  for (const one of digit(1, 0.018, 0, -RADIUS - 0.0145)) low(one, 'paint', COLORS.one)

  // --- The chances ---
  for (const [part, value, x, color] of [
    ['chance-0', 0, COLUMN.zero, COLORS.zero],
    ['chance-1', 1, COLUMN.one, COLORS.one],
  ] as const) {
    const add = body(part)
    const { radius, from, high } = COLUMN
    add(post(radius, from - 0.005, from, x, round / 2), 'dark-steel', COLORS.stand)
    for (let i = 1; i <= 4; i++)
      add(
        new BoxGeometry(i % 2 ? 0.004 : 0.008, 0.0012, 0.0012).translate(
          x,
          from + (i / 4) * high,
          radius + 0.001,
        ),
        'dark-steel',
        COLORS.stand,
      )
    add(post(0.0012, from, from + high, x + radius + 0.001, 6), 'dark-steel', COLORS.stand)
    for (const one of digit(value, 0.024, x, from - 0.024)) add(one, 'paint', color)
    // It grows from its foot, so its height is 1 here.
    body(part, `${part}-fill`)(
      new CylinderGeometry(radius - 0.001, radius - 0.001, 1, round / 2).translate(0, 0.5, 0),
      'paint',
      color,
    )
  }
  const flash = body('flash')
  flash(
    new TorusGeometry(0.0135, 0.0022, by(6, 10, 14), by(18, 40, 60)).rotateX(PI / 2),
    'spark',
    COLORS.flash,
  )

  const up = new Vector3(0, 1, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const state = arrowAt(phase)
    // The way around starts on the right and goes past the back: counterclockwise from above.
    const toward = new Vector3(
      sin(state.tip) * cos(state.turn),
      cos(state.tip),
      -sin(state.tip) * sin(state.turn),
    )
    const zero = chanceOfZero(state)
    const fill = (x: number, chance: number): Pose => ({
      position: new Vector3(x, COLUMN.from, 0),
      rotation: new Quaternion(),
      scale: new Vector3(1, Math.max(chance * COLUMN.high, 1e-5), 1),
    })
    const shine = Math.max(flashAt(phase), 1e-5)
    return {
      arrow: { rotation: new Quaternion().setFromUnitVectors(up, toward) },
      'chance-0-fill': fill(COLUMN.zero, zero),
      'chance-1-fill': fill(COLUMN.one, 1 - zero),
      flash: { position: new Vector3(0, RADIUS - 0.02, 0), scale: new Vector3(shine, shine, shine) },
    }
  }
  return { bodies, pose, frames: 100, jumps: [MEASURED, 0.98] }
}
