// A Stirling engine on a mug of hot water: a can with a loose displacer, a small cylinder with a piston, a crankshaft
// and a flywheel. The cut takes away the front half of the mug, the plates, the can and the small cylinder.
// How the parts move is in hot-air-engine-motion.ts.
import { Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { turned, workshop, type Point } from './parts.ts'
import {
  angleAt,
  coolGap,
  DISPLACER,
  displacerAt,
  GAP,
  hotGap,
  LATER,
  lean,
  PISTON,
  pistonPin,
  ROOM,
  SHAFT,
  STEM,
  wayAt,
} from './hot-air-engine-motion.ts'

const { cos, PI, sin, sqrt } = Math
const COLORS = {
  mug: 0xf1ede4,
  water: 0xa3cdb8,
  hot: 0xb5613a,
  can: 0x8f9aa1,
  cool: 0xc5ccd1,
  displacer: 0xe9d9a8,
  steel: 0xd4d9dc,
  piston: 0x3b444b,
  brass: 0xd2a648,
  frame: 0x4a545b,
  wheel: 0x2f6d62,
  mark: 0xf6f3ea,
  hotAir: 0xe2472f,
  coolAir: 0x3f86d8,
  way: 0x9a5bb5,
}

export function build(tier: Tier): StudySource {
  const { by, bodies, body, lathe, bar, block } = workshop(tier)
  const sphere = (r: number) => new SphereGeometry(r, by(6, 9, 14), by(4, 7, 10))
  const rodX = (from: number, to: number, r: number, y = 0, z = 0) => bar([from, y, z], [to, y, z], r)
  const { floor, ceiling, radius } = ROOM

  // --- Mug and hot water
  body('mug')(
    lathe([
      [0, 0],
      [0.036, 0],
      [0.043, 0.006],
      [0.0475, 0.0698],
      [0.0435, 0.0698],
      [0.039, 0.008],
      [0, 0.006],
    ]),
    'ceramic',
    COLORS.mug,
  )
  body('mug')(
    new TorusGeometry(0.018, 0.0042, by(5, 8, 12), by(10, 18, 30), PI)
      .rotateZ(PI / 2)
      .translate(-0.0445, 0.036, -0.012),
    'ceramic',
    COLORS.mug,
  )
  body('hot-water')(
    lathe([
      [0, 0.0062],
      [0.0386, 0.0082],
      [0.0422, 0.058],
      [0, 0.058],
    ]),
    'oil',
    COLORS.water,
  )

  // --- The can: two plates and a wall
  const disc = (y0: number, y1: number, r: number, hole = 0) =>
    lathe(
      hole
        ? [
            [hole, y0],
            [r, y0],
            [r, y1],
            [hole, y1],
            [hole, y0],
          ]
        : [
            [0, y0],
            [r, y0],
            [r, y1],
            [0, y1],
          ],
    )
  body('hot-plate')(disc(floor - 0.004, floor, 0.056), 'machined', COLORS.hot)
  body('wall')(
    lathe([
      [radius, floor + 0.0001],
      [radius + 0.002, floor + 0.0001],
      [radius + 0.002, ceiling - 0.0001],
      [radius, ceiling - 0.0001],
      [radius, floor + 0.0001],
    ]),
    'plastic',
    COLORS.can,
  )
  const coolPlate = body('cool-plate')
  coolPlate(disc(ceiling, ceiling + 0.004, 0.058, 0.0014), 'machined', COLORS.cool)
  coolPlate(disc(ceiling + 0.0042, ceiling + 0.013, 0.0045, 0.0014), 'machined', COLORS.cool)

  // --- Displacer with its stem, up to the lower end of its connecting rod
  const displacer = body('displacer')
  displacer(disc(-DISPLACER.half, DISPLACER.half, DISPLACER.radius), 'rubber', COLORS.displacer)
  displacer(bar([0, DISPLACER.half, 0], [0, STEM, 0], 0.0012), 'machined', COLORS.steel)
  displacer(rodX(-0.003, 0.003, 0.002, STEM), 'machined', COLORS.brass)

  // --- Small cylinder and piston
  const base = ceiling + 0.0042
  body('cylinder')(
    lathe([
      [PISTON.radius + 0.0002, base],
      [PISTON.radius + 0.0018, base],
      [PISTON.radius + 0.0018, base + 0.044],
      [PISTON.radius + 0.0002, base + 0.044],
      [PISTON.radius + 0.0002, base],
    ]).translate(PISTON.at, 0, 0),
    'machined',
    COLORS.brass,
  )
  const piston = body('piston')
  piston(disc(-0.0165, -0.0045, PISTON.radius).translate(PISTON.at, 0, 0), 'plastic', COLORS.piston)
  piston(bar([PISTON.at, -0.005, 0], [PISTON.at, 0, 0], 0.0018), 'machined', COLORS.steel)
  piston(rodX(PISTON.at - 0.003, PISTON.at + 0.003, 0.002), 'machined', COLORS.brass)

  // --- Connecting rods hang down from the crank pins.
  for (const [name, x, { rod }] of [
    ['displacer-rod', 0, DISPLACER],
    ['piston-rod', PISTON.at, PISTON],
  ] as const) {
    const add = body('connecting-rods', name)
    add(bar([x, 0, 0], [x, -rod, 0], 0.0014), 'machined', COLORS.steel)
    add(rodX(x - 0.0024, x + 0.0024, 0.0032), 'machined', COLORS.brass)
  }

  // --- Crankshaft, along x. The crank of the piston is a quarter of a turn behind.
  const shaft = body('crankshaft')
  const ends = [
    [-0.05, -0.0055],
    [0.0055, PISTON.at - 0.0055],
    [PISTON.at + 0.0055, 0.072],
  ] as const
  for (const [from, to] of ends) shaft(rodX(from, to, 0.0016), 'machined', COLORS.steel)
  for (const [x, crank, angle] of [
    [0, DISPLACER.crank, 0],
    [PISTON.at, PISTON.crank, -LATER],
  ] as const) {
    const [y, z] = [crank * cos(angle), crank * sin(angle)]
    shaft(rodX(x - 0.0055, x + 0.0055, 0.0016, y, z), 'machined', COLORS.steel)
    for (const side of [-1, 1])
      shaft(bar([x + side * 0.0046, 0, 0], [x + side * 0.0046, y, z], 0.0021), 'machined', COLORS.steel)
  }

  // --- Frame
  const frame = body('frame')
  for (const x of [-0.044, 0.05]) {
    frame(
      block(0.004, SHAFT - ceiling - 0.0042, 0.012, 0.0008).translate(x, (SHAFT + ceiling + 0.0042) / 2, 0),
      'machined',
      COLORS.frame,
    )
    frame(rodX(x - 0.0035, x + 0.0035, 0.0062, SHAFT), 'machined', COLORS.frame)
  }

  // --- Flywheel with a light mark on its rim, so that one can see it turn
  const wheel = body('flywheel')
  const RIM = 0.044
  wheel(
    lathe(
      [
        [RIM - 0.007, -0.0035],
        [RIM, -0.0035],
        [RIM, 0.0035],
        [RIM - 0.007, 0.0035],
        [RIM - 0.007, -0.0035],
      ],
      by(28, 60, 96),
    ).rotateZ(PI / 2),
    'paint',
    COLORS.wheel,
  )
  wheel(rodX(-0.005, 0.005, 0.0065), 'machined', COLORS.brass)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI
    wheel(
      bar([0, 0.005 * cos(a), 0.005 * sin(a)], [0, (RIM - 0.005) * cos(a), (RIM - 0.005) * sin(a)], 0.0019),
      'paint',
      COLORS.wheel,
    )
  }
  wheel(rodX(-0.0039, 0.0039, 0.0024, RIM - 0.0035), 'paint', COLORS.mark)

  // --- Air. The balls below and above the displacer come closer together, and get smaller, when their room does.
  const places: Point[] = []
  const many = by(26, 44, 70)
  for (let i = 0; places.length < many; i++) {
    const r = 0.0425 * sqrt((i + 0.5) / many)
    const a = i * 2.39996
    if (i > many * 3) break
    if (r < 0.0425 && r > 0.0045) {
      // The cut goes through z = 0, so no ball lies there.
      const z = r * sin(a)
      places.push([r * cos(a), (i * 0.7549) % 1, Math.abs(z) < 0.0026 ? 0.0026 * (z < 0 ? -1 : 1) : z])
    }
  }
  const R = 0.0019
  const air = (part: string, color: number) => {
    const add = body(part, part, true)
    const small = places.map(([x, , z], i) => new Vector3(x, (i % 2) * 0.0001, z))
    small.forEach((at) => add(sphere(R).translate(...at.toArray()), 'spark', color, { smooth: true }))
    const made: Body = bodies.at(-1)!
    // The room is GAP.least high at first, and GAP.most at the end.
    made.morphs = [
      (p) => {
        const i = small.reduce(
          (best, at, n) => (p.distanceToSquared(at) < p.distanceToSquared(small[best]!) ? n : best),
          0,
        )
        const up = places[i]![1] * (GAP.most - GAP.least)
        return p.clone().add(new Vector3(0, up, 0))
      },
      (p) => {
        const at = small.reduce((a, b) => (p.distanceToSquared(b) < p.distanceToSquared(a) ? b : a))
        return at.clone().add(p.clone().sub(at).multiplyScalar(0.45))
      },
    ]
  }
  air('hot-air', COLORS.hotAir)
  air('cool-air', COLORS.coolAir)
  // Air on its way around the edge of the displacer
  const way = body('air-between', 'air-between', true)
  const ring = by(14, 22, 32)
  const edge: Vector3[] = []
  for (let i = 0; i < ring; i++) {
    const a = ((i + 0.5) / ring) * 2 * PI
    const at = new Vector3(0.0483 * cos(a), ((i % 3) - 1) * 0.003, 0.0483 * sin(a))
    edge.push(at)
    way(sphere(0.0015).translate(...at.toArray()), 'spark', COLORS.way, { smooth: true })
  }
  // The balls shrink to nothing while no air streams past.
  bodies.at(-1)!.morphs = [
    (p) => {
      const at = edge.reduce((a, b) => (p.distanceToSquared(b) < p.distanceToSquared(a) ? b : a))
      return at.clone().add(p.clone().sub(at).multiplyScalar(0.02))
    },
  ]

  const X = new Vector3(1, 0, 0)
  const pose = (phase: number) => {
    const turn = angleAt(phase)
    const spin = turned('x', turn)
    const pin = (angle: number, crank: number) =>
      new Vector3(0, SHAFT + crank * cos(angle), crank * sin(angle))
    const hang = (angle: number, size: { crank: number; rod: number }): Pose => ({
      position: pin(angle, size.crank),
      rotation: new Quaternion().setFromAxisAngle(X, lean(angle, size)),
    })
    const wide = (gap: number) => (gap - GAP.least) / (GAP.most - GAP.least)
    const [hot, cool] = [wide(hotGap(phase)), wide(coolGap(phase))]
    const poses: Record<string, Pose> = {
      crankshaft: { position: new Vector3(0, SHAFT, 0), rotation: spin },
      flywheel: { position: new Vector3(0.066, SHAFT, 0), rotation: spin },
      displacer: { position: new Vector3(0, displacerAt(phase), 0) },
      piston: { position: new Vector3(0, pistonPin(phase), 0) },
      'displacer-rod': hang(turn, DISPLACER),
      'piston-rod': hang(turn - LATER, PISTON),
      'hot-air': { position: new Vector3(0, floor + 0.002, 0), morphs: [hot, 1 - hot] },
      'cool-air': {
        position: new Vector3(0, displacerAt(phase) + DISPLACER.half + 0.002, 0),
        morphs: [cool, 1 - cool],
      },
      'air-between': { position: new Vector3(0, wayAt(phase), 0), morphs: [1 - Math.abs(sin(turn))] },
    }
    return poses
  }
  return { bodies, pose, frames: by(72, 120, 180) }
}
