// A MIG welding gun over a butt joint, about one and a half times as large as a real one. The cut takes away the front
// half of the gun and the front plate, so the bead can be seen from the side. The gun is drawn straight up with its arc at
// the origin, and leans in the pose. When it moves is in mig-gun-motion.ts.
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import {
  arcAt,
  flowAt,
  gunAt,
  LEAN,
  onGun,
  pressedAt,
  puddleAt,
  rippleAt,
  RIPPLES,
  rippleX,
} from './mig-gun-motion.ts'
import { along, crisp, hose, limb, smooth, turned, type Place } from './shapes.ts'

const { PI, cos, sin } = Math

const COLORS = {
  steel: 0xb4bcc4,
  bead: 0xaab3bc,
  beadDark: 0x68727d,
  copper: 0xc8743c,
  nozzle: 0xd08a4a,
  brass: 0xcfa348,
  insulator: 0xf0ead8,
  liner: 0x7c8790,
  wire: 0xe8a05c,
  mark: 0x8f5426,
  handle: 0x30363d,
  cable: 0x23272c,
  trigger: 0xc93f2e,
  gas: 0x4aa3e0,
  arc: 0xf4fbff,
  halo: 0x9fd0ff,
  puddle: 0xff9430,
  clamp: 0xc9913c,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, round = false) =>
      void made.pieces.push({
        geometry: round ? geometry : crisp(geometry),
        surface,
        color,
        smooth: true,
      })
  }
  const sides = by(14, 32, 56)

  // --- The line that the wire follows, from the handle down to the arc ---
  const bend = smooth(
    [
      [0, 0.0903, 0],
      [0, 0.12, 0],
      [0.0035, 0.139, 0],
      [0.015, 0.157, 0],
      [0.034, 0.17, 0],
      [0.064, 0.181, 0],
      [0.1, 0.19, 0],
      [0.135, 0.198, 0],
      [0.158, 0.203, 0],
      [0.185, 0.2085, 0],
    ],
    by(3, 6, 10),
  )
  const between = (from: number, to: number) => bend.filter(([x]) => x >= from && x <= to)

  // --- Front end ---
  body('nozzle', 'nozzle')(
    turned(
      [
        [0.0115, 0.013],
        [0.013, 0.013],
        [0.0168, 0.027],
        [0.0168, 0.112],
        [0.0152, 0.112],
        [0.0152, 0.029],
      ],
      sides,
    ),
    'machined',
    COLORS.nozzle,
  )
  body('contact-tip', 'contact-tip')(
    turned(
      [
        [0.0016, 0.015],
        [0.0036, 0.015],
        [0.006, 0.023],
        [0.006, 0.066],
        [0.0016, 0.066],
      ],
      sides,
    ),
    'machined',
    COLORS.copper,
  )
  const diffuser = body('diffuser', 'diffuser')
  const ring = (inner: number, outer: number, low: number, high: number) =>
    turned(
      [
        [inner, low],
        [outer, low],
        [outer, high],
        [inner, high],
      ],
      sides,
    )
  diffuser(ring(0.0063, 0.0095, 0.058, 0.0665), 'machined', COLORS.brass)
  diffuser(ring(0.0066, 0.0095, 0.0735, 0.09), 'machined', COLORS.brass)
  for (const turn of [45, 135, 225, 315])
    diffuser(
      new CylinderGeometry(0.0014, 0.0014, 0.0074, by(6, 10, 16)).translate(
        0.008 * cos((turn * PI) / 180),
        0.07,
        0.008 * sin((turn * PI) / 180),
      ),
      'machined',
      COLORS.brass,
    )
  body('insulator', 'insulator')(
    turned(
      [
        [0.0098, 0.095],
        [0.0149, 0.095],
        [0.0149, 0.1123],
        [0.0168, 0.1123],
        [0.0168, 0.117],
        [0.0098, 0.117],
      ],
      sides,
    ),
    'ceramic',
    COLORS.insulator,
  )

  // --- Neck, handle and what runs in them ---
  body('neck', 'neck')(hose(between(-1, 0.075), 0.0095, 0.0066, by(12, 26, 44)), 'machined', COLORS.steel)
  body('liner', 'liner')(
    hose([[0, 0.0668, 0], [0, 0.08, 0], ...bend], 0.0034, 0.0022, by(8, 16, 26)),
    'dark-steel',
    COLORS.liner,
  )
  const handle = body('handle', 'handle')
  // Narrow at the neck, full in the hand, and narrow again at the cable
  const grip = (share: number) => {
    const round = (n: number) => sin((Math.min(1, n) * PI) / 2)
    return 0.0108 + 0.0066 * round(share / 0.22) * round((1.08 - share) / 0.3) - 0.0009 * sin(share * PI)
  }
  const held = Array.from({ length: by(9, 20, 36) }, (_, i) =>
    along(between(0.052, 0.168), i / by(8, 19, 35)),
  )
  handle(
    hose(held, grip, (share) => grip(share) - 0.0011, by(14, 30, 52)),
    'plastic',
    COLORS.handle,
  )
  handle(hose(between(0.15, 1), 0.0095, 0.0074, by(12, 26, 44)), 'rubber', COLORS.cable)
  const PIVOT: Place = [0.078, 0.1695, 0]
  const lever = new Shape()
  ;(
    [
      [-0.003, 0.004],
      [0.001, -0.004],
      [0.01, -0.0105],
      [0.022, -0.0095],
      [0.034, -0.001],
      [0.037, 0.009],
    ] as const
  ).forEach(([x, y], i) => (i ? lever.lineTo(x, y) : lever.moveTo(x, y)))
  body('trigger', 'trigger')(
    new ExtrudeGeometry(lever, {
      depth: 0.01,
      bevelSize: 0.001,
      bevelThickness: 0.001,
      bevelSegments: by(1, 2, 3),
    }).translate(0, 0, -0.005),
    'plastic',
    COLORS.trigger,
  )

  // --- Wire, with marks that show how it moves ---
  const wireLine: Place[] = [[0, 0.004, 0], [0, 0.04, 0], [0, 0.08, 0], ...bend]
  body('wire', 'wire')(limb(wireLine, 0.0013, by(6, 12, 18)), 'machined', COLORS.wire)
  const fine = smooth(wireLine, 6)
  const length = fine.reduce(
    (sum, p, i) => (i ? sum + Math.hypot(...p.map((n, k) => n - fine[i - 1]![k]!)) : 0),
    0,
  )
  /** Moves a small thing at one place of a line to another place of it. */
  const slide = (line: readonly Place[], count: number) => (p: Vector3) => {
    const at = nearest(line, count, p)
    const [here, next] = [
      along(line, 1 - (at + 0.5) / count),
      along(line, Math.max(0, 1 - (at + 1.5) / count)),
    ]
    return p.add(new Vector3(next[0] - here[0], next[1] - here[1], next[2] - here[2]))
  }
  const nearest = (line: readonly Place[], count: number, p: Vector3) => {
    let [best, far] = [0, Infinity]
    for (let i = 0; i < count; i++) {
      const at = along(line, 1 - (i + 0.5) / count)
      const d = Math.hypot(at[0] - p.x, at[1] - p.y, at[2] - p.z)
      if (d < far) [best, far] = [i, d]
    }
    return best
  }
  const MARKS = Math.round(length / 0.011)
  const marks = body('wire', 'wire-marks', { morphs: [slide(fine, MARKS)], laps: 30 })
  for (let i = 0; i < MARKS; i++) {
    const share = 1 - (i + 0.5) / MARKS
    const [at, ahead] = [along(fine, share), along(fine, Math.min(1, share + 0.01))]
    const way = new Vector3(ahead[0] - at[0], ahead[1] - at[1], 0).normalize()
    marks(
      new CylinderGeometry(0.00148, 0.00148, 0.003, by(6, 10, 16))
        .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way))
        .translate(...(at as [number, number, number])),
      'machined',
      COLORS.mark,
    )
  }

  // --- Gas: through the neck, out of the openings of the diffuser, and down around the wire ---
  const beside = bend.map((p, i): readonly [Place, Vector3] => {
    const [a, b] = [bend[Math.max(0, i - 1)]!, bend[Math.min(bend.length - 1, i + 1)]!]
    return [p, new Vector3(b[1] - a[1], a[0] - b[0], 0).normalize()]
  })
  ;(
    [
      [1, 0],
      [-1, 0],
      [0, -1],
    ] as const
  ).forEach(([inPlane, deep], n) => {
    const out = (r: number, y: number): Place => [inPlane * r, y, deep * r]
    /** The same, with its height over the plates, which are not level for the leaning gun. */
    const low = (r: number, height: number) => out(r, (height + inPlane * r * sin(LEAN)) / cos(LEAN))
    const line = smooth(
      [
        low(0.031, 0.004),
        low(0.019, 0.006),
        low(0.0112, 0.0095),
        out(0.0086, 0.0165),
        out(0.0108, 0.03),
        out(0.0122, 0.055),
        out(0.0118, 0.067),
        out(0.008, 0.0705),
        out(0.0051, 0.077),
        ...beside
          .filter((_, i) => i % by(3, 6, 10) === 0)
          .map(([p, side]): Place => [
            p[0] + side.x * 0.005 * inPlane,
            p[1] + side.y * 0.005 * inPlane,
            deep * 0.005,
          ]),
      ],
      5,
    )
    const long = line.reduce(
      (sum, p, i) => (i ? sum + Math.hypot(...p.map((v, k) => v - line[i - 1]![k]!)) : 0),
      0,
    )
    const COUNT = Math.round(long / 0.0095)
    const gas = body('gas', `gas-${n}`, { morphs: [slide(line, COUNT)], laps: 40, unshaded: true })
    for (let i = 0; i < COUNT; i++)
      gas(
        new IcosahedronGeometry(0.002, by(0, 1, 2)).translate(
          ...(along(line, 1 - (i + 0.5) / COUNT) as [number, number, number]),
        ),
        'spark',
        COLORS.gas,
        true,
      )
  })

  // --- Arc, puddle and bead ---
  const ball = (rx: number, ry: number, rz: number, y: number, more = 0) =>
    new SphereGeometry(1, by(12, 26, 40) + more, by(8, 16, 26)).scale(rx, ry, rz).translate(0, y, 0)
  const arc = body('arc', 'arc', { unshaded: true })
  arc(
    new CylinderGeometry(0.0012, 0.0034, 0.0046, by(8, 18, 28)).translate(0, 0.0025, 0),
    'spark',
    COLORS.arc,
  )
  arc(ball(0.0092, 0.0072, 0.0092, 0.0045), 'flame', COLORS.halo, true)
  body('puddle', 'puddle', { unshaded: true })(
    ball(0.0094, 0.0062, 0.0093, -0.0012),
    'spark',
    COLORS.puddle,
    true,
  )
  for (let i = 0; i < RIPPLES; i++)
    body('bead', `ripple-${i}`)(
      ball(0.0066, 0.0056, 0.0088, -0.0012),
      'machined',
      i % 2 ? COLORS.bead : COLORS.beadDark,
      true,
    )

  // --- Plates and work clamp ---
  const plates = body('plates', 'plates')
  for (const side of [-1, 1])
    plates(
      new BoxGeometry(0.2, 0.008, 0.045).translate(0.02, -0.004, side * (0.0225 + 0.0002)),
      'dark-steel',
      COLORS.steel,
    )
  const clamp = body('work-clamp', 'work-clamp')
  for (const [y, tall] of [
    [0.0052, 0.01],
    [-0.0132, 0.01],
  ] as const)
    clamp(new BoxGeometry(0.05, tall, 0.014).translate(0.123, y, -0.03), 'machined', COLORS.clamp)
  clamp(new BoxGeometry(0.01, 0.0284, 0.014).translate(0.153, -0.004, -0.03), 'machined', COLORS.clamp)
  clamp(
    new TorusGeometry(0.0055, 0.0022, by(6, 10, 16), by(10, 20, 32))
      .rotateY(PI / 2)
      .translate(0.159, -0.004, -0.03),
    'dark-steel',
    COLORS.liner,
  )
  clamp(
    limb(
      smooth(
        [
          [0.158, -0.004, -0.03],
          [0.175, -0.005, -0.03],
          [0.19, -0.0085, -0.032],
          [0.205, -0.0085, -0.034],
        ],
        by(3, 6, 10),
      ),
      0.0052,
      by(8, 18, 28),
    ),
    'rubber',
    COLORS.cable,
  )

  const Z = new Vector3(0, 0, 1)
  const lean = new Quaternion().setFromAxisAngle(Z, -LEAN)
  const ON_GUN = ['nozzle', 'contact-tip', 'diffuser', 'insulator', 'neck', 'liner', 'handle', 'wire']
  const sized = (at: Place, size: number): Pose => ({
    position: new Vector3(...at),
    scale: new Vector3(1, 1, 1).multiplyScalar(Math.max(size, 1e-3)),
  })
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    const at = onGun([0, 0, 0], phase)
    for (const name of ON_GUN) made[name] = { position: new Vector3(...at), rotation: lean }
    made.trigger = {
      position: new Vector3(...onGun(PIVOT, phase)),
      rotation: new Quaternion().setFromAxisAngle(Z, -LEAN + 0.16 * pressedAt(phase)),
    }
    for (const name of ['wire-marks', 'gas-0', 'gas-1', 'gas-2'])
      made[name] = { ...sized(at, flowAt(phase)), rotation: lean }
    made.arc = { ...sized(at, arcAt(phase) * (0.93 + 0.07 * cos(phase * 2 * PI * 60))), rotation: lean }
    const { x } = gunAt(phase)
    made.puddle = sized([x + 0.0035, 0, 0], puddleAt(phase))
    for (let i = 0; i < RIPPLES; i++)
      made[`ripple-${i}`] = sized([rippleX(i) + 0.0032, 0, 0], rippleAt(i, phase))
    return made
  }
  return { bodies, pose, frames: by(100, 160, 200) }
}
