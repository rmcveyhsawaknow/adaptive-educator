// Makes art/study/human-body.bin.gz from BodyParts3D, © The Database Center for Life Science, licensed under CC
// Attribution 4.0 International. Only needed to change which parts or how much detail the model has:
//
//   curl -O https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip
//   unzip isa_BP3D_4.0_obj_99.zip
//   npx tsx art/study/human-body-source.ts isa_BP3D_4.0_obj_99
//
// The archive has one file for each part of the body, with its name inside. It is 137 MB and has 5 million triangles,
// so it is not in the repository. What is left out, and why: docs/environments/human-body.md.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import { Box3, Vector3, type BufferGeometry } from 'three'
import {
  broadBack,
  beltAt,
  cheek,
  eased,
  isInBelt,
  mirrored,
  straightBelly,
  temple,
  type Mesh,
} from './human-body-muscles.ts'
import { pieces } from './human-body.ts'
import { partOf, PARTS, UNNAMED } from './human-body-parts.ts'
import { surfaceOf, type Solid } from './solid.ts'

await MeshoptSimplifier.ready
const { abs, hypot, max, min } = Math

/** How many triangles each part may have. Those not named share what is left by the size of their surface. */
const TOTAL = { bones: 86_000, muscles: 91_000 }
const FIXED: Record<string, number> = { skin: 21_000, hair: 5_600, eyes: 1_600, irises: 600 }
const FIRST_MUSCLE = PARTS.findIndex(([part]) => part === 'trapezius')
const FIRST_OUTSIDE = PARTS.findIndex(([part]) => part === 'skin')

/** The archive is in millimeters, with up along z and the front along -y. Here up is y, the front is z, in meters. */
const FEET = 78.2
function read(file: string): Mesh & { name: string } {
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

const corner = ({ places, index }: Mesh, i: number, target: Vector3) =>
  target.fromArray(places, index[i] * 3)
const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
function areaOf(mesh: Mesh): number {
  let sum = 0
  for (let i = 0; i < mesh.index.length; i += 3) {
    corner(mesh, i, a)
    sum += n.crossVectors(corner(mesh, i + 1, b).sub(a), corner(mesh, i + 2, c).sub(a)).length() / 2
  }
  return sum
}

function lighter({ places, index }: Mesh, triangles: number): Mesh {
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

const joined = (meshes: readonly Mesh[]): Mesh => {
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
function crossings(mesh: Mesh) {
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
function outside(skin: Mesh): Mesh {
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

/** Halfway between two heights, for a line through some points. */
const along = (points: readonly (readonly [number, number])[], y: number): number => {
  const next = points.findIndex(([height]) => height > y)
  if (next <= 0) return points.at(next)![1]
  const [[y0, v0], [y1, v1]] = [points[next - 1], points[next]]
  return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0)
}
/** Half the width of the sportswear by height. Beside the waist it stays off the arms, and at the top are the armholes. */
const WIDE = [
  [0.62, 0.19],
  [0.94, 0.184],
  [1.02, 0.166],
  [1.06, 0.158],
  [1.14, 0.158],
  [1.18, 0.168],
  [1.28, 0.182],
  [1.42, 0.132],
] as const
/** How far forward the shorts reach in the middle, by height. */
const FLAT = [
  [0.7, 0.16],
  [0.78, 0.166],
  [0.9, 0.174],
  [0.98, 0.196],
  [1.03, 0.204],
] as const

/** How far the sportswear reaches: from the middle of the thighs to the shoulders, without the arms and the neck. */
const covered: Solid = (x, y, z) =>
  max(
    0.66 - y,
    y - 1.53,
    abs(x) - along(WIDE, y),
    // The neck
    0.098 - hypot(x, (y - 1.52) * 0.8, (z - 0.09) * 0.6),
  )

/** Close-fitting sportswear around the body, smooth where the body is not. */
function clothes(skin: Mesh): BufferGeometry {
  const hits = crossings(skin)
  const step = 0.003
  const box = new Box3(new Vector3(-0.24, 0.64, -0.12), new Vector3(0.24, 1.56, 0.26))
  const [nx, ny] = [Math.ceil(0.48 / step) + 1, Math.ceil(0.92 / step) + 1]
  const back = new Float32Array(nx * ny).fill(NaN)
  const front = back.slice()
  const at = (i: number, j: number) => i + nx * j
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = box.min.x + i * step
      const y = box.min.y + j * step
      // The arms hang beside the trunk.
      if (y < 1.2 && abs(x) > along(WIDE, y)) continue
      const line = hits(x, y)
      if (line.length < 2) continue
      back[at(i, j)] = line[0]
      front[at(i, j)] = line.at(-1)!
    }
  // Shorts are flat between the belly and the thighs.
  const eased = (t: number) => max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t)))
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [x, y] = [box.min.x + i * step, box.min.y + j * step]
      if (Number.isNaN(front[at(i, j)])) continue
      const flat = y > 0.75 ? along(FLAT, y) : min(front[at(i, j)], along(FLAT, y))
      const amount = eased((0.125 - abs(x)) / 0.05) * eased((1.02 - y) / 0.09) * eased((y - 0.69) / 0.05)
      front[at(i, j)] += (flat - front[at(i, j)]) * amount
    }
  // Then both sides are smoothed over about two centimeters.
  const smooth = (field: Float32Array) => {
    for (let round = 0; round < 26; round++) {
      const before = field.slice()
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          if (Number.isNaN(before[at(i, j)])) continue
          let [sum, count] = [0, 0]
          for (const [p, q] of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const near = before[at(i + p, j + q)]
            if (!Number.isNaN(near)) [sum, count] = [sum + near, count + 1]
          }
          field[at(i, j)] = sum / count
        }
    }
  }
  smooth(back)
  smooth(front)
  // How far a point is from the body, measured on a grid.
  const nz = Math.ceil(0.38 / step) + 1
  const spot = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const inside = new Uint8Array(nx * ny * nz)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const z = box.min.z + k * step
        inside[spot(i, j, k)] = Number(z > back[at(i, j)] && z < front[at(i, j)])
      }
  const far = distances(inside, [nx, ny, nz], step)
  const body: Solid = (x, y, z) => {
    const place = [(x - box.min.x) / step, (y - box.min.y) / step, (z - box.min.z) / step]
    const size = [nx, ny, nz]
    const low = place.map((p, axis) => max(0, min(size[axis] - 2, Math.floor(p))))
    const share = place.map((p, axis) => max(0, min(1, p - low[axis])))
    let sum = 0
    for (let c = 0; c < 8; c++) {
      const bits = [c & 1, (c >> 1) & 1, c >> 2]
      const weight = bits.reduce((all, bit, axis) => all * (bit ? share[axis] : 1 - share[axis]), 1)
      sum += weight * far[spot(low[0] + bits[0], low[1] + bits[1], low[2] + bits[2])]
    }
    return sum
  }
  // A little larger than it will be. The hems are cut afterwards, so that they are clean lines.
  const worn: Solid = (x, y, z) => max(body(x, y, z) - 0.008, covered(x, y, z) - 0.012)
  return surfaceOf(worn, box.clone().expandByScalar(0.004), 0.004, 60_000)
}

/** The part of a mesh where `field` is below zero, with a clean edge. */
function clipped({ places, index }: Mesh, field: Solid): Mesh {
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

/**
 * An invented face. The one in the archive is that of the man who was scanned, a little crooked, as every face is.
 * Here both sides are the average of the two, and the middle of the face is smoothed.
 */
function withFace(skin: Mesh): Mesh {
  const front = crossings(skin)
  const places = skin.places.slice()
  const beside = new Map<number, Set<number>>()
  const isFace = (x: number, y: number, z: number) => y > 1.48 && y < 1.7 && z > 0.12 && abs(x) < 0.065
  for (let i = 0; i < places.length; i += 3) {
    const [x, y, z] = places.subarray(i, i + 3)
    if (!isFace(x, y, z)) continue
    beside.set(i / 3, new Set())
    const other = front(-x, y).at(-1)
    const own = front(x, y).at(-1)
    // Only what can be seen from the front, so not the folds of the lids and the nostrils.
    if (other === undefined || own === undefined || abs(own - z) > 1e-4 || abs(other - own) > 0.01) continue
    const fade = min(1, (0.065 - abs(x)) / 0.02, (z - 0.12) / 0.02, (y - 1.48) / 0.02, (1.7 - y) / 0.02)
    places[i + 2] = z + ((other - z) / 2) * fade
  }
  for (let i = 0; i < skin.index.length; i++) {
    const from = beside.get(skin.index[i])
    if (from) from.add(skin.index[i % 3 === 2 ? i - 2 : i + 1]).add(skin.index[i % 3 === 0 ? i + 2 : i - 1])
  }
  for (let round = 0; round < 12; round++) {
    const before = places.slice()
    for (const [i, near] of beside) {
      const [x, y, z] = before.subarray(i * 3, i * 3 + 3)
      // Not around the eyes, which have to stay in their lids.
      const eye = max(0, 1 - hypot((abs(x) - 0.032) / 0.022, (y - 1.598) / 0.016))
      const weight = eye > 0 ? 0 : 0.5 * min(1, max(0, (z - 0.12) / 0.02))
      for (let axis = 0; axis < 3; axis++) {
        let sum = 0
        for (const j of near) sum += before[j * 3 + axis]
        places[i * 3 + axis] += (sum / near.size - before[i * 3 + axis]) * weight
      }
    }
  }
  return { places, index: skin.index }
}

/** The distance of each cell to the edge of the solid, below zero inside, then smoothed a little. */
function distances(inside: Uint8Array, [nx, ny, nz]: number[], step: number): Float32Array {
  const across = (from: 0 | 1) => {
    let field = Float64Array.from(inside, (cell) => (cell === from ? 0 : 1e9))
    const line = (count: number, start: number, stride: number) => {
      // The lower envelope of parabolas, by Felzenszwalb and Huttenlocher.
      const f = Float64Array.from({ length: count }, (_, q) => field[start + q * stride])
      const v = new Int32Array(count)
      const z = new Float64Array(count + 1)
      let k = 0
      z[0] = -Infinity
      z[1] = Infinity
      for (let q = 1; q < count; q++) {
        let s = 0
        for (;;) {
          s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
          if (s > z[k] || k === 0) break
          k--
        }
        if (s <= z[k]) s = -Infinity
        else k++
        if (s === -Infinity) k = 0
        v[k] = q
        z[k] = s
        z[k + 1] = Infinity
      }
      k = 0
      for (let q = 0; q < count; q++) {
        while (z[k + 1] < q) k++
        field[start + q * stride] = (q - v[k]) ** 2 + f[v[k]]
      }
    }
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) line(nx, nx * (j + ny * k), 1)
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) line(ny, i + nx * ny * k, nx)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) line(nz, i + nx * j, nx * ny)
    return field
  }
  const [out, within] = [across(1), across(0)]
  let field = Float32Array.from(out, (d, i) => (Math.sqrt(d) - Math.sqrt(within[i])) * step)
  for (let round = 0; round < 3; round++) {
    const before = field.slice()
    for (const stride of [1, nx, nx * ny])
      for (let i = stride; i < field.length - stride; i++)
        field[i] += (before[i - stride] + before[i + stride] - 2 * before[i]) * 0.15
  }
  return field
}

// --- Read, sort, make lighter and write ---
const folder = process.argv[2]
if (!folder) throw new Error('Name the folder with the unpacked files')
const found = new Map<string, Mesh[]>(PARTS.map(([part]) => [part, []]))
for (const file of readdirSync(folder)
  .filter((name) => name.endsWith('.obj'))
  .sort()) {
  const head = readFileSync(join(folder, file), 'utf8').slice(0, 1200)
  const part = partOf(/English name : (.*)/.exec(head)?.[1] ?? '')
  if (part) found.get(part)!.push(read(join(folder, file)))
}
for (const [file, part] of UNNAMED) found.get(part)!.push(read(join(folder, `${file}.obj`)))

// The muscles that the archive lacks, and room for the one at the front of the belly.
const all = (part: string) => joined(found.get(part)!)
const frontOf = crossings(all('skin'))
const skull = all('skull')
const sideOf = crossings({
  places: skull.places.map((_, i) => skull.places[i - (i % 3) + (((i % 3) + 1) % 3)]),
  index: skull.index,
})
const ribsAt = crossings(all('ribs'))
const musclesAt = crossings(all('back-muscles'))
/** The lower tips of the shoulder blades. The broad back muscle runs over them. */
const tips = {
  ...all('shoulder-bones'),
  places: all('shoulder-bones').places.filter((_, i, places) => places[i - (i % 3) + 1] < 1.285),
}
/** The rear of the spine at a height, evened out from one vertebra to the next. */
function rearOf(y: number) {
  const { places } = all('spine')
  let [sum, count] = [0, 0]
  for (let row = -2; row <= 2; row++) {
    let rear = Infinity
    for (let i = 0; i < places.length; i += 3)
      if (Math.abs(places[i]) < 0.008 && Math.abs(places[i + 1] - y - row * 0.012) < 0.012)
        rear = Math.min(rear, places[i + 2])
    if (rear < Infinity) [sum, count] = [sum + rear, count + 1]
  }
  return sum / count
}
/** Lets the side belly muscle go down to the straight one, instead of ending in a step. */
const sunk = ({ places, index }: Mesh) => ({
  places: places.map((place, i) => {
    if (i % 3 !== 2 || place < 0.12) return place
    const [x, y] = [Math.abs(places[i - 2]), places[i - 1]]
    return place - 0.008 * (1 - eased((x - beltAt(y)) / 0.03)) * eased((y - 0.95) / 0.1)
  }),
  index,
})
const both = (mesh: Mesh) => [mesh, mirrored(mesh)]
found.set(
  'broad-back-muscles',
  both(
    broadBack(
      [...['ribs', 'back-muscles', 'belly-muscles', 'rib-muscles'].map(all), tips],
      rearOf,
      (x, y) => musclesAt(x, y)[0],
    ),
  ),
)
found.set('chewing-muscles', [...both(cheek()), ...both(temple((y, z) => sideOf(y, z).at(-1)))])
found.set('belly-muscles', [
  ...found
    .get('belly-muscles')!
    .map((mesh) => clipped(mesh, (x, y, z) => (isInBelt(x, y, z) ? 1 : -1)))
    // Without the scraps that the cut leaves.
    .map((mesh) => pieces(mesh).reduce((a, b) => (b.index.length > a.index.length ? b : a)))
    .map(sunk),
  ...both(
    straightBelly(
      (x, y) => frontOf(x, y).at(-1),
      (x, y) => ribsAt(x, y).at(-1),
    ),
  ),
])
const result: [string, Mesh][] = []
const share = (meshes: readonly Mesh[]) => meshes.map((mesh) => areaOf(mesh) ** 0.62)
for (const [from, to, total] of [
  [0, FIRST_MUSCLE, TOTAL.bones],
  [FIRST_MUSCLE, FIRST_OUTSIDE, TOTAL.muscles],
] as const) {
  const parts = PARTS.slice(from, to).map(([part]) => part)
  const whole = parts.flatMap((part) => share(found.get(part)!)).reduce((sum, one) => sum + one, 0)
  for (const part of parts) {
    const meshes = found.get(part)!
    if (!meshes.length) throw new Error(`Nothing found for ${part}`)
    const shares = share(meshes)
    result.push([part, joined(meshes.map((mesh, i) => lighter(mesh, (total * shares[i]) / whole)))])
  }
}
const skin = outside(joined(found.get('skin')!))
const cloth = clothes(found.get('skin')![0])
const clothMesh: Mesh = {
  places: Float32Array.from(cloth.getAttribute('position').array),
  index: Uint32Array.from(cloth.index!.array),
}
result.push(['clothes', lighter(clipped(clothMesh, covered), 8_500)])
// No skin under the clothes, only a little under the hems.
const bare = clipped(joined([withFace(skin), ...found.get('ears')!]), (x, y, z) => -0.02 - covered(x, y, z))
result.push(['skin', lighter(bare, FIXED.skin)])
for (const part of ['hair', 'eyes', 'irises']) {
  const meshes = found.get(part)!
  const shares = share(meshes)
  const whole = shares.reduce((sum, one) => sum + one, 0)
  result.push([part, joined(meshes.map((mesh, i) => lighter(mesh, (FIXED[part] * shares[i]) / whole)))])
}

// One file: a list of the parts, then their points in steps of a tenth of a millimeter, then their triangles.
const STEP = 1e-4
const head = result.map(([part, { places, index }]) => ({
  part,
  points: places.length / 3,
  triangles: index.length / 3,
}))
const list = Buffer.from(JSON.stringify(head))
const size = Buffer.alloc(4)
size.writeUInt32LE(list.length)
const bytes = gzipSync(
  Buffer.concat([
    size,
    list,
    ...result.flatMap(([, { places, index }]) => {
      const points = Int16Array.from(places, (place) => Math.round(place / STEP))
      // Each as the step from the one before, which packs far better.
      const steps = Int32Array.from(index, (i, at) => i - (at ? index[at - 1] : 0))
      return [Buffer.from(points.buffer), Buffer.from(steps.buffer)]
    }),
  ]),
  { level: 9 },
)
writeFileSync(join(import.meta.dirname, 'human-body.bin.gz'), bytes)
for (const { part, points, triangles } of head) console.log(part, points, triangles)
console.log(
  'together',
  head.reduce((sum, { triangles }) => sum + triangles, 0),
  'triangles,',
  bytes.length,
  'bytes',
)
