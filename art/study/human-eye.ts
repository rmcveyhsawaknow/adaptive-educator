// A human eye in its real size, cut from top to bottom, with a small apple and a lamp in front of it.
// The cut takes away the half toward the viewer. How the light goes is in human-eye-motion.ts.
import { SphereGeometry, Vector3, type BufferGeometry } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  IRIS,
  lampAt,
  narrowAt,
  OUTER,
  outerAt,
  PUPIL,
  pupilAt,
  signalAt,
  SIGNALS,
  strongAt,
  toAppleAt,
  toIrisAt,
  toRetinaAt,
} from './human-eye-motion.ts'
import { HIDDEN, smoothPath, workshop, type Point } from './shapes.ts'

const { PI, cos, sin, sqrt } = Math

const COLORS = {
  white: 0xf3ede4,
  front: 0xd9ecf2,
  iris: 0x4f8a6a,
  pupil: 0x0b0b0d,
  lens: 0xf0c860,
  ring: 0xb5564a,
  threads: 0xe8d9c8,
  retina: 0xd9764a,
  blood: 0x9c2222,
  nerve: 0xecd08a,
  muscle: 0xa93b34,
  apple: 0xc8262b,
  stem: 0x5b3b22,
  leaf: 0x4f9a3a,
  lamp: 0x2b2f33,
  shine: 0xffd95e,
  ray: 0xffc928,
  signal: 0x3a6fe0,
  board: 0x8a6b4a,
  rod: 0x9aa1a6,
}

const R = 0.012
const WALL = 0.0009
/** Where the white of the eye ends and the clear front begins. */
const EDGE = { x: -sqrt(R * R - 0.006 ** 2), r: 0.006 }
const LENS = { x: -0.0061, half: 0.0017, r: 0.0046 }
const APPLE = { x: -0.034, r: 0.005 }
/** The point of the apple whose light is drawn, and the lamp. */
const POINT: Point = [-0.0293, 0.0015, 0]
const LAMP: Point = [-0.0262, 0.0165, 0]
const FLOOR = -0.0185

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, tube, block } = workshop(tier)
  const alongX = <T extends BufferGeometry>(geometry: T) => geometry.rotateZ(-PI / 2)
  const count = by(12, 34, 56)
  /** Points on a circle. The angle starts at the back of the eye. */
  const arc = (radius: number, from: number, to: number, middle = 0) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const at = from + ((to - from) * i) / count
      return [radius * sin(at), middle + radius * cos(at)] as const
    })
  const closed = (points: (readonly [number, number])[]) => [...points, points[0]!].reverse()

  // --- The wall of the eye and its clear front ---
  const end = PI - Math.asin(EDGE.r / R)
  body('white')(
    alongX(lathe(closed([...arc(R, 0, end), ...arc(R - WALL, end, 0)]))),
    'membrane',
    COLORS.white,
  )
  const curve = 0.0079
  const middle = EDGE.x + sqrt(curve * curve - EDGE.r ** 2)
  const rim = PI - Math.asin(EDGE.r / curve)
  body('cornea')(
    alongX(lathe(closed([...arc(curve, rim, PI, middle), ...arc(curve - 0.00055, PI, rim, middle)]))),
    'glass',
    COLORS.front,
  )

  // --- Iris. The hole in it gets small when a morph is on ---
  const [WIDE, OUT] = [PUPIL.wide, 0.0066]
  const iris = body('iris')
  bodies.at(-1)!.morphs = [
    (point) => {
      const r = Math.hypot(point.y, point.z)
      if (r < 1e-6 || r >= OUT) return point
      const next = PUPIL.small + ((r - WIDE) / (OUT - WIDE)) * (OUT - PUPIL.small)
      point.y *= next / r
      point.z *= next / r
      return point
    },
  ]
  iris(
    alongX(
      lathe([
        [WIDE, IRIS],
        [0.0036, IRIS - 0.00032],
        [0.005, IRIS - 0.00026],
        [OUT, IRIS - 0.0001],
        [OUT, IRIS + 0.0002],
        [0.0036, IRIS + 0.00022],
        [WIDE, IRIS],
      ]),
    ),
    'muscle',
    COLORS.iris,
    {
      // Fine lines that run out from the pupil, and a dark edge
      tint: (point, target) => {
        const [r, turn] = [Math.hypot(point.y, point.z), Math.atan2(point.y, point.z)]
        const light = 0.86 + 0.2 * sin(turn * 37) * sin(turn * 11 + 1)
        return target.multiplyScalar(r > 0.0058 ? 0.45 : r < WIDE + 0.0002 ? 0.5 : light)
      },
    },
  )
  body('pupil')(
    alongX(
      lathe([
        [0, -0.00005],
        [WIDE - 0.00005, -0.00005],
        [WIDE - 0.00005, 0.00005],
        [0, 0.00005],
      ]),
    ),
    'oil',
    COLORS.pupil,
  )

  // --- Lens, and the ring of muscle that holds it by thin threads ---
  body('lens')(
    new SphereGeometry(1, by(18, 44, 70), by(10, 26, 44))
      .scale(LENS.half, LENS.r, LENS.r)
      .translate(LENS.x, 0, 0),
    'glass',
    COLORS.lens,
    { smooth: true },
  )
  const ring = body('lens-ring')
  const wall = sqrt((R - WALL - 0.0001) ** 2 - LENS.x ** 2)
  ring(
    alongX(
      lathe([
        [wall - 0.0026, LENS.x - 0.0004],
        [wall - 0.0009, LENS.x - 0.0013],
        [wall - 0.0004, LENS.x + 0.0004],
        [wall - 0.0009, LENS.x + 0.0012],
        [wall - 0.0026, LENS.x - 0.0004],
      ]),
    ),
    'muscle',
    COLORS.ring,
  )
  const threads = by(16, 36, 60)
  for (let i = 0; i < threads; i++) {
    const turn = (i / threads) * 2 * PI
    const [near, far] = [LENS.r - 0.00015, wall - 0.0024]
    ring(
      bar(
        [LENS.x, near * cos(turn), near * sin(turn)],
        [LENS.x - 0.0004, far * cos(turn), far * sin(turn)],
        0.00007,
        0.00007,
        by(3, 5, 7),
      ),
      'membrane',
      COLORS.threads,
    )
  }

  // --- Retina with its blood vessels ---
  const [skin, thick] = [R - WALL - 0.0001, 0.00035]
  const until = 1.72
  body('retina')(
    alongX(lathe(closed([...arc(skin, 0, until), ...arc(skin - thick, until, 0)]))),
    'vessel',
    COLORS.retina,
    {
      tint: (point, target) => {
        // The place of sharpest sight is a little darker, and the start of the nerve is pale
        if (Math.hypot(point.y + 0.0006, point.z) < 0.0009 && point.x > 0) target.multiplyScalar(0.72)
        return target
      },
    },
  )
  const START = new Vector3(0, -0.0002, -0.0031)
  START.x = sqrt((skin - thick) ** 2 - START.y ** 2 - START.z ** 2)
  const vessels = body('vessels')
  vessels(
    new SphereGeometry(0.0011, by(10, 20, 30), by(6, 12, 18))
      .scale(0.12, 1, 1)
      .rotateY(Math.atan2(-START.z, START.x))
      .translate(START.x, START.y, START.z),
    'membrane',
    COLORS.nerve,
  )
  // Each vessel starts at the nerve and bends away over the inside of the ball
  const inside = skin - thick - 0.00008
  for (const [turn, bend, long] of [
    [1.25, 0.5, 1.35],
    [1.9, -0.45, 1.25],
    [-1.25, -0.5, 1.35],
    [-1.9, 0.45, 1.25],
    [2.7, 0.25, 0.9],
    [-2.7, -0.25, 0.9],
  ] as const) {
    const from = START.clone().normalize()
    const side = new Vector3(0, 1, 0).cross(from).normalize()
    const up = from.clone().cross(side).normalize()
    const points = Array.from({ length: 9 }, (_, i): Point => {
      const share = i / 8
      const [way, far] = [turn + bend * share, long * share]
      const to = from
        .clone()
        .multiplyScalar(cos(far))
        .addScaledVector(up, sin(far) * sin(way))
        .addScaledVector(side, sin(far) * cos(way))
      return to.multiplyScalar(inside).toArray()
    })
    vessels(tube(smoothPath(points), 0.00011, by(10, 26, 44), by(4, 6, 9)), 'blood', COLORS.blood)
  }

  // --- Nerve and the muscles that turn the eye ---
  const cord = smoothPath([
    START.clone().multiplyScalar(1.05).toArray(),
    [0.0152, -0.0004, -0.0036],
    [0.0195, -0.0007, -0.0032],
    [0.025, -0.0008, -0.0026],
  ])
  body('nerve')(tube(cord, 0.0016, by(12, 30, 50), by(10, 22, 34)), 'fat', COLORS.nerve)
  const muscles = body('muscles')
  for (let i = 0; i < 4; i++) {
    const turn = (i * PI) / 2
    const points = [
      [-0.0055, 0.0109],
      [-0.0015, 0.0123],
      [0.003, 0.012],
      [0.008, 0.0098],
      [0.0145, 0.0066],
      [0.0215, 0.0042],
    ].map(([x, r]): Point => [x!, r! * cos(turn), r! * sin(turn)])
    const strap = tube(smoothPath(points), 0.001, by(12, 32, 52), by(8, 16, 24))
    // Flat straps, wider in the middle
    const { position } = strap.attributes
    for (let n = 0; n < position!.count; n++) {
      const across = i % 2 ? position!.getY(n) : position!.getZ(n)
      const share = Math.min(Math.max((position!.getX(n) + 0.0055) / 0.027, 0), 1)
      const wide = across * (2.6 - 1.2 * share)
      if (i % 2) position!.setY(n, wide)
      else position!.setZ(n, wide)
    }
    strap.computeVertexNormals()
    muscles(strap, 'vessel', COLORS.muscle)
  }

  // --- Apple and lamp ---
  const apple = body('apple')
  apple(
    lathe(
      Array.from({ length: count + 1 }, (_, i) => {
        const at = (i / count) * PI
        const dip = 1 - 0.16 * Math.exp(-((at / 0.32) ** 2)) - 0.26 * Math.exp(-(((PI - at) / 0.36) ** 2))
        return [APPLE.r * dip * sin(at), -APPLE.r * 0.94 * dip * cos(at)] as const
      }),
    ).translate(APPLE.x, 0, 0),
    'ceramic',
    COLORS.apple,
  )
  apple(
    tube(
      smoothPath([
        [APPLE.x, 0.0032, 0],
        [APPLE.x + 0.0002, 0.0048, 0],
        [APPLE.x + 0.0009, 0.0062, 0],
      ]),
      0.00025,
      by(4, 8, 12),
    ),
    'wood',
    COLORS.stem,
  )
  apple(
    new SphereGeometry(0.0016, by(8, 16, 24), by(6, 12, 18))
      .scale(1, 0.14, 0.5)
      .rotateZ(0.5)
      .translate(APPLE.x - 0.0013, 0.0056, 0),
    'leaf',
    COLORS.leaf,
  )
  const lamp = body('lamp')
  const shade = lathe([
    [0.0008, 0.0034],
    [0.0034, -0.0006],
    [0.0037, -0.0006],
    [0.0012, 0.0038],
    [0, 0.0038],
    [0, 0.0034],
    [0.0008, 0.0034],
  ]).rotateZ(-0.2)
  lamp(shade.translate(LAMP[0], LAMP[1], 0), 'paint', COLORS.lamp)
  lamp(
    new SphereGeometry(0.0015, by(10, 20, 30), by(8, 14, 20)).translate(LAMP[0], LAMP[1] + 0.0006, 0),
    'ceramic',
    0xf7f1de,
  )
  lamp(
    tube(
      smoothPath([
        [LAMP[0] + 0.0007, LAMP[1] + 0.0036, 0],
        [-0.0275, 0.0222, 0],
        [-0.036, 0.0218, 0],
        [-0.0425, 0.015, 0],
        [-0.043, 0.003, 0],
        [-0.043, FLOOR, 0],
      ]),
      0.00045,
      by(14, 34, 56),
    ),
    'machined',
    COLORS.rod,
  )
  const stand = body('stand')
  stand(block(0.072, 0.0018, 0.022, 0.0008).translate(-0.0105, FLOOR - 0.0009, 0), 'wood', COLORS.board)
  stand(bar([-0.0075, FLOOR, -0.0005], [-0.0075, -0.0096, -0.0005], 0.0007, 0.0007), 'machined', COLORS.rod)
  stand(bar([APPLE.x, FLOOR, 0], [APPLE.x, -0.0042, 0], 0.0005, 0.0005), 'machined', COLORS.rod)

  // --- Light. Each piece is drawn from its start, so that it can grow from there ---
  const thin = 0.00016
  const from = ([x, y, z]: Point, [a, b, c]: Point): Point => [x - a, y - b, z - c]
  const line = (add: ReturnType<typeof body>, points: readonly Point[], start: Point) => {
    for (let i = 1; i < points.length; i++)
      add(
        bar(from(points[i - 1]!, start), from(points[i]!, start), thin, thin, by(5, 8, 12)),
        'spark',
        COLORS.ray,
      )
    for (const point of points.slice(1, -1))
      add(
        new SphereGeometry(thin, by(5, 8, 12), by(4, 6, 8)).translate(...from(point, start)),
        'spark',
        COLORS.ray,
      )
  }
  const bulb: Point = [LAMP[0] - 0.0004, LAMP[1] - 0.0012, 0]
  line(body('light', 'to-apple', true), [bulb, POINT], bulb)
  const NEAR = -0.01265
  const DOOR = IRIS - 0.0004
  const toIris = body('light', 'to-iris', true)
  const door = (side: number): Point => [DOOR, side * OUTER, 0]
  for (const side of [1, 0, -1])
    line(toIris, [POINT, [side ? NEAR : NEAR - 0.0006, side * 0.0022 + 0.0002, 0], door(side)], POINT)
  const SPOT: Point = [sqrt((skin - thick) ** 2 - 0.0006 ** 2) - 0.0001, -0.0006, 0]
  const gate: Point = [DOOR, 0, 0]
  const way = (side: number): Point[] => [
    door(side),
    [LENS.x - LENS.half * 0.93, side * 0.0016, 0],
    [LENS.x + LENS.half * 0.95, side * 0.0013 - 0.0001, 0],
    SPOT,
  ]
  line(body('light', 'ray-middle', true), way(0), gate)
  // Up to the back of the lens the outer lines grow along x. From there on, each one grows along its own way
  const outer = body('light', 'rays-outer', true)
  for (const side of [1, -1]) {
    line(outer, way(side).slice(0, 3), gate)
    const last = way(side).slice(2)
    line(body('light', `ray-last-${side}`, true), last, last[0]!)
  }
  body('light', 'shine', true)(
    new SphereGeometry(0.0027, by(12, 22, 34), by(8, 16, 24)),
    'gas',
    COLORS.shine,
  )
  for (let i = 0; i < SIGNALS; i++)
    body('message', `signal-${i}`, true)(
      new SphereGeometry(0.0007, by(8, 14, 20), by(6, 10, 14)),
      'spark',
      COLORS.signal,
    )

  // The message runs over the nerve on the side of the viewer, where it can be seen
  const run = smoothPath([
    [SPOT[0] - 0.0004, SPOT[1], -0.0002],
    [START.x - 0.0004, START.y, START.z + 0.0004],
    [0.0128, -0.0002, -0.0017],
    [0.0165, -0.0004, -0.0017],
    [0.025, -0.0008, -0.0008],
  ])
  const pose = (phase: number): Record<string, Pose> => {
    const grown = (at: Point, size: number, flat = false): Pose => ({
      position: new Vector3(...at),
      scale: size < 0.01 ? HIDDEN.scale! : flat ? new Vector3(size, 1, 1) : new Vector3(size, size, size),
    })
    const made: Record<string, Pose> = {
      iris: { morphs: [narrowAt(phase)] },
      pupil: {
        position: new Vector3(IRIS, 0, 0),
        scale: new Vector3(1, pupilAt(phase) / PUPIL.wide, pupilAt(phase) / PUPIL.wide),
      },
      'to-apple': grown(bulb, toAppleAt(phase)),
      'to-iris': grown(POINT, toIrisAt(phase)),
      'ray-middle': grown(gate, toRetinaAt(phase), true),
      'rays-outer': grown(gate, Math.min(outerAt(phase) * 3.4, 1), true),
      shine: grown([LAMP[0], LAMP[1] + 0.0002, 0], lampAt(phase) * (0.72 + 0.6 * strongAt(phase))),
    }
    for (const side of [1, -1])
      made[`ray-last-${side}`] = grown(way(side)[2]!, Math.max(outerAt(phase) * 1.42 - 0.42, 0))
    for (let i = 0; i < SIGNALS; i++) {
      const at = signalAt(i, phase)
      made[`signal-${i}`] =
        at < 0 ? { ...HIDDEN, position: run.getPointAt(0) } : { position: run.getPointAt(at) }
    }
    return made
  }
  return { bodies, pose, frames: 200 }
}
