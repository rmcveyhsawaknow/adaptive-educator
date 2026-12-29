// Makes art/study/human-organs.bin.gz from BodyParts3D, © The Database Center for Life Science, licensed under CC
// Attribution 4.0 International. Only needed to change which organs or how much detail the model body-and-organs has.
// How to get the archive: human-body-source.ts. Then:
//
//   node art/study/human-organs-source.ts isa_BP3D_4.0_obj_99
//
// The archive has the airways and vessels inside the lungs but not their outer shape. That is made here: the lungs fill
// the room that the ribs, the diaphragm, the heart and the spine leave.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Box3, Vector3, type BufferGeometry } from 'three'
import { areaOf, clipped, crossings, joined, lighter, packed, read } from './body-archive.ts'
import type { Mesh } from './human-body-muscles.ts'
import { partOf, UNNAMED } from './human-body-parts.ts'
import { ORGANS, organOf } from './human-organs-parts.ts'
import { surfaceOf, type Solid } from './solid.ts'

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

const { abs, max, min } = Math

/** How many triangles each organ gets. */
const TRIANGLES: Record<string, number> = {
  cerebrum: 30_000,
  cerebellum: 6_000,
  'brain-stem': 2_400,
  'voice-box': 2_000,
  windpipe: 9_000,
  lungs: 16_000,
  heart: 14_000,
  gullet: 900,
  stomach: 3_000,
  'small-bowel': 17_000,
  'large-bowel': 11_000,
  liver: 8_000,
  gallbladder: 900,
  pancreas: 2_600,
  spleen: 1_600,
  kidneys: 3_600,
  'adrenal-glands': 900,
  ureters: 900,
  bladder: 1_300,
  'lung-arteries': 2_400,
  'lung-veins': 900,
  arteries: 9_000,
  veins: 6_000,
  'portal-vein': 2_000,
}

/** Many small shapes beside each other fall apart with few triangles. The light copy gets each of these as one shape. */
const PLAIN: Record<string, [step: number, triangles: number]> = {
  cerebrum: [0.004, 330],
  skull: [0.003, 560],
  'small-bowel': [0.003, 440],
  spine: [0.004, 400],
}

/** A box of cells, in which shapes are joined and their distances measured. */
class Cells {
  readonly step: number
  readonly box: Box3
  readonly size: [number, number, number]
  constructor(box: Box3, step: number) {
    this.box = box
    this.step = step
    const { x, y, z } = box.getSize(new Vector3())
    this.size = [x, y, z].map((side) => Math.ceil(side / step) + 1) as [number, number, number]
  }
  empty() {
    return new Uint8Array(this.size[0] * this.size[1] * this.size[2])
  }
  at(i: number, j: number, k: number) {
    return i + this.size[0] * (j + this.size[1] * k)
  }
  /** Calls `mark` with each cell and its middle. */
  each(mark: (x: number, y: number, z: number, at: number) => void) {
    const { min: low } = this.box
    for (let k = 0; k < this.size[2]; k++)
      for (let j = 0; j < this.size[1]; j++)
        for (let i = 0; i < this.size[0]; i++)
          mark(low.x + i * this.step, low.y + j * this.step, low.z + k * this.step, this.at(i, j, k))
  }
  /** Fills the cells inside a closed mesh. */
  fill(cells: Uint8Array, mesh: Mesh) {
    const hits = crossings(mesh)
    for (let j = 0; j < this.size[1]; j++)
      for (let i = 0; i < this.size[0]; i++) {
        const line = hits(this.box.min.x + i * this.step, this.box.min.y + j * this.step)
        // A line that only grazes the surface can meet it an odd number of times.
        for (let h = 1; h < line.length; h += 2) {
          const from = max(0, Math.ceil((line[h - 1] - this.box.min.z) / this.step))
          const to = min(this.size[2] - 1, Math.floor((line[h] - this.box.min.z) / this.step))
          for (let k = from; k <= to; k++) cells[this.at(i, j, k)] = 1
        }
      }
  }
  /** The distance to the edge of the filled cells, below zero inside. */
  solid(cells: Uint8Array): Solid {
    const far = distances(cells, this.size, this.step)
    return (x, y, z) => {
      const place = [x, y, z].map((at, axis) => (at - this.box.min.getComponent(axis)) / this.step)
      const low = place.map((p, axis) => max(0, min(this.size[axis] - 2, Math.floor(p))))
      let sum = 0
      for (let c = 0; c < 8; c++) {
        let weight = 1
        const corner = low.map((cell, axis) => {
          const bit = (c >> axis) & 1
          const share = max(0, min(1, place[axis] - cell))
          weight *= bit ? share : 1 - share
          return cell + bit
        })
        if (weight) sum += weight * far[this.at(corner[0], corner[1], corner[2])]
      }
      return sum
    }
  }
}

const meshOf = (geometry: BufferGeometry): Mesh => ({
  places: Float32Array.from(geometry.getAttribute('position').array),
  index: Uint32Array.from(geometry.index!.array),
})

/** Several closed shapes as one, without the walls between them. */
function united(meshes: readonly Mesh[], step: number, triangles: number): Mesh {
  const box = new Box3()
  const point = new Vector3()
  for (const { places } of meshes)
    for (let i = 0; i < places.length; i += 3) box.expandByPoint(point.fromArray(places, i))
  const cells = new Cells(box.expandByScalar(step * 4), step)
  const filled = cells.empty()
  for (const mesh of meshes) cells.fill(filled, mesh)
  // Closes the thin gaps between the pieces: grown by a little, then shrunk again.
  const near = cells.solid(filled)
  const closed = cells.empty()
  const by = step * 1.2
  cells.each((x, y, z, at) => (closed[at] = Number(near(x, y, z) < by)))
  const grown = cells.solid(closed)
  return meshOf(surfaceOf((x, y, z) => grown(x, y, z) + by, box, step, triangles))
}

/** How close the lungs come to what is around them. */
const GAP = 0.002
/** A ball of this radius finds its way through the lungs, but not between two ribs. */
const ROUND = 0.012

/** The five lobes of the two lungs, and the room that both take together. */
function lungs(walls: readonly Mesh[], triangles: number): { lobes: Mesh[]; room: Solid } {
  const cells = new Cells(new Box3(new Vector3(-0.16, 1.05, -0.02), new Vector3(0.16, 1.47, 0.24)), 0.0025)
  const wall = cells.empty()
  for (const mesh of walls) cells.fill(wall, mesh)
  cells.each((x, y, z, at) => {
    // The tissue between the two lungs, and the roof over their tops, which slopes down to the front with the first rib.
    if (abs(x) < 0.005 || y > 1.41 + (0.1 - z) * 0.6) wall[at] = 1
    // Below and in front of the tip of the heart, where only fat lies.
    if (x > 0 && x < 0.085 && y < 1.268 && z > 0.135) wall[at] = 1
  })
  const free = cells.solid(wall)
  const room = cells.empty()
  cells.each((x, y, z, at) => (room[at] = Number(free(x, y, z) > ROUND)))
  const both: Solid[] = []
  const lobes = [-1, 1].flatMap((side) => {
    // From a point in the middle of each lung to all that hangs together with it.
    const own = cells.empty()
    const start = [side * 0.075, 1.3, 0.06].map((p, axis) =>
      Math.round((p - cells.box.min.getComponent(axis)) / cells.step),
    )
    const from = cells.at(start[0], start[1], start[2])
    if (!room[from]) throw new Error('No room for a lung')
    const list = [from]
    own[from] = 1
    const [nx, ny] = cells.size
    for (const at of list)
      for (const next of [at - 1, at + 1, at - nx, at + nx, at - nx * ny, at + nx * ny])
        if (room[next] && !own[next]) {
          own[next] = 1
          list.push(next)
        }
    const inner = cells.solid(own)
    const lung: Solid = (x, y, z) => inner(x, y, z) - (ROUND - GAP)
    both.push(lung)
    /** Above zero over the slanting cleft, which runs from the fourth vertebra of the chest to the sixth rib in front. */
    const slant = (y: number, z: number) => (y - 1.37 + (z - 0.02)) / Math.SQRT2
    const level = (y: number) => y - 1.325
    const clefts: Solid[] =
      side < 0
        ? [
            // His right lung has three lobes.
            (_, y, z) => max(-slant(y, z), -level(y)),
            (_, y, z) => max(-slant(y, z), level(y)),
            (_, y, z) => slant(y, z),
          ]
        : [(_, y, z) => -slant(y, z), (_, y, z) => slant(y, z)]
    return clefts.map((cleft) =>
      meshOf(
        surfaceOf(
          (x, y, z) => max(lung(x, y, z), cleft(x, y, z) + 0.0012),
          cells.box,
          0.0025,
          Math.round(triangles / 5),
        ),
      ),
    )
  })
  return { lobes, room: (x, y, z) => min(both[0](x, y, z), both[1](x, y, z)) }
}

// --- Read, sort, make lighter and write ---
const folder = process.argv[2]
if (!folder) throw new Error('Name the folder with the unpacked files')
type Named = Mesh & { name: string }
const found = new Map<string, Named[]>(ORGANS.map(([part]) => [part, []]))
const walls: Mesh[] = []
/** Bones that the light copy gets as one shape. */
const bones: Record<string, Mesh[]> = { spine: [], skull: [] }
let trachea: Mesh | undefined
for (const file of readdirSync(folder)
  .filter((name) => name.endsWith('.obj'))
  .sort()) {
  const name =
    /English name : (.*)/.exec(readFileSync(join(folder, file), 'utf8').slice(0, 1200))?.[1] ?? ''
  const organ = organOf(name)
  if (name === 'Trachea') trachea = read(join(folder, file))
  if (organ) found.get(organ)!.push(read(join(folder, file)))
  if (['ribs', 'rib-muscles', 'diaphragm', 'spine'].includes(partOf(name) ?? ''))
    walls.push(read(join(folder, file)))
  // The sacrum closes the spine at its lower end.
  if (partOf(name) === 'spine' || name === 'Sacrum') bones.spine.push(read(join(folder, file)))
  if (['skull', 'jaw'].includes(partOf(name) ?? '')) bones.skull.push(read(join(folder, file)))
}
for (const [file, part] of UNNAMED)
  if (part === 'rib-muscles') walls.push(read(join(folder, `${file}.obj`)))

const around = ['heart', 'gullet', 'arteries', 'veins'].flatMap((part) => found.get(part)!)
if (!trachea) throw new Error('No windpipe found')
const chest = [...walls, ...around, trachea]
const { lobes, room } = lungs(chest, TRIANGLES.lungs)
// The airways of the archive belong to larger lungs. What would stick out of these is cut off.
const airways: Mesh[] = found
  .get('windpipe')!
  .map((mesh) =>
    /Trachea|main bronchus/.test(mesh.name)
      ? mesh
      : clipped(mesh, (x, y, z) =>
          // Between the windpipe and the lungs they run free.
          min(room(x, y, z) + 0.004, max(abs(x) - 0.045, abs(y - 1.3) - 0.08)),
        ),
  )
  .filter(({ index }) => index.length > 60)
const result: [string, Mesh][] = [...found].map(([part, shapes]) => {
  const meshes = part === 'windpipe' ? airways : shapes
  if (!meshes.length) throw new Error(`Nothing found for ${part}`)
  const total = TRIANGLES[part]
  if (part === 'liver') return [part, united(meshes, 0.002, total)]
  // Large pieces get less for their size, or the small ones would lose their shape.
  const shares = meshes.map((mesh) => areaOf(mesh) ** 0.7)
  const whole = shares.reduce((sum, one) => sum + one, 0)
  return [part, joined(meshes.map((mesh, i) => lighter(mesh, (total * shares[i]) / whole)))]
})
result.push(['lungs', joined(lobes)])
// The brain fills the skull, so that no triangles go to its inner side. The brain itself shrinks a little, or it would
// show through the coarse skull.
bones.skull.push(...found.get('cerebrum')!, ...found.get('cerebellum')!)
for (const [part, [step, triangles]] of Object.entries(PLAIN)) {
  const shape = united(bones[part] ?? found.get(part)!, step, triangles)
  if (part === 'cerebrum') {
    const middle = [0, 1.65, 0.08]
    shape.places = shape.places.map((place, i) => middle[i % 3] + (place - middle[i % 3]) * 0.95)
  }
  result.push([`plain-${part}`, shape])
}
const bytes = packed(result)
writeFileSync(join(import.meta.dirname, 'human-organs.bin.gz'), bytes)
for (const [part, { places, index }] of result) console.log(part, places.length / 3, index.length / 3)
console.log(bytes.length, 'bytes')
