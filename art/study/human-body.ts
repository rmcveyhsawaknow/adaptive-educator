// A grown man of an invented face, standing. Skin, muscles and bones lie as in the body that BodyParts3D was drawn
// from. The shapes come from human-body.bin.gz, which human-body-source.ts makes, so this only gives them color,
// thickness and as much detail as the tier can carry.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three'
import type { Surface } from '../../src/env/study/finish.ts'
import type { Body, StudySource, Tier } from './kit.ts'

await MeshoptSimplifier.ready

export interface Mesh {
  places: Float32Array
  index: Uint32Array
}

const COLORS = {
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
  'breastbone',
  'collarbones',
  'shoulder-blades',
  'upper-arm-bones',
  'forearm-bones',
  'hand-bones',
  'pelvis',
  'thigh-bones',
  'kneecaps',
  'lower-leg-bones',
  'foot-bones',
] as const

/** Reads the shapes that human-body-source.ts stored. */
export function stored(): Map<string, Mesh> {
  const packed = gunzipSync(readFileSync(join(import.meta.dirname, 'human-body.bin.gz')))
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
function compact({ places, index }: Mesh): Mesh {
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

function lighter(mesh: Mesh, share: number): Mesh {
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
const SHARES = {
  low: { skin: 0.06, head: 0.12, clothes: 0.04, small: 0.05, inside: 0.0185, bone: 60, muscle: 210 },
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

function geometryOf({ places, index }: Mesh): BufferGeometry {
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

export function build(tier: Tier): StudySource {
  const share = SHARES[tier]
  // Large pieces keep a larger share, or a thighbone would have as few triangles as a fingertip.
  // Thin sheets need more, or their two sides pass through each other and they get holes.
  const inside = ({ index }: Mesh, part: string) =>
    share.inside * (part === 'belly-muscle' ? 2.5 : 1) * Math.min(4, (index.length / 1800) ** 0.6)
  // The light copy goes without the smallest pieces, such as some teeth and the slips of the back muscles.
  const seen = (mesh: Mesh, least: number) =>
    pieces(mesh)
      .sort((a, b) => b.index.length - a.index.length)
      .filter(({ index }, i) => i < 6 || index.length / 3 >= least)
  const shapes = stored()
  const bodies = [...shapes.keys()]
    .filter((part) => part !== 'irises')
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
            lighter(piece, share.inside === 1 ? 1 : inside(piece, part)),
            'muscle',
            part === 'achilles-tendons' ? COLORS.tendon : COLORS.muscle,
            TENDONS[part] ? tendons(piece, TENDONS[part]) : undefined,
          )
      return made
    })
  return { bodies }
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
