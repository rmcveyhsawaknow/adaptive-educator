// A block of dry grassland and a one-way disk plow, as a small display model. The plow goes over a strip behind the
// cut. The cut takes away the grass in front, so that roots, sod and loose soil show. What happens when is in
// disk-plow-motion.ts.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Quaternion,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Pose, StudySource, Tier } from './kit.ts'
import {
  AXLE,
  columnAt,
  coverAt,
  DISK,
  GROUND,
  isPlowed,
  lostAt,
  plowAt,
  plowSize,
  puffAt,
  PUFFS,
  rolledAt,
  STRIP,
  stripEnd,
} from './disk-plow-motion.ts'
import { HIDDEN, workshop, type Point } from './parts.ts'
import { dice } from './shapes.ts'

const { cos, sin, PI } = Math
const COLORS = {
  deep: 0x8f673f,
  sod: 0x5d4128,
  loose: 0x6b4a2d,
  root: 0xe6d3a6,
  dead: 0xb79b6d,
  grass: 0x7f9a4a,
  turf: 0x74893f,
  dry: 0xa9a85c,
  frame: 0xb23a26,
  steel: 0x9aa3ab,
  tire: 0x2b2d30,
  dust: 0xcfa878,
  stalk: 0xd9b55a,
  shoot: 0x5f9a3c,
}
const FACE = 0.0005

export function build(tier: Tier): StudySource {
  const { by, bodies, body, bar, lathe } = workshop(tier)
  const chance = dice(5)
  const { left, right, back, front, bottom, deep } = GROUND
  type Add = ReturnType<typeof body>
  const slab = (add: Add, x: [number, number], y: [number, number], z: [number, number], color: number) =>
    add(
      new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0], by(2, 6, 10), 1, by(1, 3, 5)).translate(
        (x[0] + x[1]) / 2,
        (y[0] + y[1]) / 2,
        (z[0] + z[1]) / 2,
      ),
      'bone',
      color,
    )

  // --- Ground below the sod. It never moves ---
  slab(body('ground', 'ground-back'), [left, right], [bottom, -deep], [back, -FACE], COLORS.deep)
  slab(body('ground', 'ground-front'), [left, right], [bottom, -deep], [FACE, front], COLORS.deep)

  // --- Sod that stays ---
  const stays = body('sod', 'sod-back')
  slab(stays, [left, STRIP.from], [-deep, 0], [back, -FACE], COLORS.sod)
  slab(stays, [stripEnd, right], [-deep, 0], [back, -FACE], COLORS.sod)
  slab(stays, [STRIP.from, stripEnd], [-deep, 0], [back, STRIP.back], COLORS.sod)
  slab(body('sod', 'sod-front'), [left, right], [-deep, 0], [FACE, front], COLORS.sod)

  /** A tuft of short, thin leaves. */
  const tuft = (add: Add, x: number, z: number) => {
    for (let i = 0; i < by(2, 5, 7); i++) {
      const [turn, high] = [chance() * 2 * PI, 0.007 + 0.006 * chance()]
      const blade: BufferGeometry = new ConeGeometry(0.0009, high, 3, 1, true)
        .translate(0, high / 2, 0)
        .rotateX(0.5 * chance())
        .rotateY(turn)
        .translate(x + 0.0016 * cos(turn), -0.0004, z + 0.0016 * sin(turn))
      add(blade, 'leaf', chance() < 0.3 ? COLORS.dry : COLORS.grass)
    }
  }
  const tufts = (add: Add, x: [number, number], z: [number, number]) => {
    // The low tier has few blades, so a green top closes the ground between them
    if (tier === 'low')
      add(
        new BoxGeometry(x[1] - x[0], 0.0012, z[1] - z[0]).translate(
          (x[0] + x[1]) / 2,
          0.0006,
          (z[0] + z[1]) / 2,
        ),
        'leaf',
        COLORS.turf,
      )
    const gap = by(0.0145, 0.009, 0.0078)
    const [nx, nz] = [
      Math.max(1, Math.round((x[1] - x[0]) / gap)),
      Math.max(1, Math.round((z[1] - z[0]) / gap)),
    ]
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++)
        tuft(
          add,
          x[0] + ((i + 0.25 + 0.5 * chance()) / nx) * (x[1] - x[0]),
          z[0] + ((k + 0.25 + 0.5 * chance()) / nz) * (z[1] - z[0]),
        )
  }
  const grass = body('grass', 'grass-back')
  tufts(grass, [left + 0.003, STRIP.from], [back + 0.003, -0.003])
  tufts(grass, [stripEnd, right - 0.003], [back + 0.003, -0.003])
  tufts(grass, [STRIP.from, stripEnd], [back + 0.002, STRIP.back - 0.001])
  tufts(body('grass', 'grass-front'), [left + 0.003, right - 0.003], [0.004, front - 0.003])

  // --- Roots, just behind the cut. Those below the sod stay when the plow has gone over them ---
  const thin = 0.00045
  const root = (add: Add, points: Point[], color: number) => {
    for (let i = 1; i < points.length; i++)
      add(bar(points[i - 1]!, points[i]!, thin, thin * 0.8, by(3, 4, 6)), 'wood', color)
  }
  const deepRoots = body('roots', 'roots-deep')
  const topRoots = (add: Add, from: number, to: number) => {
    const count = Math.round((to - from) / by(0.0078, 0.0042, 0.0034))
    for (let i = 0; i < count; i++) {
      const x = from + ((i + 0.2 + 0.6 * chance()) / count) * (to - from)
      const sway = () => (chance() - 0.5) * 0.004
      const middle = x + sway()
      root(
        add,
        [
          [x, -0.0004, -FACE],
          [x + sway() * 0.5, -deep / 2, -FACE],
          [middle, -deep, -FACE],
        ],
        COLORS.root,
      )
      const down = deep + 0.012 + 0.036 * chance()
      const bend = middle + sway()
      root(
        deepRoots,
        [
          [middle, -deep, -FACE],
          [bend, -(deep + down) / 2, -FACE],
          [bend + sway(), -down, -FACE],
        ],
        COLORS.root,
      )
    }
  }
  const stayRoots = body('roots', 'roots-top')
  topRoots(stayRoots, left + 0.002, STRIP.from)
  topRoots(stayRoots, stripEnd, right - 0.002)

  // --- The strip, in columns: grass on sod before the plow, loose soil after it ---
  for (let i = 0; i < STRIP.columns; i++) {
    const half = STRIP.wide / 2
    const at = columnAt(i)
    slab(body('sod', `sod-${i}`), [at - half, at + half], [-deep, 0], [STRIP.back, -FACE], COLORS.sod)
    const green = body('grass', `grass-${i}`)
    tufts(green, [at - half, at + half], [STRIP.back + 0.001, -0.003])
    topRoots(body('roots', `roots-${i}`), at - half, at + half)

    const loose = body('loose', `loose-${i}`)
    // Its place is the ground below it, so that it gets thinner from the top
    slab(loose, [-half, half], [0, deep - 0.001], [STRIP.back, -FACE], COLORS.loose)
    for (let n = 0; n < by(14, 60, 90); n++) {
      const size = 0.0012 + 0.0024 * chance() ** 2
      const z = STRIP.back + size + (-FACE - 2 * size - STRIP.back) * chance()
      loose(
        new IcosahedronGeometry(size, by(0, 0, 1))
          .rotateY(chance() * 3)
          .translate((chance() - 0.5) * (STRIP.wide - 2 * size), deep - 0.001 + size * 0.3, z),
        'bone',
        chance() < 0.22 ? COLORS.sod : COLORS.loose,
      )
    }
  }

  // --- Plants that hold the soil again: old stalks and young shoots in rows ---
  const cover = body('cover')
  const rows = by(4, 5, 6)
  for (let r = 0; r < rows; r++)
    for (let n = 0; n < by(12, 26, 34); n++) {
      const x =
        STRIP.from + 0.004 + ((n + 0.3 * chance()) / by(12, 26, 34)) * (stripEnd - STRIP.from - 0.006)
      const z = -0.006 - (r / (rows - 1)) * 0.068
      const high = 0.009 + 0.004 * chance()
      cover(
        bar(
          [x, -0.007, z],
          [x + (chance() - 0.5) * 0.003, high - 0.006, z],
          by(0.0011, 0.0007, 0.0007),
          by(0.0009, 0.0006, 0.0006),
          by(3, 5, 6),
        ),
        'wood',
        COLORS.stalk,
      )
      if (n % 2)
        for (const side of [-1, 1])
          cover(
            new ConeGeometry(0.001, 0.011, 3, 1, true)
              .translate(0, 0.0055, 0)
              .rotateZ(side * 0.5)
              .translate(x + 0.002, -0.007, z),
            'leaf',
            COLORS.shoot,
          )
    }

  // --- The plow: six round blades on one shaft, all at the same angle ---
  const shaft = new Vector3(sin(DISK.turn), 0, cos(DISK.turn))
  const lean = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), shaft)
  const long = DISK.apart * (DISK.count - 1)
  const disks = body('disks')
  for (let i = 0; i < DISK.count; i++) {
    const y = -long / 2 + i * DISK.apart
    // A dish: thin, round and hollow on one side
    disks(
      lathe([
        [0.0008, 0],
        [0.007, 0.0009],
        [DISK.r, 0.0034],
        [DISK.r - 0.0002, 0.0042],
        [0.007, 0.0018],
        [0.0008, 0.0009],
      ]).translate(0, y, 0),
      'machined',
      COLORS.steel,
    )
    // A small mark shows that the blade turns
    disks(
      new CylinderGeometry(0.0011, 0.0011, 0.0024, 8).translate(0.0085, y + 0.0018, 0),
      'paint',
      COLORS.frame,
    )
  }
  disks(
    new CylinderGeometry(0.0013, 0.0013, long + 0.012, by(8, 14, 20)).translate(0, 0.001, 0),
    'dark-steel',
    COLORS.steel,
  )

  const frame = body('frame')
  const along = (share: number, y: number): Point => [shaft.x * share, y, shaft.z * share]
  const reach = long / 2 + 0.005
  const paint = (a: Point, b: Point, r = 0.0018) =>
    frame(bar(a, b, r, r, by(6, 10, 14)), 'paint', COLORS.frame)
  paint(along(-reach, 0.019), along(reach, 0.019), 0.0024)
  for (const end of [-1, 1]) paint(along(end * reach, 0.019), along(end * reach, 0.001), 0.0016)
  // Beams to the hitch, where the tractor pulls
  const hitch: Point = [0.043, 0.008, 0.004]
  paint(along(-reach * 0.75, 0.019), hitch)
  paint(along(reach * 0.75, 0.019), hitch)
  frame(
    new TorusGeometry(0.0028, 0.0009, 6, by(10, 16, 24)).rotateX(PI / 2).translate(0.046, 0.008, 0.004),
    'dark-steel',
    COLORS.steel,
  )
  // A seat for the levers, and two wheels that keep the depth
  paint(along(0, 0.019), [-0.006, 0.034, 0], 0.0011)
  paint(along(-0.012, 0.019), [-0.013, 0.033, -0.009], 0.0011)
  for (const [x, z] of [
    [-0.027, -0.03],
    [-0.012, 0.036],
  ] as const) {
    const r = 0.0085
    const y = r - AXLE.y - (z > 0 ? 0.0 : 0.002)
    frame(
      new TorusGeometry(r - 0.0012, 0.0013, by(5, 8, 10), by(12, 24, 36)).translate(x, y, z),
      'dark-steel',
      COLORS.tire,
    )
    for (let i = 0; i < 3; i++) {
      const turn = (i / 3) * PI
      frame(
        bar(
          [x - r * 0.8 * cos(turn), y - r * 0.8 * sin(turn), z],
          [x + r * 0.8 * cos(turn), y + r * 0.8 * sin(turn), z],
          0.0006,
          0.0006,
          5,
        ),
        'dark-steel',
        COLORS.steel,
      )
    }
    paint([x, y, z], [x + 0.006, 0.019, z * 0.62], 0.0012)
    paint([x + 0.006, 0.019, z * 0.62], along(z * 0.55, 0.019), 0.0014)
  }

  // --- Dust ---
  for (let i = 0; i < PUFFS; i++) {
    const dust = body('dust', `dust-${i}`, true)
    for (let n = 0; n < 4; n++)
      dust(
        new IcosahedronGeometry(0.006 + 0.004 * chance(), by(0, 2, 2)).translate(
          (n - 1.5) * 0.006,
          (chance() - 0.5) * 0.006,
          (chance() - 0.5) * 0.008,
        ),
        'gas',
        COLORS.dust,
      )
  }

  const pose = (phase: number): Record<string, Pose> => {
    const size = plowSize(phase)
    const at = new Vector3(plowAt(phase), AXLE.y, AXLE.z)
    const scale = size < 0.02 ? HIDDEN.scale! : new Vector3(size, size, size)
    const made: Record<string, Pose> = {
      frame: { position: at, scale },
      disks: {
        position: at,
        scale,
        rotation: lean
          .clone()
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -rolledAt(phase))),
      },
    }
    const grown = phase > 0.95 ? (phase - 0.95) / 0.05 : 1
    for (let i = 0; i < STRIP.columns; i++) {
      const plowed = isPlowed(i, phase)
      made[`sod-${i}`] = plowed ? HIDDEN : {}
      made[`grass-${i}`] = plowed ? HIDDEN : { scale: new Vector3(1, Math.max(0.05, grown), 1) }
      made[`roots-${i}`] = plowed ? HIDDEN : {}
      made[`loose-${i}`] = plowed
        ? {
            position: new Vector3(columnAt(i), -deep, 0),
            scale: new Vector3(1, 1 - 0.5 * lostAt(phase), 1),
          }
        : HIDDEN
    }
    const cover = coverAt(phase)
    made.cover =
      cover < 0.02
        ? HIDDEN
        : { position: new Vector3(0, 0.0035 * (cover - 1) - 0.001, 0), scale: new Vector3(1, cover, 1) }
    for (let i = 0; i < PUFFS; i++) {
      const puff = puffAt(i, phase)
      made[`dust-${i}`] =
        puff.size < 0.03
          ? HIDDEN
          : {
              position: new Vector3(puff.x, puff.y, puff.z),
              scale: new Vector3(puff.size, puff.size, puff.size),
            }
    }
    return made
  }
  return { bodies, pose, frames: 240 }
}
