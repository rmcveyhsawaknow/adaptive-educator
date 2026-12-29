// A sewing machine for factory work, about 1910: a needle above the cloth, and a hook that turns around a bobbin below
// it. The cut takes away the right half of the iron body, so that the way of both threads shows. What moves is in
// sewing-machine-motion.ts.
import { BoxGeometry, BufferGeometry, CylinderGeometry, Shape, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop, type Point } from './parts.ts'
import {
  barAt,
  BEFORE,
  BEHIND,
  clothAt,
  dogAt,
  eyeAt,
  HOOK,
  hookAt,
  leverAt,
  loopAt,
  NEEDLE,
  pinAt,
  RING,
  SHAFT,
  shaftAt,
  STITCH,
  TOP,
} from './sewing-machine-motion.ts'

const { cos, sin, PI } = Math

const COLORS = {
  board: 0x7d5c3c,
  iron: 0x2f3a45,
  slot: 0x0c1014,
  line: 0xc8a24a,
  steel: 0xb9c2ca,
  dark: 0x66717b,
  hook: 0xd6dde2,
  foot: 0x9aa5ae,
  dog: 0x7c8791,
  belt: 0x8a5a35,
  cloth: 0x5b86b8,
  under: 0x45699a,
  upper: 0xf2c230,
  lower: 0xd23b34,
  spool: 0xc79c67,
}
const FACE = 0.0004
const halves = [-1, 1] as const

export function build(tier: Tier): StudySource {
  const { by, bodies, body, block, extruded, bar } = workshop(tier)
  const named = (name: string, side: number) => `${name}-${side < 0 ? 'left' : 'right'}`
  const round = (r: number, long: number, sides = by(14, 40, 64)) =>
    new CylinderGeometry(r, r, long, sides).rotateX(PI / 2)
  /** A flat shape in z and y, made thick along x. */
  const sideways = (geometry: BufferGeometry) => geometry.rotateY(-PI / 2)
  /** The left and the right half of a part, each as one body. */
  const pair = (part: string) => halves.map((side) => ({ side, add: body(part, named(part, side)) }))
  const [arm, bed, plate] = [pair('arm'), pair('bed'), pair('plate')]
  /** A box in two halves, each with a face of its own where the cut runs. */
  const twin = (part: typeof arm, color: number, wide: number, more: (add: BoxAdd) => void) => {
    for (const { side, add } of part)
      more((high, long, y, z, tilt = 0) =>
        add(
          new BoxGeometry(wide / 2 - FACE, high, long)
            .rotateX(-tilt)
            .translate(side * (FACE + (wide / 2 - FACE) / 2), y, z),
          'paint',
          color,
        ),
      )
  }
  type BoxAdd = (high: number, long: number, y: number, z: number, tilt?: number) => void

  // --- The board and the hollow bed ---
  body('board')(block(0.21, 0.01, 0.33, 0.003).translate(0, 0.005, -0.085), 'wood', COLORS.board)
  const [front, back] = [0.05, -0.204]
  twin(bed, COLORS.iron, 0.14, (add) => {
    add(TOP - 0.013, 0.006, 0.01 + (TOP - 0.013) / 2, front)
    add(TOP - 0.013, 0.006, 0.01 + (TOP - 0.013) / 2, back)
  })
  for (const { side, add } of bed)
    add(
      new BoxGeometry(0.006, TOP - 0.013, front - back + 0.006).translate(
        side * 0.067,
        0.01 + (TOP - 0.013) / 2,
        (front + back) / 2,
      ),
      'paint',
      COLORS.iron,
    )
  // The top of the bed leaves a hole around the needle and the feed dog
  twin(bed, COLORS.iron, 0.14, (add) => add(0.004, 0.18, TOP - 0.0045, -0.114))
  for (const { side, add } of plate)
    for (const [x, long, z, from] of [
      [0.069, 0.026, 0.038, 0.0006],
      [0.05, 0.05, 0, 0.0186],
      [0.0165, 0.0085, 0, 0.0016],
    ] as const)
      add(
        new BoxGeometry(x, 0.003, long).translate(side * (from + x / 2), TOP - 0.0025, z),
        'machined',
        COLORS.steel,
      )

  // --- The arm: two side walls and a rim between them ---
  const outline: [number, number][] = [
    [-0.2, -0.002],
    [-0.2, 0.158],
    [-0.182, 0.176],
    [0.014, 0.176],
    [0.03, 0.16],
    [0.03, 0.078],
    [-0.028, 0.078],
    [-0.034, 0.112],
    [-0.05, 0.12],
    [-0.118, 0.12],
    [-0.138, 0.1],
    [-0.138, -0.002],
  ]
  const wide = 0.05
  const wall = new Shape()
  for (const [i, [z, y]] of outline.entries()) i ? wall.lineTo(z, y) : wall.moveTo(z, y)
  wall.closePath()
  for (const { side, add } of arm)
    add(sideways(extruded(wall, 0.004)).translate(side * (wide / 2 - 0.002), TOP, 0), 'paint', COLORS.iron)
  // A dark slot in front, in which the take-up lever goes up and down
  for (const { side, add } of arm)
    add(
      new BoxGeometry(0.0034, 0.082, 0.0006).translate(side * 0.0021, TOP + 0.121, 0.0302),
      'paint',
      COLORS.slot,
    )
  twin(arm, COLORS.iron, wide - 0.008, (add) => {
    for (let i = 0; i + 1 < outline.length; i++) {
      const [[z1, y1], [z2, y2]] = [outline[i]!, outline[i + 1]!]
      // The needle bar and the foot go down through the open lower end of the head
      if (i === 5) continue
      const tilt = Math.atan2(y2 - y1, z2 - z1)
      add(
        0.004,
        Math.hypot(z2 - z1, y2 - y1) - 0.0005,
        TOP + (y1 + y2) / 2 + (i === 2 ? -0.002 : 0),
        (z1 + z2) / 2 + (i === 0 ? 0.002 : i === 4 ? -0.002 : 0),
        tilt,
      )
    }
  })

  // --- The upper shaft with the wheel, the crank and the link ---
  const shaft = body('shaft', 'shaft-upper')
  shaft(round(0.0045, 0.24, by(8, 18, 28)).translate(0, 0, -0.126), 'machined', COLORS.steel)
  shaft(round(0.0225, 0.006).translate(0, 0, -0.009), 'machined', COLORS.steel)
  shaft(round(0.0026, 0.01, by(6, 12, 20)).translate(0, SHAFT.crank, -0.003), 'machined', COLORS.steel)
  const [big, small, belt] = [0.018, 0.009, -0.168]
  shaft(round(big, 0.012).translate(0, 0, belt), 'machined', COLORS.steel)
  shaft(new BoxGeometry(0.004, big * 1.7, 0.001).translate(0, 0, belt + 0.0063), 'dark-steel', COLORS.dark)
  const wheel = body('wheel')
  wheel(round(0.058, 0.02, by(18, 56, 84)).translate(0, 0, -0.235), 'paint', COLORS.iron)
  wheel(round(0.0586, 0.004, by(18, 56, 84)).translate(0, 0, -0.235), 'brass', COLORS.line)
  for (const turn of [0, 1, 2])
    wheel(
      new BoxGeometry(0.012, 0.03, 0.0215).translate(0, 0.034, -0.235).rotateZ((turn * 2 * PI) / 3),
      'brass',
      COLORS.line,
    )
  const link = body('needle', 'link')
  link(
    block(0.007, SHAFT.link + 0.006, 0.003, 0.003).translate(0, -SHAFT.link / 2, 0.001),
    'machined',
    COLORS.dark,
  )
  const needle = body('needle', 'needle-bar')
  needle(bar([0, 0.003, 0], [0, -0.062, 0], 0.0036), 'machined', COLORS.steel)
  needle(bar([0, -0.057, 0], [0, -0.069, 0], 0.0048), 'machined', COLORS.dark)
  needle(bar([0, -0.066, 0], [0, -NEEDLE.bar + 0.001, 0], 0.0011, 0.0009), 'machined', COLORS.hook)
  needle(
    bar([0, -NEEDLE.bar + 0.001, 0], [0, -NEEDLE.bar - NEEDLE.tip, 0], 0.0009, 0.0001),
    'machined',
    COLORS.hook,
  )
  // The upper thread runs down along the needle and through its eye
  needle(
    bar([0, -0.064, 0.0052], [0, -NEEDLE.bar, 0.0012], 0.0005, 0.0005, by(4, 6, 8)),
    'fat',
    COLORS.upper,
  )

  // --- The belt down to the lower shaft with the hook ---
  const drop = SHAFT.y - HOOK.y
  const lean = Math.asin((big - small) / drop)
  const strap = body('shaft', 'belt')
  for (const side of halves) {
    const from: Point = [side * big * cos(lean), SHAFT.y + big * sin(lean), belt]
    const to: Point = [side * small * cos(lean), HOOK.y + small * sin(lean), belt]
    const long = Math.hypot(from[0] - to[0], from[1] - to[1])
    strap(
      new BoxGeometry(0.0016, long, 0.009)
        .rotateZ(-side * Math.atan2(Math.abs(from[0] - to[0]), from[1] - to[1]))
        .translate((from[0] + to[0]) / 2 + side * 0.0008, (from[1] + to[1]) / 2, belt),
      'rubber',
      COLORS.belt,
    )
  }
  const lower = body('shaft', 'shaft-lower')
  lower(round(0.0035, 0.175, by(8, 16, 24)).translate(0, 0, -0.0965), 'machined', COLORS.steel)
  lower(round(small, 0.012).translate(0, 0, belt), 'machined', COLORS.steel)
  lower(
    new BoxGeometry(0.003, small * 1.7, 0.001).translate(0, 0, belt + 0.0063),
    'dark-steel',
    COLORS.dark,
  )

  const hook = body('hook')
  const claw = new Shape()
  const many = by(16, 44, 64)
  const spot = (r: number, angle: number) => [r * sin(angle), r * cos(angle)] as const
  // The point leads. It lies at the top when the hook stands at 0
  const [head, tail] = [-0.5, -5.15]
  claw.moveTo(...spot(HOOK.r - 0.0003, 0))
  claw.lineTo(...spot(HOOK.r, head))
  for (let i = 1; i <= many; i++) claw.lineTo(...spot(HOOK.r, head + ((tail - head) * i) / many))
  for (let i = many; i >= 0; i--) claw.lineTo(...spot(HOOK.inner, head + ((tail - head) * i) / many))
  claw.closePath()
  hook(
    extruded(claw, RING.front - RING.back).translate(0, 0, (RING.front + RING.back) / 2),
    'machined',
    COLORS.hook,
  )
  // Far behind the point, the ring is joined to its disc. Between the two runs the back of the loop
  const joint = new Shape()
  const few = by(4, 10, 14)
  for (let i = 0; i <= few; i++) {
    const at = spot(HOOK.r, -4.4 - (0.75 * i) / few)
    if (i) joint.lineTo(...at)
    else joint.moveTo(...at)
  }
  for (let i = few; i >= 0; i--) joint.lineTo(...spot(HOOK.inner, -4.4 - (0.75 * i) / few))
  joint.closePath()
  hook(extruded(joint, 0.0024).translate(0, 0, -0.0067), 'machined', COLORS.hook)
  hook(round(HOOK.r, 0.0014).translate(0, 0, -0.0084), 'machined', COLORS.hook)

  const bobbin = body('bobbin')
  // The front side is small, so that the red thread shows
  bobbin(round(HOOK.bobbin, 0.0007).translate(0, HOOK.y, -0.0056), 'machined', COLORS.steel)
  bobbin(round(0.0068, 0.0007).translate(0, HOOK.y, -0.0009), 'machined', COLORS.dark)
  bobbin(round(HOOK.bobbin - 0.0008, 0.0042).translate(0, HOOK.y, -0.0033), 'fat', COLORS.lower)
  bobbin(round(0.004, 0.0008, by(8, 18, 28)).translate(0, HOOK.y, -0.0004), 'machined', COLORS.steel)

  // --- What holds and moves the cloth ---
  const foot = body('foot')
  foot(bar([0, TOP + 0.118, -0.0165], [0, TOP + 0.012, -0.0165], 0.003), 'machined', COLORS.foot)
  foot(block(0.008, 0.011, 0.007, 0.001).translate(0, TOP + 0.0115, -0.0145), 'machined', COLORS.foot)
  for (const z of [-0.0062, 0.0062])
    foot(block(0.027, 0.0022, 0.0055, 0.001).translate(0, TOP + 0.0036, z), 'machined', COLORS.foot)
  foot(block(0.006, 0.0045, 0.017, 0.001).translate(0.0105, TOP + 0.0055, -0.003), 'machined', COLORS.foot)
  const dog = body('dog')
  for (const z of [-0.0062, 0.0062]) {
    dog(new BoxGeometry(0.025, 0.004, 0.0024).translate(0, TOP - 0.0018, z), 'machined', COLORS.dog)
    for (let i = 0; i < by(5, 8, 8); i++)
      dog(
        new CylinderGeometry(0, 0.0016, 0.0016, 4)
          .rotateY(PI / 4)
          .translate(-0.0105 + (i * 0.021) / (by(5, 8, 8) - 1), TOP + 0.0009, z),
        'machined',
        COLORS.dog,
      )
  }
  dog(
    new BoxGeometry(0.01, 0.003, 0.0024 + 0.0124).translate(0.011, TOP - 0.0055, 0),
    'machined',
    COLORS.dog,
  )

  const [sheet, half] = [0.0011, 0.046]
  for (const side of halves) {
    const cloth = body('cloth', named('cloth', side))
    for (const [n, color] of [COLORS.under, COLORS.cloth].entries())
      cloth(
        new BoxGeometry(0.062, sheet - 0.0001, half * 2 - n * 0.012).translate(
          side * (0.031 + FACE),
          TOP + 0.0001 + sheet * (n + 0.5),
          -n * 0.006,
        ),
        'fat',
        color,
      )
  }
  const over = TOP + 2 * sheet + 0.0002
  const under = TOP - 0.0003
  const stitches = body('stitch', 'stitches')
  const thread = (a: Point, b: Point, color: number, add = stitches, r = 0.0007) =>
    add(bar(a, b, r, r, by(4, 6, 9)), 'fat', color)
  for (let k = 0; k < 12; k++) {
    const [a, b] = [-k * STITCH, -(k + 1) * STITCH]
    thread([a - 0.0003, over, 0], [b + 0.0003, over, 0], COLORS.upper)
    thread([a - 0.0003, under, 0], [b + 0.0003, under, 0], COLORS.lower)
    // In each hole, the two threads meet in the middle of the cloth
    thread([b, over, 0], [b, TOP + sheet, 0], COLORS.upper)
    thread([b, under, 0], [b, TOP + sheet, 0], COLORS.lower)
  }

  // --- The threads on their way ---
  const spool = body('upper', 'spool')
  const stand: Point = [0, TOP + 0.176, -0.075]
  spool(bar(stand, [0, stand[1] + 0.052, stand[2]], 0.0018), 'machined', COLORS.steel)
  for (const y of [0.004, 0.042])
    spool(
      new CylinderGeometry(0.0125, 0.0125, 0.003, by(12, 30, 48)).translate(0, stand[1] + y, stand[2]),
      'wood',
      COLORS.spool,
    )
  spool(
    new CylinderGeometry(0.0105, 0.0105, 0.035, by(12, 30, 48)).translate(0, stand[1] + 0.023, stand[2]),
    'fat',
    COLORS.upper,
  )
  const guide: Point = [0, TOP + 0.182, 0.02]
  const turn: Point = [0.004, TOP + 0.09, 0.0345]
  spool(bar([0, TOP + 0.174, 0.02], guide, 0.0014), 'machined', COLORS.steel)
  spool(bar([0.004, TOP + 0.09, 0.03], [0.004, TOP + 0.09, 0.037], 0.004), 'machined', COLORS.steel)
  const eyelet: Point = [0, TOP + 0.073, 0.036]
  spool(bar([0, TOP + 0.084, 0.03], eyelet, 0.0016), 'machined', COLORS.steel)
  thread([0.0095, stand[1] + 0.03, stand[2]], guide, COLORS.upper, spool)
  thread(guide, [0.004, TOP + 0.171, 0.0325], COLORS.upper, spool)
  thread([0.004, TOP + 0.171, 0.0325], [0.0075, turn[1], turn[2]], COLORS.upper, spool)
  // Threads that change their length: a bar of length 1 along y, from 0 on
  const stretch = (part: string, name: string, color: number, r = 0.0007) =>
    body(part, name, true)(new CylinderGeometry(r, r, 1, by(4, 6, 9)).translate(0, 0.5, 0), 'fat', color)
  stretch('upper', 'to-lever', COLORS.upper)
  stretch('upper', 'to-guide', COLORS.upper)
  stretch('upper', 'to-needle', COLORS.upper)
  stretch('upper', 'to-cloth', COLORS.upper)
  stretch('upper', 'loop-front', COLORS.upper, 0.0008)
  stretch('upper', 'loop-back', COLORS.upper, 0.0008)
  stretch('upper', 'loop-top', COLORS.upper, 0.0008)
  stretch('upper', 'loop-end', COLORS.upper, 0.0008)
  stretch('stitch', 'new-upper', COLORS.upper)
  stretch('stitch', 'new-lower', COLORS.lower)
  stretch('bobbin', 'lower-thread', COLORS.lower)
  const lever = body('lever')
  lever(bar([0, 0, 0.018], [0, 0, 0.0425], 0.0022), 'machined', COLORS.steel)
  lever(bar([0, 0, 0.0405], [0, 0, 0.0445], 0.0038), 'machined', COLORS.steel)

  const up = new Vector3(0, 1, 0)
  const along = (a: Point, b: Point): Pose => {
    const way = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const long = way.length()
    if (long < 0.0004) return HIDDEN
    return {
      position: new Vector3(...a),
      rotation: turned('z', 0).setFromUnitVectors(up, way.normalize()),
      scale: new Vector3(1, long, 1),
    }
  }
  const pose = (phase: number): Record<string, Pose> => {
    const upper: Pose = { position: new Vector3(0, SHAFT.y, 0), rotation: turned('z', -shaftAt(phase)) }
    const low: Pose = { position: new Vector3(0, HOOK.y, 0), rotation: turned('z', -hookAt(phase)) }
    const [x, y] = pinAt(phase)
    const top = barAt(phase)
    const eye = eyeAt(phase)
    const high = leverAt(phase)
    const cloth: Pose = { position: new Vector3(clothAt(phase), 0, 0) }
    const [dx, dy] = dogAt(phase)
    const loop = loopAt(phase)
    const hole = clothAt(phase)
    const start: Point = [0, TOP - 0.0002, 0]
    // Behind the hook, the loop first goes back over its rim, and then runs flat
    const rim = HOOK.y + HOOK.r + 0.004
    const share = loop && loop[1] < rim ? (start[1] - rim) / (start[1] - loop[1]) : 1
    const bend: Point = loop ? [loop[0] * share, share < 1 ? rim : loop[1], BEHIND] : start
    return {
      'shaft-upper': upper,
      wheel: upper,
      'shaft-lower': low,
      hook: low,
      link: { position: new Vector3(x, y, 0), rotation: turned('z', Math.atan2(-x, y - top)) },
      'needle-bar': { position: new Vector3(0, top, 0) },
      'cloth-left': cloth,
      'cloth-right': cloth,
      stitches: cloth,
      dog: { position: new Vector3(dx, dy, 0) },
      lever: { position: new Vector3(0, high, 0) },
      'to-lever': along([0.0005, turn[1], turn[2]], [-0.0005, high, 0.0425]),
      'to-guide': along([0, high, 0.0425], eyelet),
      'to-needle': along(eyelet, [0, top - 0.064, 0.0052]),
      'to-cloth': eye > over ? along([0, over, 0], [0, eye, 0.0012]) : HIDDEN,
      'loop-front': loop ? along(start, [...loop, BEFORE]) : HIDDEN,
      'loop-top': loop ? along(start, bend) : HIDDEN,
      'loop-back': loop ? along(bend, [...loop, BEHIND]) : HIDDEN,
      'loop-end': loop ? along([...loop, BEFORE], [...loop, BEHIND]) : HIDDEN,
      'new-upper': along([hole, over, 0], [0, over, 0]),
      'new-lower': along([hole, under, 0], [0, under, 0]),
      'lower-thread': along([-0.0075, HOOK.y + 0.0108, -0.0004], [0, under, 0]),
    }
  }
  return { bodies, pose, frames: by(120, 200, 240) }
}
