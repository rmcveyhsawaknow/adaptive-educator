// The head of a medium ground finch, cut down the middle. The cut takes away the near half.
// What moves is in finch-head-motion.ts.
import { BufferGeometry, IcosahedronGeometry, Quaternion, SphereGeometry, Vector3 } from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import { HIDDEN, turned, workshop, type Point } from './parts.ts'
import {
  ASIDE,
  follows,
  HOLDS,
  jaw,
  JOINT,
  KERNEL,
  muscle,
  onJaw,
  PULLS,
  REST_LONG,
  seed,
  SEED_HALF,
  WIDE,
  type Flat,
} from './finch-head-motion.ts'
import { ballAt, dice, insideOut, limb, solidOf } from './shapes.ts'

const { cos, hypot, max, min, PI, sin, sqrt } = Math
const COLORS = {
  feather: 0x4a4540,
  under: 0x6b6058,
  horn: 0x2f2b2a,
  hornCut: 0x57504c,
  bone: 0xeadfc6,
  boneCut: 0xf6efdf,
  brain: 0xe3a59c,
  muscle: 0xb23a35,
  tendon: 0xeee3cf,
  eye: 0x17120f,
  ring: 0x8b8177,
  tongue: 0xd98a86,
  shell: 0xa9844f,
  shellCut: 0xd6b881,
  kernel: 0xe9dc9a,
}

/** One place on the middle line of a part: where it is, and how far the part reaches up, down and to the side */
type Rib = readonly [x: number, y: number, up: number, down: number, side: number]

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar } = workshop(tier)
  const around = by(9, 22, 34)

  /** Ribs between the given ones, on a smooth line */
  const finer = (ribs: readonly Rib[], count: number): Rib[] =>
    Array.from({ length: count + 1 }, (_, n) => {
      const t = (n / count) * (ribs.length - 1)
      const i = min(Math.floor(t), ribs.length - 2)
      const f = t - i
      const [p, a, b, q] = [
        ribs[max(i - 1, 0)]!,
        ribs[i]!,
        ribs[i + 1]!,
        ribs[min(i + 2, ribs.length - 1)]!,
      ]
      return [0, 1, 2, 3, 4].map((k) => {
        const v =
          0.5 *
          (2 * a[k]! +
            (b[k]! - p[k]!) * f +
            (2 * p[k]! - 5 * a[k]! + 4 * b[k]! - q[k]!) * f * f +
            (3 * a[k]! - p[k]! - 3 * b[k]! + q[k]!) * f * f * f)
        return k > 1 ? max(v, 0) : v
      }) as unknown as Rib
    })
  /** The directions along and across the middle line */
  const across = (ribs: readonly Rib[], i: number): Flat => {
    const [a, b] = [ribs[max(i - 1, 0)]!, ribs[min(i + 1, ribs.length - 1)]!]
    const long = hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
  }
  /** Half of a closed skin along the ribs, on the near side (1) or the far side (-1) */
  const half = (ribs: readonly Rib[], side: 1 | -1): BufferGeometry => {
    const places: number[] = []
    const index: number[] = []
    ribs.forEach((rib, i) => {
      const [nx, ny] = across(ribs, i)
      for (let k = 0; k <= around; k++) {
        const turn = (PI * k) / around
        const v = cos(turn) * (cos(turn) > 0 ? rib[2] : rib[3])
        places.push(rib[0] + nx * v, rib[1] + ny * v, side * sin(turn) * rib[4])
      }
    })
    for (let i = 0; i < ribs.length - 1; i++)
      for (let k = 0; k < around; k++) {
        const a = i * (around + 1) + k
        const b = a + around + 1
        const quad = [a, a + 1, b, b, a + 1, b + 1]
        index.push(...(side > 0 ? quad : quad.reverse()))
      }
    return solidOf(places, index)
  }
  /** The cut face between an outer and an inner outline, or of a full part */
  const face = (
    outer: readonly Rib[],
    inner: readonly Rib[] | undefined,
    side: 1 | -1,
    back = 0.0001,
  ): BufferGeometry => {
    const places: number[] = []
    const index: number[] = []
    const z = side * back
    const edge = (ribs: readonly Rib[], i: number, up: boolean) => {
      const [nx, ny] = across(ribs, i)
      const v = up ? ribs[i]![2] : -ribs[i]![3]
      places.push(ribs[i]![0] + nx * v, ribs[i]![1] + ny * v, z)
    }
    const strip = (lines: readonly (readonly [readonly Rib[], boolean])[]) => {
      const base = places.length / 3
      for (let i = 0; i < outer.length; i++) for (const [ribs, up] of lines) edge(ribs, i, up)
      for (let i = 0; i < outer.length - 1; i++) {
        const a = base + 2 * i
        const quad = [a, a + 1, a + 2, a + 2, a + 1, a + 3]
        index.push(...(side < 0 ? quad : quad.reverse()))
      }
    }
    if (!inner)
      strip([
        [outer, true],
        [outer, false],
      ])
    else {
      strip([
        [outer, true],
        [inner, true],
      ])
      strip([
        [inner, false],
        [outer, false],
      ])
    }
    return solidOf(places, index)
  }
  const thinner = (ribs: readonly Rib[], by_: number): Rib[] =>
    ribs.map(([x, y, up, down, side]) => [x, y, max(up - by_, 0), max(down - by_, 0), max(side - by_, 0)])
  /** A part in two halves, each with a face. With a wall, it is hollow. */
  const halves = (
    part: string,
    ribs: readonly Rib[],
    surface: 'membrane' | 'plastic' | 'ceramic',
    colors: readonly [skin: number, cut: number],
    wall = 0,
    at: Flat = [0, 0],
    name = part,
    back = 0.0001,
  ) => {
    const inner = wall ? thinner(ribs, wall) : undefined
    for (const side of [-1, 1] as const) {
      const put = body(part, side > 0 ? `near-${name}` : name)
      const set = (g: BufferGeometry) => g.translate(-at[0], -at[1], 0)
      put(set(half(ribs, side)), surface, colors[0], { smooth: true })
      if (inner) put(insideOut(set(half(inner, side))), surface, colors[0], { smooth: true })
      put(set(face(ribs, inner, side, back)), surface, colors[1])
    }
  }

  // --- Feathers and skin, from the neck to the beak
  const skin = finer(
    [
      [-0.076, 0.022, 0.05, 0.05, 0.056],
      [-0.071, 0.07, 0.048, 0.044, 0.053],
      [-0.055, 0.108, 0.053, 0.041, 0.054],
      [-0.03, 0.122, 0.056, 0.041, 0.051],
      [-0.004, 0.12, 0.039, 0.037, 0.0385],
      [0.012, 0.117, 0.0308, 0.032, 0.0255],
    ],
    by(15, 24, 36),
  )
  halves('feathers', skin, 'membrane', [COLORS.feather, COLORS.under], 0.0042)
  // The chin goes down with the lower beak.
  for (const made of bodies)
    made.morphs = [
      (point) => {
        const share = follows(point.x, point.y)
        const [x, y] = onJaw([point.x - JOINT[0], point.y - JOINT[1]], WIDE * share)
        return new Vector3(x, y, point.z)
      },
    ]

  // --- Skull and brain
  const skull = finer(
    [
      [-0.083, 0.13, 0, 0, 0],
      [-0.077, 0.132, 0.02, 0.018, 0.022],
      [-0.058, 0.14, 0.0258, 0.025, 0.032],
      [-0.036, 0.147, 0.024, 0.021, 0.03],
      [-0.012, 0.146, 0.014, 0.01, 0.018],
      [-0.0045, 0.1435, 0.012, 0.007, 0.0145],
    ],
    by(8, 20, 34),
  )
  halves('skull', skull, 'ceramic', [COLORS.bone, COLORS.boneCut], 0.0028)
  halves(
    'brain',
    finer(
      [
        [-0.0792, 0.131, 0, 0, 0],
        [-0.074, 0.133, 0.013, 0.012, 0.015],
        [-0.057, 0.14, 0.0212, 0.0205, 0.027],
        [-0.04, 0.146, 0.018, 0.015, 0.022],
        [-0.03, 0.148, 0, 0, 0],
      ],
      by(7, 16, 28),
    ),
    'membrane',
    [COLORS.brain, COLORS.brain],
  )

  // --- The beak: bone inside, horn around it. Both halves turn around their joints.
  const upper: Rib[] = [
    [-0.004, 0.1285, 0.021, 0.0135, 0.026],
    [0.018, 0.1265, 0.0195, 0.0122, 0.0225],
    [0.04, 0.1215, 0.0145, 0.0095, 0.0165],
    [0.06, 0.115, 0.0075, 0.0042, 0.009],
    [0.074, 0.1075, 0, 0, 0],
  ]
  const lower: Rib[] = [
    [-0.004, 0.099, 0.0105, 0.013, 0.0235],
    [0.018, 0.0998, 0.0112, 0.0115, 0.0195],
    [0.038, 0.1025, 0.0088, 0.009, 0.0135],
    [0.054, 0.1062, 0.0046, 0.006, 0.0072],
    [0.066, 0.1098, 0, 0, 0],
  ]
  const HINGE: Flat = [-0.008, 0.143]
  /** The bone follows the middle of the horn and ends in a point before the tip. */
  const core = (ribs: readonly Rib[], end: number): Rib[] =>
    ribs
      .filter(([x]) => x < end)
      .map(([x, y, up, down, side]) => {
        const small = 0.66 * sqrt(min(1, (end - x) / 0.03))
        return [x, y, up * small, down * small, side * small]
      })
  const long = by(7, 18, 30)
  for (const [name, ribs, at] of [
    ['upper', upper, HINGE],
    ['lower', lower, JOINT],
  ] as const) {
    halves(
      'beak-horn',
      finer(ribs, long),
      'plastic',
      [COLORS.horn, COLORS.hornCut],
      0,
      at,
      `${name}-horn`,
      0.0006,
    )
    // The cut face of the horn lies a hair behind that of the bone, so that the bone can be seen in it.
    for (const side of [-1, 1] as const) {
      const put = body('beak-bone', side > 0 ? `near-${name}-bone` : `${name}-bone`)
      put(
        face(core(finer(ribs, long), name === 'upper' ? 0.062 : 0.056), undefined, side).translate(
          -at[0],
          -at[1],
          0,
        ),
        'ceramic',
        COLORS.bone,
      )
    }
  }
  // The lower jaw goes back to its joint on both sides.
  for (const side of [-1, 1] as const) {
    const z = side * 0.0235
    const put = body('jaw', side > 0 ? 'near-jaw' : 'jaw')
    const spot = (x: number, y: number): Point => [x, y, z * (x > 0.03 ? 0.55 : x > 0.02 ? 0.66 : 1)]
    put(
      limb(
        [spot(0, 0), spot(0.014, 0.002), [...PULLS, z * 0.72], spot(0.04, 0.002)],
        (t) => 0.0032 + 0.002 * sin(PI * t),
        by(6, 12, 18),
      ),
      'ceramic',
      COLORS.bone,
    )
    put(ballAt([0, 0, z], 0.0062, by(8, 16, 24), by(6, 12, 18)), 'ceramic', COLORS.boneCut, {
      smooth: true,
    })
    // The bone of the skull that carries the joint
    const post = body('skull', side > 0 ? 'near-post' : 'post')
    post(
      limb(
        [
          [JOINT[0], JOINT[1] + 0.005, z],
          [-0.036, 0.118, z * 0.7],
          [-0.05, 0.133, side * 0.02],
        ],
        0.0036,
        by(6, 10, 16),
      ),
      'ceramic',
      COLORS.bone,
    )
  }

  // --- The closing muscle on both sides, from the skull to the lower jaw. It lies along x and is turned into place.
  for (const side of [-1, 1] as const) {
    const put = body('muscle', side > 0 ? 'near-muscle' : 'muscle')
    const line = Array.from({ length: by(7, 14, 24) + 1 }, (_, i, all = by(7, 14, 24)): Point => [
      (i / all) * REST_LONG,
      0,
      0,
    ])
    put(
      limb(line, (t) => 0.003 + 0.0078 * sin(PI * min(1, t * 1.12)) ** 0.8, by(8, 18, 28)),
      'membrane',
      COLORS.muscle,
      {
        smooth: true,
        tint: (point, color) => {
          const t = point.x / REST_LONG
          if (t > 0.86 || t < 0.06) color.set(COLORS.tendon)
          else if (sin(Math.atan2(point.z, point.y) * 13) > 0.55) color.multiplyScalar(0.82)
          return color
        },
      },
    )
  }

  // --- Eyes and tongue
  for (const side of [-1, 1] as const) {
    const put = body('eye', side > 0 ? 'near-eye' : 'eye')
    const at: Point = [-0.022, 0.146, side * 0.0375]
    put(ballAt(at, 0.0125, by(10, 22, 34), by(7, 16, 24)), 'plastic', COLORS.eye, { smooth: true })
    put(
      new SphereGeometry(0.0132, by(10, 22, 34), by(3, 6, 9), 0, 2 * PI, 0.88, 0.45)
        .rotateX((side * PI) / 2)
        .translate(...at),
      'membrane',
      COLORS.ring,
      { smooth: true },
    )
  }
  body('tongue')(
    limb(
      Array.from({ length: by(6, 10, 16) + 1 }, (_, i, all = by(6, 10, 16)): Point => [
        0.004 + (0.041 * i) / all,
        0,
        0,
      ]),
      (t) => 0.0062 * sqrt(max(0, 1 - (2 * t - 1) ** 6)) * (1 - 0.35 * t) + 0.0003,
      by(6, 12, 18),
    )
      .scale(1, 0.24, 1)
      .translate(0, 0.0122, 0),
    'membrane',
    COLORS.tongue,
    { smooth: true },
  )

  // --- The seed: a hard shell with spines, in two halves, and the soft kernel
  const roll = dice(7)
  const shape = (side: 1 | -1) => {
    const made = new SphereGeometry(1, by(8, 18, 28), by(5, 12, 18), 0, PI)
    made.rotateY(side > 0 ? 0 : PI)
    return made.scale(SEED_HALF * 0.95, SEED_HALF, SEED_HALF * 0.95).rotateY(PI / 2)
  }
  for (const side of [-1, 1] as const) {
    const put = body('shell', side > 0 ? 'shell-front' : 'shell-back', true)
    put(shape(side), 'ceramic', COLORS.shell)
    put(insideOut(shape(side).scale(0.72, 0.72, 0.72)), 'ceramic', COLORS.shellCut)
    for (const [y, z] of [
      [0.45, 0.45],
      [-0.4, 0.55],
      [0.1, -0.7],
    ] as const) {
      const x = side * sqrt(1 - y * y - z * z)
      const from: Point = [x * SEED_HALF * 0.85, y * SEED_HALF * 0.85, z * SEED_HALF * 0.85]
      const far = 1.75 + 0.2 * roll()
      put(
        bar(from, [from[0] * far, from[1] * far, from[2] * far], 0.0026, 0.0002, by(5, 8, 12)),
        'ceramic',
        COLORS.shell,
      )
    }
  }
  body('kernel', 'kernel', true)(new IcosahedronGeometry(KERNEL, by(1, 2, 3)), 'membrane', COLORS.kernel, {
    smooth: true,
  })

  const pose = (phase: number) => {
    const { down, up } = jaw(phase)
    const { way, long: now, thick } = muscle(phase)
    const all: Record<string, Pose> = {}
    for (const near of ['', 'near-']) {
      for (const layer of ['horn', 'bone']) {
        all[`${near}upper-${layer}`] = { position: new Vector3(...HINGE, 0), rotation: turned('z', up) }
        all[`${near}lower-${layer}`] = { position: new Vector3(...JOINT, 0), rotation: turned('z', -down) }
      }
      all[`${near}feathers`] = { morphs: [down / WIDE] }
      all[`${near}jaw`] = { position: new Vector3(...JOINT, 0), rotation: turned('z', -down) }
      all[`${near}muscle`] = {
        position: new Vector3(...HOLDS, near ? ASIDE.skull : -ASIDE.skull),
        rotation: new Quaternion().setFromUnitVectors(
          new Vector3(1, 0, 0),
          new Vector3(way[0], way[1], near ? way[2] : -way[2]).normalize(),
        ),
        scale: new Vector3(now / REST_LONG, thick, thick),
      }
    }
    all.tongue = { position: new Vector3(...JOINT, 0), rotation: turned('z', -down) }
    const { at, apart, aside, drop, shell, kernel, sinks } = seed(phase)
    for (const [name, side] of [
      ['shell-front', 1],
      ['shell-back', -1],
    ] as const)
      all[name] =
        shell > 0.02
          ? {
              position: new Vector3(at[0] + side * apart, at[1] - drop, side * aside),
              rotation: turned('z', -side * drop * 12),
              scale: new Vector3(shell, shell, shell),
            }
          : HIDDEN
    all.kernel =
      kernel > 0.02
        ? { position: new Vector3(at[0], at[1] - sinks, 0), scale: new Vector3(kernel, kernel, kernel) }
        : HIDDEN
    return all
  }
  return { bodies, pose, frames: by(90, 140, 200) }
}
