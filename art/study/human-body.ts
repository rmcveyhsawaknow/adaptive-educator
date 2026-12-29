// A grown man of an invented face, standing. Skin, muscles and bones lie as in the body that BodyParts3D was drawn
// from. The shapes come from human-body.bin.gz, which human-body-source.ts makes, so this only gives them color,
// thickness and as much detail as the tier can carry.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import { BANDS, beltAt, eased, type Mesh } from './human-body-muscles.ts'
import type { Body, StudySource, Tier } from './kit.ts'

await MeshoptSimplifier.ready

export const COLORS = {
  skin: 0xc98d6b,
  hair: 0x2e2019,
  white: 0xf2eee6,
  iris: 0x4a3222,
  clothes: 0x2f6f8f,
  muscle: 0xa8443a,
  tendon: 0xe6d3bd,
  bone: 0xe9dcc0,
}

/** The parts by what they are made of. Those of `OUTSIDE` are the shell. */
export const OUTSIDE = ['skin', 'clothes', 'hair', 'eyes'] as const
export const BONES = [
  'skull',
  'jaw',
  'spine',
  'ribs',
  'shoulder-bones',
  'upper-arm-bones',
  'forearm-bones',
  'hand-bones',
  'pelvis',
  'thigh-bones',
  'kneecaps',
  'lower-leg-bones',
  'foot-bones',
] as const

/** Reads the shapes that human-body-source.ts, bending-arm-source.ts or human-organs-source.ts stored. */
export function stored(file = 'human-body.bin.gz'): Map<string, Mesh> {
  const packed = gunzipSync(readFileSync(resolve(import.meta.dirname, file)))
  const bytes = packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length)
  const size = new DataView(bytes).getUint32(0, true)
  const list = JSON.parse(new TextDecoder().decode(bytes.slice(4, 4 + size))) as {
    part: string
    points: number
    triangles: number
  }[]
  let at = 4 + size
  const next = (length: number) => bytes.slice(at, (at += length))
  return new Map(
    list.map(({ part, points, triangles }) => {
      const places = Float32Array.from(new Int16Array(next(points * 6)), (step) => step / 1e4)
      const index = new Uint32Array(triangles * 3)
      let last = 0
      new Int32Array(next(triangles * 12)).forEach((step, i) => (index[i] = last += step))
      return [part, { places, index }]
    }),
  )
}

/** The pieces of a part that do not touch, such as the bones of a hand. */
export function pieces({ places, index }: Mesh): Mesh[] {
  const root = Uint32Array.from({ length: places.length / 3 }, (_, i) => i)
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    root[find(index[i + 1])] = find(index[i])
    root[find(index[i + 2])] = find(index[i])
  }
  const lists = new Map<number, number[]>()
  for (let i = 0; i < index.length; i += 3) {
    const own = find(index[i])
    if (!lists.has(own)) lists.set(own, [])
    lists.get(own)!.push(index[i], index[i + 1], index[i + 2])
  }
  return [...lists.values()].map((list) => compact({ places, index: Uint32Array.from(list) }))
}

/** Leaves out the points that no triangle uses. */
export function compact({ places, index }: Mesh): Mesh {
  const kept = new Map<number, number>()
  const out: number[] = []
  const next = index.map((i) => {
    if (!kept.has(i)) {
      kept.set(i, out.length / 3)
      out.push(places[i * 3], places[i * 3 + 1], places[i * 3 + 2])
    }
    return kept.get(i)!
  })
  return { places: Float32Array.from(out), index: next }
}

function rough({ places, index }: Mesh, goal: number): Uint32Array | undefined {
  const [made] = MeshoptSimplifier.simplifySloppy(index, places, 3, null, goal, 1)
  return made.length ? made : undefined
}

export function lighter(mesh: Mesh, share: number): Mesh {
  if (share >= 1) return mesh
  // A small bone keeps the shape of a small box at least.
  const triangles = mesh.index.length / 3
  const goal = Math.min(triangles, Math.max(8, Math.round(triangles * share))) * 3
  let [index] = MeshoptSimplifier.simplify(mesh.index, mesh.places, 3, goal, 1)
  // It keeps every hole and seam. The shapes with many of them need the rougher way.
  if (index.length > goal * 1.5 && triangles < 4000) index = rough(mesh, goal) ?? index
  return compact({ places: mesh.places, index })
}

/** How much of the stored detail each tier has. The skin needs the most, or what lies right below it shows through. */
export const SHARES = {
  low: { skin: 0.06, head: 0.12, clothes: 0.04, small: 0.05, inside: 0.0166, bone: 60, muscle: 225 },
  medium: { skin: 0.32, head: 0.5, clothes: 0.3, small: 0.4, inside: 0.19, bone: 0, muscle: 0 },
  high: { skin: 1, head: 1, clothes: 1, small: 1, inside: 1, bone: 0, muscle: 0 },
}

/**
 * How far the skin stands off from where it was found, in real meters. With fewer triangles its corners cut in deeper,
 * and a muscle or bone right below it would show through.
 */
const RAISE = { low: 0.008, medium: 0.005, high: 0.0045 }
/** Moves the skin out. On the head only a little, together with the hair, and not at all around the eyes. */
function raised({ places, index }: Mesh, by: number): Mesh {
  const normal = geometryOf({ places, index }).getAttribute('normal').array
  return {
    places: places.map((place, i) => {
      const [x, y, z] = places.subarray(i - (i % 3), i - (i % 3) + 3)
      const head = Math.min(1, Math.max(0, (y - 1.47) / 0.05))
      const eye = z > 0.12 && Math.hypot((Math.abs(x) - 0.032) / 0.024, (y - 1.598) / 0.018) < 1
      return place + normal[i] * (eye ? 0 : by + (Math.min(by, 0.003) - by) * head)
    }),
    index,
  }
}

/** The skin with more detail on the head, where a learner looks first, and a smooth line where the two meet. */
function skinOf(mesh: Mesh, { skin, head }: { skin: number; head: number }): Mesh {
  if (skin === 1) return mesh
  const { places, index } = mesh
  const isHead = (at: number) => places[index[at - (at % 3)] * 3 + 1] > 1.48
  const sides = [true, false].map((side) => {
    const own = index.filter((_, at) => isHead(at) === side)
    const goal = Math.round((own.length / 3) * (side ? head : skin)) * 3
    return MeshoptSimplifier.simplify(own, places, 3, goal, 1, ['LockBorder'])[0]
  })
  return compact({ places, index: Uint32Array.from([...sides[0], ...sides[1]]) })
}

/** Gives an open surface a thickness, so that a cut through it shows a wall and not a filled body. */
export function walled({ places, index }: Mesh, thickness: number): Mesh {
  const geometry = geometryOf({ places, index })
  const normal = geometry.getAttribute('normal')
  const count = places.length / 3
  const inner = places.map((place, i) => place - normal.array[i] * thickness)
  const triangles = [...index]
  const edges = new Set<string>()
  for (let i = 0; i < index.length; i += 3) {
    const corners = [index[i], index[i + 1], index[i + 2]]
    triangles.push(corners[0] + count, corners[2] + count, corners[1] + count)
    corners.forEach((from, k) => edges.add(`${from},${corners[(k + 1) % 3]}`))
  }
  for (const edge of edges) {
    const [from, to] = edge.split(',').map(Number)
    if (edges.has(`${to},${from}`)) continue
    triangles.push(to, from, from + count, to, from + count, to + count)
  }
  return { places: Float32Array.from([...places, ...inner]), index: Uint32Array.from(triangles) }
}

/** Of the real size, so that the figure stands on a table and is about 60 centimeters tall. */
export const SCALE = 0.36

export function geometryOf({ places, index }: Mesh): BufferGeometry {
  const made = new BufferGeometry()
  made.setAttribute('position', new BufferAttribute(places, 3))
  made.setIndex(new BufferAttribute(index, 1))
  made.computeVertexNormals()
  return made
}

/** Muscles of the limbs end in pale tendons. The number is the share of the length at each end. */
const TENDONS: Record<string, number> = {
  biceps: 0.1,
  triceps: 0.12,
  'forearm-muscles': 0.3,
  'front-thigh-muscles': 0.1,
  'back-thigh-muscles': 0.16,
  'inner-thigh-muscles': 0.08,
  'calf-muscles': 0.12,
  'shin-muscles': 0.3,
  'neck-muscles': 0.08,
  'hand-muscles': 0.14,
  'foot-muscles': 0.16,
}

/** How much of the stored detail a model takes, and which parts. */
export interface Choice {
  share: (typeof SHARES)[Tier]
  /** All stored parts unless given. */
  parts?: readonly string[]
  /** How many times more detail a part gets. */
  finer?: Readonly<Record<string, number>>
}

export function build(
  tier: Tier,
  { share, parts, finer = {} }: Choice = { share: SHARES[tier] },
): StudySource {
  // Large pieces keep a larger share, or a thighbone would have as few triangles as a fingertip.
  // Thin sheets need more, or their two sides pass through each other and they get holes.
  const inside = ({ index }: Mesh, part: string) =>
    share.inside *
    (finer[part] ?? 1) *
    (['belly-muscles', 'broad-back-muscles'].includes(part) ? 2.5 : 1) *
    Math.min(4, (index.length / 1800) ** 0.6)
  // The light copy goes without the smallest pieces, such as some teeth and the slips of the back muscles.
  const seen = (mesh: Mesh, least: number) =>
    pieces(mesh)
      .sort((a, b) => b.index.length - a.index.length)
      .filter(({ index }, i) => i < 6 || index.length / 3 >= least)
  const shapes = stored()
  const bodies = [...shapes.keys()]
    .filter((part) => part !== 'irises' && (!parts || parts.includes(part)))
    .map((part): Body => {
      const made: Body = { part, name: part, pieces: [] }
      const add = (mesh: Mesh, surface: Surface, color: number, tint?: Body['pieces'][number]['tint']) =>
        made.pieces.push({
          geometry: geometryOf(mesh).scale(SCALE, SCALE, SCALE),
          surface,
          color,
          tint,
          smooth: true,
        })
      const mesh = shapes.get(part)!
      if (part === 'skin')
        add(walled(raised(skinOf(mesh, share), RAISE[tier]), 0.0015), 'skin', COLORS.skin)
      else if (part === 'clothes')
        add(walled(raised(lighter(mesh, share.clothes), RAISE[tier]), 0.0015), 'rubber', COLORS.clothes)
      else if (part === 'hair')
        // Hair and two eyebrows. A brow of a few triangles would change the look of the face.
        for (const piece of pieces(mesh))
          add(
            raised(lighter(piece, Math.max(share.small, 150 / piece.index.length)), 0.003),
            'rubber',
            COLORS.hair,
          )
      else if (part === 'eyes') {
        add(lighter(mesh, share.small), 'plastic', COLORS.white)
        add(lighter(shapes.get('irises')!, share.small), 'plastic', COLORS.iris)
      } else if ((BONES as readonly string[]).includes(part))
        for (const piece of seen(mesh, share.bone))
          add(lighter(piece, share.inside === 1 ? 1 : inside(piece, part)), 'bone', COLORS.bone)
      else
        for (const piece of seen(mesh, share.muscle))
          add(
            part === 'belly-muscles' && isStraight(piece)
              ? tier === 'low'
                ? banded(piece)
                : piece
              : lighter(piece, share.inside === 1 ? 1 : inside(piece, part)),
            'muscle',
            part === 'achilles-tendons' ? COLORS.tendon : COLORS.muscle,
            tintOf(part, piece),
          )
      return made
    })
  return { bodies }
}

/** Is this the straight muscle at the front of the belly, not the wide one at the side? */
const isStraight = ({ places }: Mesh) =>
  places.length > 900 && places.every((place, i) => i % 3 || Math.abs(place) < 0.075)

/** The straight belly muscle with few triangles, laid so that corners lie along its pale bands. */
function banded({ places }: Mesh): Mesh {
  const side = Math.sign(places.reduce((sum, place, i) => (i % 3 ? sum : sum + place), 0))
  const ys = places.filter((_, i) => i % 3 === 1)
  const [low, high] = [ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))]
  const front = (x: number, y: number) => {
    let [best, z] = [Infinity, 0]
    for (let i = 0; i < places.length; i += 3) {
      // Of the front and the back at the same place, the front is the nearer one.
      const far = Math.hypot(Math.abs(places[i]) - x, places[i + 1] - y) + (0.3 - places[i + 2]) * 0.25
      if (far < best) [best, z] = [far, places[i + 2]]
    }
    return z
  }
  const rows = [
    low,
    0.93,
    0.98,
    ...[...BANDS].reverse().flatMap((at) => [at - 0.006, at, at + 0.006]),
    high,
  ]
  const spots: number[] = []
  const index: number[] = []
  rows.forEach((row, i) => {
    const wide = beltAt(row)
    const columns = [0.0006, 0.35 * wide, wide]
    const ring = columns.map((x) => {
      const y = i > 2 && row < high ? row - 0.12 * (x - 0.03) : row - (row === high ? 0.6 * (wide - x) : 0)
      return [x, y, front(x, y)]
    })
    ring.push([ring[1][0], ring[1][1], ring[1][2] - 0.012])
    for (const [x, y, z] of ring) spots.push(side * x, y, z)
    if (i)
      for (let k = 0; k < 4; k++) {
        const [a, b, c, d] = [i * 4 - 4 + k, i * 4 - 4 + ((k + 1) % 4), i * 4 + ((k + 1) % 4), i * 4 + k]
        index.push(a, b, c, a, c, d)
      }
  })
  const last = spots.length / 3 - 4
  index.push(0, 2, 1, 0, 3, 2, last, last + 1, last + 2, last, last + 2, last + 3)
  if (side < 0) index.reverse()
  return { places: Float32Array.from(spots), index: Uint32Array.from(index) }
}

/** What is pale in a muscle: its tendons, and the flat sheets of tissue that some of them end in. */
function tintOf(part: string, piece: Mesh) {
  if (part === 'broad-back-muscles')
    return paleWhere((x, y) => {
      // Toward the lower spine and the pelvis it is one flat tendon.
      const edge = 0.012 + 0.07 * eased((1.15 - y) / 0.12)
      return Math.max(1 - eased((x - edge) / 0.02), eased((y - 1.31) / 0.03))
    })
  if (part === 'belly-muscles' && isStraight(piece))
    return paleWhere((x, y) =>
      Math.max(
        1 - eased((y - 0.89) / 0.03),
        1 - eased((x - 0.001) / 0.004),
        ...BANDS.map((at) => 1 - eased((Math.abs(y - at + 0.12 * (x - 0.03)) - 0.0015) / 0.003)),
      ),
    )
  // The side belly muscle goes over into a flat tendon before it reaches the straight one.
  if (part === 'belly-muscles')
    return paleWhere((x, y, z) => (z < 0.12 ? 0 : 1 - eased((x - beltAt(y) - 0.004) / 0.016)))
  return TENDONS[part] ? tendons(piece, TENDONS[part]) : undefined
}
/** `amount` gets real meters, with x from the middle of the body to either side. */
function paleWhere(amount: (x: number, y: number, z: number) => number) {
  const pale = new Color(COLORS.tendon)
  return (at: Vector3, target: Color) =>
    target.lerp(pale, 0.85 * amount(Math.abs(at.x) / SCALE, at.y / SCALE, at.z / SCALE))
}

/** Pale toward both ends of a muscle, along the line on which it is longest. */
function tendons({ places }: Mesh, reach: number) {
  const pale = new Color(COLORS.tendon)
  const [low, high] = [new Vector3().setScalar(Infinity), new Vector3().setScalar(-Infinity)]
  const point = new Vector3()
  for (let i = 0; i < places.length; i += 3) {
    point.fromArray(places, i)
    low.min(point)
    high.max(point)
  }
  const size = high.clone().sub(low)
  const axis = size.y > size.x && size.y > size.z ? 'y' : size.x > size.z ? 'x' : 'z'
  return (at: Vector3, target: Color) => {
    const t = (at[axis] / SCALE - low[axis]) / size[axis]
    const end = Math.min(t, 1 - t) / reach
    const amount = 1 - Math.min(1, Math.max(0, (end - 0.35) / 0.65))
    return target.lerp(pale, amount * 0.85)
  }
}
