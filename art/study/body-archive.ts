// Reads the files of BodyParts3D and makes them fit for a study model. Used by the scripts that make the stored shapes:
// human-body-source.ts and bending-arm-source.ts, which say where the archive comes from.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import { Box3, Vector3 } from 'three'
import type { Mesh } from './human-body-muscles.ts'
import type { Solid } from './solid.ts'

await MeshoptSimplifier.ready
const { max, min } = Math

/** The archive is in millimeters, with up along z and the front along -y. Here up is y, the front is z, in meters. */
const FEET = 78.2
export function read(file: string): Mesh & { name: string } {
  const text = readFileSync(file, 'utf8')
  const places: number[] = []
  const index: number[] = []
  const known = new Map<string, number>()
  const at: number[] = []
  for (const line of text.split('\n')) {
    if (line.startsWith('v ')) {
      const key = line.slice(2).trim()
      if (!known.has(key)) {
        const [x, y, z] = key.split(/\s+/).map(Number)
        known.set(key, places.length / 3)
        places.push(x / 1000, (z + FEET) / 1000, -y / 1000)
      }
      at.push(known.get(key)!)
    } else if (line.startsWith('f ')) {
      const [a, b, c] = line
        .slice(2)
        .trim()
        .split(/\s+/)
        .map((corner) => at[Number.parseInt(corner) - 1])
      if (a !== b && b !== c && a !== c) index.push(a, b, c)
    }
  }
  const name = /English name : (.*)/.exec(text)?.[1].trim() ?? ''
  return { name, places: Float32Array.from(places), index: Uint32Array.from(index) }
}

export const corner = ({ places, index }: Mesh, i: number, target: Vector3) =>
  target.fromArray(places, index[i] * 3)
const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
export function areaOf(mesh: Mesh): number {
  let sum = 0
  for (let i = 0; i < mesh.index.length; i += 3) {
    corner(mesh, i, a)
    sum += n.crossVectors(corner(mesh, i + 1, b).sub(a), corner(mesh, i + 2, c).sub(a)).length() / 2
  }
  return sum
}

export function lighter({ places, index }: Mesh, triangles: number): Mesh {
  if (index.length / 3 <= triangles) return compact({ places, index })
  const [fewer] = MeshoptSimplifier.simplify(index, places, 3, Math.round(triangles) * 3, 1)
  return compact({ places, index: fewer })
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

export const joined = (meshes: readonly Mesh[]): Mesh => {
  const places: number[] = []
  const index: number[] = []
  for (const mesh of meshes) {
    const from = places.length / 3
    for (const place of mesh.places) places.push(place)
    for (const i of mesh.index) index.push(i + from)
  }
  return { places: Float32Array.from(places), index: Uint32Array.from(index) }
}

/** Where a line along z meets the mesh, from the back to the front. */
export function crossings(mesh: Mesh) {
  const size = 0.004
  const cells = new Map<string, number[]>()
  const key = (x: number, y: number) => `${Math.floor(x / size)},${Math.floor(y / size)}`
  for (let i = 0; i < mesh.index.length; i += 3) {
    const box = new Box3().setFromPoints([0, 1, 2].map((k) => corner(mesh, i + k, new Vector3())))
    for (let x = Math.floor(box.min.x / size); x <= Math.floor(box.max.x / size); x++)
      for (let y = Math.floor(box.min.y / size); y <= Math.floor(box.max.y / size); y++) {
        const at = `${x},${y}`
        if (!cells.has(at)) cells.set(at, [])
        cells.get(at)!.push(i)
      }
  }
  return (px: number, py: number): number[] => {
    // Off the points of the mesh, so that a line never runs through an edge that two triangles share.
    const [x, y] = [px + 1.37e-6, py + 0.93e-6]
    const hits: number[] = []
    for (const i of cells.get(key(x, y)) ?? []) {
      corner(mesh, i, a)
      corner(mesh, i + 1, b)
      corner(mesh, i + 2, c)
      const whole = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
      if (!whole) continue
      const v = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / whole
      const w = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / whole
      if (v >= 0 && w >= 0 && v + w <= 1) hits.push(a.z + v * (b.z - a.z) + w * (c.z - a.z))
    }
    return hits.sort((p, q) => p - q)
  }
}

/**
 * The skin of the archive is a wall with an inner and an outer side. Keeps the outer one. A line from a point outside
 * the body passes through whole walls in pairs. Where a line only grazes the skin it can miscount, so six lines vote.
 */
export function outside(skin: Mesh): Mesh {
  const middles: Vector3[] = []
  for (let i = 0; i < skin.index.length; i += 3) {
    corner(skin, i, a)
    corner(skin, i + 1, b)
    corner(skin, i + 2, c)
    const middle = a.clone().add(b).add(c).divideScalar(3)
    middles.push(middle.addScaledVector(b.clone().sub(a).cross(c.clone().sub(a)).normalize(), 2e-5))
  }
  const votes = new Int8Array(middles.length)
  for (const turn of [0, 1, 2]) {
    // The same mesh with its axes passed round, because the lines always run along the third one.
    const places = skin.places.map((_, i) => skin.places[i - (i % 3) + (((i % 3) + turn) % 3)])
    const hits = crossings({ places, index: skin.index })
    middles.forEach((middle, i) => {
      const [x, y, z] = [0, 1, 2].map((axis) => middle.getComponent((axis + turn) % 3))
      const line = hits(x, y)
      const after = line.filter((hit) => hit > z).length
      for (const count of [after, line.length - after])
        votes[i] += count % 4 === 0 ? 1 : count % 4 === 2 ? -1 : 0
    })
  }
  // Spots of one side in the middle of the other are mistakes, so each spot of under 400 triangles changes sides.
  const kept = votes.map((vote) => Number(vote > 0))
  const beside = neighbors(skin.index)
  for (let round = 0; round < 2; round++) {
    const seen = new Uint8Array(kept.length)
    for (let first = 0; first < kept.length; first++) {
      if (seen[first]) continue
      const spot = [first]
      seen[first] = 1
      for (const at of spot)
        for (const next of beside[at])
          if (!seen[next] && kept[next] === kept[first]) {
            seen[next] = 1
            spot.push(next)
          }
      if (spot.length < 400) for (const at of spot) kept[at] = 1 - kept[at]
    }
  }
  return compact({ places: skin.places, index: skin.index.filter((_, at) => kept[Math.floor(at / 3)]) })
}

/** The triangles that share an edge with each triangle. */
function neighbors(index: Uint32Array): number[][] {
  const edges = new Map<string, number[]>()
  const beside: number[][] = Array.from({ length: index.length / 3 }, () => [])
  for (let i = 0; i < index.length; i++) {
    const at = Math.floor(i / 3)
    const [from, to] = [index[i], index[i % 3 === 2 ? i - 2 : i + 1]]
    const edge = `${min(from, to)},${max(from, to)}`
    if (!edges.has(edge)) edges.set(edge, [])
    for (const other of edges.get(edge)!) {
      beside[at].push(other)
      beside[other].push(at)
    }
    edges.get(edge)!.push(at)
  }
  return beside
}

/** The part of a mesh where `field` is below zero, with a clean edge. */
export function clipped({ places, index }: Mesh, field: Solid): Mesh {
  const all = [...places]
  const at = (i: number) => new Vector3(all[i * 3], all[i * 3 + 1], all[i * 3 + 2])
  const values = Array.from({ length: places.length / 3 }, (_, i) => field(...at(i).toArray()))
  const edges = new Map<string, number>()
  /** The point on an edge where the field is zero. It curves, so this halves its way there. */
  const between = (inside: number, out: number) => {
    const key = `${inside},${out}`
    if (!edges.has(key)) {
      let [from, to] = [at(inside), at(out)]
      for (let round = 0; round < 12; round++) {
        const middle = from.clone().lerp(to, 0.5)
        if (field(...middle.toArray()) < 0) from = middle
        else to = middle
      }
      edges.set(key, all.length / 3)
      all.push(...from.toArray())
    }
    return edges.get(key)!
  }
  const kept: number[] = []
  for (let i = 0; i < index.length; i += 3) {
    const line: number[] = []
    for (let k = 0; k < 3; k++) {
      const [from, to] = [index[i + k], index[i + ((k + 1) % 3)]]
      if (values[from] < 0) line.push(from)
      if (values[from] < 0 !== values[to] < 0)
        line.push(values[from] < 0 ? between(from, to) : between(to, from))
    }
    for (let k = 2; k < line.length; k++) kept.push(line[0], line[k - 1], line[k])
  }
  return compact({ places: Float32Array.from(all), index: Uint32Array.from(kept) })
}

/** One file: a list of the parts, then their points in steps of a tenth of a millimeter, then their triangles. */
export function packed(parts: readonly (readonly [string, Mesh])[]): Buffer {
  const head = parts.map(([part, { places, index }]) => ({
    part,
    points: places.length / 3,
    triangles: index.length / 3,
  }))
  const list = Buffer.from(JSON.stringify(head))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(list.length)
  return gzipSync(
    Buffer.concat([
      size,
      list,
      ...parts.flatMap(([, { places, index }]) => {
        const points = Int16Array.from(places, (place) => Math.round(place / 1e-4))
        // Each as the step from the one before, which packs far better.
        const steps = Int32Array.from(index, (i, at) => i - (at ? index[at - 1] : 0))
        return [Buffer.from(points.buffer), Buffer.from(steps.buffer)]
      }),
    ]),
    { level: 9 },
  )
}
