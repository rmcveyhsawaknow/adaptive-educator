// A block of human skin with hair, many times larger than real. The cut takes away the front half of its layers, and
// what lies in them stays whole. How it lets heat out is in human-skin-motion.ts.
import {
  ConeGeometry,
  CylinderGeometry,
  Color,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  ARTERY,
  BUMP,
  GLAND,
  DUCT_START,
  HAIR,
  heatAt,
  HOLD,
  gripAt,
  leanAt,
  LOOPS,
  loopOf,
  MESSAGES,
  messageAt,
  muscleLong,
  NERVE,
  poolAt,
  PORE,
  PUFFS,
  puffAt,
  pullAt,
  RISING,
  risingAt,
  VEIN,
  wideAt,
} from './human-skin-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { ballAt, dice, insideOut, limb, sheet, smooth, thin, type Place } from './shapes.ts'

const { PI, cos, exp, sin, sqrt } = Math

const COLORS = {
  dead: 0xe6bd9c,
  epidermis: 0xd79a7c,
  dermis: 0xe8b9a6,
  fat: 0xe9c569,
  lobe: 0xf0d384,
  artery: 0xc02a22,
  vein: 0x3d5aa8,
  gland: 0x7fb3b8,
  hair: 0x4a2f20,
  sheath: 0xb98468,
  oil: 0xe8d9a0,
  muscle: 0xc9796a,
  nerve: 0xf2d23a,
  water: 0x2f86d6,
  vapor: 0x9fd2ee,
  warm: 0xff7a1a,
  cold: 0x35b6ff,
  heat: 0xf0641e,
}
const [X, Z] = [0.086, 0.04]
const GAP = 0.0003
const SKIN = { dead: -0.0045, dermis: -0.0765, fat: -0.112 }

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

  // --- Layers. The skin rises around the hair when it stands up ---
  const rise = (p: Vector3) => {
    const near = exp(-((p.x - HAIR.x) ** 2 + p.z ** 2) / 0.0125 ** 2)
    p.y += 0.0062 * near * Math.max(0, 1 + p.y / 0.03)
    return p
  }
  const wave = (x: number, z: number) => 0.0007 * sin(x * 260 + 1.3 * sin(z * 90)) * cos(z * 130)
  const under = (x: number) => -0.0135 + 0.0035 * cos((x / BUMP) * 2 * PI)
  const base = (x: number, z: number) => SKIN.dermis + 0.0026 * sin(x * 95 + 0.6) * cos(z * 60)
  const across = [-X, X, by(34, 84, 168)] as const
  const deep = [-Z, Z, by(4, 14, 32)] as const
  /** A hollow layer: its cut shows a thin edge, and the wall behind it in its own color. */
  type Height = (x: number, z: number) => number
  const layer = (
    put: ReturnType<typeof body>,
    [top, bottom]: readonly [Height, Height],
    wall: number,
    surface: Surface,
    color: number,
    count = across[2],
  ) => {
    put(sheet([-X, X, count], deep, top, bottom), surface, color)
    put(
      insideOut(
        sheet(
          [-X + wall, X - wall, count],
          [-Z + wall, Z - wall, deep[2]],
          (x, z) => top(x, z) - wall,
          (x, z) => bottom(x, z) + wall,
        ),
      ),
      surface,
      color,
    )
  }
  const skin = body('epidermis', 'epidermis', { morphs: [rise] })
  skin(
    sheet(across, deep, wave, (x, z) => SKIN.dead + 0.5 * wave(x, z)),
    'skin',
    COLORS.dead,
  )
  layer(skin, [(x, z) => SKIN.dead - GAP + 0.5 * wave(x, z), under], 0.0007, 'skin', COLORS.epidermis)
  layer(
    body('dermis', 'dermis', { morphs: [rise] }),
    [(x) => under(x) - GAP, base],
    0.0016,
    'skin',
    COLORS.dermis,
  )
  const fat = body('fat', 'fat')
  layer(fat, [(x, z) => base(x, z) - GAP, () => SKIN.fat], 0.0016, 'fat', COLORS.fat, by(12, 40, 80))
  // Lumps of fat on the wall behind the cut
  const roll = dice(23)
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 13; i++) {
      const r = 0.0056 + 0.0012 * roll()
      const x = -X + 0.0075 + (i + (row % 2) * 0.5) * 0.01255
      if (x > X - 0.006) continue
      fat(
        new SphereGeometry(r, by(5, 14, 24), by(3, 9, 16))
          .scale(1, 0.85, 0.5)
          .translate(x, -0.0875 - row * 0.0095, -Z + 0.003),
        'fat',
        COLORS.lobe,
      )
    }

  // --- Vessels. They are built wide, and the shape at weight 1 is narrow ---
  /** Draws each point toward the middle line of its vessel. */
  const narrowed = (lines: readonly { line: readonly Place[]; share: number }[]) => (p: Vector3) => {
    let near = Infinity
    let share = 1
    const spot = new Vector3()
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
    for (const { line, share: to } of lines)
      for (let i = 0; i < line.length - 1; i++) {
        a.set(...line[i]!)
        b.set(...line[i + 1]!).sub(a)
        const t = Math.max(0, Math.min(1, c.copy(p).sub(a).dot(b) / b.lengthSq()))
        const d = c.copy(a).addScaledVector(b, t).distanceTo(p)
        if (d < near) {
          near = d
          share = to
          spot.copy(c)
        }
      }
    return p.sub(spot).multiplyScalar(share).add(spot)
  }
  const round = by(6, 14, 22)
  const trunk = (
    part: string,
    { x, y, z, deep: low }: typeof ARTERY,
    color: number,
    wide: number,
    surface: Surface,
  ) => {
    const lines: { line: Place[]; r: number; share: number }[] = [
      // The large vessel below keeps its width
      {
        line: [
          [-X - 0.002, low, z],
          [X + 0.002, low, z],
        ],
        r: wide * 1.15,
        share: 1,
      },
      {
        line: smooth(
          [
            [x, low, z],
            [x, (low + y) / 2, z],
            [x, y, z],
          ],
          4,
        ),
        r: wide,
        share: 0.42,
      },
      {
        line: [
          [-X - 0.002, y, z],
          [X + 0.002, y, z],
        ],
        r: wide * 0.86,
        share: 0.4,
      },
    ]
    const put = body(part, part, { morphs: [narrowed(lines)] })
    for (const { line, r } of lines) put(limb(line, r, round), surface, color)
  }
  trunk('small-arteries', ARTERY, COLORS.artery, 0.0036, 'vessel')
  trunk('small-veins', VEIN, COLORS.vein, 0.0038, 'vessel')
  const lines = LOOPS.map((x) => ({ line: thin(loopOf(x), by(9, 20, 31)), share: 0.4, x }))
  const loops = body('fine-vessels', 'fine-vessels', { morphs: [narrowed(lines)] })
  const [red, blue] = [new Color(COLORS.artery), new Color(COLORS.vein)]
  for (const { line, x } of lines)
    loops(limb(line, 0.0017, by(5, 10, 16)), 'vessel', COLORS.artery, {
      // Red where the blood comes, and blue where it goes
      tint: (p, color) => color.copy(red).lerp(blue, Math.max(0, Math.min(1, 0.5 + (p.x - x) / 0.0056))),
    })

  // --- Sweat gland, with the sweat ---
  const gland = body('sweat-gland', 'sweat-gland')
  const coil = GLAND.slice(0, DUCT_START + 1)
  gland(limb(thin(coil, by(44, 90, 91)), 0.0025, by(5, 12, 18)), 'vessel', COLORS.gland)
  gland(limb(thin(GLAND.slice(DUCT_START), by(14, 41, 41)), 0.0018, by(6, 12, 18)), 'vessel', COLORS.gland)
  gland(
    new TorusGeometry(0.0024, 0.0008, by(4, 8, 12), by(10, 24, 36)).rotateX(PI / 2).translate(...PORE),
    'vessel',
    COLORS.gland,
  )
  for (let i = 0; i < RISING; i++)
    body('sweat', `rising-${i}`, { unshaded: true })(
      new SphereGeometry(0.0027, by(8, 14, 22), by(5, 10, 16)),
      'blood',
      COLORS.water,
    )
  body('sweat', 'pool', { unshaded: true })(
    new SphereGeometry(1, by(12, 28, 44), by(5, 12, 20), 0, 2 * PI, 0, PI / 2).scale(
      0.0115,
      0.0062,
      0.0105,
    ),
    'blood',
    COLORS.water,
  )
  for (let i = 0; i < PUFFS; i++) {
    const puff = body('vapor', `puff-${i}`, { unshaded: true })
    for (const [x, y, r] of [
      [0, 0, 0.0055],
      [0.0055, 0.003, 0.0041],
      [-0.005, 0.0035, 0.0039],
    ] as const)
      puff(new SphereGeometry(r, by(6, 12, 20), by(4, 8, 14)).translate(x, y, 0), 'gas', COLORS.vapor)
  }

  // --- Hair, drawn upright around the place where it leaves the skin ---
  const hair = body('hair', 'hair')
  const [low, high] = [-HAIR.deep, HAIR.high]
  const joints = by(5, 12, 20)
  hair(
    limb(
      Array.from({ length: joints }, (_, i): Place => {
        const t = i / (joints - 1)
        return [0.004 * Math.max(0, t * 2 - 1) ** 2, low + (high - low) * t, 0]
      }),
      (t) => (t < 0.55 ? 0.0021 : 0.0021 * (1.05 - ((t - 0.55) / 0.45) ** 2 * 0.85)),
      by(7, 14, 22),
    ),
    'plastic',
    COLORS.hair,
  )
  // The sleeve that the hair grows in, and the thick end at its root
  hair(
    limb(
      [
        [0, low + 0.006, 0],
        [0, -0.012, 0],
      ],
      0.0043,
      by(8, 18, 28),
    ),
    'membrane',
    COLORS.sheath,
  )
  hair(
    new SphereGeometry(0.0075, by(8, 20, 32), by(6, 14, 24)).scale(1, 1.15, 1).translate(0, low + 0.004, 0),
    'membrane',
    COLORS.sheath,
  )
  const oil = body('oil-gland', 'oil-gland')
  for (const [x, y, r] of [
    [0.0072, -0.0245, 0.0045],
    [0.0098, -0.0205, 0.0036],
    [0.0065, -0.0185, 0.0036],
  ] as const)
    oil(ballAt([x, y, 0.001], r, by(7, 16, 26), by(5, 12, 18)), 'fat', COLORS.oil)

  // One meter long along y. The pose gives it its length
  body('hair-muscle', 'hair-muscle')(
    new CylinderGeometry(0.0024, 0.0024, 1, by(8, 18, 28), 1).translate(0, 0.5, 0),
    'muscle',
    COLORS.muscle,
  )

  // --- Nerve ---
  const nerve = body('nerve', 'nerve')
  nerve(limb(thin(NERVE, by(9, 25, 33)), 0.0013, by(5, 12, 18)), 'plastic', COLORS.nerve)
  for (const [x, z] of [
    [-0.0775, -0.006],
    [-0.0695, 0.002],
    [-0.056, 0.003],
    [-0.0485, -0.004],
  ] as const) {
    const branch = smooth(
      [
        [-0.0633, -0.0285, -0.003],
        [(x - 0.0633) / 2, -0.023, (z - 0.003) / 2],
        [x, -0.0185, z],
      ],
      6,
    )
    nerve(
      limb(thin(branch, by(4, 9, 13)), (t) => 0.0009 * (1 - 0.35 * t), by(4, 10, 14)),
      'plastic',
      COLORS.nerve,
    )
    nerve(ballAt([x, -0.0185, z], 0.0013, by(6, 12, 18), by(4, 8, 12)), 'plastic', COLORS.nerve)
  }
  nerve(ballAt(NERVE[0]!, 0.0016, by(6, 12, 18), by(4, 8, 12)), 'plastic', COLORS.nerve)
  MESSAGES.forEach(({ color }, i) =>
    body('message', `message-${i}`, { unshaded: true })(
      new SphereGeometry(0.0033, by(8, 16, 26), by(6, 12, 18)),
      'spark',
      COLORS[color],
    ),
  )

  // --- Heat that leaves ---
  const arrows = [-0.066, -0.004, 0.02]
  arrows.forEach((_, i) => {
    const arrow = body('heat', `heat-${i}`, { unshaded: true })
    arrow(
      new CylinderGeometry(0.0024, 0.0024, 0.026, by(8, 18, 28)).translate(0, 0.013, 0),
      'paint',
      COLORS.heat,
    )
    arrow(new ConeGeometry(0.0062, 0.013, by(10, 22, 36)).translate(0, 0.0325, 0), 'paint', COLORS.heat)
  })

  const [Y, Zax] = [new Vector3(0, 1, 0), new Vector3(0, 0, 1)]
  const sized = (at: Place, size: number): Pose => ({
    position: new Vector3(...at),
    scale: new Vector3(1, 1, 1).multiplyScalar(Math.max(size, 1e-3)),
  })
  const pose = (phase: number): Record<string, Pose> => {
    const narrow = [1 - wideAt(phase)]
    const pull = pullAt(phase)
    const lift = 0.0062 * pull
    const tilt: Pose = {
      position: new Vector3(HAIR.x, lift, 0),
      rotation: new Quaternion().setFromAxisAngle(Zax, -leanAt(phase)),
    }
    const [gx, gy, gz] = gripAt(phase)
    const long = muscleLong(phase)
    const thick = sqrt(muscleLong(0) / long)
    const made: Record<string, Pose> = {
      epidermis: { morphs: [pull] },
      dermis: { morphs: [pull] },
      'small-arteries': { morphs: narrow },
      'small-veins': { morphs: narrow },
      'fine-vessels': { morphs: narrow },
      hair: tilt,
      'oil-gland': tilt,
      'hair-muscle': {
        position: new Vector3(gx, gy, gz),
        rotation: new Quaternion().setFromUnitVectors(
          Y,
          new Vector3(HOLD[0] - gx, HOLD[1] - gy, 0).divideScalar(long),
        ),
        scale: new Vector3(thick, long, thick),
      },
      pool: sized([PORE[0], 0.0006, 0], poolAt(phase)),
    }
    for (let i = 0; i < RISING; i++) {
      const { at, size } = risingAt(i, phase)
      made[`rising-${i}`] = sized(at, size)
    }
    for (let i = 0; i < PUFFS; i++) {
      const { at, size } = puffAt(i, phase)
      made[`puff-${i}`] = sized(at, size)
    }
    MESSAGES.forEach((_, i) => {
      const { at, size } = messageAt(i, phase)
      made[`message-${i}`] = sized(at, size)
    })
    const heat = heatAt(phase)
    arrows.forEach((x, i) => {
      made[`heat-${i}`] = {
        position: new Vector3(x, 0.004, 0),
        scale: new Vector3(0.45 + 0.55 * heat, heat, 0.45 + 0.55 * heat),
      }
    })
    return made
  }
  return { bodies, pose, frames: by(50, 100, 100) }
}
