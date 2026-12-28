// An upper arm with a blood pressure cuff, a gauge and a stethoscope. The cut takes away the front half of the arm and
// the cuff. How the cuff closes the artery is in arm-under-cuff-motion.ts.
import {
  Box3,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import {
  ARM,
  armAt,
  CUFF,
  cuffAt,
  dropAt,
  DROPS,
  openAt,
  soundAt,
  swellAt,
  underCuff,
} from './arm-under-cuff-motion.ts'
import { ease } from './human-skin-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { limb, smooth, type Place } from './shapes.ts'
import { any, both, cone, half, melt, surfaceOf, tube, without, type At, type Solid } from './solid.ts'

const { PI, cos, hypot, max, sin } = Math

const COLORS = {
  skin: 0xd9a283,
  fat: 0xeac36c,
  biceps: 0xa8443a,
  muscle: 0x943830,
  bone: 0xeadfc6,
  artery: 0xd8463a,
  blood: 0x8e0c10,
  vein: 0x3f5a9e,
  cuff: 0x2f4f6d,
  seam: 0x4d7396,
  air: 0xbfe3f2,
  rubber: 0x2b2f36,
  metal: 0xc9ced4,
  face: 0xf7f5ee,
  mark: 0x20242c,
  needle: 0xc62f22,
  sound: 0xf5a623,
}
const SKIN = 0.0016
const FAT = 0.0062

/** The middle line of the artery: between the two muscles, on top of the bone, and close to the skin at the elbow. */
const ARTERY: Place[] = smooth(
  [
    [ARM.from - 0.001, 0.0172, 0],
    [-0.09, 0.0172, 0],
    [-0.02, 0.0172, 0],
    [0.03, 0.02, 0],
    [ARM.elbow, 0.0262, 0],
    [0.11, 0.021, 0],
    [ARM.to + 0.001, 0.0135, 0],
  ],
  10,
)
const VEIN: At[] = [
  [ARM.from - 0.001, 0.034, 0],
  [-0.08, 0.0345, 0],
  [0.0, 0.031, 0],
  [0.05, 0.0275, -0.014],
  [0.1, 0.029, -0.012],
  [ARM.to + 0.001, 0.022, -0.006],
]
const WIDE = { artery: 0.0046, vein: 0.0032 }
const heightAt = (x: number) => {
  for (let i = 1; i < ARTERY.length; i++) {
    const [a, b] = [ARTERY[i - 1]!, ARTERY[i]!]
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
  }
  return ARTERY[ARTERY.length - 1]![1]
}

/** The cuff presses the arm in. The bone does not give way. */
const pressed = (p: Vector3) => {
  const far = hypot(p.y, p.z)
  const by = 0.0052 * underCuff(p.x) * ease(0.014, 0.042, far)
  if (far > 1e-6) {
    p.y *= 1 - by / far
    p.z *= 1 - by / far
  }
  return p
}
/** The artery is squeezed flat, and the muscle around it closes the gap. */
const flat = (p: Vector3) => {
  const y = heightAt(p.x)
  const near = 1 - ease(WIDE.artery * 1.05, WIDE.artery * 2.6, hypot(p.y - y, p.z))
  const by = near * ease(-0.082, -0.05, p.x) * (1 - ease(-0.004, 0.028, p.x))
  p.y = y + (p.y - y) * (1 - 0.86 * by)
  p.z *= 1 + 0.35 * by
  return p
}
/** How thick the air is above a place, when the cuff is empty and when it is full. */
const bag = (x: number, full: boolean) => {
  const edge =
    ease(CUFF.from + 0.006, CUFF.from + 0.034, x) * (1 - ease(CUFF.to - 0.034, CUFF.to - 0.006, x))
  return full ? 0.0008 + 0.0135 * Math.sqrt(edge) : 0.0008 + 0.0022 * edge
}
const outerSkin = (x: number, full: boolean) => armAt(x) + 0.0006 - (full ? 0.0052 * underCuff(x) : 0)

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  /** Between solids that touch. The light copy has large triangles, so it needs more room. */
  const GAP = by(0.0017, 0.0004, 0.0003)
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...piece })
  }

  // --- Rings around the arm ---
  const around = by(18, 48, 104)
  /** A closed ring from one place to another, with an inner and an outer radius. */
  const ring = (
    from: number,
    to: number,
    count: number,
    inner: (x: number) => number,
    outer: (x: number) => number,
  ) => {
    const at = (i: number) => from + ((to - from) * i) / count
    const line: Vector2[] = []
    for (let i = 0; i <= count; i++) line.push(new Vector2(outer(at(i)), at(i)))
    for (let i = count; i >= 0; i--) line.push(new Vector2(inner(at(i)), at(i)))
    line.push(line[0]!.clone())
    // The lathe turns around y. Here the arm lies along x, and the seam is at the back
    return new LatheGeometry(line, around, PI).rotateZ(-PI / 2)
  }
  const long = by(11, 30, 70)
  const skin = body('skin', 'skin', { morphs: [pressed] })
  skin(
    ring(ARM.from, ARM.to, long, (x) => armAt(x) - SKIN, armAt),
    'skin',
    COLORS.skin,
  )
  skin(
    ring(
      ARM.from,
      ARM.to,
      long,
      (x) => armAt(x) - FAT,
      (x) => armAt(x) - SKIN - GAP * 1.5,
    ),
    'fat',
    COLORS.fat,
  )

  // --- Muscles and bones ---
  const ends = both(half([ARM.to, 0, 0], [1, 0, 0]), half([ARM.from, 0, 0], [-1, 0, 0]))
  const inner: Solid = (x, y, z) => (hypot(y, z) - armAt(x) + FAT + GAP * 1.5) * 0.97
  const upperBone = melt(
    0.012,
    cone([-0.18, -0.005, 0], 0.0112, [0.03, -0.004, 0], 0.0102),
    cone([0.05, -0.003, 0.015], 0.0105, [0.05, -0.003, -0.015], 0.0105),
  )
  const lowerBones = any(
    melt(0.006, cone([0.0755, -0.006, -0.012], 0.0095, [0.2, -0.002, -0.013], 0.0062)),
    melt(0.006, cone([0.0755, -0.006, 0.0115], 0.0095, [0.2, -0.003, 0.011], 0.0068)),
  )
  const bones = both(any(upperBone, without(lowerBones, 0.0012, upperBone)), ends)
  const arteryRoom = tube(ARTERY.filter((_, i) => i % 5 === 0) as At[], WIDE.artery + GAP, false)
  const veinRoom = tube(VEIN, WIDE.vein + GAP, false)
  const flesh = both(
    without(without(inner, by(0.003, GAP, GAP), upperBone), GAP, lowerBones),
    without(ends, 0, arteryRoom, veinRoom),
  )
  /** The muscle that bends the elbow lies in front of the bone and ends in a tendon below the elbow. */
  const split: Solid = (x, y) => (heightAt(x) + 0.0006 + 0.02 * ease(0.03, 0.085, x) - y) * 0.95
  const box = new Box3(new Vector3(ARM.from - 0.004, -0.05, -0.05), new Vector3(ARM.to + 0.004, 0.05, 0.05))
  const step = by(0.0026, 0.0017, 0.0012)
  const muscles = [pressed, flat]
  body('muscles', 'front-muscle', { morphs: muscles })(
    surfaceOf(both(flesh, split), box, step, by(640, 7000, 28000)),
    'muscle',
    COLORS.biceps,
    { smooth: true },
  )
  body('muscles', 'other-muscles', { morphs: muscles })(
    surfaceOf(
      both(flesh, (x, y, z) => GAP - split(x, y, z)),
      box,
      step,
      by(1200, 10000, 42000),
    ),
    'muscle',
    COLORS.muscle,
    { smooth: true },
  )
  body('bones', 'bones')(surfaceOf(bones, box, step, by(680, 4000, 14000)), 'bone', COLORS.bone, {
    smooth: true,
  })

  // --- Vessels. The artery has a wall, so that the blood in it can be seen where it is cut ---
  const count = by(26, 60, 60)
  const line = Array.from(
    { length: count },
    (_, i) => ARTERY[Math.round((i / (count - 1)) * (ARTERY.length - 1))]!,
  )
  const pipe = (r: number, wall: number) => {
    const sides = by(8, 18, 28)
    const outside = limb(line, r, sides)
    const inside = limb(
      line.map(([x, y, z], i): Place => [x + (i === 0 ? -0.0004 : i === count - 1 ? 0.0004 : 0), y, z]),
      r - wall,
      sides,
    )
    const index = inside.getIndex()!
    for (let i = 0; i < index.count; i += 3) {
      const [b, c] = [index.getX(i + 1), index.getX(i + 2)]
      index.setX(i + 1, c)
      index.setX(i + 2, b)
    }
    inside.computeVertexNormals()
    return [outside, inside]
  }
  const artery = body('artery', 'artery', { morphs: [pressed, flat] })
  for (const shape of pipe(WIDE.artery, 0.0009)) artery(shape, 'vessel', COLORS.artery)
  const flatVein = (p: Vector3) => {
    const share = underCuff(p.x)
    const y = veinLine(p.x)
    p.y = y + (p.y - y) * (1 - 0.7 * share)
    return pressed(p)
  }
  const veinCurve = new CatmullRomCurve3(VEIN.map((at) => new Vector3(...at))).getSpacedPoints(
    by(20, 44, 70),
  )
  const veinLine = (x: number) => {
    const i = max(
      1,
      veinCurve.findIndex((p) => p.x >= x),
    )
    const [a, b] = [veinCurve[i - 1]!, veinCurve[i]!]
    return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
  }
  body('vein', 'vein', { morphs: [flatVein] })(
    limb(
      veinCurve.map((p): Place => [p.x, p.y, p.z]),
      WIDE.vein,
      by(7, 16, 26),
    ),
    'vessel',
    COLORS.vein,
  )
  for (let i = 0; i < DROPS; i++)
    body('blood', `drop-${i}`, { unshaded: true })(
      new SphereGeometry(0.0034, by(6, 12, 20), by(5, 8, 14)).scale(1.35, 0.92, 0.92),
      'blood',
      COLORS.blood,
    )

  // --- The cuff: an air bag in a sleeve. Each point knows where it is when the cuff is full ---
  const ringCount = by(9, 20, 48)
  /** Moves a point from its place between the skin and the outside of the empty cuff to that of the full one. */
  const filled = (p: Vector3) => {
    const far = hypot(p.y, p.z)
    const [a, b] = [outerSkin(p.x, false), bag(p.x, false)]
    const share = (far - a) / b
    const [c, d] = [outerSkin(p.x, true), bag(p.x, true)]
    const to = share < 0 ? c + share * b : share > 1 ? c + d + (share - 1) * b : c + share * d
    p.y *= to / far
    p.z *= to / far
    return p
  }
  body('air-bag', 'air-bag', { morphs: [filled] })(
    ring(
      CUFF.from + 0.0005,
      CUFF.to - 0.0005,
      ringCount,
      (x) => outerSkin(x, false) + 0.0002,
      (x) => outerSkin(x, false) + bag(x, false) - 0.0002,
    ),
    'glass',
    COLORS.air,
  )
  const sleeve = body('cuff', 'cuff', { morphs: [filled] })
  const CLOTH = 0.0022
  sleeve(
    ring(
      CUFF.from,
      CUFF.to,
      ringCount,
      (x) => outerSkin(x, false) + bag(x, false),
      (x) => outerSkin(x, false) + bag(x, false) + CLOTH,
    ),
    'rubber',
    COLORS.cuff,
  )
  // Seams near both edges
  for (const x of [CUFF.from + 0.006, CUFF.to - 0.006])
    sleeve(
      new TorusGeometry(outerSkin(x, false) + bag(x, false) + CLOTH, 0.0008, by(4, 6, 10), around)
        .rotateY(PI / 2)
        .translate(x, 0, 0),
      'rubber',
      COLORS.seam,
    )

  // --- Gauge, on the top of the cuff ---
  const top = (full: boolean) => outerSkin(-0.03, full) + bag(-0.03, full) + CLOTH
  const DIAL = { x: -0.03, up: 0.031, r: 0.027 }
  const gauge = body('gauge', 'gauge')
  const turned = by(24, 56, 96)
  gauge(
    new CylinderGeometry(DIAL.r, DIAL.r * 0.94, 0.012, turned)
      .rotateX(PI / 2)
      .translate(0, DIAL.up, -0.007),
    'machined',
    COLORS.metal,
  )
  gauge(
    new CylinderGeometry(DIAL.r * 0.88, DIAL.r * 0.88, 0.0008, turned)
      .rotateX(PI / 2)
      .translate(0, DIAL.up, -0.0004),
    'plastic',
    COLORS.face,
  )
  gauge(
    new TorusGeometry(DIAL.r * 0.94, 0.0017, by(5, 10, 16), turned).translate(0, DIAL.up, 0),
    'machined',
    COLORS.metal,
  )
  gauge(
    new CylinderGeometry(0.004, 0.006, 0.008, by(8, 20, 32)).translate(0, 0.0025, -0.007),
    'machined',
    COLORS.metal,
  )
  /** 0 is at the lower left, and 200 at the lower right. */
  const angleAt = (pressure: number) => -(-0.75 + (1.5 * pressure) / 200) * PI
  for (let mark = 0; mark <= 200; mark += 10) {
    const large = mark % 20 === 0
    const angle = angleAt(mark)
    const r = DIAL.r * (large ? 0.72 : 0.76)
    gauge(
      new CylinderGeometry(
        large ? 0.0006 : 0.0004,
        large ? 0.0006 : 0.0004,
        large ? 0.0055 : 0.0032,
        by(4, 6, 8),
      )
        .rotateZ(angle)
        .translate(-sin(angle) * r, DIAL.up + cos(angle) * r, 0.0003),
      'plastic',
      COLORS.mark,
    )
  }
  const needle = body('gauge', 'needle', { unshaded: true })
  needle(
    new CylinderGeometry(0.0003, 0.0011, 0.019, by(5, 8, 12)).translate(0, 0.0072, 0.0017),
    'paint',
    COLORS.needle,
  )
  needle(
    new CylinderGeometry(0.0024, 0.0024, 0.002, by(10, 20, 32)).rotateX(PI / 2).translate(0, 0, 0.0017),
    'paint',
    COLORS.needle,
  )

  // --- Pump: a bulb with a valve, and its tube from the lower back of the cuff ---
  const pump = body('pump', 'pump')
  const BULB: Place = [0.118, -0.042, 0.062]
  pump(
    limb(
      smooth(
        [
          [0.03, -0.043, -0.014],
          [0.048, -0.05, -0.006],
          [0.062, -0.052, 0.03],
          [0.08, -0.043, 0.058],
          [0.094, -0.042, 0.062],
        ],
        by(4, 8, 12),
      ),
      0.0032,
      by(7, 14, 22),
    ),
    'rubber',
    COLORS.rubber,
  )
  pump(
    new CapsuleGeometry(0.0145, 0.018, by(4, 10, 18), by(12, 28, 48)).rotateZ(PI / 2).translate(...BULB),
    'rubber',
    COLORS.rubber,
  )
  pump(
    new CylinderGeometry(0.0055, 0.0055, 0.014, by(8, 20, 32))
      .rotateZ(PI / 2)
      .translate(0.093, -0.042, 0.062),
    'machined',
    COLORS.metal,
  )
  pump(
    new CylinderGeometry(0.0042, 0.0042, 0.007, by(8, 20, 32)).translate(0.093, -0.0345, 0.062),
    'machined',
    COLORS.metal,
  )
  pump(
    new CylinderGeometry(0.0062, 0.0062, 0.004, by(8, 20, 32)).translate(0.093, -0.0295, 0.062),
    'machined',
    COLORS.metal,
  )

  // --- Stethoscope on the crease of the elbow, with the first piece of its tube ---
  const ear = body('stethoscope', 'stethoscope')
  const seat = armAt(ARM.elbow)
  ear(
    new CylinderGeometry(0.0125, 0.0135, 0.0045, by(16, 40, 64)).translate(ARM.elbow, seat + 0.0021, 0),
    'machined',
    COLORS.metal,
  )
  ear(
    new CylinderGeometry(0.006, 0.0095, 0.0045, by(14, 32, 56)).translate(ARM.elbow, seat + 0.0066, 0),
    'machined',
    COLORS.metal,
  )
  ear(
    limb(
      smooth(
        [
          [ARM.elbow, seat + 0.0075, 0],
          [ARM.elbow + 0.013, seat + 0.0095, -0.004],
          [ARM.elbow + 0.04, seat + 0.014, -0.018],
          [ARM.elbow + 0.07, seat + 0.006, -0.045],
          [ARM.elbow + 0.082, seat - 0.05, -0.056],
          [ARM.elbow + 0.07, -0.05, -0.058],
          [ARM.elbow + 0.03, -0.051, -0.058],
        ],
        by(4, 8, 12),
      ),
      0.0032,
      by(7, 14, 22),
    ),
    'rubber',
    COLORS.rubber,
  )
  for (const [i, r] of [0.012, 0.019, 0.026].entries())
    body('sound', `sound-${i}`, { unshaded: true })(
      new TorusGeometry(r, 0.0014, by(5, 8, 12), by(10, 24, 40), PI * 0.62).rotateZ(PI * 0.19),
      'spark',
      COLORS.sound,
    )

  // --- Motion ---
  const at = (along: number): Place => {
    const spot = along * (ARTERY.length - 1)
    const i = Math.min(ARTERY.length - 2, Math.floor(spot))
    return ARTERY[i]!.map((n, axis) => n + (ARTERY[i + 1]![axis]! - n) * (spot - i)) as unknown as Place
  }
  const front = new Vector3(0, 0, 1)
  const pose = (phase: number): Record<string, Pose> => {
    const full = swellAt(phase)
    const closed = 1 - openAt(phase)
    const lift = top(false) + (top(true) - top(false)) * full
    const made: Record<string, Pose> = {
      skin: { morphs: [full] },
      'front-muscle': { morphs: [full, closed] },
      'other-muscles': { morphs: [full, closed] },
      artery: { morphs: [full, closed] },
      vein: { morphs: [full] },
      'air-bag': { morphs: [full] },
      cuff: { morphs: [full] },
      gauge: { position: new Vector3(DIAL.x, lift, 0) },
      needle: {
        position: new Vector3(DIAL.x, lift + DIAL.up, 0),
        rotation: new Quaternion().setFromAxisAngle(front, angleAt(cuffAt(phase))),
      },
    }
    for (let i = 0; i < DROPS; i++) {
      const { along, size } = dropAt(i, phase)
      made[`drop-${i}`] = {
        position: new Vector3(...at(along)),
        scale: new Vector3(1, 1, 1).multiplyScalar(max(size, 1e-3)),
      }
    }
    const loud = soundAt(phase)
    for (let i = 0; i < 3; i++)
      made[`sound-${i}`] = {
        position: new Vector3(ARM.elbow, seat + 0.013, 0),
        scale: new Vector3(1, 1, 1).multiplyScalar(max(loud, 1e-3)),
      }
    return made
  }
  return { bodies, pose, frames: by(144, 288, 288) }
}
