// A small wind-up clock with a pendulum, about 30 cm high. The dial faces along z, and all shafts lie along z. The cut
// takes away the front of the case and the middle of the dial. How it turns is in wind-up-clock-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  PlaneGeometry,
  Quaternion,
  Shape,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { barrelAt, betweenAt, hourAt, minuteAt, swingAt, TEETH, tickAt } from './wind-up-clock-motion.ts'

const { PI, cos, sin, atan2, hypot } = Math

const COLORS = {
  wood: 0x8a5a34,
  dial: 0xf4eedd,
  ink: 0x22262b,
  short: 0xb8402f,
  long: 0x2f5fa8,
  brass: 0xc9a24a,
  pale: 0xdcc27a,
  steel: 0x9aa1a6,
  spring: 0x55708c,
  bob: 0xd0a63e,
}

/** Lines of the ten digits in a box that is 1 high. */
const DIGITS: Record<string, readonly (readonly [number, number])[]> = {
  '0': [
    [0.3, 1],
    [0.06, 0.8],
    [0.06, 0.2],
    [0.3, 0],
    [0.54, 0.2],
    [0.54, 0.8],
    [0.3, 1],
  ],
  '1': [
    [0.1, 0.78],
    [0.34, 1],
    [0.34, 0],
  ],
  '2': [
    [0.05, 0.78],
    [0.2, 1],
    [0.42, 1],
    [0.55, 0.8],
    [0.5, 0.56],
    [0.05, 0],
    [0.57, 0],
  ],
  '3': [
    [0.05, 0.86],
    [0.28, 1],
    [0.53, 0.86],
    [0.5, 0.62],
    [0.24, 0.53],
    [0.53, 0.42],
    [0.55, 0.16],
    [0.28, 0],
    [0.04, 0.14],
  ],
  '4': [
    [0.42, 0],
    [0.42, 1],
    [0.02, 0.32],
    [0.6, 0.32],
  ],
  '5': [
    [0.52, 1],
    [0.12, 1],
    [0.08, 0.55],
    [0.36, 0.62],
    [0.56, 0.42],
    [0.52, 0.14],
    [0.28, 0],
    [0.04, 0.12],
  ],
  '6': [
    [0.48, 0.96],
    [0.2, 0.76],
    [0.06, 0.4],
    [0.1, 0.1],
    [0.32, 0],
    [0.54, 0.14],
    [0.54, 0.4],
    [0.32, 0.54],
    [0.08, 0.36],
  ],
  '7': [
    [0.04, 1],
    [0.56, 1],
    [0.22, 0],
  ],
  '8': [
    [0.3, 0.54],
    [0.08, 0.7],
    [0.12, 0.93],
    [0.3, 1],
    [0.48, 0.93],
    [0.52, 0.7],
    [0.3, 0.54],
    [0.05, 0.32],
    [0.1, 0.08],
    [0.3, 0],
    [0.5, 0.08],
    [0.55, 0.32],
    [0.3, 0.54],
  ],
  '9': [
    [0.12, 0.04],
    [0.4, 0.24],
    [0.54, 0.6],
    [0.5, 0.9],
    [0.28, 1],
    [0.06, 0.86],
    [0.06, 0.6],
    [0.28, 0.46],
    [0.52, 0.64],
  ],
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part) => {
    const made: Body = { part, name, pieces: [], unshaded: false }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, crease?: number) =>
      void made.pieces.push({ geometry, surface, color, crease })
  }
  /** A flat shape made thick, with its back at `from` and its front at `to`. */
  const slab = (shape: Shape, from: number, to: number, bevel = 0, curve = by(5, 14, 24)) =>
    new ExtrudeGeometry(shape, {
      depth: to - from - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel,
      bevelSegments: by(1, 2, 3),
      curveSegments: curve,
    }).translate(0, 0, from + bevel)
  const rod = (radius: number, from: number, to: number, x = 0, y = 0) =>
    new CylinderGeometry(radius, radius, to - from, by(9, 20, 32))
      .rotateX(PI / 2)
      .translate(x, y, (from + to) / 2)
  const circle = (r: number, x = 0, y = 0) => new Shape().absarc(x, y, r, 0, 2 * PI, false) as Shape
  const hole = (r: number, x = 0, y = 0) => new Path().absarc(x, y, r, 0, 2 * PI, true) as Path
  const rounded = <T extends Path>(shape: T, wide: number, low: number, high: number, r: number): T => {
    shape.moveTo(-wide + r, low)
    shape.lineTo(wide - r, low)
    shape.absarc(wide - r, low + r, r, -PI / 2, 0)
    shape.lineTo(wide, high - r)
    shape.absarc(wide - r, high - r, r, 0, PI / 2)
    shape.lineTo(-wide + r, high)
    shape.absarc(-wide + r, high - r, r, PI / 2, PI)
    shape.lineTo(-wide, low + r)
    shape.absarc(-wide + r, low + r, r, PI, 1.5 * PI)
    return shape
  }
  /** A toothed wheel. `turn` is the angle of the middle of one tooth. */
  const gear = (teeth: number, reach: number, from: number, to: number, turn: number, holes = 0) => {
    const depth = (reach / teeth) * 1.9
    const each = (2 * PI) / teeth
    const shape = new Shape()
    for (let i = 0; i < teeth; i++)
      for (const [share, radius] of [
        [-0.3, reach - depth * 0.6],
        [-0.12, reach + depth * 0.45],
        [0.12, reach + depth * 0.45],
        [0.3, reach - depth * 0.6],
      ] as const) {
        const at = turn + (i + share) * each
        if (i === 0 && share === -0.3) shape.moveTo(radius * cos(at), radius * sin(at))
        else shape.lineTo(radius * cos(at), radius * sin(at))
      }
    shape.closePath()
    for (let i = 0; i < holes; i++) {
      const at = ((i + 0.5) / holes) * 2 * PI
      shape.holes.push(hole(reach * 0.25, reach * 0.56 * cos(at), reach * 0.56 * sin(at)))
    }
    return slab(shape, from, to)
  }

  // Where the wheels stand. Two that touch are as far apart as both reach together
  const SMALL = 0.0008
  const between = { angle: -0.7, reach: (TEETH.cannon + TEETH.between) * SMALL }
  const barrel = { angle: -2.36, reach: (TEETH.barrel + TEETH.barrelPinion) * 0.0007 }
  const tick = { angle: PI / 2, reach: (TEETH.center + TEETH.tick) * 0.0007 }
  const spot = ({ angle, reach }: { angle: number; reach: number }) =>
    [reach * cos(angle), reach * sin(angle)] as const
  const BETWEEN = spot(between)
  const BARREL = spot(barrel)
  const TICK = spot(tick)
  const PIVOT = TICK[1] + 0.034
  /** A driven wheel has a gap where the tooth of the driving one comes in. */
  const gap = (angle: number, teeth: number) => angle + PI + PI / teeth

  /** How finely the large circles of the dial are drawn */
  const ROUND = by(18, 36, 60)

  // --- Case ---
  const [WIDE, LOW, HIGH] = [0.118, -0.196, 0.12]
  const [BACK, FRONT, WALL] = [-0.062, 0.022, 0.006]
  const shell = body('case')
  const ring = rounded(new Shape(), WIDE, LOW, HIGH, 0.02)
  ring.holes.push(rounded(new Path(), WIDE - WALL, LOW + WALL, HIGH - WALL, 0.015))
  shell(slab(ring, BACK + WALL, FRONT - WALL), 'paint', COLORS.wood)
  const back = rounded(new Shape(), WIDE, LOW, HIGH, 0.02)
  back.holes.push(hole(0.0045, ...BARREL))
  shell(slab(back, BACK, BACK + WALL), 'paint', COLORS.wood)
  const front = rounded(new Shape(), WIDE, LOW, HIGH, 0.02)
  front.holes.push(hole(0.107), rounded(new Path(), 0.055, -0.182, -0.114, 0.012))
  shell(slab(front, FRONT - WALL, FRONT, 0, ROUND), 'paint', COLORS.wood)
  for (const x of [-1, 1])
    shell(
      new BoxGeometry(0.05, 0.012, 0.094).translate(x * 0.082, LOW - 0.0062, (BACK + FRONT) / 2),
      'paint',
      COLORS.wood,
    )

  /** A dark line on the dial. On the low tier it is only the face that shows, to save triangles. */
  const mark = (length: number, thick: number) =>
    tier === 'low'
      ? new PlaneGeometry(length, thick).translate(0, 0, 0.0004)
      : new BoxGeometry(length, thick, 0.0008)

  // --- Dial: the middle goes with the cut, the ring with the numbers stays ---
  const [INNER, OUTER, FACE] = [0.079, 0.1065, 0.0245]
  const middle = circle(INNER - 0.0004)
  middle.holes.push(hole(0.0062))
  body('face')(slab(middle, FACE - 0.0025, FACE, 0, ROUND), 'ceramic', COLORS.dial)
  const numbers = body('numbers')
  const band = circle(OUTER)
  band.holes.push(hole(INNER))
  numbers(slab(band, FACE - 0.003, FACE, 0, ROUND), 'ceramic', COLORS.dial)
  const TALL = 0.0145
  for (let hour = 1; hour <= 12; hour++) {
    const at = PI / 2 - (hour / 12) * 2 * PI
    const text = String(hour)
    const width = (text.length * 0.6 + (text.length - 1) * 0.1) * TALL
    const [x, y] = [0.0895 * cos(at) - width / 2, 0.0895 * sin(at) - TALL / 2]
    text.split('').forEach((digit, place) => {
      const points = DIGITS[digit]!.map(([a, b]) => [x + (a + place * 0.62) * TALL, y + b * TALL] as const)
      for (let i = 1; i < points.length; i++) {
        const [[ax, ay], [bx, by_]] = [points[i - 1]!, points[i]!]
        numbers(
          mark(hypot(bx - ax, by_ - ay) + 0.0018, 0.0021)
            .rotateZ(atan2(by_ - ay, bx - ax))
            .translate((ax + bx) / 2, (ay + by_) / 2, FACE + 0.0003 + i * 0.00002),
          'paint',
          COLORS.ink,
        )
      }
    })
  }
  for (let i = 0; i < 60; i++) {
    const at = (i / 60) * 2 * PI
    const long = i % 5 === 0
    numbers(
      mark(long ? 0.0055 : 0.003, long ? 0.0018 : 0.0008)
        .translate(0.1035 - (long ? 0.001 : 0), 0, FACE + 0.0003)
        .rotateZ(at),
      'paint',
      COLORS.ink,
    )
  }

  // --- Plate that holds the shafts, and posts that hold the ring ---
  const plate = body('plate')
  const board = rounded(new Shape(), 0.098, -0.098, 0.098, 0.03)
  board.holes.push(hole(0.0035, 0, PIVOT), hole(0.0035, ...BARREL))
  plate(slab(board, -0.038, -0.035), 'brass', COLORS.pale)
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      plate(rod(0.0028, -0.0352, FACE - 0.0032, x * 0.0665, y * 0.0665), 'machined', COLORS.steel)

  // --- Spring in its box, with the key at the back ---
  const box = body('spring-box')
  const reach = TEETH.barrel * 0.0007
  box(
    gear(TEETH.barrel, reach, -0.026, -0.022, gap(barrel.angle, TEETH.barrel) - PI / TEETH.barrel),
    'brass',
    COLORS.brass,
  )
  const rim = circle(reach - 0.004)
  rim.holes.push(hole(reach - 0.0058))
  box(slab(rim, -0.0221, -0.01, 0, by(12, 24, 40)), 'brass', COLORS.brass)
  const spring = body('spring')
  const coils = 6
  const many = coils * by(12, 30, 48)
  const outline = (r: number) =>
    Array.from({ length: many + 1 }, (_, i) => {
      const at = (i / many) * coils * 2 * PI
      const from = 0.0052 + (i / many) * (reach - 0.0062 - 0.0052) + r
      return [from * cos(at), from * sin(at)] as const
    })
  const strip = new Shape()
  const [outside, inside] = [outline(0), outline(-0.0011)]
  outside.forEach(([x, y], i) => (i ? strip.lineTo(x, y) : strip.moveTo(x, y)))
  inside.reverse().forEach(([x, y]) => strip.lineTo(x, y))
  strip.closePath()
  spring(slab(strip, -0.0215, -0.0112), 'machined', COLORS.spring)
  const key = body('key')
  key(rod(0.003, -0.078, -0.0105, ...BARREL), 'machined', COLORS.steel)
  key(rod(0.0046, -0.0218, -0.0105, ...BARREL), 'machined', COLORS.steel)
  for (const side of [-1, 1]) {
    const wing = circle(0.0105)
    wing.holes.push(hole(0.0055))
    key(
      slab(wing, -0.0018, 0.0018, 0.0005)
        .rotateX(PI / 2)
        .translate(BARREL[0] + side * 0.0112, BARREL[1], -0.081),
      'machined',
      COLORS.steel,
    )
  }

  // --- Shaft of the minute hand, with a wheel for the spring, one for the tick wheel and one for the hour hand ---
  const long = body('minute-hand')
  const hand = (length: number, wide: number, tail: number, from: number) => {
    const shape = new Shape()
    shape.moveTo(-wide * 0.6, -tail)
    shape.lineTo(wide * 0.6, -tail)
    shape.lineTo(wide, 0)
    shape.lineTo(wide * 0.75, length * 0.8)
    shape.lineTo(0, length)
    shape.lineTo(-wide * 0.75, length * 0.8)
    shape.lineTo(-wide, 0)
    shape.closePath()
    return slab(shape, from, from + 0.0018)
  }
  long(hand(0.0755, 0.0032, 0.015, 0.0318), 'paint', COLORS.long)
  long(rod(0.0066, 0.0316, 0.0342), 'paint', COLORS.long)
  const middleShaft = body('middle-shaft')
  middleShaft(rod(0.0022, -0.0352, 0.0355), 'machined', COLORS.steel)
  middleShaft(
    gear(TEETH.barrelPinion, TEETH.barrelPinion * 0.0007, -0.027, -0.021, barrel.angle),
    'machined',
    COLORS.steel,
  )
  middleShaft(
    gear(TEETH.center, TEETH.center * 0.0007, -0.0065, -0.0015, tick.angle),
    'brass',
    COLORS.brass,
  )
  middleShaft(
    gear(TEETH.cannon, TEETH.cannon * SMALL, 0.0065, 0.0095, between.angle),
    'brass',
    COLORS.brass,
  )

  // --- The wheel between the hands, and the wheel of the hour hand ---
  const middleWheel = body('between-wheel')
  middleWheel(
    gear(TEETH.between, TEETH.between * SMALL, 0.0067, 0.0093, gap(between.angle, TEETH.between), 5),
    'brass',
    COLORS.brass,
  )
  middleWheel(
    gear(TEETH.betweenPinion, TEETH.betweenPinion * SMALL, 0.0092, 0.0158, between.angle + PI),
    'brass',
    COLORS.pale,
  )
  plate(rod(0.0019, -0.0352, 0.0175, ...BETWEEN), 'machined', COLORS.steel)
  const hourWheel = body('hour-wheel')
  const pipe = circle(0.0056)
  pipe.holes.push(hole(0.0027))
  hourWheel(
    gear(TEETH.hour, TEETH.hour * SMALL, 0.0118, 0.0144, gap(between.angle + PI, TEETH.hour), 5),
    'brass',
    COLORS.brass,
  )
  hourWheel(slab(pipe, 0.0118, 0.0272), 'brass', COLORS.brass)
  const short = body('hour-hand')
  const wide = hand(0.049, 0.0046, 0.013, 0.0274)
  short(wide, 'paint', COLORS.short)
  short(rod(0.0082, 0.0272, 0.0294), 'paint', COLORS.short)

  // --- The tick wheel, the arm that holds it, and the pendulum behind the plate ---
  const tickWheel = body('tick-wheel')
  tickWheel(
    gear(TEETH.tick, TEETH.tick * 0.0007, -0.006, -0.0025, gap(tick.angle, TEETH.tick), 5),
    'brass',
    COLORS.brass,
  )
  const points = new Shape()
  const RIM = 0.022
  for (let i = 0; i < TEETH.escape; i++) {
    const at = PI / 6 + (i / TEETH.escape) * 2 * PI
    const each = (2 * PI) / TEETH.escape
    const a = [RIM * cos(at), RIM * sin(at)] as const
    if (i) points.lineTo(...a)
    else points.moveTo(...a)
    points.lineTo((RIM - 0.0062) * cos(at + each * 0.22), (RIM - 0.0062) * sin(at + each * 0.22))
    points.lineTo((RIM - 0.0062) * cos(at + each * 0.75), (RIM - 0.0062) * sin(at + each * 0.75))
  }
  points.closePath()
  tickWheel(slab(points, 0.0004, 0.0034), 'machined', COLORS.steel)
  tickWheel(rod(0.0045, -0.0026, 0.0005), 'brass', COLORS.brass)
  plate(rod(0.0017, -0.0352, 0.0052, ...TICK), 'machined', COLORS.steel)
  const arm = body('tick-arm')
  const [px, py] = [RIM * sin(0.916), RIM * cos(0.916) - 0.0333]
  const anchor = new Shape()
  anchor.moveTo(-0.0042, 0.0045)
  anchor.lineTo(0.0042, 0.0045)
  anchor.lineTo(px + 0.0035, py + 0.013)
  anchor.lineTo(px + 0.0008, py + 0.0002)
  anchor.lineTo(px - 0.0022, py + 0.0022)
  anchor.lineTo(px - 0.0012, py + 0.012)
  anchor.lineTo(0, -0.0045)
  anchor.lineTo(-px + 0.0012, py + 0.012)
  anchor.lineTo(-px + 0.0022, py + 0.0022)
  anchor.lineTo(-px - 0.0008, py + 0.0002)
  anchor.lineTo(-px - 0.0035, py + 0.013)
  anchor.closePath()
  arm(slab(anchor, 0.0006, 0.0032), 'machined', COLORS.spring)
  arm(rod(0.002, -0.0475, 0.0045), 'machined', COLORS.steel)
  const pendulum = body('pendulum')
  const DOWN = -0.157 - PIVOT
  pendulum(rod(0.0048, -0.0478, -0.0438), 'machined', COLORS.steel)
  pendulum(
    new CylinderGeometry(0.0015, 0.0015, -DOWN, by(7, 14, 20)).translate(0, DOWN / 2, -0.0458),
    'machined',
    COLORS.steel,
  )
  pendulum(
    new CylinderGeometry(0.021, 0.021, 0.007, by(20, 40, 64)).rotateX(PI / 2).translate(0, DOWN, -0.0458),
    'brass',
    COLORS.bob,
  )
  pendulum(
    new TorusGeometry(0.0175, 0.001, by(4, 8, 12), by(20, 40, 64)).translate(0, DOWN, -0.0423),
    'brass',
    COLORS.brass,
  )

  const Z = new Vector3(0, 0, 1)
  const spin = (angle: number, [x, y]: readonly [number, number] = [0, 0]): Pose => ({
    position: new Vector3(x, y, 0),
    rotation: new Quaternion().setFromAxisAngle(Z, angle),
  })
  const pose = (phase: number): Record<string, Pose> => ({
    'minute-hand': spin(minuteAt(phase)),
    'middle-shaft': spin(minuteAt(phase)),
    'hour-hand': spin(hourAt(phase)),
    'hour-wheel': spin(hourAt(phase)),
    'between-wheel': spin(betweenAt(phase), BETWEEN),
    'spring-box': spin(barrelAt(phase), BARREL),
    spring: spin(barrelAt(phase), BARREL),
    'tick-wheel': spin(tickAt(phase), TICK),
    'tick-arm': spin(swingAt(phase), [0, PIVOT]),
    pendulum: spin(swingAt(phase), [0, PIVOT]),
  })
  return { bodies, pose, frames: 288 }
}
