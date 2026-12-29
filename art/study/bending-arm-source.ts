// Makes art/study/bending-arm.bin.gz from BodyParts3D, © The Database Center for Life Science, licensed under CC
// Attribution 4.0 International. Only needed to change which parts or how much detail the model has:
//
//   npx tsx art/study/bending-arm-source.ts isa_BP3D_4.0_obj_99
//
// How to get the archive: art/study/human-body-source.ts. This takes the left arm, with more detail than human-body has.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { clipped, joined, lighter, outside, packed, read } from './body-archive.ts'
import { armOnly, partOfArm } from './bending-arm-motion.ts'
import { pieces } from './human-body.ts'
import type { Mesh } from './human-body-muscles.ts'

/** The most triangles that a piece of each part keeps. */
const MOST: Record<string, number> = {
  skin: 26_000,
  'shoulder-bones': 3_000,
  'upper-arm-bone': 3_800,
  'hand-bones': 420,
  'forearm-muscles': 1_900,
  'hand-muscles': 320,
}

const folder = process.argv[2]
if (!folder) throw new Error('Name the folder with the unpacked files')
const found = new Map<string, Mesh[]>()
for (const file of readdirSync(folder)
  .filter((name) => name.endsWith('.obj'))
  .sort()) {
  const head = readFileSync(join(folder, file), 'utf8').slice(0, 1200)
  const part = partOfArm(/English name : (.*)/.exec(head)?.[1] ?? '')
  if (part) found.set(part, [...(found.get(part) ?? []), read(join(folder, file))])
}
// What lies toward the trunk is cut off along one plane.
/** Closes the slit that the skin of the archive has between two fingers. */
function filled({ places, index }: Mesh): Mesh {
  const edges = new Set<string>()
  index.forEach((from, i) => edges.add(`${from},${index[i % 3 === 2 ? i - 2 : i + 1]}`))
  const slit = [...edges]
    .filter((edge) => !edges.has(edge.split(',').reverse().join()))
    .map((edge) => edge.split(',').map(Number))
    .filter(([from]) => places[from * 3 + 1] < 1)
  const middle = [0, 1, 2].map(
    (k) => slit.reduce((sum, [from]) => sum + places[from * 3 + k], 0) / slit.length,
  )
  return {
    places: Float32Array.from([...places, ...middle]),
    index: Uint32Array.from([...index, ...slit.flatMap(([from, to]) => [to, from, places.length / 3])]),
  }
}
const cut = (mesh: Mesh) => clipped(mesh, armOnly)
const largest = (list: readonly Mesh[]) => list.reduce((a, b) => (b.index.length > a.index.length ? b : a))
const result = [...found].map(([part, meshes]): [string, Mesh] => {
  const whole = part === 'skin' ? [outside(joined(meshes))] : meshes
  const cutOff = ['skin', 'shoulder-bones', 'deltoid'].includes(part) ? whole.map(cut) : whole
  // The plane also meets the neck.
  const kept = part === 'skin' ? cutOff.map((mesh) => filled(largest(pieces(mesh)))) : cutOff
  return [
    part,
    joined(kept.filter(({ index }) => index.length).map((mesh) => lighter(mesh, MOST[part] ?? 2_000))),
  ]
})
const bytes = packed(result)
writeFileSync(join(import.meta.dirname, 'bending-arm.bin.gz'), bytes)
for (const [part, { places, index }] of result) console.log(part, places.length / 3, index.length / 3)
console.log(bytes.length, 'bytes')
