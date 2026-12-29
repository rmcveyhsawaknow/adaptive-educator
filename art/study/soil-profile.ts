// A block of soil under grass, down to the rock. Each layer is made of a back half and a front half. The cut takes the
// front half away, so that the rough face of the back half shows, as in a pit that somebody has dug. Roots, stones and
// drops stand out from that face. Where the water is, and when, is in soil-profile-motion.ts.
import {
  BoxGeometry,
  type BufferGeometry,
  type Color,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  Vector3,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { dice, limb, type Place, smooth as curve } from './shapes.ts'
import {
  along,
  BURROW,
  DEEP,
  ENDS,
  endOf,
  FALL,
  fallAt,
  FAST,
  fastAt,
  FILMS,
  groundAt,
  isRaining,
  LAP,
  LAPS,
  mix,
  MOIST,
  moistAt,
  runAt,
  runs,
  SKY,
  SLOW,
  slowAt,
  startAt,
  stopAt,
  THICK,
  TUFTS,
  WIDE,
} from './soil-profile-motion.ts'

const { PI, abs, cos, floor, max, min, sin } = Math
const MM = 0.001
const COLORS = {
  litter: 0x33241a,
  leaf: 0x7a5630,
  topsoil: 0x6b4b33,
  subsoil: 0x8f5c38,
  parent: 0xb9a076,
  wet: 0x5f7c8c,
  rock: 0x888c90,
  crack: 0x3b3f44,
  stone: 0xa39d90,
  moist: 0x2f1f15,
  blade: 0x5f9440,
  pale: 0x86b352,
  root: 0xe9dbbd,
  burrow: 0x1d130d,
  worm: 0xd98a80,
  rod: 0xf0d24a,
  mark: 0x22262b,
  rain: 0x2f86d6,
  drop: 0x1f6fe0,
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
  const roll = dice(29)
  const m = ([x, y, z]: readonly number[]): Place => [x! * MM, y! * MM, z! * MM]

  // --- Soft noise, for the colors and the rough face of the soil ---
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

  // --- The layers ---
  /** A block between two borders. Its side at the cut is rough. */
  const block = (z0: number, z1: number, top: Heights, low: Heights, rows: number, rough: number) => {
    const [nx, nz] = [z0 < 0 ? by(14, 52, 106) : by(8, 26, 54), by(1, 3, 5)]
    const made = new BoxGeometry(2 * WIDE, 1, z1 - z0, nx, rows, nz)
    const places = made.attributes.position!
    for (let i = 0; i < places.count; i++) {
      const [x, up, z] = [places.getX(i), places.getY(i) + 0.5, places.getZ(i) + (z0 + z1) / 2]
      const y = mix(low(x, z), top(x, z), up)
      const atCut = abs(z - (z0 < 0 ? z1 : z0)) < 1e-6 && z0 < 0
      const dent = atCut
        ? rough * (0.65 * noise(x / 4.2, y / 4.2, 3) + 0.35 * noise(x / 1.7, y / 1.7, 5))
        : 0
      places.setXYZ(i, x * MM, y * MM, (z - dent) * MM)
    }
    return made
  }
  /** Lighter and darker patches, and specks of a second color. */
  const patchy =
    (
      size: number,
      depth: number,
      seed: number,
      more?: (x: number, y: number, target: Color) => void,
    ): Tint =>
    (point, target) => {
      const [x, y] = [(point.x + point.z * 0.7) / MM, (point.y + point.z * 0.4) / MM]
      const wave =
        noise(x / size, y / size, seed) + 0.5 * noise((x / size) * 2.7, (y / size) * 2.7, seed + 1)
      target.multiplyScalar(1 + depth * (wave / 0.75 - 1))
      more?.(x, y, target)
      return target
    }
  const layer = (
    part: string,
    top: Heights,
    low: Heights,
    color: number,
    { rows, rough, tint }: { rows: number; rough: number; tint: Tint },
  ) => {
    const put = body(part, part, { unshaded: true })
    const under: Heights = (x, z) => top(x, z) - 0.08
    const surface: Surface = part === 'rock' ? 'cast' : 'bone'
    put(block(-THICK, -0.05, under, low, rows, rough), surface === 'cast' ? 'bone' : surface, color, {
      tint,
    })
    // The front half has fewer points, too few for thin lines. Its borders to the next layers are left out: nobody sees
    // them, and they would throw shadows on the cut that look like one more layer
    const front = block(0.3, THICK, under, low, max(1, floor(rows / 2)), 0)
    const [, , above, below] = front.groups
    const skipped = [part === 'litter' ? undefined : above, part === 'rock' ? undefined : below]
    const isKept = (i: number) =>
      !skipped.some((group) => group && i >= group.start && i < group.start + group.count)
    front.setIndex([...front.index!.array].filter((_, i) => isKept(i))).clearGroups()
    put(front, 'bone', color, {
      tint: patchy(16, 0.12, rows),
    })
    return put
  }
  const rowsFor = (from: number, to: number) => max(1, Math.round(((to - from) * DEEP) / by(12, 3, 1.5)))
  const litter = layer(
    'litter',
    (x, z) => groundAt(x, z) + 0.3,
    (x, z) => endOf('litter', x, z),
    COLORS.litter,
    {
      rows: rowsFor(0, ENDS.litter),
      rough: 1,
      tint: patchy(3, 0.35, 11),
    },
  )
  layer(
    'topsoil',
    (x, z) => endOf('litter', x, z),
    (x, z) => endOf('topsoil', x, z),
    COLORS.topsoil,
    {
      rows: rowsFor(ENDS.litter, ENDS.topsoil),
      rough: 1.5,
      tint: patchy(5, 0.22, 21),
    },
  )
  layer(
    'subsoil',
    (x, z) => endOf('topsoil', x, z),
    (x, z) => endOf('subsoil', x, z),
    COLORS.subsoil,
    {
      rows: rowsFor(ENDS.topsoil, ENDS.subsoil),
      rough: 1.1,
      // Thin, darker coats of clay between the blocks
      tint: patchy(9, 0.14, 31, (x, y, target) => {
        const line = min(
          abs(sin(x * 0.21 + 1.4 * noise(x / 15, y / 15, 33))),
          abs(sin(y * 0.25 + noise(x / 12, y / 12, 35) * 2)),
        )
        if (line < 0.09) target.multiplyScalar(0.72)
      }),
    },
  )
  layer(
    'parent',
    (x, z) => endOf('subsoil', x, z),
    (x, z) => endOf('wet', x, z),
    COLORS.parent,
    {
      rows: rowsFor(ENDS.subsoil, ENDS.wet),
      rough: 1.5,
      tint: patchy(8, 0.16, 41),
    },
  )
  layer(
    'groundwater',
    (x, z) => endOf('wet', x, z),
    (x, z) => endOf('parent', x, z),
    COLORS.wet,
    {
      rows: rowsFor(ENDS.wet, ENDS.parent),
      rough: 1.5,
      tint: patchy(8, 0.16, 41),
    },
  )
  const rock = layer(
    'rock',
    (x, z) => endOf('parent', x, z),
    (x, z) => endOf('rock', x, z),
    COLORS.rock,
    { rows: rowsFor(ENDS.parent, ENDS.rock), rough: 0.5, tint: patchy(20, 0.08, 51) },
  )
  // Cracks in the rock, from the loose stuff down
  for (const x of [-52, -14, 19, 55]) {
    const line = [0, 0.3, 0.6, 1].map((share, i) =>
      m([x + [0, 3, 1.5, 6][i]!, mix(endOf('parent', x, 0) - 0.4, endOf('rock', x, 0) + 1.5, share), -0.3]),
    )
    rock(
      limb(line, (share) => 0.75 * MM * (1.15 - share), by(4, 6, 10)),
      'bone',
      COLORS.crack,
    )
  }
  // Dead leaves and stems on the ground
  for (let i = 0; i < by(10, 60, 200); i++) {
    const [x, z] = [(roll() * 2 - 1) * (WIDE - 4), (roll() * 2 - 1) * (THICK - 3)]
    if (abs(z) < 2.4) continue
    litter(
      new BoxGeometry((3 + 4 * roll()) * MM, 0.35 * MM, (1 + 1.4 * roll()) * MM)
        .rotateZ((roll() - 0.5) * 0.35)
        .rotateY(roll() * PI)
        .translate(...m([x, groundAt(x, z) + 0.35, z])),
      'wood',
      i % 3 ? COLORS.leaf : 0x9a7440,
    )
  }

  // --- Stones: small and few above, large and many near the rock ---
  const stones = body('stones', 'stones')
  for (let i = 0; i < by(10, 26, 60); i++) {
    const share = roll()
    const deep = mix(ENDS.subsoil + 6, ENDS.parent - 5, share)
    const r = (1.3 + 3.2 * share) * (0.6 + 0.7 * roll())
    const x = (roll() * 2 - 1) * (WIDE - 6)
    stones(
      new IcosahedronGeometry(r * MM, by(0, 1, 2))
        .scale(1.25, 0.8, 0.5)
        .rotateZ((roll() - 0.5) * 0.9)
        .translate(...m([x, -deep * DEEP, 0])),
      'bone',
      COLORS.stone,
      {
        tint: (point, target) => target.multiplyScalar(0.86 + 0.24 * chance(floor(point.x / MM / 3), i, 7)),
      },
    )
  }

  // --- Grass and its roots ---
  const grass = body('grass', 'grass')
  const roots = body('roots', 'roots')
  for (const tuft of TUFTS) {
    const y = groundAt(tuft.x, tuft.z)
    for (let k = 0; k < by(4, 9, 18); k++) {
      const [turn, tall, out] = [k * 2.4 + tuft.x, tuft.tall * (0.55 + 0.45 * roll()), 3 + 8 * roll()]
      const to = (share: number, bend: number): Place =>
        m([
          tuft.x + (1.2 + out * bend) * cos(turn),
          y + tall * share - 0.6,
          tuft.z + (1.2 + out * bend * 0.6) * sin(turn),
        ])
      grass(
        limb(
          curve([to(0, 0), to(0.5, 0.2), to(0.86, 0.62), to(0.94, 1)], by(2, 4, 7)),
          (share) => 0.55 * MM * (1.08 - share),
          by(3, 4, 6),
        ),
        'leaf',
        k % 3 ? COLORS.blade : COLORS.pale,
      )
    }
    // Only the roots at the cut are drawn. They lie on the rough face, in front of it
    if (tuft.z > 0) continue
    for (let k = 0; k < by(4, 7, 10); k++) {
      const deep = tuft.deep * (k < 2 ? 1 : 0.3 + 0.55 * roll())
      const out = (k % 2 ? 1 : -1) * (2 + 11 * roll()) * (deep / tuft.deep)
      const wave = roll() * 6
      const line = [0, 0.25, 0.5, 0.75, 1].map((share) =>
        m([
          tuft.x + out * Math.sqrt(share) + 1.3 * sin(share * 9 + wave) * share,
          groundAt(tuft.x, 0) - 0.8 - deep * share,
          0.5 + 0.7 * sin(share * 5 + wave) ** 2,
        ]),
      )
      roots(limb(curve(line, by(4, 9, 16)), (share) => 0.55 * MM * (1.12 - share), by(3, 4, 6)), 'skin', COLORS.root) // prettier-ignore
    }
  }

  // --- The burrow of an earthworm, with the worm at its lower end ---
  const burrow = body('burrow', 'burrow')
  burrow(
    limb(curve(BURROW.map(m), by(10, 24, 48)), 2.1 * MM, by(6, 12, 20)).scale(1, 1, 0.45),
    'rubber',
    COLORS.burrow,
  )
  const lying = [0.86, 0.9, 0.94, 0.98].map((share, i) => {
    const [x, y] = along(BURROW, share)
    return m([x + (i % 2 ? 0.6 : -0.6), y, 1.5])
  })
  burrow(
    limb(
      curve(lying, by(6, 14, 28)),
      (share) => (0.95 - 0.35 * abs(share * 2 - 1) ** 3) * MM,
      by(6, 10, 18),
    ),
    'skin',
    COLORS.worm,
    { smooth: true },
  )

  // --- A rod with a mark every 10 centimeters ---
  const rod = body('rod', 'rod')
  const RODX = -WIDE - 4
  rod(
    new BoxGeometry(5 * MM, (ENDS.rock * DEEP + 4) * MM, 2.4 * MM).translate(
      ...m([RODX, (4 - ENDS.rock * DEEP) / 2, -2.4]),
    ),
    'paint',
    COLORS.rod,
  )
  for (let deep = 0; deep <= ENDS.rock; deep += 10) {
    const long = deep % 50 ? 2.6 : 5
    rod(
      new BoxGeometry(long * MM, (deep % 50 ? 0.7 : 1.5) * MM, 0.4 * MM).translate(
        ...m([RODX + (5 - long) / 2, -deep * DEEP + (deep === ENDS.rock ? 0.8 : 0), -1.1]),
      ),
      'paint',
      COLORS.mark,
    )
  }

  // --- Water ---
  const land = (p: Vector3) => groundAt(p.x / MM, p.z / MM) * MM + 3 * MM
  const rain = body('rain', 'rain', {
    unshaded: true,
    morphs: [(p) => p.setY(max(p.y - FALL * MM, land(p))), (p) => p.setY(SKY * MM), (p) => p.setY(land(p))],
  })
  for (let i = 0; i < by(20, 46, 90); i++) {
    const side = i % 3 ? -1 : 1
    const [x, z] = [(roll() * 2 - 1) * (WIDE - 3), side * (2 + roll() * (THICK - 5))]
    for (let y = groundAt(x, z) + 6 + roll() * (FALL - 6); y < SKY - 3; y += FALL)
      rain(
        new CylinderGeometry(0.26 * MM, 0.4 * MM, 5 * MM, by(3, 4, 6), 1).translate(...m([x, y, z])),
        'ceramic',
        COLORS.rain,
      )
  }
  const ball = (r: number) => new SphereGeometry(r * MM, by(5, 8, 14), by(3, 6, 9))
  for (let i = 0; i < FILMS; i++) {
    const put = body('runoff', `film-${i}`, { unshaded: true })
    // Only behind the cut: a film in front of it would throw a shadow on the cut
    for (const z of [-36, -26, -15, -5])
      put(
        ball(1)
          .scale(9, 0.9, 3.2)
          .translate(...m([3 * sin(z), 0, z])),
        'ceramic',
        COLORS.rain,
        { smooth: true },
      )
  }
  for (let i = 0; i < FAST; i++)
    body('seep', `fast-${i}`, { unshaded: true })(ball(1).scale(1.25, 2.2, 1), 'ceramic', COLORS.drop, { smooth: true }) // prettier-ignore
  SLOW.forEach((_, i) => {
    const put = body('seep', `slow-${i}`, { unshaded: true })
    for (const [x, y, size] of [
      [0, 0, 1],
      [-4.2, 4.5, 0.75],
      [3.4, -4.8, 0.7],
    ] as const)
      put(
        ball(size)
          .scale(1.3, 1.7, 1)
          .translate(...m([x, y, 0])),
        'ceramic',
        COLORS.drop,
        { smooth: true },
      )
  })
  // The moist soil is a thin, dark coat on the face. It grows down from the ground
  const moistLow = (x: number) => groundAt(x, 0) - MOIST * DEEP - 0.9 * sin(x * 0.23) - 0.6 * sin(x * 0.61)
  body('moist', 'moist', {
    unshaded: true,
    morphs: [(p) => p.setY(groundAt(p.x / MM, 0) * MM - 0.7 * MM)],
  })(
    (() => {
      const made = new BoxGeometry(2 * WIDE - 0.6, 1, 0.25, by(16, 50, 100), by(2, 7, 14), 1)
      const places = made.attributes.position!
      for (let i = 0; i < places.count; i++) {
        const [x, up, z] = [places.getX(i), places.getY(i) + 0.5, places.getZ(i) + 0.16]
        places.setXYZ(i, x * MM, mix(moistLow(x), groundAt(x, 0) - 0.7, up) * MM, z * MM)
      }
      return made
    })(),
    'bone',
    COLORS.moist,
    { tint: patchy(5, 0.3, 21) },
  )

  const none = new Vector3(1e-5, 1e-5, 1e-5)
  const all = (share: number) => (share > 0.001 ? new Vector3(share, share, share) : none)
  const at = (place: readonly number[]) => new Vector3(...m(place))
  const pose = (phase: number): Record<string, Pose> => {
    const made: Record<string, Pose> = {
      rain: {
        morphs: [fallAt(phase), startAt(phase), stopAt(phase)],
        scale: isRaining(phase) ? undefined : none,
      },
      moist: { morphs: [1 - moistAt(phase)], scale: moistAt(phase) > 0.001 ? undefined : none },
    }
    for (let i = 0; i < FILMS; i++) {
      const way = runAt(i, phase)
      const x = mix(-WIDE + 13, WIDE - 13, way)
      const size = runs(phase) * min(1, way * 7, (1 - way) * 7)
      made[`film-${i}`] = { position: at([x, groundAt(x, 0) + 0.4, 0]), scale: all(size) }
    }
    for (let i = 0; i < FAST; i++) {
      const way = fastAt(i, phase)
      const [x, y] = along(BURROW, way * 0.84)
      made[`fast-${i}`] = { position: at([x, y, 2.3]), scale: all(min(1, way * 9, (1 - way) * 9)) }
    }
    SLOW.forEach((_, i) => {
      const { at: spot, size } = slowAt(i, phase)
      made[`slow-${i}`] = { position: at(spot), scale: all(size) }
    })
    return made
  }
  return { bodies, pose, frames: 120, jumps: Array.from({ length: LAPS }, (_, i) => (i + 1) * LAP) }
}
