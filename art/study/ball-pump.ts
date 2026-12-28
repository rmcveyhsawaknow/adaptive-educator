// A hand pump with a small ball on its hose. The cut takes away the front half of the pump, the hose and the ball.
// How it moves is in ball-pump-motion.ts.
import {
  BoxGeometry,
  Path,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type CatmullRomCurve3,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  DOTS,
  flapsAt,
  flatAt,
  FLOOR,
  heightAt,
  leavesAt,
  pistonAt,
  PISTON,
  PULL,
  PUSH,
  restAt,
  SPREAD,
  TRAVEL,
  UP,
  valveAt,
} from './ball-pump-motion.ts'
import { between, HIDDEN, smoothPath, turned, workshop, type Point } from './shapes.ts'

const { PI, cos, sin } = Math

const COLORS = {
  barrel: 0x9aa7ae,
  cap: 0x2a2f36,
  metal: 0xb4babf,
  piston: 0x3a3f45,
  flap: 0xd98a2b,
  valve: 0xd6452f,
  handle: 0x2a2f36,
  hose: 0x4a4f55,
  ball: 0xe0702c,
  line: 0x33261c,
  fresh: 0x39b7e6,
  old: 0xbfe6f5,
  foot: 0x2a2f36,
}

/** The middle of the pump, and the middle and size of the ball. */
const AT = -0.065
const BALL = { x: 0.062, y: 0.0705, r: 0.07, wall: 0.0022 }
const PORT = 0.0275
/** How far the dots, the holes and the flaps are from the middle of the pump. */
const SIDE = 0.0075

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, block } = workshop(tier)
  const [INNER, OUTER, TOP] = [0.015, 0.017, 0.182]

  // --- Pump ---
  const barrel = body('barrel')
  barrel(
    lathe([
      [INNER, FLOOR + 0.012],
      [OUTER, FLOOR + 0.012],
      [OUTER, TOP],
      [INNER, TOP],
      [INNER, FLOOR + 0.012],
    ]).translate(AT, 0, 0),
    'paint',
    COLORS.barrel,
  )
  // Around the way out, the wall has a hole on the right
  const open = 0.32
  const lower = new Shape()
  lower.absarc(0, 0, OUTER, open, 2 * PI - open)
  lower.absarc(0, 0, INNER, 2 * PI - open, open, true)
  lower.closePath()
  barrel(
    extruded(lower, 0.012, 0, by(16, 40, 64))
      .rotateX(-PI / 2)
      .translate(AT, FLOOR + 0.006, 0),
    'paint',
    COLORS.barrel,
  )
  barrel(
    lathe([
      [0, 0.012],
      [OUTER, 0.012],
      [OUTER, FLOOR],
      [0, FLOOR],
    ]).translate(AT, 0, 0),
    'paint',
    COLORS.barrel,
  )
  const cap = body('cap')
  const lid = new Shape().absarc(0, 0, OUTER + 0.0025, 0, 2 * PI)
  lid.holes.push(new Path().absarc(0, 0, 0.0033, 0, 2 * PI, true))
  for (const side of [1, -1]) lid.holes.push(new Path().absarc(side * SIDE, 0, 0.0036, 0, 2 * PI, true))
  cap(
    extruded(lid, 0.006, 0, by(12, 28, 44))
      .rotateX(PI / 2)
      .translate(AT, TOP + 0.0032, 0),
    'plastic',
    COLORS.cap,
  )

  const handle = body('handle')
  handle(bar([0, PISTON - 0.001, 0], [0, 0.176, 0], 0.0028), 'machined', COLORS.metal)
  handle(bar([-0.042, 0.182, 0], [0.042, 0.182, 0], 0.0075), 'rubber', COLORS.handle)
  for (const side of [1, -1])
    handle(
      new SphereGeometry(0.0075, by(8, 18, 28), by(6, 12, 18)).translate(side * 0.042, 0.182, 0),
      'rubber',
      COLORS.handle,
    )
  const disc = new Shape().absarc(0, 0, INNER - 0.0004, 0, 2 * PI)
  for (const side of [1, -1]) disc.holes.push(new Path().absarc(side * SIDE, 0, 0.0035, 0, 2 * PI, true))
  body('piston')(
    extruded(disc, PISTON, 0, by(12, 28, 44))
      .rotateX(PI / 2)
      .translate(0, PISTON / 2, 0),
    'rubber',
    COLORS.piston,
  )
  // A flap hangs from its outer edge, so that a dot can pass beside it
  for (const side of [1, -1])
    body('flaps', side > 0 ? 'flap-right' : 'flap-left')(
      block(0.0082, 0.0008, 0.0086, 0.0003).translate(-side * 0.0041, -0.0005, 0),
      'rubber',
      COLORS.flap,
    )

  // --- Way out: a short pipe, the valve, the hose and the needle that goes into the ball ---
  const PIPE = [AT + 0.0148, AT + 0.032] as const
  const [HOLE, WALL] = [0.0042, 0.0062]
  const hose = body('hose')
  const pipe = (from: number, to: number, outer: number) =>
    lathe(
      [
        [HOLE, from],
        [outer, from],
        [outer, to],
        [HOLE, to],
        [HOLE, from],
      ],
      by(10, 28, 44),
    ).rotateZ(-PI / 2)
  hose(pipe(PIPE[0], PIPE[1], WALL + 0.0006).translate(0, PORT, 0), 'brass', 0xc9a24a)
  const INTO = BALL.x - BALL.r
  const way = smoothPath([
    [PIPE[1] - 0.001, PORT, 0],
    [PIPE[1] + 0.006, PORT, 0],
    [-0.018, 0.045, 0],
    [INTO - 0.016, BALL.y - 0.002, 0],
    [INTO - 0.009, BALL.y, 0],
    [INTO - 0.002, BALL.y, 0],
  ])
  const skin = (path: CatmullRomCurve3, radius: number, inside: boolean) => {
    const made = new TubeGeometry(path, by(14, 40, 70), radius, by(8, 18, 28), false)
    if (inside) {
      const index = made.getIndex()!
      for (let i = 0; i < index.count; i += 3) {
        const first = index.getX(i)
        index.setX(i, index.getX(i + 2))
        index.setX(i + 2, first)
      }
    }
    return made
  }
  hose(skin(way, WALL, false), 'rubber', COLORS.hose)
  hose(skin(way, HOLE, true), 'rubber', COLORS.hose)
  hose(pipe(INTO - 0.004, INTO + 0.006, WALL - 0.0008).translate(0, BALL.y, 0), 'brass', 0xc9a24a)

  const VALVE = AT + 0.021
  body('valve')(block(0.0011, 0.0078, 0.0078, 0.0002).translate(0, -0.0039, 0), 'rubber', COLORS.valve)

  // --- Ball: a thin wall with a dent at the top while it is flat ---
  const arc = (r: number, from: number, to: number, count: number) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const at = from + ((to - from) * i) / count
      return [r * sin(at), -r * cos(at)] as const
    })
  const rounds = by(16, 40, 64)
  const dent = (point: Vector3) => {
    const start = BALL.r * 0.42
    if (point.y > start) point.y = start + (point.y - start) * 0.42
    return point
  }
  const ball = body('ball')
  bodies.at(-1)!.morphs = [dent]
  ball(
    lathe(
      [...arc(BALL.r, 0, PI, rounds), ...arc(BALL.r - BALL.wall, PI, 0, rounds), [0, -BALL.r]],
      by(22, 56, 88),
    ),
    'rubber',
    COLORS.ball,
    { crease: 60 },
  )

  // --- Air ---
  const size = 0.003
  const grain = () => new SphereGeometry(size, by(7, 16, 24), by(5, 12, 18))
  // Places in the ball: every second one is free at the start. All of them lie below the dent.
  const places = Array.from({ length: 2 * DOTS }, (_, i): Point => {
    const [r, turn] = [0.054 * Math.sqrt((i + 0.6) / (2 * DOTS)), i * PI * (3 - Math.sqrt(5))]
    const y = r * sin(turn)
    return [BALL.x + r * cos(turn), BALL.y + (y > 0 ? y * 0.62 : y), 0.012 * sin(i * 2.1)]
  })
  const old = body('ball-air')
  for (let i = 0; i < DOTS; i++) old(grain().translate(...places[2 * i + 1]!), 'ceramic', COLORS.old)
  for (let i = 0; i < DOTS; i++) {
    body('pump-air', `air-${i}`)(grain(), 'ceramic', COLORS.fresh)
    body('pump-air', `next-${i}`)(grain(), 'ceramic', COLORS.fresh)
  }

  // --- Foot and board ---
  const foot = body('foot')
  foot(block(0.09, 0.011, 0.05, 0.003).translate(AT, 0.0064, 0), 'plastic', COLORS.foot)
  const rest = lathe([
    [0.024, 0.0002],
    [0.03, 0.0002],
    [0.03, 0.006],
    [0.026, 0.006],
    [0.024, 0.0002],
  ])
  foot(rest.translate(BALL.x, 0, 0), 'plastic', COLORS.foot)
  foot(new BoxGeometry(0.29, 0.005, 0.12).translate(0.005, -0.0027, 0), 'wood', 0xb98a55)

  const xOf = (i: number) => AT + (i % 2 ? SIDE : -SIDE)
  const pose = (phase: number): Record<string, Pose> => {
    const piston = pistonAt(phase)
    const made: Record<string, Pose> = {
      handle: { position: new Vector3(AT, piston, 0) },
      piston: { position: new Vector3(AT, piston, 0) },
      valve: {
        position: new Vector3(VALVE, PORT + 0.0039, 0),
        rotation: turned('z', valveAt(phase) * 1.45),
      },
      ball: { position: new Vector3(BALL.x, BALL.y, 0), morphs: [flatAt(phase)] },
    }
    for (const side of [1, -1])
      made[side > 0 ? 'flap-right' : 'flap-left'] = {
        position: new Vector3(AT + side * 0.0117, piston, 0),
        rotation: turned('z', side * flapsAt(phase) * 1.5),
      }
    const gone = 1 - between(phase, 0.94, 0.985)
    for (let i = 0; i < DOTS; i++) {
      const leaves = leavesAt(i)
      const position = new Vector3(xOf(i), heightAt(i, phase), 0)
      if (phase >= leaves) {
        const along = (phase - leaves) / TRAVEL
        const place = new Vector3(...places[2 * i]!)
        const from = new Vector3(xOf(i), FLOOR + 0.0035, 0)
        const door = way.getPoint(0)
        if (along < 0.3) position.lerpVectors(from, door, along / 0.3)
        else if (along < 1) position.copy(way.getPointAt((along - 0.3) / 0.7))
        else
          position.lerpVectors(
            way.getPoint(1),
            place,
            between(phase, leaves + TRAVEL, leaves + TRAVEL + SPREAD),
          )
      }
      position.y = Math.max(position.y, FLOOR + 0.0032)
      made[`air-${i}`] = { position, scale: new Vector3(gone, gone, gone).max(HIDDEN.scale!) }

      // New air falls in through the cap once the piston is below its place. Then the piston goes up past it.
      const room = i === 0 ? restAt(0) + 0.0135 : restAt(i)
      const start = PUSH[1] - 0.05 - 0.036 * i
      const fall = between(phase, start, start + 0.08)
      const last = i === 0 ? between(phase, PULL[0] + 0.05, PULL[0] + 0.09) * 0.0135 : 0
      const grown = between(phase, start - 0.02, start)
      made[`next-${i}`] = {
        position: new Vector3(xOf(i), UP + 0.038 - (UP + 0.038 - room) * fall - last, 0),
        scale: new Vector3(grown, grown, grown).max(HIDDEN.scale!),
      }
    }
    return made
  }
  return { bodies, pose, frames: 160 }
}
