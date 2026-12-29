// The tools that the scripts of study models share. A script describes a model as bodies: solids that move as one
// piece. This file joins the pieces of each body, bakes the shading of corners and gaps into the colors, and writes
// one file with the parts by name. Guide: docs/environments/study-models.md.
import { Document, PropertyType, type Accessor, type Node } from '@gltf-transform/core'
import { dedup, prune, quantize, weld } from '@gltf-transform/functions'
import { BufferAttribute, Color, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Surface } from '../../src/env/study/finish.ts'
import type { QualityTier } from '../../src/env/core/quality.ts'

export type Tier = QualityTier

export interface Piece {
  geometry: BufferGeometry
  surface: Surface
  color: number
  /** The color at a point, for a surface that is not the same everywhere, such as muscle under some fat. */
  tint?(point: Vector3, target: Color): Color
  /** Edges sharper than this many degrees stay sharp. */
  crease?: number
  /** Keeps the normals that the geometry has, for a shape that is round everywhere. */
  smooth?: boolean
}

export interface Body {
  /** The id of the part in content/models/<id>.json. */
  part: string
  /** Unique in the model. */
  name: string
  pieces: Piece[]
  /** Shapes that the body can take. Each says where a point goes, in the coordinates of the body. */
  morphs?: ((point: Vector3) => Vector3)[]
  /** The first morph runs from 0 to 1 this many times in a cycle, for a chain or a belt. The pose can move it too. */
  laps?: number
  /** Leaves out the baked shading, for gas and other things that cast none. */
  unshaded?: boolean
}

export interface Pose {
  position?: Vector3
  rotation?: Quaternion
  scale?: Vector3
  /** One weight for each morph. */
  morphs?: number[]
}

export interface StudySource {
  bodies: Body[]
  /** Where the bodies are when the process stands at `phase`, from 0 to 1. Those left out stay where they are. */
  pose?(phase: number): Record<string, Pose>
  /** How many moments of one cycle are stored. Between them the motion is a straight line. */
  frames?: number
  /** Moments, each on a frame, when something changes at once, such as one color of gas to the next. */
  jumps?: readonly number[]
}

/** The places of one body's points, joined for each surface. */
interface Joined {
  body: Body
  surface: Surface
  geometry: BufferGeometry
}

/** Off the round numbers, in millimeters, so that a point on one is not split from its twin by a rounding error. */
const OFF = 0.0037
/**
 * Smooth light, except over edges sharper than `degrees`. For three.js, points in the same hundredth of a unit are one
 * point, which is a centimeter here, more than many a part has. So it gets a copy in millimeters. The points stay
 * exactly where they were.
 */
export function creased(geometry: BufferGeometry, degrees: number): BufferGeometry {
  const made = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  const large = made.clone().scale(1000, 1000, 1000).translate(OFF, OFF, OFF)
  made.setAttribute('normal', toCreasedNormals(large, (degrees * Math.PI) / 180).getAttribute('normal'))
  return made
}

function join(body: Body): Joined[] {
  const surfaces = new Map<Surface, BufferGeometry[]>()
  const point = new Vector3()
  const shade = new Color()
  for (const { geometry, surface, color, tint, crease = 35, smooth } of body.pieces) {
    const shape = smooth ? geometry.toNonIndexed() : creased(geometry, crease)
    for (const name of Object.keys(shape.attributes))
      if (name !== 'position' && name !== 'normal') shape.deleteAttribute(name)
    const { count } = shape.attributes.position
    const base = new Color(color)
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      shade.copy(base)
      tint?.(point.fromBufferAttribute(shape.attributes.position, i), shade)
      colors.set([shade.r, shade.g, shade.b], i * 3)
    }
    shape.setAttribute('color', new BufferAttribute(colors, 3))
    surfaces.set(surface, [...(surfaces.get(surface) ?? []), shape])
  }
  return [...surfaces].map(([surface, list]) => ({ body, surface, geometry: mergeGeometries(list) }))
}

const matrixOf = ({ position, rotation, scale }: Pose = {}) =>
  new Matrix4().compose(
    position ?? new Vector3(),
    rotation ?? new Quaternion(),
    scale ?? new Vector3(1, 1, 1),
  )

/** Points spread evenly over half a ball around +y, in a fixed order. */
const RAYS = Array.from({ length: 40 }, (_, i) => {
  const up = Math.sqrt((i + 0.5) / 40)
  const around = i * Math.PI * (3 - Math.sqrt(5))
  const out = Math.sqrt(1 - up * up)
  return new Vector3(out * Math.cos(around), up, out * Math.sin(around))
})

/**
 * Darkens the points that lie in corners and gaps. The model is turned into a grid of small boxes, and from each point
 * short rays look for a filled one. A body that moves is only shaded by itself, because its surroundings change.
 */
function shade(joined: readonly Joined[], moving: ReadonlySet<string>, pose: Record<string, Pose>) {
  const cells = 160
  const all = joined.filter(({ body }) => !body.unshaded)
  const low = new Vector3(Infinity, Infinity, Infinity)
  const high = low.clone().negate()
  const point = new Vector3()
  const each = (geometry: BufferGeometry, matrix: Matrix4, visit: (point: Vector3, i: number) => void) => {
    const { position } = geometry.attributes
    for (let i = 0; i < position.count; i++)
      visit(point.fromBufferAttribute(position, i).applyMatrix4(matrix), i)
  }
  for (const { geometry, body } of all)
    each(geometry, matrixOf(pose[body.name]), (at) => {
      low.min(at)
      high.max(at)
    })
  const size = Math.max(...high.clone().sub(low).toArray()) / cells
  const key = (at: Vector3) =>
    Math.floor((at.x - low.x) / size) +
    1024 * (Math.floor((at.y - low.y) / size) + 1024 * Math.floor((at.z - low.z) / size))
  const fill = (list: readonly Joined[]) => {
    const filled = new Set<number>()
    const [a, b, c, p] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
    for (const { geometry, body } of list) {
      const { position } = geometry.attributes
      const matrix = matrixOf(pose[body.name])
      for (let i = 0; i < position.count; i += 3) {
        a.fromBufferAttribute(position, i).applyMatrix4(matrix)
        b.fromBufferAttribute(position, i + 1).applyMatrix4(matrix)
        c.fromBufferAttribute(position, i + 2).applyMatrix4(matrix)
        const steps = Math.ceil((Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / size) * 1.5)
        for (let u = 0; u <= steps; u++)
          for (let v = 0; v <= steps - u; v++)
            filled.add(
              key(
                p
                  .copy(a)
                  .multiplyScalar(1 - (u + v) / steps)
                  .addScaledVector(b, u / steps)
                  .addScaledVector(c, v / steps),
              ),
            )
      }
    }
    return filled
  }
  const still = all.filter(({ body }) => !moving.has(body.name))
  const stillGrid = fill(still)
  const up = new Vector3(0, 1, 0)
  for (const name of new Set(all.map(({ body }) => body.name))) {
    const own = all.filter(({ body }) => body.name === name)
    const grid = moving.has(name) ? fill(own) : stillGrid
    const matrix = matrixOf(pose[name])
    const turn = pose[name]?.rotation ?? new Quaternion()
    const [normal, ray, spin] = [new Vector3(), new Vector3(), new Quaternion()]
    for (const { geometry } of own) {
      const { normal: normals, color } = geometry.attributes
      const seen = new Map<string, number>()
      each(geometry, matrix, (at, i) => {
        normal.fromBufferAttribute(normals, i).applyQuaternion(turn)
        const id = `${key(at)} ${normal.toArray().map((n) => Math.round(n * 4))}`
        let open = seen.get(id)
        if (open === undefined) {
          spin.setFromUnitVectors(up, normal)
          let sum = 0
          for (const direction of RAYS) {
            ray.copy(direction).applyQuaternion(spin)
            let free = 1
            for (let step = 2.2; step < 14; step += 0.9) {
              const p = at
                .clone()
                .addScaledVector(normal, size * 0.8)
                .addScaledVector(ray, step * size)
              if (grid.has(key(p))) {
                free = step / 20
                break
              }
            }
            sum += free
          }
          open = sum / RAYS.length
          seen.set(id, open)
        }
        const light = 0.38 + 0.62 * open
        color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light)
      })
    }
  }
}

const same = (a: readonly number[], b: readonly number[]) => a.every((n, i) => Math.abs(n - b[i]) < 1e-7)

/** Writes a model as a glTF document: one node for each part, and under it one for each body. */
export async function write(source: StudySource): Promise<Document> {
  const { bodies, pose = (): Record<string, Pose> => ({}), frames = 96, jumps = [] } = source
  const document = new Document()
  const buffer = document.createBuffer()
  const scene = document.createScene()
  const moments = [
    ...Array.from({ length: frames + 1 }, (_, i) => i / frames),
    ...jumps.map((at) => at - 1e-4),
  ].sort((a, b) => a - b)
  const samples = moments.map((at) => pose(Math.min(at, 1 - 1e-9)))
  const rest = samples[0]
  const full = (at: Pose = {}) => ({
    translation: (at.position ?? new Vector3()).toArray(),
    rotation: (at.rotation ?? new Quaternion()).toArray(),
    scale: (at.scale ?? new Vector3(1, 1, 1)).toArray(),
    weights: at.morphs ?? [],
  })
  const paths = ['translation', 'rotation', 'scale', 'weights'] as const
  const tracks = new Map(
    bodies.map(({ name, laps }) => {
      const values = samples.map((sample) => full(sample[name]))
      const moves = paths.filter((path) => values.some((value) => !same(value[path], values[0][path])))
      return [name, laps ? ['weights' as const, ...moves] : moves]
    }),
  )
  const joined = bodies.flatMap(join)
  shade(joined, new Set([...tracks].filter(([, moves]) => moves.length).map(([name]) => name)), rest)

  const accessor = (type: 'VEC3' | 'VEC4' | 'SCALAR', array: Float32Array | Uint8Array): Accessor =>
    document
      .createAccessor()
      .setType(type)
      .setArray(array as Float32Array<ArrayBuffer>)
      .setBuffer(buffer)
  const materials = new Map<Surface, ReturnType<Document['createMaterial']>>()
  const parts = new Map<string, Node>()
  const nodes = new Map<string, Node>()
  const holders = new Map<string, Node>()
  for (const body of bodies) {
    if (!parts.has(body.part)) {
      parts.set(body.part, document.createNode(body.part))
      scene.addChild(parts.get(body.part)!)
    }
    const at = full(rest[body.name])
    const node = document
      .createNode(`${body.name}-body`)
      .setTranslation(at.translation as [number, number, number])
    node
      .setRotation(at.rotation as [number, number, number, number])
      .setScale(at.scale as [number, number, number])
    parts.get(body.part)!.addChild(node)
    nodes.set(body.name, node)
    const mesh = document.createMesh(`${body.name}-mesh`)
    if (body.morphs) mesh.setWeights(at.weights)
    // The shape has a node of its own, because storing its points as short integers moves and scales that node.
    const holder = document.createNode(`${body.name}-shape`).setMesh(mesh)
    node.addChild(holder)
    holders.set(body.name, holder)
    for (const { surface, geometry } of joined.filter((entry) => entry.body === body)) {
      if (!materials.has(surface)) materials.set(surface, document.createMaterial(surface))
      const { position, normal, color } = geometry.attributes
      const colors = new Uint8Array(position.count * 4)
      for (let i = 0; i < position.count; i++)
        colors.set(
          [color.getX(i), color.getY(i), color.getZ(i), 1].map((n) => Math.round(n * 255)),
          i * 4,
        )
      const primitive = document
        .createPrimitive()
        .setMaterial(materials.get(surface)!)
        .setAttribute('POSITION', accessor('VEC3', new Float32Array(position.array)))
        .setAttribute('NORMAL', accessor('VEC3', new Float32Array(normal.array)))
        .setAttribute('COLOR_0', accessor('VEC4', colors).setNormalized(true))
      for (const morph of body.morphs ?? []) {
        const [moved, turned] = [new Float32Array(position.count * 3), new Float32Array(position.count * 3)]
        const [p, n, q] = [new Vector3(), new Vector3(), new Vector3()]
        const [s, t, side, over] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
        for (let i = 0; i < position.count; i++) {
          p.fromBufferAttribute(position, i)
          n.fromBufferAttribute(normal, i)
          q.copy(morph(p.clone()))
          moved.set(q.clone().sub(p).toArray(), i * 3)
          // The new normal, from two points beside this one
          side
            .set(Math.abs(n.x) < 0.8 ? 1 : 0, Math.abs(n.x) < 0.8 ? 0 : 1, 0)
            .cross(n)
            .normalize()
          over.crossVectors(n, side)
          s.copy(morph(p.clone().addScaledVector(side, 1e-4))).sub(q)
          t.copy(morph(p.clone().addScaledVector(over, 1e-4))).sub(q)
          // As long as the old one. A shape that turns inside out has short normals, because no change over 1 can be stored
          s.cross(t).setLength(n.length())
          turned.set((s.lengthSq() ? s.sub(n) : s).toArray(), i * 3)
        }
        const target = document.createPrimitiveTarget().setAttribute('POSITION', accessor('VEC3', moved))
        // A link of a chain hardly turns on its way to the next place, so it keeps its shading.
        if (!body.laps) target.setAttribute('NORMAL', accessor('VEC3', turned))
        primitive.addTarget(target)
      }
      // A normal that turns far changes by more than 1, and short numbers cut that off. So then both the normal and its
      // changes are stored at half their length. The shader brings the sum back to length 1.
      const normals = [primitive, ...primitive.listTargets()].flatMap(
        (from) => from.getAttribute('NORMAL') ?? [],
      )
      const changes = normals.slice(1).map((one) => one.getArray()!)
      if (changes.some((array) => array.some((change) => Math.abs(change) > 1)))
        for (const one of normals)
          one.setArray(one.getArray()!.map((n) => n / 2) as Float32Array<ArrayBuffer>)
      mesh.addPrimitive(primitive)
    }
  }

  const animation = document.createAnimation('cycle')
  const times = accessor('SCALAR', Float32Array.from(moments))
  for (const body of bodies)
    for (const path of tracks.get(body.name)!) {
      const { name } = body
      const laps = path === 'weights' ? (body.laps ?? 0) : 0
      // A lap ends just before the next one starts, so the chain never runs back.
      const input = laps
        ? accessor(
            'SCALAR',
            Float32Array.from({ length: laps * 2 }, (_, i) => ((i + 1) >> 1) / laps - (i % 2) * 1e-5),
          )
        : times
      const values = laps
        ? Float32Array.from({ length: laps * 2 }, (_, i) => i % 2)
        : Float32Array.from(samples.flatMap((sample) => full(sample[name])[path]))
      const type = path === 'weights' ? 'SCALAR' : path === 'rotation' ? 'VEC4' : 'VEC3'
      const sampler = document.createAnimationSampler().setInput(input).setOutput(accessor(type, values))
      animation.addSampler(sampler)
      animation.addChannel(
        document
          .createAnimationChannel()
          .setTargetNode((path === 'weights' ? holders : nodes).get(name)!)
          .setTargetPath(path)
          .setSampler(sampler),
      )
    }
  if (!animation.listChannels().length) animation.dispose()
  await document.transform(
    dedup({ propertyTypes: [PropertyType.ACCESSOR] }),
    quantize({ quantizePosition: 14, quantizeNormal: 8 }),
    // After the rounding, because points that were almost the same are the same then.
    weld(),
    prune({ keepAttributes: true, keepLeaves: true }),
  )
  return document
}
