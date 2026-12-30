// The trunk of a person from the hips to the chest, with the lower spine, and a box that they hold. How the spine bends
// and how hard the back muscles pull is in back-under-load-motion.ts.
import {
  Box3,
  BoxGeometry,
  ConeGeometry,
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
  aidAt,
  ARM,
  BEND,
  DISC,
  heightAt,
  liftAt,
  PITCH,
  placeAt,
  pullAt,
  REACH,
  reachAt,
  SHAPES,
  shapesAt,
  SQUASH,
  TRUNK,
} from './back-under-load-motion.ts'
import { ease } from './human-skin-motion.ts'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import { limb, type Place } from './shapes.ts'
import {
  any,
  both,
  cone,
  egg,
  grown,
  half,
  melt,
  surfaceOf,
  without,
  type At,
  type Solid,
} from './solid.ts'

const { PI, abs, atan, cos, hypot, max, min, round, sin } = Math

const COLORS = {
  skin: 0xc98f6e,
  belly: 0xf1cfb4,
  muscle: 0xa33b31,
  bone: 0xeadfc6,
  hip: 0xdccfb2,
  disc: 0x7fb4c4,
  jelly: 0x1f7fc4,
  nerve: 0xf0c02e,
  box: 0xb98244,
  tape: 0xe9d3a4,
  weight: 0x2f6fb5,
  weightLight: 0x8db8e2,
  pull: 0x6a2fb0,
  pullLight: 0xd3b6f2,
  near: 0x30343c,
  even: 0xf2b632,
  odd: 0x4d5562,
  strap: 0x2f7d5b,
  metal: 0xc9ced4,
}

// --- The line of the spine: hollow at the lower back, round at the chest ---

/** The cut runs a little beside the middle of the spine, through a back muscle. */
const MIDDLE = -0.0015
const WAVE = PI / 0.1
const lineAt = (s: number) => (s < 0 ? 0.01 * WAVE * s : 0.01 * sin(WAVE * s))
const slopeAt = (s: number) => 0.01 * WAVE * (s < 0 ? 1 : cos(WAVE * s))
/** The turn of the spine from upright. Forward is above zero. */
const leanAt = (s: number) => atan(slopeAt(s))
const BONES = 10
const middleOf = (bone: number) => DISC / 2 + (PITCH - DISC) / 2 + bone * PITCH

/** The place along the spine that a point belongs to, and how far in front of it the point lies. */
function besides(x: number, y: number): [number, number] {
  let s = y
  for (let i = 0; i < 6; i++) {
    const a = leanAt(s)
    s += ((x - lineAt(s)) * sin(a) + (y - s) * cos(a)) * 0.9 * cos(a)
  }
  const a = leanAt(s)
  return [s, (x - lineAt(s)) * cos(a) - (y - s) * sin(a)]
}

// Tables of the bent and pressed spine. In one, only the discs bend, and in the other all of the lower back does
const FROM = -0.1
const TO = 0.22
const COUNT = 3200
interface Line {
  x: Float64Array
  y: Float64Array
  turn: Float64Array
}
function bentLine(bent: number, pressed: number, discsOnly: boolean): Line {
  const made: Line = {
    x: new Float64Array(COUNT + 1),
    y: new Float64Array(COUNT + 1),
    turn: new Float64Array(COUNT + 1),
  }
  const ds = (TO - FROM) / COUNT
  const last = (BEND.joints - 1) * PITCH
  let [x, y, extra] = [lineAt(FROM), FROM, 0]
  for (let i = 0; i <= COUNT; i++) {
    const s = FROM + i * ds
    made.x[i] = x
    made.y[i] = y
    made.turn[i] = leanAt(s) + extra * bent
    const near = abs(s - round(s / PITCH) * PITCH) < DISC / 2 && s > -PITCH / 2
    const inSpan = s > -PITCH / 2 && s < last + PITCH / 2
    if (discsOnly ? near && inSpan : inSpan)
      extra += (BEND.angle * ds) / (BEND.joints * (discsOnly ? DISC : PITCH))
    const thin = discsOnly ? (near ? SQUASH : 0) : s > -PITCH / 2 ? (SQUASH * DISC) / PITCH : 0
    const long = (ds * (1 - thin * pressed)) / cos(leanAt(s))
    x += sin(made.turn[i]!) * long
    y += cos(made.turn[i]!) * long
  }
  // Below the lowest disc, nothing moves
  const zero = round((0 - FROM) / ds)
  const [dx, dy] = [made.x[zero]!, made.y[zero]!]
  for (let i = 0; i <= COUNT; i++) {
    made.x[i]! -= dx
    made.y[i]! -= dy
  }
  return made
}
const onLine = (line: Line, s: number, front: number): [number, number, number] => {
  const at = min(COUNT - 1, max(0, ((s - FROM) / (TO - FROM)) * COUNT))
  const i = Math.floor(at)
  const mix = (row: Float64Array) => row[i]! + (row[i + 1]! - row[i]!) * (at - i)
  const turn = mix(line.turn)
  return [mix(line.x) + cos(turn) * front, mix(line.y) - sin(turn) * front, turn]
}
const SOFT = SHAPES.map(({ bent, pressed }) => bentLine(bent, pressed, false))
const JOINTED = SHAPES.map(({ bent, pressed }) => bentLine(bent, pressed, true))
/** Moves a point of the soft body with the spine. */
const soft = (line: Line) => (p: Vector3) => {
  const [s, front] = besides(p.x, p.y)
  const [x, y] = onLine(line, s, front)
  return p.set(x, y, p.z)
}

// --- The outline of the trunk, from the hips to the chest ---
const backAt = (y: number) => lineAt(y) - 0.0425 - 0.012 * ease(0.0, -0.045, y) - 0.004 * ease(0.1, 0.16, y)
const frontAt = (y: number) =>
  0.056 + 0.006 * ease(-0.05, 0.0, y) - 0.006 * ease(0.02, 0.09, y) + 0.004 * ease(0.1, 0.15, y)
const wideAt = (y: number) => 0.069 + 0.015 * ease(0.05, -0.035, y) + 0.009 * ease(0.07, 0.14, y)
const FAT = 0.0055
const SKIN = 0.0014
/** Like an ellipse, but fuller, so that the back is rather flat. */
const POWER = 2.4
const trunk =
  (deep: number): Solid =>
  (x, y, z) => {
    const [b, f] = [backAt(y) + deep, frontAt(y) - deep]
    const [a, w] = [(f - b) / 2, wideAt(y) - deep]
    const far = (abs((x - (b + f) / 2) / a) ** POWER + abs(z / w) ** POWER) ** (1 / POWER)
    return (far - 1) * min(a, w) * 0.85
  }

export function build(tier: Tier): StudySource {
  /** Picks a number by tier. */
  const by = (low: number, medium: number, high: number) => ({ low, medium, high })[tier]
  /** Between solids that touch. The light copy has large triangles, so it needs more room. */
  const GAP = by(0.0012, 0.0005, 0.0004)
  const bodies: Body[] = []
  const body = (part: string, name: string, more: Partial<Body> = {}) => {
    const made: Body = { part, name, pieces: [], ...more }
    bodies.push(made)
    return (geometry: BufferGeometry, surface: Surface, color: number, piece: Partial<Piece> = {}) =>
      void made.pieces.push({ geometry, surface, color, ...piece })
  }
  const morphs = SOFT.slice(1).map(soft)

  // --- Skin and fat: closed rings around the trunk ---
  const ring = (inner: number, outer: number) => {
    const rows = by(12, 34, 80)
    const at = (i: number) => TRUNK.from + ((TRUNK.to - TRUNK.from) * i) / rows
    const line: Vector2[] = []
    for (let i = 0; i <= rows; i++) line.push(new Vector2(1, at(i)))
    for (let i = rows; i >= 0; i--) line.push(new Vector2(2, at(i)))
    line.push(line[0]!.clone())
    const made = new LatheGeometry(line, by(20, 56, 128), PI)
    const place = made.getAttribute('position')
    for (let i = 0; i < place.count; i++) {
      const [x, y, z] = [place.getX(i), place.getY(i), place.getZ(i)]
      const r = hypot(x, z)
      const deep = r > 1.5 ? inner : outer
      const [b, f] = [backAt(y) + deep, frontAt(y) - deep]
      const full = (abs(x / r) ** POWER + abs(z / r) ** POWER) ** (-1 / POWER)
      place.setXYZ(i, (b + f) / 2 + (((f - b) / 2) * x * full) / r, y, ((wideAt(y) - deep) * z * full) / r)
    }
    made.computeVertexNormals()
    return made
  }
  const skin = body('skin', 'skin', { morphs })
  skin(ring(SKIN, 0), 'skin', COLORS.skin, { smooth: true })
  skin(ring(FAT, SKIN + GAP), 'fat', 0xeac36c, { smooth: true })

  // --- The spine ---
  /** A block around the middle of the spine: how far a point is from it, seen from the place `s` of the line. */
  const block =
    (s: number, deep: number, wide: number, high: number, soft: number, front = 0): Solid =>
    (x, y, z) => {
      const a = leanAt(s)
      const [dx, dy] = [x - lineAt(s), y - s]
      const [ahead, up] = [dx * cos(a) - dy * sin(a) - front, dx * sin(a) + dy * cos(a)]
      const round = (hypot(ahead / deep, (z - MIDDLE) / wide) - 1) * min(deep, wide)
      const [p, q] = [round + soft, abs(up) - high + soft]
      return min(max(p, q), 0) + hypot(max(p, 0), max(q, 0)) - soft
    }
  /** A place seen from the middle of a bone: in front of it, above it, and to its side. */
  const spot = (bone: number, front: number, up: number, side: number): At => {
    const s = middleOf(bone)
    const a = leanAt(s)
    return [lineAt(s) + cos(a) * front + sin(a) * up, s - sin(a) * front + cos(a) * up, MIDDLE + side]
  }
  const HALF = (PITCH - DISC) / 2
  const top = half([0, TRUNK.to, 0], [0, 1, 0])
  const bottom = half([0, TRUNK.from, 0], [0, -1, 0])
  /** On the light copy the spike is a shape of its own. The uppermost bone is cut off, so it has none. */
  const hasPlate = (i: number) => tier === 'low' && i < BONES - 1
  const boneOf = (i: number, spiked = true): Solid => {
    // The bones get larger toward the hips, because they carry more
    const size = 1 - 0.02 * i
    const more = by(0.0005, 0, 0)
    const front = block(middleOf(i), 0.0092 * size, 0.0124 * size, HALF - GAP / 2, 0.0014)
    const sides = [-1, 1].flatMap((side) => [
      cone(
        spot(i, -0.006, 0.002, side * 0.0088),
        0.0026 + more,
        spot(i, -0.0185, 0.002, side * 0.0096),
        0.0025 + more,
      ),
      cone(
        spot(i, -0.0195, 0.0052, side * 0.0098),
        0.0029 + more,
        spot(i, -0.0195, -0.0048, side * 0.0098),
        0.0029 + more,
      ),
      cone(
        spot(i, -0.0195, 0.0, side * 0.0092),
        0.0029 + more,
        spot(i, -0.0238, -0.0015, 0),
        0.0028 + more,
      ),
      cone(
        spot(i, -0.018, 0.0015, side * 0.0098),
        0.0024 + more,
        spot(i, -0.0205, 0.0025 + more, side * 0.021),
        0.0017 + more,
      ),
    ])
    // The spike is an upright plate. Farther up, it points more steeply down
    const slope = 0.001 + 0.0006 * i
    const end = -0.0345 * size
    const spine = melt(
      0.002,
      cone(spot(i, -0.0238, 0.0008, 0), 0.0022 + more, spot(i, end, 0.0008 - slope, 0), 0.0023 + more),
      cone(spot(i, -0.0238, -0.0025, 0), 0.0022 + more, spot(i, end, -0.0035 - slope, 0), 0.0023 + more),
    )
    const whole = melt(0.0016, front, ...sides, ...(spiked ? [spine] : []))
    return i === BONES - 1 ? both(whole, top) : whole
  }
  const bones = Array.from({ length: BONES }, (_, i) => boneOf(i))
  /** The spike of a bone on the light copy. With so few triangles, a melted plate this thin would get holes. */
  const spikeOf = (i: number): BufferGeometry => {
    const [from, to] = [0.021, 0.0365 * (1 - 0.02 * i)]
    const slope = 0.001 + 0.0006 * i
    const plate = new CylinderGeometry(1, 1, 1, 6, 1).rotateZ(PI / 2)
    const place = plate.getAttribute('position')
    for (let n = 0; n < place.count; n++) {
      const part = 0.5 - place.getX(n)
      const up = -0.0011 - (slope + 0.0004) * part + place.getY(n) * 0.0042
      const [x, y, z] = spot(i, -(from + (to - from) * part), up, place.getZ(n) * 0.0027)
      place.setXYZ(n, x, y, z)
    }
    plate.computeVertexNormals()
    return plate
  }
  /** Which bone a point belongs to. */
  const ownerOf = (p: Vector3) => {
    let [best, near] = [0, Infinity]
    bones.forEach((bone, i) => {
      const far = bone(p.x, p.y, p.z)
      if (far < near) [best, near] = [i, far]
    })
    return best
  }
  /** A bone does not change its shape. It moves as a whole with the discs above and below. */
  const stiff = (line: Line) => (p: Vector3) => {
    const s = middleOf(ownerOf(p))
    const a = leanAt(s)
    const [dx, dy] = [p.x - lineAt(s), p.y - s]
    const [front, up] = [dx * cos(a) - dy * sin(a), dx * sin(a) + dy * cos(a)]
    const [x, y, turn] = onLine(line, s, front)
    return p.set(x + sin(turn) * up, y + cos(turn) * up, p.z)
  }
  const spineBox = new Box3(new Vector3(-0.06, -0.012, -0.032), new Vector3(0.026, 0.186, 0.026))
  const vertebrae = body('vertebrae', 'vertebrae', { morphs: JOINTED.slice(1).map(stiff) })
  vertebrae(
    surfaceOf(
      any(...bones.map((bone, i) => (hasPlate(i) ? boneOf(i, false) : bone))),
      spineBox,
      by(0.0013, 0.00105, 0.0008),
      by(1720, 11500, 48000),
    ),
    'bone',
    COLORS.bone,
    { smooth: true },
  )
  bones.forEach((_, i) => {
    if (hasPlate(i)) vertebrae(spikeOf(i), 'bone', COLORS.bone, { smooth: true })
  })

  // --- The bone below the spine, and the hip bones on both sides ---
  const sacrum = both(
    melt(
      0.004,
      block(-0.0095, 0.0092, 0.0135, HALF - GAP / 2, 0.0014),
      cone([-0.006, -0.012, MIDDLE - 0.012], 0.0075, [-0.0125, -0.03, MIDDLE - 0.007], 0.0062),
      cone([-0.006, -0.012, MIDDLE + 0.012], 0.0075, [-0.0125, -0.03, MIDDLE + 0.007], 0.0062),
      cone([-0.0125, -0.03, MIDDLE], 0.007, [-0.021, -0.05, MIDDLE], 0.0045),
      cone([-0.021, -0.05, MIDDLE], 0.0045, [-0.0195, -0.06, MIDDLE], 0.0026),
    ),
    bottom,
  )
  const wings = [-1, 1].map((side) =>
    melt(
      0.012,
      egg([0.001, -0.01, side * 0.047], [0.029, 0.026, 0.0052]),
      cone([-0.018, -0.014, MIDDLE + side * 0.0225], 0.0058, [-0.014, -0.01, side * 0.046], 0.005),
      egg([0.004, -0.045, side * 0.045], [0.021, 0.034, 0.0085]),
    ),
  )
  const hips = any(sacrum, both(without(any(...wings), GAP, sacrum), bottom))
  body('hip-bones', 'hip-bones')(
    surfaceOf(
      hips,
      new Box3(new Vector3(-0.06, -0.07, -0.075), new Vector3(0.06, 0.03, 0.075)),
      by(0.0026, 0.0017, 0.0012),
      by(380, 4500, 18000),
    ),
    'bone',
    COLORS.hip,
    { smooth: true },
  )

  // --- Discs: a tough ring, and a jelly core that is pushed back when the spine bends ---
  const discs = Array.from({ length: BONES }, (_, i) => i * PITCH)
  const sizeOf = (i: number) => 1 - 0.02 * i
  const cores = discs.map((s, i) => {
    const a = leanAt(s)
    const at: At = [lineAt(s) - cos(a) * 0.001, s + sin(a) * 0.001, MIDDLE + 0.0005]
    // Close enough to a flat egg along the disc
    return block(s, 0.0048 * sizeOf(i), 0.0078 * sizeOf(i), 0.00165, 0.0016, at[0] - lineAt(s))
  })
  const rings = discs.map((s, i) =>
    without(
      block(s, 0.0091 * sizeOf(i), 0.0122 * sizeOf(i), DISC / 2 - GAP / 2, 0.0008),
      by(0.0003, 0.00012, 0.0001),
      cores[i]!,
    ),
  )
  /** A pressed disc gets wider, and in a bent one the core moves back. */
  const pressedDisc = (i: number) => (p: Vector3) => {
    const [s, front] = besides(p.x, p.y)
    const { bent, pressed } = SHAPES[i]!
    const near = min(BONES - 1, max(0, round(s / PITCH)))
    const bends = near < BEND.joints ? bent : 0
    const wide = 1 + 0.07 * pressed
    // The core pushes the inner part of the ring back, and the rim stays in its place
    const back = 0.0021 * (1 - ease(0.7, 1, hypot(front / 0.0091, (p.z - MIDDLE) / 0.0122)))
    const [x, y] = onLine(JOINTED[i]!, s, front * wide - back * bends)
    return p.set(x, y, MIDDLE + (p.z - MIDDLE) * wide)
  }
  const discBox = new Box3(new Vector3(-0.024, -0.006, -0.02), new Vector3(0.024, 0.176, 0.012))
  const discMorphs = SHAPES.slice(1).map((_, i) => pressedDisc(i + 1))
  body('discs', 'discs', { morphs: discMorphs })(
    surfaceOf(any(...rings), discBox, by(0.0011, 0.0007, 0.0005), by(950, 6500, 28000)),
    'membrane',
    COLORS.disc,
    { smooth: true },
  )
  body('jelly', 'jelly', { morphs: discMorphs })(
    surfaceOf(any(...cores), discBox, by(0.001, 0.0006, 0.00045), by(300, 3600, 13000)),
    'plastic',
    COLORS.jelly,
    { smooth: true },
  )

  // --- Nerves: a bundle behind the discs. At each disc, one leaves on each side ---
  const nerves = body('nerves', 'nerves', { morphs })
  const rail = (s: number, front: number, side: number): Place => {
    const a = leanAt(s)
    return [lineAt(s) + cos(a) * front, s - sin(a) * front, MIDDLE + side]
  }
  const steps = by(11, 40, 80)
  const [lowest, highest] = [-0.03, TRUNK.to - 0.0045]
  nerves(
    limb(
      Array.from({ length: steps + 1 }, (_, i): Place => {
        const s = lowest + ((highest - lowest) * i) / steps
        return rail(s, -0.0143 + 0.004 * ease(-0.005, -0.03, s), 0)
      }),
      (t: number) => 0.0014 + 0.0026 * ease(0, 0.25, t),
      by(7, 14, 24),
    ),
    'vessel',
    COLORS.nerve,
  )
  for (let i = 0; i < BONES; i++)
    for (const side of [-1, 1])
      nerves(
        limb(
          [
            rail(i * PITCH + 0.004, -0.0143, side * 0.003),
            rail(i * PITCH + 0.0012, -0.0138, side * 0.0065),
            rail(i * PITCH - 0.001, -0.0125, side * 0.011),
            rail(i * PITCH - 0.0045, -0.0095, side * 0.0165),
          ],
          0.0012,
          by(4, 8, 14),
        ),
        'vessel',
        COLORS.nerve,
      )

  // --- Muscles of the back, and the rest of the trunk ---
  const inner = trunk(FAT + by(0.0034, 0.002, 0.0012))
  const canal: Solid = (x, y, z) => {
    const [, front] = besides(x, y)
    return hypot(front + 0.0143, z - MIDDLE) - 0.0062
  }
  const column: Solid = (x, y, z) => {
    const [, front] = besides(x, y)
    return hypot(front, (z - MIDDLE) * 0.76) - 0.0102
  }
  // The large triangles of the light copy would cut through the bones, so there the muscles stay farther away.
  const room = grown(
    any(...bones, hips, canal, both(column, half([0, -0.012, 0], [0, -1, 0]))),
    by(0.0027, 0.0004, 0.0004),
  )
  /** Behind the spine, and up to a hand's width to both sides. */
  const behind: Solid = (x, y, z) => {
    const [, front] = besides(x, y)
    return max(front + 0.0165, abs(z - MIDDLE) - 0.043) * 0.9
  }
  const ends = both(top, bottom)
  const box = new Box3(new Vector3(-0.09, -0.072, -0.09), new Vector3(0.075, 0.186, 0.09))
  const step = by(0.0042, 0.0026, 0.0019)
  body('back-muscles', 'back-muscles', { morphs })(
    surfaceOf(
      both(inner, behind, without(ends, GAP, room)),
      box,
      by(0.003, 0.002, 0.0015),
      by(700, 6500, 26000),
    ),
    'muscle',
    COLORS.muscle,
    { smooth: true },
  )
  body('belly', 'belly', { morphs })(
    surfaceOf(
      both(inner, (x, y, z) => GAP - behind(x, y, z), without(ends, GAP, room)),
      box,
      step,
      by(600, 5400, 18000),
    ),
    'glass',
    COLORS.belly,
    { smooth: true },
  )

  // --- The load, and an arrow for its weight ---
  const BOX = { wide: 0.105, high: 0.058, deep: 0.1 }
  const load = body('load', 'load')
  load(new BoxGeometry(BOX.wide, BOX.high, BOX.deep), 'paint', COLORS.box)
  load(
    new BoxGeometry(BOX.wide + 0.0008, 0.0006, 0.014).translate(0, BOX.high / 2 + 0.0002, 0),
    'paint',
    COLORS.tape,
  )
  load(
    new BoxGeometry(0.0006, 0.018, 0.014).translate(BOX.wide / 2 + 0.0002, BOX.high / 2 - 0.009, 0),
    'paint',
    COLORS.tape,
  )
  /** One weight of the load, as the length of an arrow. */
  const UNIT = 0.0135
  const sides = by(10, 24, 40)
  const tip = (r: number, long: number) => new ConeGeometry(r, long, sides).rotateX(PI)
  body('weight', 'weight', { unshaded: true })(
    new CylinderGeometry(0.0034, 0.0034, UNIT, sides).translate(0, -UNIT / 2, 0),
    'paint',
    COLORS.weight,
  )
  body('weight', 'weight-tip', { unshaded: true })(
    tip(0.0075, 0.011).translate(0, -UNIT - 0.0055, 0),
    'paint',
    COLORS.weight,
  )
  // The pull of the muscles: a stack of such weights
  for (let i = 0; i < REACH.bent; i++)
    body('pull', `pull-${i}`, { unshaded: true })(
      new CylinderGeometry(0.0034, 0.0034, UNIT, sides).translate(0, -UNIT / 2, 0),
      'paint',
      i % 2 ? COLORS.pullLight : COLORS.pull,
    )
  body('pull', 'pull-tip', { unshaded: true })(
    tip(0.0058, 0.011).translate(0, -0.0055, 0),
    'paint',
    COLORS.pull,
  )

  // --- The distances, counted in steps as long as the one from the disc to the muscle ---
  const BAR = 0.0028
  const FRONT = 0.0055
  const ruler = (name: string, color: number) =>
    body('distance', name, { unshaded: true })(
      new BoxGeometry(ARM - 0.0006, BAR, BAR).translate(ARM / 2, 0, 0),
      'paint',
      color,
    )
  ruler('step-back', COLORS.near)
  for (let i = 0; i < REACH.bent; i++) ruler(`step-${i}`, i % 2 ? COLORS.odd : COLORS.even)
  body('distance', 'plumb', { unshaded: true })(
    new CylinderGeometry(0.0009, 0.0009, 1, by(6, 10, 16)).translate(0, -0.5, 0),
    'paint',
    COLORS.near,
  )
  const pivot = body('distance', 'pivot', { unshaded: true })
  pivot(new SphereGeometry(0.0042, by(10, 20, 32), by(6, 14, 22)), 'paint', COLORS.near)

  // --- The lift: a hook and two straps ---
  const aid = body('lift', 'lift')
  const HOOK = 0.062
  aid(
    new CylinderGeometry(0.0055, 0.0055, 0.03, sides).translate(0, HOOK + 0.033, 0),
    'machined',
    COLORS.metal,
  )
  aid(new CylinderGeometry(0.011, 0.011, 0.016, sides).translate(0, HOOK + 0.017, 0), 'paint', COLORS.strap)
  aid(
    new TorusGeometry(0.0085, 0.0026, by(6, 12, 18), by(12, 28, 44)).translate(0, HOOK, 0),
    'machined',
    COLORS.metal,
  )
  for (const side of [-1, 1]) {
    const [from, to] = [
      new Vector3(0, HOOK - 0.0085, 0),
      new Vector3((side * BOX.wide) / 2, BOX.high / 2, 0),
    ]
    const way = to.clone().sub(from)
    aid(
      new BoxGeometry(0.0022, way.length() + 0.002, 0.014)
        .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
        .translate(...from.clone().addScaledVector(way, 0.5).toArray()),
      'rubber',
      COLORS.strap,
    )
    aid(
      new BoxGeometry(0.0022, BOX.high + 0.002, 0.014).translate(side * (BOX.wide / 2 + 0.0014), 0, 0),
      'rubber',
      COLORS.strap,
    )
  }
  aid(
    new BoxGeometry(BOX.wide + 0.005, 0.0022, 0.014).translate(0, -BOX.high / 2 - 0.0014, 0),
    'rubber',
    COLORS.strap,
  )

  // --- Motion ---
  /** Where the arrow of the muscle begins, along the spine. */
  const START = 0.137
  const sized = (n: number) => new Vector3(1, 1, 1).multiplyScalar(max(n, 1e-3))
  const pose = (phase: number): Record<string, Pose> => {
    const weights = shapesAt(phase)
    const morph: Pose = { morphs: weights }
    const made: Record<string, Pose> = {}
    for (const name of ['skin', 'vertebrae', 'discs', 'jelly', 'nerves', 'back-muscles', 'belly'])
      made[name] = morph

    const reach = reachAt(phase)
    const aidDown = aidAt(phase)
    const at = new Vector3(reach * ARM, heightAt(phase), 0)
    made['load'] = { position: at }
    const under = at.clone().add(new Vector3(0, -BOX.high / 2, 0))
    const own = 1 - liftAt(phase)
    const edge = under.clone().add(new Vector3(0, 0, BOX.deep / 2 - 0.004))
    made['weight'] = { position: edge }
    made['weight-tip'] = { position: edge }
    made['lift'] = {
      position: at.clone().add(new Vector3(0, 0.05 * (1 - aidDown), 0)),
      scale: sized(aidDown),
    }

    // The muscle pulls down, along the back. The arrow begins high up, and each piece follows the line of the muscle
    const place = placeAt(phase)
    const shape = min(SHAPES.length - 2, Math.floor(place))
    const muscleAt = (s: number) => {
      const [ax, ay] = onLine(SOFT[shape]!, s, -ARM)
      const [bx, by] = onLine(SOFT[shape + 1]!, s, -ARM)
      const share = place - shape
      return new Vector3(ax + (bx - ax) * share, ay + (by - ay) * share, FRONT)
    }
    /** From a place on the muscle, down by a length: where the next piece begins. */
    const next = (s: number, long: number) => {
      let step = long
      for (let i = 0; i < 4; i++) step *= long / muscleAt(s).distanceTo(muscleAt(s - step))
      return s - step
    }
    const downward = new Vector3(0, -1, 0)
    const pull = pullAt(phase)
    let from = START
    for (let i = 0; i < REACH.bent; i++) {
      const to = next(from, UNIT)
      const share = min(1, max(0, pull - i))
      const wide = share > 0.01 ? 1 : 1e-3
      const [a, b] = [muscleAt(from), muscleAt(to)]
      const rotation = new Quaternion().setFromUnitVectors(downward, b.clone().sub(a).normalize())
      made[`pull-${i}`] = { position: a, rotation, scale: new Vector3(wide, max(share, 1e-3), wide) }
      if (pull >= i && pull <= i + 1)
        made['pull-tip'] = { position: a.clone().lerp(b, share), rotation, scale: sized(min(1, pull)) }
      from = to
    }

    const zero = new Vector3(0, 0, FRONT)
    made['pivot'] = { position: zero, scale: sized(own) }
    made['step-back'] = {
      position: new Vector3(-ARM, 0, FRONT),
      scale: new Vector3(max(own, 1e-3), max(own, 1e-3), max(own, 1e-3)),
    }
    for (let i = 0; i < REACH.bent; i++) {
      const share = own * min(1, max(0, reach - i))
      const thick = share > 0.01 ? 1 : 1e-3
      made[`step-${i}`] = {
        position: new Vector3(i * ARM, 0, FRONT),
        scale: new Vector3(max(share, 1e-3), thick, thick),
      }
    }
    // From the bar up to the box, or down to it
    const gap = at.y
    made['plumb'] = {
      position: new Vector3(at.x, max(gap, 0), FRONT),
      scale: new Vector3(own > 0.01 ? own : 1e-3, max(abs(gap) * own, 1e-3), own > 0.01 ? own : 1e-3),
    }
    return made
  }
  return { bodies, pose, frames: by(96, 192, 192) }
}
