// A Roman oil lamp of clay, about 11 cm long, as people made them in molds. The cut goes through the middle, along the
// lamp, so the oil and the wick show. When things happen is in oil-lamp-motion.ts.
import {
  Box3,
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  SphereGeometry,
  SplineCurve,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, Pose, StudySource, Tier } from './kit.ts'
import { dropAt, DROPS, flameAt, isPouring, LEFT, oilAt } from './oil-lamp-motion.ts'
import { any, both, carved, cone, egg, half, melt, surfaceOf, type At, type Solid } from './solid.ts'

const { PI, cos, max, sin, sqrt } = Math

const COLORS = {
  clay: 0xc77d4e,
  dark: 0x5a3a28,
  oil: 0xd9a514,
  wick: 0xe9dfc6,
  flame: 0xffb43a,
  drop: 0xffc400,
}

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  const bodies: Body[] = []
  const body = (part: string, name = part, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (
      geometry: BufferGeometry,
      surface: Surface,
      color: number,
      piece: Partial<Body['pieces'][number]> = {},
    ) => void made.pieces.push({ geometry, surface, color, ...piece })
  }

  // --- The clay: a round bowl, a nozzle in front and a ring to hold it by ---
  const MIDDLE = 0.0165
  const [ROUND, HIGH, WALL] = [0.037, 0.0165, 0.0036]
  const TIP: At = [0.06, 0.0175, 0]
  const NECK: At = [0.022, 0.0155, 0]
  const bowl = (less: number) => egg([0, MIDDLE, 0], [ROUND - less, HIGH - less, ROUND - less])
  const nozzle = (less: number) => cone(NECK, 0.0125 - less, TIP, 0.0105 - less)
  const ring: Solid = (x, y, z) => {
    const [dx, dy] = [x + 0.0415, y - 0.0205]
    const r = sqrt(dx * dx + dy * dy) - 0.0085
    return sqrt(r * r + (z * 0.8) ** 2) - 0.0034
  }
  // Eight petals around the filling hole, as on many real lamps.
  const petals = Array.from({ length: 8 }, (_, i) => {
    const at = (i / 8) * 2 * PI + PI / 8
    return egg([0.0145 * cos(at), 0.0305, 0.0145 * sin(at)], [0.0042, 0.0022, 0.0042])
  })
  const FILL: At = [0, 0.05, 0]
  const TOP_WICK: At = [0.0605, 0.05, 0]
  const plate = egg([0, 0.0408, 0], [0.026, 0.0112, 0.026])
  const outer = melt(0.006, melt(0.009, bowl(0), nozzle(0)), ring)
  const topped = melt(0.0012, carved(0.002, outer, 0, plate), ...petals)
  // The foot on which it stands.
  const foot: Solid = (x, y, z) => {
    const out = max(0, sqrt(x * x + z * z) - 0.0195)
    return sqrt(out * out + (y - 0.002) ** 2) - 0.0032
  }
  const inner = both(melt(0.007, bowl(WALL), nozzle(WALL + 0.0002)), half([0, 0.0282, 0], [0, 1, 0]))
  const clay = both(
    carved(
      0.002,
      melt(0.002, topped, foot),
      0,
      inner,
      cone([0, 0.024, 0], 0.0052, FILL, 0.0052),
      cone([0.0605, 0.018, 0], 0.0058, TOP_WICK, 0.0058),
    ),
    half([0, -0.002, 0], [0, -1, 0]),
  )
  const box = new Box3(new Vector3(-0.057, -0.003, -0.04), new Vector3(0.075, 0.037, 0.04))
  body('lamp')(
    surfaceOf(clay, box, by(0.001, 0.0008, 0.0006), by(8000, 24000, 60000)),
    'ceramic',
    COLORS.clay,
    {
      smooth: true,
      // Soot from the flame around the hole of the wick.
      tint: (point, target) => {
        const far = Math.hypot(point.x - 0.0605, point.z) / 0.013
        return point.y > 0.022 && far < 1
          ? target.lerp(target.clone().setHex(COLORS.dark), 0.75 * (1 - far * far))
          : target
      },
    },
  )

  // --- The oil. It fills the bowl, and its top goes down as the lamp burns ---
  const FULL = 0.0215
  const LOWEST = 0.0052
  const reach = (y: number) => (ROUND - WALL) * sqrt(max(0.0004, 1 - ((y - MIDDLE) / (HIGH - WALL)) ** 2))
  const levelOf = (full: number) => LOWEST + (FULL - LOWEST) * full
  const sink = (full: number) => (point: Vector3) => {
    const y = levelOf(full)
    if (point.y <= y) return point
    const less = reach(y) / reach(point.y)
    return new Vector3(point.x * less, y - (FULL - point.y) * 0.001, point.z * less)
  }
  const lines = by(10, 20, 32)
  const outline = [
    new Vector2(1e-5, MIDDLE - HIGH + WALL + 0.0002),
    ...Array.from({ length: lines }, (_, i) => {
      const y = MIDDLE - HIGH + WALL + 0.0004 + ((FULL - (MIDDLE - HIGH + WALL + 0.0004)) * i) / (lines - 1)
      return new Vector2(reach(y) - 0.0002, y)
    }),
    new Vector2(1e-5, FULL),
  ]
  body('oil', 'oil', { morphs: [sink(0), sink(LEFT), sink(0.65)] })(
    new LatheGeometry(outline, by(26, 56, 96)),
    'oil',
    COLORS.oil,
  )

  // --- The wick: from the oil through the nozzle to the flame ---
  const way = new CatmullRomCurve3(
    (
      [
        [-0.006, 0.0062, 0],
        [0.014, 0.0072, 0],
        [0.034, 0.0132, 0],
        [0.052, 0.0165, 0],
        [0.0598, 0.0215, 0],
        [0.0606, 0.0315, 0],
      ] as const
    ).map((at) => new Vector3(...at)),
  )
  const wick = body('wick')
  // Three threads, twisted.
  const threads = by(1, 3, 3)
  for (let i = 0; i < threads; i++) {
    const count = by(12, 40, 70)
    const points = Array.from({ length: count + 1 }, (_, j) => {
      const at = (j / count) * 2 * PI * 5 + (i / threads) * 2 * PI
      const off = threads === 1 ? 0 : 0.0013
      return way.getPointAt(j / count).add(new Vector3(0, off * cos(at), off * sin(at)))
    })
    const line = any(
      ...points
        .slice(1)
        .map((to, j) =>
          cone(
            points[j]!.toArray(),
            threads === 1 ? 0.0024 : 0.0015,
            to.toArray(),
            threads === 1 ? 0.0024 : 0.0015,
          ),
        ),
    )
    wick(
      surfaceOf(
        line,
        new Box3(new Vector3(-0.011, 0.002, -0.005), new Vector3(0.066, 0.036, 0.005)),
        by(0.0011, 0.0007, 0.0005),
        by(600, 1800, 3600),
      ),
      'skin',
      COLORS.wick,
      { smooth: true },
    )
  }

  // --- Drops that show the way of the oil up the wick ---
  for (let i = 0; i < DROPS; i++)
    body('climbing', `climbing-${i + 1}`, { unshaded: true })(
      new SphereGeometry(0.0034, by(8, 14, 20), by(6, 10, 14)),
      'gas',
      COLORS.drop,
    )

  // --- Oil that is poured in ---
  body('stream', 'stream', { unshaded: true })(
    new CylinderGeometry(0.0021, 0.0016, 0.045, by(8, 14, 20)).translate(0, 0.0415, 0),
    'oil',
    COLORS.oil,
  )

  // --- The flame: a drop with a point. It stands on its own foot, so that it can grow ---
  const side = new SplineCurve(
    (
      [
        [0.0001, 0],
        [0.0042, 0.0035],
        [0.0056, 0.009],
        [0.0038, 0.0175],
        [0.0013, 0.0262],
        [0.0001, 0.031],
      ] as const
    ).map(([r, y]) => new Vector2(r, y)),
  )
  body('flame', 'flame', { unshaded: true })(
    new LatheGeometry(side.getPoints(by(10, 18, 28)), by(12, 24, 36)),
    'flame',
    COLORS.flame,
  )

  const pose = (phase: number): Record<string, Pose> => {
    const full = oilAt(phase)
    // Between two of the shapes that the oil can take.
    const levels = [0, LEFT, 0.65, 1]
    const above = max(
      1,
      levels.findIndex((level) => full <= level),
    )
    const share = (full - levels[above - 1]!) / (levels[above]! - levels[above - 1]!)
    const morphs = [0, 1, 2].map((i) => (i === above - 1 ? 1 - share : i === above ? share : 0))
    const flame = flameAt(phase)
    const poses: Record<string, Pose> = {
      oil: { morphs, scale: full < 0.02 ? new Vector3(1e-3, 1e-3, 1e-3) : new Vector3(1, 1, 1) },
      stream: { scale: isPouring(phase) ? new Vector3(1, 1, 1) : new Vector3(1e-3, 1e-3, 1e-3) },
      flame: {
        position: new Vector3(0.0606, 0.0285, 0),
        scale: new Vector3(0.6 + 0.4 * flame, flame, 0.6 + 0.4 * flame).multiplyScalar(
          flame > 0 ? 1 : 1e-4,
        ),
      },
    }
    for (let i = 0; i < DROPS; i++) {
      const at = dropAt(phase, i)
      poses[`climbing-${i + 1}`] = {
        position: way.getPointAt(0.15 + 0.83 * (at ?? 0)).add(new Vector3(0, 0, 0.0014)),
        scale: at === undefined ? new Vector3(1e-4, 1e-4, 1e-4) : new Vector3(1, 1, 1),
      }
    }
    return poses
  }
  return { bodies, pose, frames: 200 }
}
