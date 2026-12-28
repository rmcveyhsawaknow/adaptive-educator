// A pendulum clock as a small model. The cut takes away the front of the case and the middle of the dial, so that
// the wheels show. The ring with the minutes and the hands stay. How it moves is in pendulum-clock-motion.ts.
import { BoxGeometry, CircleGeometry, Path, Shape, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { escapeAt, greatAt, hourAt, middleAt, minuteAt, swingAt, TEETH } from './pendulum-clock-motion.ts'
import { smoothPath, turned, workshop } from './parts.ts'

const { PI, atan2, cos, hypot, sin } = Math

const COLORS = {
  wood: 0x7b4a28,
  back: 0x8f5a33,
  dial: 0xf6efdd,
  ink: 0x26241f,
  hand: 0x1d2733,
  second: 0xd8432b,
  brass: 0xd9ae4a,
  steel: 0xb4bac0,
  escape: 0xe0902c,
  anchor: 0x2f6fb0,
  bob: 0xe2b84f,
  weight: 0xa9752f,
  cord: 0x4a4038,
}

/** The axles, seen from the front. */
const C = { x: 0, y: 0 }
const E = { x: 0, y: 0.055, r: 0.028 }
const M = { x: 0.05, y: 0.03 }
const G = { x: -0.041, y: -0.049 }
/** The anchor and the pendulum hang here. Its two arms touch the wheel an eighth of a turn from its top. */
const P = { x: 0, y: E.y + E.r * Math.SQRT2 }
/** How deep the wheels lie. */
const Z = { escape: -0.014, minute: -0.029, middle: -0.041, great: -0.053, drum: -0.067, pendulum: -0.086 }
const BOB = -0.205
/** The hands show 20 past 7. */
const START = { minute: (-20 / 60) * 2 * PI, hour: (-(7 + 20 / 60) / 12) * 2 * PI }

export function build(tier: Tier): StudySource {
  const { by, bodies, body, extruded, lathe, bar, tube, block } = workshop(tier)
  const alongZ = (outline: readonly (readonly [number, number])[], sides = by(14, 30, 46)) =>
    lathe(outline, sides).rotateX(PI / 2)
  const axle = (from: number, to: number, r = 0.0016) =>
    alongZ(
      [
        [0, from],
        [r, from],
        [r, to],
        [0, to],
      ],
      by(7, 14, 22),
    )

  /** A wheel with teeth, spokes and a hole. A tooth stands at the angle `first`. */
  const wheel = (teeth: number, module: number, thick: number, first: number, spokes: number) => {
    const [root, tip] = [(module * (teeth - 2.2)) / 2, (module * (teeth + 1.8)) / 2]
    const shape = new Shape()
    for (let i = 0; i < teeth; i++)
      for (const [share, r] of [
        [-0.27, root],
        [-0.13, tip],
        [0.13, tip],
        [0.27, root],
      ] as const) {
        const turn = first + ((i + share) / teeth) * 2 * PI
        const [x, y] = [r * cos(turn), r * sin(turn)]
        if (i || share > -0.27) shape.lineTo(x, y)
        else shape.moveTo(x, y)
      }
    shape.closePath()
    const [inner, outer, half] = [root * 0.24, root * 0.8, 0.1]
    for (let i = 0; i < spokes; i++) {
      const [a, b] = [((i / spokes) * 2 * PI + half) as number, ((i + 1) / spokes) * 2 * PI - half]
      const hole = new Path()
      const steps = by(4, 10, 16)
      for (let n = 0; n <= steps; n++) {
        const turn = a + ((b - a) * n) / steps
        if (n) hole.lineTo(outer * cos(turn), outer * sin(turn))
        else hole.moveTo(outer * cos(turn), outer * sin(turn))
      }
      const gap = half * 1.9
      for (let n = steps; n >= 0; n--) {
        const turn = a + gap + ((b - a - 2 * gap) * n) / steps
        hole.lineTo(inner * cos(turn), inner * sin(turn))
      }
      hole.closePath()
      if (spokes) shape.holes.push(hole)
    }
    return extruded(shape, thick, 0, 1)
  }
  /** Two wheels that work together: how large their teeth are, and where a tooth meets a gap. */
  const pair = (a: { x: number; y: number }, b: { x: number; y: number }, teeth: number) => {
    const away = hypot(b.x - a.x, b.y - a.y)
    const turn = atan2(b.y - a.y, b.x - a.x)
    return { module: (2 * away) / (teeth + TEETH.pinion), turn, gap: turn + PI + PI / TEETH.pinion }
  }

  // --- Wheels. Each one turns around z, with its axle at 0 ---
  const [cm, me, gc] = [pair(C, M, TEETH.minute), pair(M, E, TEETH.middle), pair(G, C, TEETH.great)]
  const thick = 0.0032
  const minute = body('minute-wheel')
  minute(wheel(TEETH.minute, cm.module, thick, cm.turn, 5).translate(0, 0, Z.minute), 'brass', COLORS.brass)
  minute(
    wheel(TEETH.pinion, gc.module, 0.007, gc.gap, 0).translate(0, 0, Z.great),
    'machined',
    COLORS.steel,
  )
  minute(axle(-0.06, 0.0065), 'machined', COLORS.steel)
  const middle = body('middle-wheel')
  middle(wheel(TEETH.middle, me.module, thick, me.turn, 5).translate(0, 0, Z.middle), 'brass', COLORS.brass)
  middle(
    wheel(TEETH.pinion, cm.module, 0.007, cm.gap, 0).translate(0, 0, Z.minute),
    'machined',
    COLORS.steel,
  )
  middle(axle(-0.06, -0.018), 'machined', COLORS.steel)
  const great = body('great-wheel')
  great(wheel(TEETH.great, gc.module, thick, gc.turn, 6).translate(0, 0, Z.great), 'brass', COLORS.brass)
  great(axle(-0.078, -0.045, 0.002), 'machined', COLORS.steel)
  great(
    alongZ([
      [0, Z.drum - 0.0075],
      [0.018, Z.drum - 0.0075],
      [0.018, Z.drum - 0.006],
      [0.0145, Z.drum - 0.006],
      [0.0145, Z.drum + 0.007],
      [0.018, Z.drum + 0.007],
      [0.018, Z.drum + 0.0085],
      [0, Z.drum + 0.0085],
    ]),
    'wood',
    COLORS.back,
  )

  // --- The wheel at the anchor. Its teeth are thin and lean forward ---
  const escape = body('escape-wheel')
  const rim = new Shape()
  for (let i = 0; i < TEETH.escape; i++) {
    // A tooth rests on the left arm at the start, an eighth of a turn from the top
    const at = (3 * PI) / 4 + (i / TEETH.escape) * 2 * PI
    const step = (2 * PI) / TEETH.escape
    for (const [share, r] of [
      [0.02, E.r],
      [0.3, E.r * 0.84],
      [0.86, E.r * 0.84],
      [0.96, E.r],
    ] as const) {
      const turn = at + share * step
      if (i || share > 0.02) rim.lineTo(r * cos(turn), r * sin(turn))
      else rim.moveTo(r * cos(turn), r * sin(turn))
    }
  }
  rim.closePath()
  rim.holes.push(new Path().absarc(0, 0, E.r * 0.68, 0, 2 * PI, true))
  escape(extruded(rim, 0.003, 0, by(16, 34, 50)).translate(0, 0, Z.escape), 'paint', COLORS.escape)
  for (let i = 0; i < 4; i++)
    escape(
      new BoxGeometry(E.r * 0.72, 0.003, 0.0024)
        .translate(E.r * 0.36, 0, 0)
        .rotateZ((i * PI) / 2 + 0.4)
        .translate(0, 0, Z.escape),
      'paint',
      COLORS.escape,
    )
  escape(
    wheel(TEETH.pinion, me.module, 0.007, me.gap, 0).translate(0, 0, Z.middle),
    'machined',
    COLORS.steel,
  )
  escape(axle(-0.06, 0.006), 'machined', COLORS.steel)

  // --- Anchor and pendulum. They swing together around the same axle ---
  const anchor = body('anchor')
  const tip = E.r * 0.7071
  for (const side of [1, -1]) {
    // The arm ends where the edge of the wheel is, at an eighth of a turn
    const arm = new Shape()
    const [x, y] = [side * tip * 1.012, E.y + tip * 1.012 - P.y]
    arm.moveTo(0, 0.0042)
    arm.lineTo(side * 0.017, 0.0005)
    arm.lineTo(side * 0.0262, -0.012)
    arm.lineTo(x + side * 0.0026, y + 0.0022)
    arm.lineTo(x, y)
    arm.lineTo(x - side * 0.001, y + 0.0062)
    arm.lineTo(side * 0.0128, -0.0052)
    arm.lineTo(0, -0.0034)
    arm.closePath()
    anchor(extruded(arm, 0.0034, 0, 1).translate(0, 0, Z.escape), 'paint', COLORS.anchor)
  }
  anchor(axle(-0.088, -0.008, 0.002), 'machined', COLORS.steel)
  const pendulum = body('pendulum')
  pendulum(bar([0, 0.004, Z.pendulum], [0, BOB - P.y - 0.03, Z.pendulum], 0.0017), 'machined', COLORS.steel)
  pendulum(
    alongZ(
      [
        [0, -0.006],
        [0.014, -0.0052],
        [0.0225, -0.0012],
        [0.0225, 0.0012],
        [0.014, 0.0052],
        [0, 0.006],
      ],
      by(22, 44, 64),
    ).translate(0, BOB - P.y, Z.pendulum),
    'brass',
    COLORS.bob,
  )

  // --- Weight on its cord ---
  const weight = body('weight')
  const side = G.x - 0.0151
  weight(
    tube(
      smoothPath([
        [G.x, G.y + 0.0151, Z.drum],
        [G.x - 0.0107, G.y + 0.0107, Z.drum],
        [side, G.y, Z.drum],
        [side, G.y - 0.03, Z.drum],
        [side, -0.132, Z.drum],
      ]),
      0.0009,
      by(10, 20, 30),
      by(4, 7, 10),
    ),
    'rubber',
    COLORS.cord,
  )
  weight(
    lathe([
      [0, -0.184],
      [0.0125, -0.184],
      [0.0135, -0.181],
      [0.0135, -0.142],
      [0.0125, -0.139],
      [0.003, -0.136],
      [0.0018, -0.13],
      [0, -0.13],
    ]).translate(side, 0, Z.drum),
    'brass',
    COLORS.weight,
  )

  // --- Ring with the minutes, the small ring with the seconds, and the hands ---
  const [IN, OUT] = [0.094, 0.115]
  const flatRing = (inner: number, outer: number, deep: number) => {
    const shape = new Shape().absarc(0, 0, outer, 0, 2 * PI)
    shape.holes.push(new Path().absarc(0, 0, inner, 0, 2 * PI, true))
    return extruded(shape, deep, 0, by(36, 64, 96))
  }
  const ring = body('ring')
  ring(flatRing(IN, OUT, 0.0018), 'ceramic', COLORS.dial)
  const marks = (x: number, y: number, r: number, long: number, wide: number, every: number) => {
    for (let i = 0; i < 60; i += every) {
      const big = i % 5 === 0
      const length = big ? long * 1.8 : long
      ring(
        new BoxGeometry(length, big ? wide * 2 : wide, 0.0006)
          .translate(r - length / 2, 0, 0.0011)
          .rotateZ((i / 60) * 2 * PI)
          .translate(x, y, 0),
        'paint',
        COLORS.ink,
      )
    }
  }
  marks(0, 0, OUT - 0.002, 0.0055, 0.0012, 1)
  ring(flatRing(0.0165, 0.0228, 0.0014).translate(E.x, E.y, 0), 'ceramic', COLORS.dial)
  marks(E.x, E.y, 0.0224, 0.002, 0.0005, 1)
  // Two thin bars hold the small ring in the large one. It is small, so that the anchor shows around it
  for (const turn of [0.35, PI - 0.35])
    ring(
      bar(
        [E.x + 0.0222 * cos(turn), E.y + 0.0222 * sin(turn), -0.0006],
        [E.x + 0.06 * cos(turn), E.y + 0.06 * sin(turn), -0.0006],
        0.0011,
      ),
      'brass',
      COLORS.brass,
    )
  body('dial')(
    new CircleGeometry(IN + 0.001, by(36, 64, 96)).translate(0, 0, -0.0012),
    'ceramic',
    COLORS.dial,
  )

  const pointer = (long: number, wide: number, deep: number) => {
    const shape = new Shape()
    shape.moveTo(-wide * 0.5, -long * 0.16)
    shape.lineTo(wide * 0.5, -long * 0.16)
    shape.lineTo(wide * 0.8, long * 0.66)
    shape.lineTo(0, long)
    shape.lineTo(-wide * 0.8, long * 0.66)
    shape.closePath()
    return extruded(shape, deep, 0, 1)
  }
  body('hour-hand')(pointer(0.054, 0.0062, 0.0012).translate(0, 0, 0.0034), 'paint', COLORS.hand)
  body('minute-hand')(pointer(0.0995, 0.0042, 0.0012).translate(0, 0, 0.0052), 'paint', COLORS.hand)
  body('second-hand')(pointer(0.02, 0.0016, 0.001).translate(0, 0, 0.0046), 'paint', COLORS.second)

  // --- Case, with a round window for the dial and a long one for the pendulum ---
  const [WIDE, TOP, FOOT] = [0.128, 0.132, -0.25]
  const box = (w: number, top: number, bottom: number) => {
    const shape = new Shape()
    shape.moveTo(-w, bottom)
    shape.lineTo(w, bottom)
    shape.lineTo(w, top)
    shape.lineTo(-w, top)
    shape.closePath()
    return shape
  }
  const shell = body('case')
  const front = box(WIDE, TOP, FOOT)
  front.holes.push(new Path().absarc(0, 0, OUT + 0.0005, 0, 2 * PI, true))
  const window = new Path()
  for (const [i, [x, y]] of (
    [
      [-0.085, -0.13],
      [-0.085, -0.235],
      [0.085, -0.235],
      [0.085, -0.13],
    ] as const
  ).entries())
    if (i) window.lineTo(x, y)
    else window.moveTo(x, y)
  window.closePath()
  front.holes.push(window)
  shell(extruded(front, 0.005, 0, by(36, 64, 96)).translate(0, 0, -0.0005), 'wood', COLORS.wood)
  const sides = box(WIDE, TOP, FOOT)
  const inside = new Path()
  for (const [i, [x, y]] of (
    [
      [-1, 1],
      [-1, -1],
      [1, -1],
      [1, 1],
    ] as const
  ).entries()) {
    const point = [x * (WIDE - 0.006), y > 0 ? TOP - 0.006 : FOOT + 0.006] as const
    if (i) inside.lineTo(...point)
    else inside.moveTo(...point)
  }
  inside.closePath()
  sides.holes.push(inside)
  shell(extruded(sides, 0.095, 0, 1).translate(0, 0, -0.0505), 'wood', COLORS.wood)
  body('back')(extruded(box(WIDE, TOP, FOOT), 0.005, 0, 1).translate(0, 0, -0.1005), 'wood', COLORS.back)
  shell(block(2 * WIDE + 0.024, 0.012, 0.122, 0.003).translate(0, TOP + 0.006, -0.049), 'wood', COLORS.wood)
  shell(
    block(2 * WIDE + 0.024, 0.014, 0.122, 0.003).translate(0, FOOT - 0.007, -0.049),
    'wood',
    COLORS.wood,
  )

  const pose = (phase: number): Record<string, Pose> => {
    const at = (x: number, y: number, turn: number): Pose => ({
      position: new Vector3(x, y, 0),
      rotation: turned('z', turn),
    })
    return {
      'escape-wheel': at(E.x, E.y, escapeAt(phase)),
      'second-hand': at(E.x, E.y, escapeAt(phase)),
      'middle-wheel': at(M.x, M.y, middleAt(phase)),
      'minute-wheel': at(C.x, C.y, minuteAt(phase)),
      'minute-hand': at(C.x, C.y, START.minute + minuteAt(phase)),
      'hour-hand': at(C.x, C.y, START.hour + hourAt(phase)),
      'great-wheel': at(G.x, G.y, greatAt(phase)),
      anchor: at(P.x, P.y, swingAt(phase)),
      pendulum: at(P.x, P.y, swingAt(phase)),
    }
  }
  return { bodies, pose, frames: 480 }
}
