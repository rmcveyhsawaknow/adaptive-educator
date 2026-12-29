// A hand in a thin glove with germs on it. The cut takes away the half toward the viewer. How the glove comes off is
// in gloved-hand-motion.ts.
import { Box3, BufferAttribute, BufferGeometry, IcosahedronGeometry, SphereGeometry, Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { foldAt, germAt, goneAt, PEEL, rubAt, SHAPES, shapesAt, skinGermAt } from './gloved-hand-motion.ts'
import { ease } from './human-skin-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  any,
  both,
  cone,
  grown,
  half,
  melt,
  outward,
  settle,
  surfaceOf,
  type At,
  type Solid,
} from './solid.ts'

const { PI, cos, hypot, max, min, sin } = Math

const COLORS = {
  skin: 0xc68c6a,
  bone: 0xeadfc6,
  nail: 0xe8b9a6,
  outside: 0x0b46d8,
  inside: 0xa9bccb,
  germ: 0x86b81a,
  rub: 0xd8f1ff,
}
const WRIST = -0.132

// --- The hand ---

interface Finger {
  root: At
  /** The direction in the plane of the hand. */
  way: readonly [number, number]
  long: number
  thick: readonly [number, number]
  /** The fold of the glove runs along this finger while it passes these two places along x. */
  fold: readonly [number, number]
}
const finger = (
  x: number,
  y: number,
  degrees: number,
  long: number,
  thick: readonly [number, number],
  fold?: readonly [number, number],
): Finger => {
  const turn = (degrees * PI) / 180
  return {
    root: [x, y, 0],
    way: [cos(turn), sin(turn)],
    long,
    thick,
    fold: fold ?? [x, PEEL.to],
  }
}
const FINGERS = [
  finger(0.02, 0.0335, 8, 0.071, [0.0092, 0.0076]),
  finger(0.027, 0.0112, 2, 0.079, [0.0095, 0.0078]),
  finger(0.023, -0.0112, -5, 0.073, [0.0091, 0.0075]),
  finger(0.011, -0.0325, -13, 0.058, [0.0081, 0.0067]),
]
const THUMB = finger(-0.05, 0.03, 42, 0.078, [0.0125, 0.0092], [-0.05, 0.035])
const ALL = [...FINGERS, THUMB]
const tipOf = ({ root, way, long }: Finger): At => [root[0] + way[0] * long, root[1] + way[1] * long, 0]
const along = ({ root, way }: Finger, t: number): At => [root[0] + way[0] * t, root[1] + way[1] * t, 0]

const fingerOf = (one: Finger): Solid => cone(one.root, one.thick[0], tipOf(one), one.thick[1])
const palm = melt(
  0.012,
  cone([WRIST - 0.03, 0.009, 0], 0.0185, [-0.085, 0.009, 0], 0.018),
  cone([WRIST - 0.03, -0.009, 0], 0.0185, [-0.085, -0.009, 0], 0.018),
  ...FINGERS.map((one) => cone([-0.08, one.root[1] * 0.45, 0], 0.0155, one.root, 0.0112)),
)
const hand = melt(
  0.005,
  palm,
  ...FINGERS.map(fingerOf),
  melt(0.012, fingerOf(THUMB), cone([-0.075, 0.012, 0], 0.014, THUMB.root, 0.0125)),
)
const wristEnd = half([WRIST, 0, 0], [-1, 0, 0])

// --- The glove ---

/** The distances of the walls from the innermost one. The inside of the glove is one part, and the outside another. */
const WALL = [0, 0.0007, 0.0015] as const
const ROOM = 0.0062
const TIP = 0.124
/** Beyond the fingertips, an empty glove falls together. */
const slack = (x: number) => (x > TIP ? TIP + (x - TIP) * 0.6 : x)

/** Half the width and half the thickness of the whole hand with its fingers. */
const wideAt = (x: number) => 0.037 + 0.017 * ease(-0.06, 0.03, x) - 0.02 * ease(0.108, 0.14, x)
const thickAt = (x: number) => 0.0195 - 0.0085 * ease(-0.06, 0.03, x)

/** Where a point of the glove is, when the fold stands at a place along the hand. */
function turned(point: Vector3, fold: number, gap: number): Vector3 {
  const off = hand(point.x, point.y, point.z)
  const out = outward(hand, point)
  const foot = point.clone().addScaledVector(out, -off)
  // The wall that lay at the skin is now at the outside
  const back = WALL[2] + 2 * gap - off

  const whole = point.clone()
  if (foot.x < fold) {
    const x = 2 * fold - foot.x
    const apart = ease(0, 0.014, x - foot.x) * (1 - ease(TIP - 0.02, TIP + 0.01, x))
    whole.set(x, foot.y + out.y * back, foot.z + out.z * back)
    whole.x -= out.x * back
    const [a, b] = [wideAt(x) + ROOM + back, thickAt(x) + ROOM + back]
    // Fuller than an ellipse, so that the fingers at the edges have room, too
    const share = ((whole.y / a) ** 4 + (whole.z / b) ** 4) ** 0.25
    if (share < 1 && share > 1e-6) {
      whole.y *= 1 + (1 / share - 1) * apart
      whole.z *= 1 + (1 / share - 1) * apart
    }
    whole.x = slack(whole.x)
  }

  // The finger that this point belongs to
  let own = ALL[0]!
  let near = Infinity
  for (const one of ALL) {
    const t = max(
      0,
      min(1, ((foot.x - one.root[0]) * one.way[0] + (foot.y - one.root[1]) * one.way[1]) / one.long),
    )
    const [x, y] = along(one, t * one.long)
    const far = hypot(foot.x - x, foot.y - y, foot.z) - (one.thick[0] + (one.thick[1] - one.thick[0]) * t)
    if (far < near) [own, near] = [one, far]
  }
  const { root, way, long, thick, fold: run } = own
  const a = (foot.x - root[0]) * way[0] + (foot.y - root[1]) * way[1]
  const part = ease(0.001, 0.014, a) * (1 - ease(0.004, 0.012, near))
  if (part <= 0) return whole
  const end = long + thick[1] + 0.003
  const here = ((fold - run[0]) / (run[1] - run[0])) * end
  const single = point.clone()
  if (a < here) {
    const to = 2 * here - a
    // Across the finger: `side` in the plane of the hand, and z
    const side = -(foot.x - root[0]) * way[1] + (foot.y - root[1]) * way[0]
    const outSide = -out.x * way[1] + out.y * way[0]
    const outAlong = out.x * way[0] + out.y * way[1]
    const s = side + outSide * back
    const z = foot.z + out.z * back
    const r = hypot(s, z)
    const over = to < end ? thick[0] + 0.0038 + back : 0
    const grow = r > 1e-6 && over > r ? 1 + (over / r - 1) * ease(0, 0.01, to - a) : 1
    const t = to - outAlong * back
    const x = root[0] + way[0] * t - way[1] * s * grow
    single.set(slack(x), root[1] + way[1] * min(t, end + (t - end) * 0.6) + way[0] * s * grow, z * grow)
  }
  // Once the finger is free, it follows the rest of the glove
  const follow = own === THUMB ? ease(0.03, 0.09, fold) : ease(0.108, PEEL.to, fold) * 0.75
  return whole.lerp(single, part * (1 - follow))
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  /** Between the skin and the glove. The light copy has large triangles, so it needs more room. */
  const GAP = by(0.0013, 0.0005, 0.0004)
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...piece })
  }
  const box = new Box3(new Vector3(WRIST - 0.004, -0.06, -0.026), new Vector3(0.122, 0.102, 0.026))
  const step = by(0.0024, 0.0017, 0.0012)

  // --- Skin, bones and nails ---
  body('skin', 'skin')(
    surfaceOf(both(hand, wristEnd), box, step, by(2100, 9500, 40000)),
    'skin',
    COLORS.skin,
    { smooth: true },
  )
  const joints = (one: Finger, shares: readonly number[], r: number) =>
    shares.slice(1).map((share, i): Solid => {
      const [a, b] = [along(one, shares[i]! * one.long + r * 0.9), along(one, share * one.long - r * 0.9)]
      return melt(
        0.002,
        cone(a, r * 1.12, along(one, shares[i]! * one.long + r * 1.4), r * 0.8),
        cone(a, r * 0.72, b, r * 0.62),
        cone(along(one, share * one.long - r * 1.2), r * 0.8, b, r * 0.96),
      )
    })
  const bones = any(
    ...FINGERS.flatMap((one) => joints(one, [0.03, 0.52, 0.81, 1.04], one.thick[0] * 0.48)),
    ...joints(THUMB, [0.45, 0.77, 1.02], THUMB.thick[0] * 0.44),
    // In the palm, one bone leads to each finger
    ...FINGERS.map((one, i) => {
      const [x, y] = one.root
      const base = [-0.047, -0.037, -0.033, -0.04][i]!
      return melt(
        0.002,
        cone([base, y * 0.6, 0], 0.0052, [base + 0.01, y * 0.68, 0], 0.004),
        cone([base, y * 0.6, 0], 0.0036, [x - 0.007, y * 0.94, 0], 0.0035),
        cone([x - 0.012, y * 0.92, 0], 0.0042, [x - 0.007, y * 0.94, 0], 0.0054),
      )
    }),
    melt(
      0.002,
      cone(along(THUMB, -0.011), 0.0056, along(THUMB, 0.02), 0.0042),
      cone(along(THUMB, 0.02), 0.0042, along(THUMB, 0.0275), 0.0058),
    ),
    // Two rows of four small bones in the wrist, and the ends of the two bones of the forearm
    ...(
      [
        [-0.0565, 0.0125, 0.0042],
        [-0.0492, 0.0055, 0.0045],
        [-0.0448, -0.0042, 0.0046],
        [-0.0495, -0.0138, 0.0044],
        [-0.0665, 0.0125, 0.0046],
        [-0.0592, 0.0032, 0.0044],
        [-0.0555, -0.0055, 0.0042],
        [-0.0597, -0.0142, 0.004],
      ] as const
    ).map(([x, y, r]) => cone([x, y, 0], r, [x - 0.0008, y, 0], r)),
    both(melt(0.003, cone([-0.0805, 0.0065, 0], 0.0088, [-0.17, 0.0085, 0], 0.0062)), wristEnd),
    both(melt(0.003, cone([-0.0785, -0.0125, 0], 0.0058, [-0.17, -0.0105, 0], 0.0048)), wristEnd),
  )
  body('bones', 'bones')(
    surfaceOf(both(bones, grown(wristEnd, 0.0003)), box, by(0.0018, 0.0012, 0.0009), by(1250, 7000, 28000)),
    'bone',
    COLORS.bone,
    { smooth: true },
  )
  // The nails are at the back of the hand
  const nail = body('nails', 'nails')
  for (const one of ALL) {
    const r = one.thick[1]
    const middle = along(one, one.long - r * 0.35)
    const plate = new SphereGeometry(r, by(8, 16, 28), by(5, 10, 18))
      .scale(0.92, 0.72, 0.3)
      .rotateZ(Math.atan2(one.way[1], one.way[0]))
      .translate(middle[0], middle[1], -r * 0.82)
    nail(plate, 'skin', COLORS.nail)
  }

  // --- The glove: one skin of triangles around the hand, moved out to three distances ---
  const open = half([PEEL.from, 0, 0], [-1, 0, 0])
  const mold = surfaceOf(
    both(grown(hand, 0.0012), open),
    box,
    by(0.0024, 0.0018, 0.0013),
    by(900, 5000, 21000),
  )
  const place = mold.getAttribute('position') as BufferAttribute
  const index = mold.getIndex()!
  // Leaves out the flat lid at the wrist
  const isLid = (i: number) => place.getX(i) < PEEL.from + 1e-4
  const faces: number[][] = []
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (!face.every(isLid)) faces.push(face)
  }
  const edges = new Map<string, [number, number]>()
  for (const [a, b, c] of faces as [number, number, number][])
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      if (edges.has(`${q} ${p}`)) edges.delete(`${q} ${p}`)
      else edges.set(`${p} ${q}`, [p, q])
    }
  const layer = (above: number) =>
    Array.from({ length: place.count }, (_, i) => {
      const at = settle(hand, new Vector3().fromBufferAttribute(place, i), above)
      if (isLid(i)) at.x = PEEL.from
      return at
    })
  const wall = (from: number, to: number) => {
    const all = [...layer(from), ...layer(to)]
    const n = place.count
    const list: number[] = []
    for (const [a, b, c] of faces as [number, number, number][]) list.push(a + n, b + n, c + n, a, c, b)
    for (const [p, q] of edges.values()) list.push(p + n, p, q + n, q + n, p, q)
    const made = new BufferGeometry()
    made.setAttribute(
      'position',
      new BufferAttribute(Float32Array.from(all.flatMap((p) => p.toArray())), 3),
    )
    made.setIndex(list)
    made.computeVertexNormals()
    // Turned inside out, a normal points the other way. Half as long, its change can still be stored
    const normal = made.getAttribute('normal') as BufferAttribute
    normal.array.forEach((n, i) => (normal.array[i] = n / 2))
    return made
  }
  const morphs = Array.from({ length: SHAPES - 1 }, (_, i) => (p: Vector3) => turned(p, foldAt(i + 1), GAP))
  body('glove-inside', 'glove-inside', { morphs, unshaded: true })(
    wall(GAP + WALL[0], GAP + WALL[1]),
    'rubber',
    COLORS.inside,
    { smooth: true },
  )
  body('glove-outside', 'glove-outside', { morphs, unshaded: true })(
    wall(GAP + WALL[1], GAP + WALL[2]),
    'glass',
    COLORS.outside,
    { smooth: true },
  )

  // --- Germs ---
  const GERM = 0.0026
  const germ = () => {
    const parts: BufferGeometry[] = [new IcosahedronGeometry(GERM, by(0, 1, 3))]
    const spikes = new IcosahedronGeometry(GERM, 0).getAttribute('position')
    const seen = new Set<string>()
    for (let i = 0; i < spikes.count; i++) {
      const at = new Vector3().fromBufferAttribute(spikes, i)
      const key = at
        .toArray()
        .map((n) => n.toFixed(5))
        .join()
      if (seen.has(key)) continue
      seen.add(key)
      if (tier !== 'low')
        parts.push(
          new IcosahedronGeometry(GERM * 0.3, by(0, 0, 1)).translate(...at.multiplyScalar(1.15).toArray()),
        )
    }
    return parts
  }
  /** A place on the outline of the hand, or on its palm or back, found by going in from far away. */
  const onto = (x: number, y: number, z: number, above: number) => settle(hand, new Vector3(x, y, z), above)
  const level = GAP + WALL[2] + GERM * 0.8
  const spots = [
    along(FINGERS[0]!, 0.078),
    along(FINGERS[1]!, 0.09),
    along(FINGERS[2]!, 0.082),
    [0.045, -0.058, 0],
    [0.05, 0.062, 0],
    [-0.02, -0.055, 0],
    [-0.05, -0.045, 0],
    [0.012, 0.09, 0],
    [-0.06, 0.055, 0],
    [0.06, 0.013, 0.02],
    [0.075, 0.041, 0.02],
    [0.0, 0.0, 0.03],
    [-0.03, 0.014, 0.03],
    [0.058, -0.018, 0.02],
  ].map(([x, y, z]) => onto(x!, y!, z === 0 ? -0.0012 : z!, level))
  spots.forEach((_, i) => {
    const add = body('germs', `germ-${i}`, { unshaded: true })
    for (const piece of germ()) add(piece, 'plastic', COLORS.germ, { smooth: true })
  })
  const skinSpots = [
    onto(-0.09, 0.05, -0.0012, GERM * 0.7),
    onto(0.09, 0.06, -0.0012, GERM * 0.7),
    onto(0.012, -0.05, -0.0012, GERM * 0.7),
    onto(-0.02, 0.01, 0.03, GERM * 0.7),
    onto(-0.086, -0.045, -0.0012, GERM * 0.7),
  ]
  skinSpots.forEach((_, i) => {
    const add = body('skin-germs', `skin-germ-${i}`, { unshaded: true })
    for (const piece of germ()) add(piece, 'plastic', COLORS.germ, { smooth: true })
  })

  // --- The rub: a clear film that grows out of the skin ---
  body('hand-rub', 'hand-rub', { unshaded: true, morphs: [(p) => settle(hand, p, -0.0022)] })(
    wall(GAP * 0.8, GAP + 0.0014),
    'glass',
    COLORS.rub,
    { smooth: true },
  )

  // --- Motion ---
  /** Once the fold has passed a germ, it lies a little deeper in the bag, so that it does not poke out of a wrinkle. */
  const ways = spots.map((at) =>
    Array.from({ length: SHAPES }, (_, i) => {
      if (i === 0) return at
      const deep = 0.003 * ease(0, 0.02, foldAt(i) - at.x)
      return turned(at.clone().addScaledVector(outward(hand, at), deep), foldAt(i), GAP)
    }),
  )
  const AWAY = new Vector3(0.09, -0.03, 0)
  const MID = new Vector3(0.18, 0, 0)
  const pose = (phase: number): Record<string, Pose> => {
    const weights = shapesAt(phase)
    const rest = 1 - weights.reduce((sum, n) => sum + n, 0)
    const gone = goneAt(phase)
    const size = max(1 - gone, 1e-3)
    /** The glove gets small while it goes away. */
    const moved = (at: Vector3) =>
      at.clone().sub(MID).multiplyScalar(size).add(MID).addScaledVector(AWAY, gone)
    const glove: Pose = {
      morphs: weights,
      position: moved(new Vector3()),
      scale: new Vector3(1, 1, 1).multiplyScalar(size),
    }
    const made: Record<string, Pose> = { 'glove-inside': glove, 'glove-outside': glove }
    spots.forEach((_, i) => {
      const at = ways[i]![0]!.clone().multiplyScalar(rest)
      weights.forEach((n, k) => at.addScaledVector(ways[i]![k + 1]!, n))
      made[`germ-${i}`] = {
        position: moved(at),
        scale: new Vector3(1, 1, 1).multiplyScalar(max(1e-3, germAt(phase, i / spots.length) * size)),
      }
    })
    skinSpots.forEach((at, i) => {
      made[`skin-germ-${i}`] = {
        position: at,
        scale: new Vector3(1, 1, 1).multiplyScalar(max(1e-3, skinGermAt(phase, i / skinSpots.length))),
      }
    })
    const film = rubAt(phase)
    made['hand-rub'] = {
      morphs: [1 - film],
      scale: new Vector3(1, 1, 1).multiplyScalar(film > 0 ? 1 : 1e-3),
    }
    return made
  }
  return { bodies, pose, frames: by(96, 192, 192) }
}
