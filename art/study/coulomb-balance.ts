// The balance of Coulomb: a needle with a small ball hangs on a silver wire in a glass case. The numbers and the motion are
// in coulomb-balance-motion.ts. The needle turns to the left from the front, where the ball that stays is.
import { ConeGeometry, CylinderGeometry, Quaternion, SphereGeometry, Vector3 } from 'three'
import { numberBars } from './digits.ts'
import { apartAt, BALL, chargedAt, knobAt, pushAt, REACH } from './coulomb-balance-motion.ts'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop } from './parts.ts'

const { PI, cos, max, min, sin } = Math
const COLORS = {
  base: 0x6b4a2f,
  glass: 0xe6f3f7,
  paper: 0xf4efe2,
  ink: 0x23272b,
  brass: 0xc9a24a,
  dark: 0x4a5056,
  silver: 0xdfe3e6,
  shellac: 0xa8552a,
  pith: 0xf6e7b8,
  still: 0xd9542f,
  flag: 0x3f7d5a,
  field: 0xf2b22e,
  push: 0x2f6fd0,
}
const RADIUS = 0.062
const WALL = 0.0016
const FLOOR = 0.012
const ROOF = 0.112
const LEVEL = 0.05
const HEAD = 0.192
const rad = (degrees: number) => (degrees * PI) / 180

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, block } = workshop(tier)
  const round = by(24, 64, 110)
  const ring = (inner: number, outer: number, from: number, to: number, sides = round) =>
    lathe(
      [
        [inner, from],
        [outer, from],
        [outer, to],
        [inner, to],
        [inner, from],
      ],
      sides,
    )

  const base = body('base')
  base(block(0.15, 0.01, 0.15, 0.004).translate(0, 0.005, 0), 'wood', COLORS.base)
  base(
    new CylinderGeometry(RADIUS + 0.004, RADIUS + 0.004, 0.002, round).translate(0, 0.011, 0),
    'wood',
    0x7d5839,
  )

  // --- The glass: case, lid and tube ---
  body('case', 'case', true)(ring(RADIUS - WALL, RADIUS, FLOOR, ROOF), 'glass', COLORS.glass)
  const lid = body('lid', 'lid', true)
  lid(ring(0.0086, RADIUS + 0.003, ROOF + 0.0002, ROOF + 0.0022), 'glass', COLORS.glass)
  lid(ring(0.0086, 0.0116, ROOF + 0.0024, ROOF + 0.006, by(14, 36, 60)), 'brass', COLORS.brass)
  body('tube', 'tube', true)(
    ring(0.0088, 0.0102, ROOF + 0.006, HEAD, by(14, 36, 60)),
    'glass',
    COLORS.glass,
  )

  // --- The scale on the floor ---
  const scale = body('scale')
  scale(
    new CylinderGeometry(RADIUS - 0.003, RADIUS - 0.003, 0.0008, round).translate(0, FLOOR + 0.0004, 0),
    'paint',
    COLORS.paper,
  )
  const flat = FLOOR + 0.0012
  for (let degrees = 0; degrees <= 90; degrees += by(10, 5, 5)) {
    const long = degrees % 10 === 0
    scale(
      block(0.0007, 0.0006, long ? 0.0055 : 0.003, 0.0001)
        .translate(0, flat, -0.0548 - (long ? 0 : 0.0012))
        .rotateY(rad(degrees)),
      'paint',
      COLORS.ink,
    )
  }
  for (const degrees of [0, 30, 60, 90]) {
    const place = [-0.0455 * sin(rad(degrees)), -0.0455 * cos(rad(degrees))] as const
    for (const stroke of numberBars(tier, String(degrees), {
      x: 0,
      y: 0,
      z: 0,
      tall: 0.0085,
      thick: 0.0011,
    })) {
      stroke.computeBoundingBox()
      scale(stroke.rotateX(-PI / 2).translate(place[0], flat, place[1]), 'paint', COLORS.ink)
    }
  }

  // --- The head: a dial that stays, and a knob with a pointer that turns the wire ---
  const dial = body('dial')
  dial(ring(0.0088, 0.0185, HEAD - 0.0004, HEAD + 0.0016, by(20, 48, 80)), 'brass', COLORS.brass)
  dial(ring(0.0104, 0.0122, HEAD - 0.01, HEAD - 0.0002, by(14, 36, 60)), 'brass', COLORS.brass)
  for (let i = 0; i < by(8, 24, 24); i++)
    dial(
      block(0.0004, 0.0005, i % 6 === 0 ? 0.0036 : 0.0022, 0.0001)
        .translate(0, HEAD + 0.0018, 0.016)

        .rotateY((i / by(8, 24, 24)) * 2 * PI),
      'paint',
      COLORS.ink,
    )
  const knob = body('knob')
  knob(bar([0, -0.007, 0], [0, 0.009, 0], 0.0026), 'brass', COLORS.brass)
  knob(
    new CylinderGeometry(0.0062, 0.0062, 0.0042, by(16, 40, 64)).translate(0, 0.0105, 0),
    'dark-steel',
    COLORS.dark,
  )
  knob(block(0.0014, 0.0012, 0.0168, 0.0003).translate(0, 0.0034, -0.0094), 'paint', COLORS.still)

  // --- The wire, with three small flags that show how it is twisted ---
  const bottom = LEVEL + 0.0062
  body('wire')(
    bar([0, bottom, 0], [0, HEAD - 0.006, 0], 0.0005, 0.0005, by(5, 8, 12)),
    'machined',
    COLORS.silver,
  )
  const flags = [0.25, 0.5, 0.75]
  flags.forEach((_, i) =>
    body('flags', `flag-${i + 1}`)(
      block(0.0072, 0.006, 0.0006, 0.0002).translate(0.0042, 0, 0),
      'paint',
      COLORS.flag,
    ),
  )

  // --- The needle, with its ball on one end and a paper disk on the other ---
  const needle = body('needle')
  needle(bar([0, 0, 0.032], [0, 0, BALL - REACH], 0.0009), 'plastic', COLORS.shellac)
  needle(bar([0, -0.004, 0], [0, 0.0064, 0], 0.0018), 'brass', COLORS.brass)
  body('disk')(
    new CylinderGeometry(0.0066, 0.0066, 0.0008, by(14, 32, 52)).rotateZ(PI / 2).translate(0, 0, 0.034),
    'paint',
    COLORS.paper,
  )
  const pith = (part: string, color: number) =>
    body(part)(new SphereGeometry(BALL, by(10, 24, 40), by(8, 18, 30)), 'paint', color)
  pith('moving-ball', COLORS.pith)
  pith('still-ball', COLORS.still)
  const rod = body('rod')
  rod(bar([0, LEVEL + BALL - 0.0002, -REACH], [0, ROOF + 0.012, -REACH], 0.001), 'plastic', COLORS.shellac)
  rod(
    new CylinderGeometry(0.0062, 0.0062, 0.0024, by(14, 36, 56)).translate(0, ROOF + 0.0036, -REACH),
    'wood',
    COLORS.base,
  )

  // --- The field around the ball that stays, drawn as lines with arrows ---
  const field = body('field', 'field', true)
  const up = new Vector3(0, 1, 0)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI + PI / 12
    const way = new Vector3(cos(a), 0, sin(a))
    const from = way.clone().multiplyScalar(BALL + 0.0006)
    const to = way.clone().multiplyScalar(0.013)
    if (way.x < -0.9) continue
    field(bar([from.x, 0, from.z], [to.x, 0, to.z], 0.00036, 0.00036, by(4, 6, 8)), 'paint', COLORS.field)
    field(
      new ConeGeometry(0.0012, 0.0032, by(5, 10, 14))
        .applyQuaternion(new Quaternion().setFromUnitVectors(up, way))
        .translate(way.x * 0.0138, 0, way.z * 0.0138),
      'paint',
      COLORS.field,
    )
  }
  // --- The push on the ball that moves: a shaft that grows and a tip ---
  body('push', 'push-shaft', true)(
    new CylinderGeometry(0.0009, 0.0009, 1, by(6, 12, 18)).rotateX(PI / 2).translate(0, 0, 0.5),
    'paint',
    COLORS.push,
  )
  body('push', 'push-tip', true)(
    new ConeGeometry(0.0026, 0.006, by(8, 16, 26)).rotateX(PI / 2).translate(0, 0, 0.003),
    'paint',
    COLORS.push,
  )

  const pose = (phase: number): Record<string, Pose> => {
    const [apart, knobTurn] = [rad(apartAt(phase)), rad(knobAt(phase))]
    const poses: Record<string, Pose> = {}
    const spin = turned('y', apart)
    const ball = new Vector3(-REACH * sin(apart), LEVEL, -REACH * cos(apart))
    poses.needle = { position: new Vector3(0, LEVEL, 0), rotation: spin }
    poses.disk = { position: new Vector3(0, LEVEL, 0), rotation: spin }
    poses['moving-ball'] = { position: ball }
    poses['still-ball'] = { position: new Vector3(0, LEVEL, -REACH) }
    poses.knob = { position: new Vector3(0, HEAD, 0), rotation: turned('y', -knobTurn) }
    flags.forEach((share, i) => {
      poses[`flag-${i + 1}`] = {
        position: new Vector3(0, bottom + share * (HEAD - bottom) - 0.004, 0),
        rotation: turned('y', -knobTurn * share + (phase > 0.08 && phase < 0.99 ? apart : 0) * (1 - share)),
      }
    })
    const on = chargedAt(phase)
    poses.field = on ? { position: new Vector3(0, LEVEL, -REACH), scale: new Vector3(1, 1, 1) } : HIDDEN
    const long = pushAt(phase)
    // The arrow and its tip together are as long as the push is strong
    const tip = min(1, (long * 0.6) / 0.006)
    const length = long - tip * 0.006

    // Along the circle, away from the ball that stays: to the left from the front
    const heading = turned('y', apart - PI / 2)
    const start = new Vector3(0, 0, BALL + 0.0004).applyQuaternion(heading).add(ball)
    poses['push-shaft'] = on
      ? { position: start, rotation: heading, scale: new Vector3(max(tip, 0.4), max(tip, 0.4), length) }
      : HIDDEN
    poses['push-tip'] = on
      ? {
          position: new Vector3(0, 0, length).applyQuaternion(heading).add(start),
          rotation: heading,
          scale: new Vector3(max(tip, 0.4), max(tip, 0.4), tip),
        }
      : HIDDEN
    return poses
  }
  return { bodies, pose, frames: 200, jumps: [0.08, 0.95] }
}
