// A piece of broadleaf forest, from the crowns down into the soil. The cut takes away the front half of
// the soil and half of the tree in the middle, so that its wood and its roots show. No solid crosses the cut. Each one
// lies behind it or in front of it. What moves, and when, is in forest-plot-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  IcosahedronGeometry,
  OctahedronGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { dice, limb, type Place, smooth as curve } from './shapes.ts'
import {
  EACH,
  ENDS,
  endOf,
  type Flow,
  flowAt,
  groundAt,
  mix,
  OPEN,
  swing,
  THICK,
  type Tree,
  TREES,
  WAYS,
  WIDE,
  YOUNG,
} from './forest-plot-motion.ts'

const { PI, abs, cos, floor, max, min, sin, sqrt } = Math
const MM = 0.001
const COLORS = {
  crown: [0x4f7f35, 0x5d8d3c, 0x466f30, 0x6a9844],
  young: 0x74a548,
  fern: 0x5c9a48,
  bark: 0x6d5f50,
  sap: 0xe2c793,
  heart: 0x9c6b41,
  log: 0x5f4a36,
  moss: 0x5f7a35,
  litter: 0x5a3a20,
  leaf: 0xb0702c,
  topsoil: 0x3c2b20,
  mineral: 0x9a6a40,
  root: 0xd8c3a0,
  fungus: 0xf6f1e4,
  carbon: 0x6a3fd0,
  nitrogen: 0xf08a1c,
  water: 0x1f78e0,
}
type Heights = (x: number, z: number) => number
type Tint = NonNullable<Piece['tint']>

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...piece })
  }
  const roll = dice(41)
  const m = ([x, y, z]: readonly number[]): Place => [x! * MM, y! * MM, z! * MM]

  const chance = (a: number, b: number, c: number) => {
    const n = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
    return n - floor(n)
  }
  const noise = (x: number, y: number, seed: number) => {
    const [i, k] = [floor(x), floor(y)]
    const ease = (t: number) => t * t * (3 - 2 * t)
    const [u, v] = [ease(x - i), ease(y - k)]
    return mix(
      mix(chance(i, k, seed), chance(i + 1, k, seed), u),
      mix(chance(i, k + 1, seed), chance(i + 1, k + 1, seed), u),
      v,
    )
  }
  const patchy =
    (size: number, depth: number, seed: number): Tint =>
    (point, target) => {
      const [x, y] = [(point.x + point.z * 0.7) / MM, (point.y + point.z * 0.4) / MM]
      const wave =
        noise(x / size, y / size, seed) + 0.5 * noise((x / size) * 2.7, (y / size) * 2.7, seed + 1)
      return target.multiplyScalar(1 + depth * (wave / 0.75 - 1))
    }

  // --- The soil: a back half with a rough face, and a front half without the faces that nobody sees ---
  const block = (z0: number, z1: number, top: Heights, low: Heights, rows: number, rough: number) => {
    const [nx, nz] = z0 < 0 ? [by(16, 60, 130), by(2, 4, 8)] : [by(10, 34, 80), by(3, 9, 22)]
    const made = new BoxGeometry(2 * WIDE, 1, z1 - z0, nx, rows, nz)
    const places = made.attributes.position!
    for (let i = 0; i < places.count; i++) {
      const [x, up, z] = [places.getX(i), places.getY(i) + 0.5, places.getZ(i) + (z0 + z1) / 2]
      const y = mix(low(x, z), top(x, z), up)
      const atCut = z0 < 0 && abs(z - z1) < 1e-6
      const dent = atCut
        ? rough * (0.65 * noise(x / 4.2, y / 4.2, 3) + 0.35 * noise(x / 1.7, y / 1.7, 5))
        : 0
      places.setXYZ(i, x * MM, y * MM, (z - dent) * MM)
    }
    return made
  }
  const LEAF = new Color(0x96602c)
  /** Fallen leaves as spots of color. Real leaves in front of the cut would throw shadows on it. */
  const strewn: Tint = (point, target) => {
    const n = chance(Math.round(point.x / MM / 1.5), Math.round(point.z / MM / 1.5), 23)
    return target.lerp(LEAF, n > 0.6 ? 0.45 : 0.08)
  }
  const layer = (part: string, top: Heights, low: Heights, color: number, rough: number, tint: Tint) => {
    const put = body(part, part, { unshaded: true })
    const rows = max(1, Math.round((top(0, 0) - low(0, 0)) / by(12, 3, 1.5)))
    const under: Heights = (x, z) => top(x, z) - 0.05
    put(block(-THICK, -0.05, under, low, rows, rough), 'bone', color, { tint })
    const front = block(0.3, THICK, under, low, max(1, floor(rows / 2)), 0)
    const [, , above, below] = front.groups
    const skipped = [part === 'litter' ? undefined : above, part === 'mineral' ? undefined : below]
    const isKept = (i: number) =>
      !skipped.some((group) => group && i >= group.start && i < group.start + group.count)
    front.setIndex([...front.index!.array].filter((_, i) => isKept(i))).clearGroups()
    put(front, 'bone', color, { tint: part === 'litter' ? strewn : tint })
    return put
  }
  const under =
    (name: keyof typeof ENDS): Heights =>
    (x, z) =>
      endOf(name, x, z)
  const litter = layer('litter', groundAt, under('litter'), COLORS.litter, 0.8, patchy(3, 0.35, 11))
  layer('topsoil', under('litter'), under('topsoil'), COLORS.topsoil, 1.2, patchy(5, 0.25, 21))
  layer('mineral', under('topsoil'), under('mineral'), COLORS.mineral, 1.3, patchy(10, 0.16, 31))
  const flat = (x: number, z: number, size: number) =>
    new BoxGeometry(size * MM, 0.3 * MM, size * 0.55 * MM)
      .rotateZ((roll() - 0.5) * 0.5)
      .rotateY(roll() * PI)
      .translate(...m([x, groundAt(x, z) + 0.25, z]))
  for (let i = 0; i < by(24, 130, 560); i++) {
    const [x, z] = [(roll() * 2 - 1) * (WIDE - 3), -2 - roll() * (THICK - 5)]
    litter(flat(x, z, 2 + 2 * roll()), 'wood', [COLORS.leaf, 0x8a5526, 0xc08a3e][i % 3]!)
  }

  // --- Trees ---
  const canopy = body('canopy', 'canopy')
  const trunks = body('trunks', 'trunks')
  /** A lump of leaves: a rough ball, with single leaves that stand out from it. */
  const lump = (
    put: ReturnType<typeof body>,
    [x, y, z]: readonly [number, number, number],
    r: number,
    color: number,
    share = 1,
  ) => {
    const seed = x * 3.1 + y
    const ball = new IcosahedronGeometry(1, by(1, 2, 2))
    const places = ball.attributes.position!
    for (let i = 0; i < places.count; i++) {
      const [a, b, c] = [places.getX(i), places.getY(i), places.getZ(i)]
      const swell = 0.8 + 0.3 * noise(a * 2.6 + seed, b * 2.6 + c * 1.9, 7)
      places.setXYZ(i, (x + a * r * swell) * MM, (y + b * r * 0.82 * swell) * MM, (z + c * r * swell) * MM)
    }
    // Darker below, where less light gets
    const light: Tint = (point, target) =>
      target.multiplyScalar(0.72 + 0.4 * min(1, max(0, (point.y / MM - y + r) / (2 * r))))
    put(ball, 'leaf', color, { tint: light })
    for (let i = 0; i < by(0, 11, 58) * share; i++) {
      const [turn, up] = [roll() * 2 * PI, roll() * 1.75 - 0.75]
      const side = sqrt(max(0, 1 - up * up))
      const at = [
        x + r * 0.98 * side * cos(turn),
        y + r * 0.82 * up,
        z + r * 0.98 * side * sin(turn),
      ] as const
      put(
        new OctahedronGeometry(1, 0)
          .scale(1.7 * MM, 0.35 * MM, 1.1 * MM)
          .rotateZ((roll() - 0.5) * 1.6)
          .rotateY(roll() * PI)
          .translate(...m(at)),
        'leaf',
        color,
        { tint: (_, target) => target.multiplyScalar(0.95 + 0.3 * chance(i, x, 3)) },
      )
    }
  }
  const bark: Tint = (point, target) =>
    target.multiplyScalar(0.82 + 0.3 * noise((point.x + point.z) / MM / 0.9, point.y / MM / 7, 13))
  const crownOf = (tree: Tree, seed: number, side: (z: number, r: number) => number) => {
    const high = (tree.tall - tree.low) / 2
    const lumps = by(5, 12, 18)
    for (let i = 0; i < lumps; i++) {
      const up = lumps === 1 ? 0 : (i / (lumps - 1)) * 2 - 1
      const wide = tree.wide * sqrt(max(0.1, 1 - up * up * 0.86))
      const r = tree.wide * (0.44 - 0.1 * abs(up)) * (0.88 + 0.24 * chance(i, seed, 1)) * by(1.18, 1.05, 1)
      const turn = i * 2.4 + seed
      const out = max(0, wide - r)
      lump(
        canopy,
        [
          tree.x + out * cos(turn),
          tree.low + high + up * (high - r * 0.8),
          side(tree.z + out * sin(turn), r * 1.12),
        ],
        r,
        COLORS.crown[(i + seed) % 4]!,
      )
    }
  }
  /** A trunk that gets wider at the ground, with branches into the crown. */
  const trunkOf = (tree: Tree, seed: number) => {
    const y = groundAt(tree.x, tree.z)
    const line = [0, 0.03, 0.08, 0.3, 0.6, 0.85, 1].map((share) =>
      m([
        tree.x + 1.6 * sin(share * 4 + seed) * share,
        mix(y - 1.5, tree.tall - 16, share),
        tree.z + 1.2 * sin(share * 3 + seed * 2) * share,
      ]),
    )
    trunks(
      limb(
        curve(line, by(1, 3, 6)),
        (share) => (tree.trunk * (1 - 0.72 * share) + tree.trunk * 0.9 * max(0, 1 - share * 22) ** 2) * MM,
        by(6, 10, 18),
      ),
      'wood',
      COLORS.bark,
      { tint: bark },
    )
    for (let k = 0; k < by(3, 5, 8); k++) {
      const from = mix(tree.low - 6, tree.tall - 40, k / 7)
      const turn = k * 2.4 + seed
      const long = tree.wide * 0.66
      trunks(
        limb(
          curve(
            [
              m([tree.x, from, tree.z]),
              m([tree.x + long * 0.5 * cos(turn), from + 10, tree.z + long * 0.5 * sin(turn)]),
              m([tree.x + long * cos(turn), from + 24, tree.z + long * sin(turn)]),
            ],
            by(1, 3, 5),
          ),
          (share) => tree.trunk * 0.34 * (1.1 - share) * MM,
          by(4, 6, 9),
        ),
        'wood',
        COLORS.bark,
        { tint: bark },
      )
    }
  }
  TREES.forEach((tree, i) => {
    // All of a tree stays behind the cut
    crownOf(tree, i + 1, (z, r) => min(z, -r - 0.6))
    trunkOf(tree, i + 1)
  })

  // The tree in the middle: its crown and its trunk are made of a half behind the cut and a half in front of it
  crownOf(OPEN, 8, (_, r) => -r - 1)
  crownOf(OPEN, 11, (_, r) => r + 1)
  const half = (geometry: BufferGeometry, keep: (z: number) => number) => {
    const places = geometry.attributes.position!
    for (let i = 0; i < places.count; i++) places.setZ(i, keep(places.getZ(i) / MM) * MM)
    geometry.computeVertexNormals()
    return geometry
  }
  const trunkTop = OPEN.tall - 22
  const openLine = [0, 0.03, 0.08, 0.35, 0.7, 1].map((share) =>
    m([OPEN.x, mix(groundAt(OPEN.x, 0) - 1.5, trunkTop, share), 0]),
  )
  const thick = (share: number) =>
    OPEN.trunk * (1 - 0.6 * share) + OPEN.trunk * 0.9 * max(0, 1 - share * 22) ** 2
  const whole = (part: number) =>
    limb(curve(openLine, by(2, 4, 8)), (share) => thick(share) * part * MM, by(8, 16, 28))
  for (const keep of [(z: number) => min(z, -0.05), (z: number) => max(z, 0.3)])
    trunks(
      half(whole(1), (z) => keep(z)),
      'wood',
      COLORS.bark,
      { tint: bark },
    )
  // The wood on the face of the cut: pale outside, where water rises, and dark in the middle
  const wood = body('wood', 'wood')
  wood(
    half(whole(0.86), (z) => min(max(z, -0.3), 0.15)),
    'wood',
    COLORS.sap,
  )
  wood(
    half(whole(0.42), (z) => min(max(z, -0.2), 0.32)),
    'wood',
    COLORS.heart,
  )
  // Its branches, just behind the cut
  for (let k = 0; k < by(4, 7, 10); k++) {
    const from = mix(OPEN.low - 4, OPEN.tall - 44, k / 9)
    const side = k % 2 ? 1 : -1
    const long = OPEN.wide * (0.62 + 0.2 * roll())
    trunks(
      limb(
        curve(
          [
            m([OPEN.x, from, -1.6]),
            m([OPEN.x + side * long * 0.45, from + 9, -2.4]),
            m([OPEN.x + side * long, from + 26, -3]),
          ],
          by(2, 3, 6),
        ),
        (share) => 1.5 * (1.1 - share) * MM,
        by(4, 7, 10),
      ),
      'wood',
      COLORS.bark,
      { tint: bark },
    )
  }

  // --- Young trees and ferns ---
  const young = body('understory', 'understory')
  for (const [x, z, tall] of YOUNG) {
    const y = groundAt(x, z)
    young(
      limb(
        curve([m([x, y - 1, z]), m([x + 1, y + tall * 0.5, z]), m([x, y + tall * 0.95, z])], by(1, 2, 4)),
        (share) => 0.9 * (1.15 - share) * MM,
        by(4, 6, 9),
      ),
      'wood',
      COLORS.bark,
    )
    const count = by(2, 4, 5)
    for (let k = 0; k < count; k++) {
      const up = k / (count - 1)
      const r = mix(8, 5, up)
      lump(
        young,
        [
          x + 3.5 * cos(k * 2.4),
          y + tall * mix(0.5, 0.95, up),
          (z < 0 ? -1 : 1) * max(abs(z + 3 * sin(k * 2.4)), r * 1.15 + 0.5),
        ],
        r,
        COLORS.young,
        0.35,
      )
    }
  }
  for (let i = 0; i < by(6, 16, 34); i++) {
    const [x, z] = [(roll() * 2 - 1) * (WIDE - 9), -9 - roll() * (THICK - 19)]
    for (let k = 0; k < by(4, 6, 9); k++) {
      const turn = (k / by(4, 6, 9)) * 2 * PI + i
      const to = (out: number, up: number) =>
        m([x + out * cos(turn), groundAt(x, z) + up, z + out * sin(turn)])
      young(
        limb(curve([to(0.2, -0.4), to(2.4, 4.6), to(6.6, 3.4)], by(1, 2, 4)), (s) => 0.85 * sin(PI * min(0.97, s + 0.12)) * MM, 3), // prettier-ignore
        'leaf',
        COLORS.fern,
      )
    }
  }

  // --- A dead tree on the ground ---
  const log = body('deadwood', 'deadwood')
  const lying = (x: number) => m([x, groundAt(x, -13) + 3.2, -13 + 0.03 * (x + 30)])
  log(
    limb(curve([-84, -60, -36, -12].map(lying), by(4, 12, 24)), (s) => (3.9 - 0.8 * s) * MM, by(7, 12, 20)),
    'wood',
    COLORS.log,
    {
      tint: (point, target) => {
        const mossy = point.y / MM > 4.6 && noise(point.x / MM / 6, point.z / MM / 2, 17) > 0.42
        if (mossy) target.setHex(COLORS.moss)
        return target.multiplyScalar(0.8 + 0.4 * noise(point.x / MM / 5, point.z / MM, 19))
      },
    },
  )
  for (const [x, long] of [
    [-52, 11],
    [-30, 8],
  ] as const)
    log(
      limb(
        [m([x, groundAt(x, -13) + 5, -13]), m([x + 2, groundAt(x, -13) + 5 + long, -16])],
        (s) => 1.1 * (1.2 - s) * MM,
        by(4, 6, 10),
      ),
      'wood',
      COLORS.log,
    )

  // --- Roots and the threads of fungi, on the face of the soil ---
  const roots = body('roots', 'roots')
  const spread = (x: number, r: number, wide: number, deep: number, count: number) => {
    for (let k = 0; k < count; k++) {
      const side = k % 2 ? 1 : -1
      const share = (floor(k / 2) + 0.5) / (count / 2)
      const [out, down] = [side * wide * (1 - 0.72 * share), deep * (0.3 + 0.7 * share)]
      const wave = roll() * 6
      const line = [0, 0.15, 0.4, 0.7, 1].map((s) =>
        m([
          x + side * r * 0.5 + out * s,
          groundAt(x, 0) - 1 - down * s ** (0.55 + 0.5 * share) + 0.9 * sin(s * 9 + wave) * s,
          0.7 + 0.5 * sin(s * 7 + wave) ** 2,
        ]),
      )
      roots(
        limb(curve(line, by(1, 3, 5)), (s) => r * 0.42 * (1.06 - s) ** 1.3 * MM, by(4, 6, 10)),
        'wood',
        COLORS.root,
      )
    }
  }
  spread(OPEN.x, OPEN.trunk, 66, 34, by(6, 10, 16))
  const edge = (x: number) => max(-WIDE + 3, min(WIDE - 3, x))
  // The trees behind the cut: single pieces of root that come out of the soil and go back into it
  for (const tree of TREES)
    for (let k = 0; k < by(2, 5, 8); k++) {
      const side = k % 2 ? 1 : -1
      const [x, y] = [tree.x + side * (4 + 8 * roll()), -5 - 3.2 * k - 2 * roll()]
      const [long, wave] = [9 + 8 * roll(), roll() * 6]
      const line = [0, 0.35, 0.7, 1].map((s) =>
        m([edge(x + side * long * s), y - long * 0.35 * s + 0.8 * sin(s * 7 + wave), 0.8]),
      )
      roots(
        limb(curve(line, by(1, 3, 5)), (s) => 0.8 * sin(PI * mix(0.06, 0.94, s)) * MM, by(4, 6, 10)),
        'wood',
        COLORS.root,
      )
    }
  const fungi = body('fungi', 'fungi', { unshaded: true })
  for (let i = 0; i < by(12, 34, 80); i++) {
    const x = (roll() * 2 - 1) * (WIDE - 8)
    const y = -2.2 - 7 * roll()
    const long = 5 + 7 * roll()
    const turn = (roll() - 0.5) * 1.4 + (i % 2 ? PI : 0)
    const line = [0, 0.33, 0.66, 1].map((s) =>
      m([x + long * s * cos(turn), y + long * s * sin(turn) * 0.55 + 0.9 * sin(s * 7 + i), 0.9]),
    )
    fungi(limb(curve(line, by(1, 3, 5)), by(0.3, 0.26, 0.22) * MM, by(3, 3, 5)), 'skin', COLORS.fungus)
  }

  // --- What moves ---
  const PARTS: Record<Flow, readonly [string, number, number]> = {
    in: ['carbon-in', COLORS.carbon, 3.6],
    breath: ['carbon-out', COLORS.carbon, 3.6],
    rot: ['carbon-out', COLORS.carbon, 3.2],
    water: ['water', COLORS.water, 1.7],
    nitrogen: ['nitrogen', COLORS.nitrogen, 1.7],
    fall: ['leaf-fall', COLORS.leaf, 0],
  }
  /** The balls or leaves of one group: x, y, and the size or the turn. */
  const GROUPS: Record<Flow, readonly (readonly [number, number, number])[]> = {
    in: [[0, 0, 1], [15, 9, 0.8], [-10, 12, 0.85], [6, -13, 0.75]], // prettier-ignore
    breath: [[0, 0, 1], [-11, 8, 0.8], [10, 11, 0.75], [-5, -12, 0.85]], // prettier-ignore
    rot: [[0, 0, 1], [-13, 4, 0.8], [12, 6, 0.75]], // prettier-ignore
    water: [[0, 0, 1], [0.3, 5.5, 0.8]], // prettier-ignore
    nitrogen: [[0, 0, 1], [0.3, -5, 0.8]], // prettier-ignore
    fall: [[0, 0, 0.3], [-16, 13, -0.5], [15, 20, 0.6], [6, -12, -0.2], [-9, 34, 0.5]], // prettier-ignore
  }
  const each = (tell: (flow: Flow, way: number, nth: number, name: string) => void) => {
    for (const flow of Object.keys(PARTS) as Flow[])
      WAYS[flow].forEach((_, way) => {
        for (let nth = 0; nth < EACH[flow]; nth++) tell(flow, way, nth, `${flow}-${way}-${nth}`)
      })
  }
  each((flow, way, _, name) => {
    const [part, color, r] = PARTS[flow]
    const put = body(part, name, { unshaded: true })
    // Several balls or leaves move together, so that the picture stays quick to draw
    if (r)
      for (const [x, y, size] of GROUPS[flow])
        put(
          new SphereGeometry(r * size * MM, by(6, 9, 16), by(4, 7, 11)).translate(...m([x, y, 0])),
          'ceramic',
          color,
          { smooth: true },
        )
    else
      GROUPS[flow].forEach(([x, y, turn], i) =>
        put(
          new OctahedronGeometry(1, by(0, 1, 1))
            .scale(4.6 * MM, 0.5 * MM, 2.9 * MM)
            .rotateZ(turn)
            .translate(...m([x, y, 0])),
          'leaf',
          (way + i) % 2 ? color : 0xd29a3a,
        ),
      )
  })
  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {}
    each((flow, way, nth, name) => {
      const { at, size } = flowAt(flow, way, nth, phase)
      const sway = flow === 'fall' ? swing(way, phase) : 0
      made[name] = {
        position: new Vector3(...m([at[0] + 1.6 * sway, at[1], at[2]])),
        scale: size > 0.001 ? new Vector3(size, size, size) : none,
        rotation:
          flow === 'fall' ? new Quaternion().setFromAxisAngle(new Vector3(0.3, 0.2, 0.9).normalize(), 0.7 * sway) : undefined, // prettier-ignore
      }
    })
    return made
  }
  return { bodies, pose, frames: 120 }
}
