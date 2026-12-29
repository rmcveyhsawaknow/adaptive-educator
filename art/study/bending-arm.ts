// A left arm that bends at the elbow, with its bones, muscles and skin. The shapes come from bending-arm.bin.gz, which
// bending-arm-source.ts makes. The bones of the forearm and the hand turn around the elbow. What is soft follows them:
// near the elbow it is squeezed in front and stretched behind, and the muscles of the upper arm get shorter and thicker
// or longer and thinner while their tendons keep their length.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'
import type { Body, Piece, Pose, StudySource, Tier } from './kit.ts'
import {
  backAt,
  BEND,
  bentAt,
  bulgeAt,
  FOREARM,
  frontAt,
  HINGE,
  MOUNT,
  SHAFT,
  SHAPES,
  shapesAt,
  shareAt,
  stillAt,
  swellAt,
} from './bending-arm-motion.ts'
import { eased, type Mesh } from './human-body-muscles.ts'
import { COLORS, geometryOf, compact, lighter, pieces, stored, walled } from './human-body.ts'

/** Of the real size, so that the arm stands on a table and is about 45 centimeters tall. */
export const SCALE = 0.6
/** The outer side of the arm faces the learner, with the front of the arm to the left. */
const [FACE, TABLE] = [new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2), 0.7]
const shown = (at: Vector3) =>
  at
    .sub(new Vector3(HINGE.at[0], TABLE, HINGE.at[2]))
    .multiplyScalar(SCALE)
    .applyQuaternion(FACE)
const PLACE = new Matrix4()
  .makeRotationFromQuaternion(FACE)
  .scale(new Vector3(SCALE, SCALE, SCALE))
  .multiply(new Matrix4().makeTranslation(-HINGE.at[0], -TABLE, -HINGE.at[2]))
/** From the lengths of the model back to those of the arm */
export const real = (at: Vector3) =>
  at
    .applyQuaternion(FACE.clone().invert())
    .divideScalar(SCALE)
    .add(new Vector3(HINGE.at[0], TABLE, HINGE.at[2]))

const CENTER = new Vector3(...HINGE.at)
/** Along the hinge to the outer side, up the arm, and to the front */
const SIDE = new Vector3(...HINGE.along).normalize()
const UP = new Vector3(...SHAFT).addScaledVector(SIDE, -SIDE.dot(new Vector3(...SHAFT))).normalize()
const FRONT = SIDE.clone().cross(UP)

/** A place as seen from the hinge: along it, how far from it, and the angle from the upper arm over the front. */
interface Spot {
  side: number
  far: number
  angle: number
}
export const spotOf = (at: Vector3): Spot => {
  const from = at.clone().sub(CENTER)
  const [up, front] = [from.dot(UP), from.dot(FRONT)]
  return { side: from.dot(SIDE), far: Math.hypot(up, front), angle: Math.atan2(front, up) }
}
const placeOf = ({ side, far, angle }: Spot) =>
  CENTER.clone()
    .addScaledVector(SIDE, side)
    .addScaledVector(UP, far * Math.cos(angle))
    .addScaledVector(FRONT, far * Math.sin(angle))
/** The same angle, counted from the forearm around the back of the elbow. */
const behind = (angle: number) => {
  const full = 2 * Math.PI
  return angle + full * Math.ceil((FOREARM - angle) / full)
}
/** Turns with the forearm. */
export const turned = (at: Vector3, bent: number) =>
  at
    .clone()
    .sub(CENTER)
    .applyAxisAngle(SIDE, -bent * BEND)
    .add(CENTER)

/** How much of the turn of the forearm a soft point makes. */
export function turnAt(at: Vector3): number {
  const { far, angle } = spotOf(at)
  return shareAt(angle) * stillAt(far * Math.cos(angle))
}
/** Where a soft point goes when the elbow is bent by this share. */
export function soft(at: Vector3, bent: number, swell = 1): Vector3 {
  const { side, far, angle } = spotOf(at)
  const share = turnAt(at)
  return placeOf({
    side,
    far: far * (1 + swellAt(angle) * stillAt(far * Math.cos(angle)) * bent * swell),
    angle: angle - share * BEND * bent,
  })
}

/** A muscle of the upper arm that pulls at the forearm. */
interface Pull {
  /** How long the tendon at the lower end is, and how much of the upper end keeps its length too, in meters. */
  tendon: number
  top: number
  /** On which side its line runs, from which its thickness is counted. */
  line: 'front' | 'back' | 'middle'
  /** For a muscle behind the arm: its lower end stays on the bone. */
  isBehind?: boolean
}
const PULLS: Record<string, Pull> = {
  biceps: { tendon: 0.075, top: 0.09, line: 'back' },
  brachialis: { tendon: 0.035, top: 0.03, line: 'middle' },
  triceps: { tendon: 0.05, top: 0.05, line: 'front', isBehind: true },
}
const ROWS = 40

/** How often the line of a muscle in front is evened out at the full bend, because a muscle that pulls is a tight string. */
const TAUT = 60
function taut(line: Vector3[], rounds: number): Vector3[] {
  for (let round = 0; round < rounds; round++)
    line = line.map((one, i) =>
      i && i < line.length - 1
        ? line[i - 1]
            .clone()
            .add(line[i + 1])
            .addScaledVector(one, 2)
            .divideScalar(4)
        : one,
    )
  return line
}

/** How a muscle moves when the elbow bends: its line bends, and what lies around the line slides along it. */
export function pullOf(mesh: Mesh, { tendon, top, line, isBehind }: Pull) {
  // The line, row by row from the upper end to the lower one.
  const spots: Vector3[] = []
  for (let i = 0; i < mesh.places.length; i += 3) spots.push(new Vector3().fromArray(mesh.places, i))
  const height = (at: Vector3) => at.clone().sub(CENTER).dot(UP)
  const heights = spots.map(height)
  const [low, high] = [Math.min(...heights), Math.max(...heights)]
  const step = (high - low) / (ROWS - 1)
  let rows = Array.from({ length: ROWS }, (_, row) => {
    const at = high - row * step
    const near = spots.filter((_, i) => Math.abs(heights[i] - at) < step * 1.2)
    const middle = near.reduce((sum, one) => sum.add(one), new Vector3()).divideScalar(near.length)
    const depths = near.map((one) => one.clone().sub(CENTER).dot(FRONT))
    const depth = middle.clone().sub(CENTER).dot(FRONT)
    const goal = line === 'middle' ? depth : line === 'back' ? Math.min(...depths) : Math.max(...depths)
    return middle.addScaledVector(FRONT, goal - depth).addScaledVector(UP, at - height(middle))
  })
  for (let round = 0; round < 6; round++)
    rows = rows.map((one, i) =>
      i && i < ROWS - 1
        ? one
            .clone()
            .multiplyScalar(2)
            .add(rows[i - 1])
            .add(rows[i + 1])
            .divideScalar(4)
        : one,
    )
  const end = spotOf(rows.at(-1)!)
  /** The line at this bend */
  const lineAt = (bent: number) => {
    if (!isBehind)
      return taut(
        rows.map((row) => soft(row, bent, 0)),
        Math.round(TAUT * bent),
      )
    // It winds around the back of the elbow, and its end stays on the tip of the bone behind the elbow.
    return rows.map((row) => {
      const spot = spotOf(row)
      const [from, tip] = [behind(spot.angle), behind(end.angle)]
      const share = 1 - eased((from - tip - 0.12) / (2 * Math.PI - 0.2 - tip - 0.12))
      return placeOf({ ...spot, angle: spot.angle - share * BEND * bent })
    })
  }
  const lengths = (list: readonly Vector3[]) => {
    const sums = [0]
    for (let i = 1; i < list.length; i++) sums.push(sums[i - 1] + list[i].distanceTo(list[i - 1]))
    return sums
  }
  const rest = lengths(rows)
  const cached = new Map<number, { line: Vector3[]; sums: number[] }>()
  const bentLine = (bent: number) => {
    if (!cached.has(bent)) {
      const made = lineAt(bent)
      cached.set(bent, { line: made, sums: lengths(made) })
    }
    return cached.get(bent)!
  }
  /** The place on a line and the angle of the line there, by the length from the upper end */
  const on = (list: readonly Vector3[], sums: readonly number[], length: number) => {
    let i = sums.findIndex((sum) => sum > length)
    i = i === -1 ? ROWS - 1 : Math.max(1, i)
    const t = (length - sums[i - 1]) / (sums[i] - sums[i - 1])
    const angle = (k: number) => {
      const [from, to] = [list[Math.max(0, k - 1)], list[Math.min(ROWS - 1, k + 1)]]
      const way = to.clone().sub(from)
      return Math.atan2(way.dot(FRONT), way.dot(UP))
    }
    const [a, b] = [angle(i - 1), angle(i)]
    const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a))
    return {
      place: list[i - 1].clone().lerp(list[i], t),
      angle: a + turn * Math.min(1, Math.max(0, t)),
    }
  }
  /** How long the belly of the muscle is at this bend, as a share of its length in the hanging arm. */
  const share = (bent: number) => {
    const whole = rest.at(-1)! - tendon - top
    return (bentLine(bent).sums.at(-1)! - tendon - top) / whole
  }
  const move = (at: Vector3, bent: number): Vector3 => {
    const row = (high - height(at)) / step
    const k = Math.min(ROWS - 2, Math.max(0, Math.floor(row)))
    const length = rest[k] + (rest[k + 1] - rest[k]) * (row - k)
    const { line: list, sums } = bentLine(bent)
    const belly = [top, rest.at(-1)! - tendon] as const
    const inBelly = Math.min(belly[1], Math.max(belly[0], length)) - belly[0]
    const slid = length - inBelly * (1 - share(bent))
    const [before, after] = [on(rows, rest, length), on(list, sums, slid)]
    const t = inBelly / (belly[1] - belly[0])
    // As much flesh as before: what gets shorter gets thicker.
    const thick = 1 + (1 / Math.sqrt(share(bent)) - 1) * eased(t / 0.25) * eased((1 - t) / 0.25)
    return at
      .clone()
      .sub(before.place)
      .multiplyScalar(thick)
      .applyAxisAngle(SIDE, after.angle - before.angle)
      .add(after.place)
  }
  return { move, share }
}

/**
 * The outer side of the skin. With few triangles its corners cut in deeper, so it stands off a little. It has points
 * right on the line where it is divided in two.
 */
export const outerSkin = (whole: Mesh, tier: Tier): Mesh =>
  divided(
    raised(lighter(whole, SHARES[tier].skin), tier === 'low' ? 0.004 : 0.001),
    (at) => turnAt(at) - 0.5,
  )

/** The same surface, with new points wherever `field` is zero on an edge. */
function divided({ places, index }: Mesh, field: (at: Vector3) => number): Mesh {
  const all = [...places]
  const at = (i: number) => new Vector3().fromArray(all, i * 3)
  const isIn = Array.from({ length: places.length / 3 }, (_, i) => field(at(i)) > 0)
  const edges = new Map<string, number>()
  const between = (a: number, b: number) => {
    const key = `${Math.min(a, b)},${Math.max(a, b)}`
    if (!edges.has(key)) {
      let [low, high] = isIn[a] ? [at(b), at(a)] : [at(a), at(b)]
      for (let round = 0; round < 24; round++) {
        const middle = low.clone().lerp(high, 0.5)
        if (field(middle) > 0) high = middle
        else low = middle
      }
      edges.set(key, all.length / 3)
      all.push(...low.toArray())
    }
    return edges.get(key)!
  }
  const made: number[] = []
  for (let i = 0; i < index.length; i += 3) {
    const own = [index[i], index[i + 1], index[i + 2]]
    // The corner that lies alone on its side comes first.
    const alone = own.findIndex((one, k) => own.every((other, j) => j === k || isIn[other] !== isIn[one]))
    if (alone === -1) made.push(...own)
    else {
      const [a, b, c] = [own[alone], own[(alone + 1) % 3], own[(alone + 2) % 3]]
      const [ab, ac] = [between(a, b), between(a, c)]
      made.push(a, ab, ac, ab, b, c, ab, c, ac)
    }
  }
  return { places: Float32Array.from(all), index: Uint32Array.from(made) }
}

/** The open edge of the skin at the shoulder, as pairs of points, in the direction in which its triangles run. */
export function rimOf({ places, index }: Mesh): [number, number][] {
  const edges = new Set<string>()
  index.forEach((from, i) => edges.add(`${from},${index[i % 3 === 2 ? i - 2 : i + 1]}`))
  return [...edges]
    .map((edge) => edge.split(',').map(Number) as [number, number])
    .filter(([from, to]) => !edges.has(`${to},${from}`) && places[from * 3 + 1] > 1.1)
}

/** Which bodies turn with the forearm. The skin is in two halves, one on each side of the elbow. */
const LOWER = ['ulna', 'radius', 'hand-bones', 'hand-muscles', 'forearm-muscles']

const SHARES: Record<Tier, Record<string, number>> = {
  low: { skin: 0.058, muscle: 0.19, slim: 0.032, bone: 0.24, small: 0.07 },
  medium: { skin: 0.5, muscle: 1, slim: 0.3, bone: 0.8, small: 0.5 },
  high: { skin: 1, muscle: 1, slim: 1, bone: 1, small: 1 },
}
const shareOf = (tier: Tier, part: string) => {
  const kind =
    part === 'skin'
      ? 'skin'
      : ['biceps', 'triceps', 'brachialis', 'deltoid'].includes(part)
        ? 'muscle'
        : ['forearm-muscles', 'hand-muscles'].includes(part)
          ? 'slim'
          : part === 'hand-bones'
            ? 'small'
            : 'bone'
  return SHARES[tier][kind]
}

/** The skin goes along with what is soft, and lies over the thick biceps. */
function skinAt(at: Vector3, bent: number): Vector3 {
  const { side, far, angle } = spotOf(at)
  const height = far * Math.cos(angle)
  // From the middle of the arm, which is where the bone is
  const from = at.clone().sub(CENTER).addScaledVector(UP, -height)
  const facing = from.length() ? from.dot(FRONT) / from.length() : 0
  return soft(at, bent).addScaledVector(FRONT, bulgeAt(height, facing, side) * bent)
}

/** How far each soft part goes from where it hangs, in real meters. */
export function movesOf(shapes: Map<string, Mesh>) {
  const pulls = Object.fromEntries(
    Object.entries(PULLS).map(([part, pull]) => [part, pullOf(shapes.get(part)!, pull)]),
  )
  const move = (part: string, at: Vector3, bent: number): Vector3 =>
    part === 'skin'
      ? skinAt(at, bent)
      : (pulls[part]?.move(at, bent) ??
        (['ulna', 'radius', 'hand-bones'].includes(part) ? turned(at, bent) : soft(at, bent)))
  return { pulls, move }
}

const pale = new Color(COLORS.tendon)
/** Muscles are pale toward their ends, where they go over into tendons. */
function endsOf(mesh: Mesh, [top, bottom]: readonly [number, number]) {
  const ys = mesh.places.filter((_, i) => i % 3 === 1)
  const [low, high] = [ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))]
  return (at: Vector3, target: Color) => {
    const { y } = real(at.clone())
    const near = Math.max(
      1 - eased((high - y - top * 0.6) / (top * 0.6)),
      1 - eased((y - low - bottom * 0.7) / (bottom * 0.5)),
    )
    return target.lerp(pale, near * 0.85)
  }
}

export function build(tier: Tier): StudySource {
  const shapes = stored('bending-arm.bin.gz')
  const { move } = movesOf(shapes)
  const count = SHAPES[tier]
  const bodies: Body[] = []
  const lower = new Set<string>()
  const morphs = (part: string, isLower: boolean): Body['morphs'] =>
    Array.from({ length: count }, (_, i) => (at: Vector3) => {
      const bent = (i + 1) / count
      const goal = move(part, real(at), bent)
      return shown(isLower ? turned(goal, -bent) : goal)
    })
  for (const [part, whole] of shapes) {
    const isBone = /bone|ulna|radius/.test(part)
    const color = part === 'skin' ? COLORS.skin : isBone ? COLORS.bone : COLORS.muscle
    const surface = part === 'skin' ? 'skin' : isBone ? 'bone' : 'muscle'
    const piece = (mesh: Mesh, tint?: Piece['tint']): Piece => {
      const geometry = geometryOf(mesh)
      return { geometry: geometry.applyMatrix4(PLACE), surface, color, tint, smooth: true }
    }
    if (part === 'skin') {
      const skin = walled(outerSkin(whole, tier), 0.0015)
      // Both halves keep the normals of the whole, so the line between them does not show.
      const full = piece(skin)
      const [above, below] = halves(full.geometry)
      bodies.push({
        part,
        name: 'skin',
        pieces: [{ ...full, geometry: above }],
        morphs: morphs(part, false),
      })
      bodies.push({
        part,
        name: 'skin-below',
        pieces: [{ ...full, geometry: below }],
        morphs: morphs(part, true),
      })
      lower.add('skin-below')
      continue
    }
    const list = pieces(whole).filter(({ index }) => index.length > 30)
    const isLower = LOWER.includes(part)
    if (isLower) lower.add(part)
    const pull = PULLS[part]
    bodies.push({
      part,
      name: part,
      pieces: list.map((mesh) =>
        piece(
          lighter(mesh, shareOf(tier, part)),
          isBone
            ? undefined
            : endsOf(
                mesh,
                pull ? [pull.top * 0.7, pull.tendon] : part === 'deltoid' ? [0.01, 0.03] : slim(mesh),
              ),
        ),
      ),
      morphs: isBone || ['deltoid', 'hand-muscles'].includes(part) ? undefined : morphs(part, isLower),
    })
  }
  bodies.push(...arrows(), holder(shapes.get('skin')!, outerSkin(shapes.get('skin')!, tier)))
  return {
    bodies,
    frames: 60,
    pose: (phase) => poseAt(phase, bodies, lower, count),
  }
}

/** The long tendons of the forearm */
const slim = ({ places }: Mesh): [number, number] => {
  const ys = places.filter((_, i) => i % 3 === 1)
  const size = ys.reduce((a, b) => Math.max(a, b)) - ys.reduce((a, b) => Math.min(a, b))
  return [size * 0.08, size * 0.5]
}

function raised({ places, index }: Mesh, by: number): Mesh {
  const normal = geometryOf({ places, index }).getAttribute('normal').array
  return { places: places.map((place, i) => place + normal[i] * by), index }
}

/** The skin above and below the line around the elbow where it makes half of the turn */
function halves(geometry: BufferGeometry): [BufferGeometry, BufferGeometry] {
  const { position } = geometry.attributes
  const index = [...geometry.index!.array]
  const isBelow = (i: number) => {
    const middle = new Vector3()
    for (let k = 0; k < 3; k++) middle.add(new Vector3().fromBufferAttribute(position, index[i + k]))
    return turnAt(real(middle.divideScalar(3))) > 0.5
  }
  return [false, true].map((below) => {
    const own: number[] = []
    for (let i = 0; i < index.length; i += 3)
      if (isBelow(i) === below) own.push(index[i], index[i + 1], index[i + 2])
    return geometry.clone().setIndex(own)
  }) as [BufferGeometry, BufferGeometry]
}

function poseAt(phase: number, bodies: readonly Body[], lower: ReadonlySet<string>, count: number) {
  const bent = bentAt(phase)
  const rotation = new Quaternion().setFromAxisAngle(SIDE.clone().applyQuaternion(FACE), -bent * BEND)
  const center = shown(CENTER.clone())
  const position = center.clone().sub(center.clone().applyQuaternion(rotation))
  const weights = shapesAt(phase, count)
  const pose: Record<string, Pose> = {}
  for (const { name, morphs } of bodies) {
    if (lower.has(name)) pose[name] = { position, rotation }
    if (morphs) pose[name] = { ...pose[name], morphs: weights }
  }
  for (const [name, size] of [
    ['pull-front', frontAt(phase)],
    ['pull-back', backAt(phase)],
  ] as const)
    pose[name] = { position: ARROWS[name].clone(), scale: new Vector3().setScalar(Math.max(1e-4, size)) }
  return pose
}

/** Where the arrows start, beside the upper arm, in the lengths of the model. They point up, toward the shoulder. */
const ARROWS: Record<'pull-front' | 'pull-back', Vector3> = {
  'pull-front': shown(new Vector3(0.2, 1.215, 0.165)),
  'pull-back': shown(new Vector3(0.2, 1.215, -0.035)),
}
const arrows = (): Body[] =>
  (['pull-front', 'pull-back'] as const).map((name) => ({
    part: name,
    name,
    unshaded: true,
    pieces: [
      {
        geometry: new CylinderGeometry(0.0035, 0.0035, 0.055, 20).translate(0, 0.0275, 0),
        surface: 'plastic',
        color: 0x6b3fa0,
      },
      {
        geometry: new ConeGeometry(0.009, 0.02, 24).translate(0, 0.065, 0),
        surface: 'plastic',
        color: 0x6b3fa0,
      },
    ],
  }))

/** A stand, with a plate that closes the arm where it is cut off from the trunk */
function holder(skin: Mesh, drawn: Mesh): Body {
  const out = new Vector3(...MOUNT.toward)
  // The edge of the skin on the plane, as a ring around its middle
  const edge: Vector3[] = []
  for (let i = 0; i < skin.places.length; i += 3) {
    const at = new Vector3().fromArray(skin.places, i)
    if (Math.abs(at.dot(out) - MOUNT.at) < 2e-4 && at.y > 1.2) edge.push(at)
  }
  const middle = edge.reduce((sum, at) => sum.add(at), new Vector3()).divideScalar(edge.length)
  const across = new Vector3(0, 0, 1).addScaledVector(out, -out.z).normalize()
  const up = across.clone().cross(out)
  const count = 48
  const wayAt = (i: number) => {
    const angle = (i / count) * 2 * Math.PI
    return across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle))
  }
  // How far the edge is in each direction. At the armpit there is none, so there it is taken from both sides.
  const far = Array.from({ length: count }, (_, i) =>
    Math.max(
      ...edge.map((at) => {
        const from = at.clone().sub(middle)
        return from.angleTo(wayAt(i)) < 0.1 ? from.length() : 0
      }),
    ),
  )
  const next = (i: number, way: 1 | -1) => {
    let steps = 0
    while (!far[(i + way * steps + count * 2) % count]) steps++
    return [steps, far[(i + way * steps + count * 2) % count]] as const
  }
  const ring = far.map((own, i) => {
    const [[a, before], [b, after]] = [next(i, -1), next(i, 1)]
    return wayAt(i).multiplyScalar((own || (before * b + after * a) / (a + b)) + 0.004)
  })
  const places: number[] = []
  const index: number[] = []
  const n = ring.length
  for (const depth of [0, 0.012]) {
    for (const at of [...ring, new Vector3()])
      places.push(...at.clone().add(middle).addScaledVector(out, depth).toArray())
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [a, b, c, d] = [i, j, n + 1 + i, n + 1 + j]
    index.push(n, b, a, n + 1 + n, c, d, a, b, d, a, d, c)
  }
  // Seen from outside, each side of the plate runs the other way.
  index.reverse()
  const plate = geometryOf({ places: Float32Array.from(places), index: Uint32Array.from(index) })
  // From the plate to the edge of the skin, which leaves the plane at the armpit
  const fan = walled(
    {
      places: Float32Array.from([...drawn.places, ...middle.toArray()]),
      index: Uint32Array.from(rimOf(drawn).flatMap(([from, to]) => [to, from, drawn.places.length / 3])),
    },
    0.002,
  )
  const cover = geometryOf(compact(fan))
  for (const one of [plate, cover]) one.applyMatrix4(PLACE)
  const top = shown(middle.clone().addScaledVector(out, 0.02))
  const height = top.y + 0.01
  return {
    part: 'holder',
    name: 'holder',
    pieces: [
      { geometry: plate, surface: 'plastic', color: 0x5d666d },
      { geometry: cover, surface: 'plastic', color: 0x5d666d },
      {
        geometry: new CylinderGeometry(0.006, 0.006, height, 24).translate(top.x, height / 2, top.z),
        surface: 'machined',
        color: 0x9aa2a8,
      },
      {
        geometry: new BoxGeometry(0.24, 0.012, 0.16).translate(top.x - 0.02, 0.006, top.z + 0.05),
        surface: 'plastic',
        color: 0x5d666d,
      },
    ],
  }
}
