// Makes art/study/woman-body.bin.gz from the parts that art/study/woman/*.py cut out of the CT scan of the Visible
// Human Female. How to run all of it: art/study/woman/README.md.
//
//   npx tsx art/study/woman-body-source.ts woman-parts.bin.gz
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { MeshoptSimplifier } from 'meshoptimizer'
import { packed } from './body-archive.ts'
import { stored } from './human-body.ts'
import type { Mesh } from './human-body-muscles.ts'

/** How many triangles of the skin each place gets. A learner looks at the face first, and fingers are small. */
const FINE: [name: string, triangles: number, is: (x: number, y: number) => boolean][] = [
  ['head', 13_000, (_, y) => y > 1.44],
  ['hands', 5_500, (x, y) => Math.abs(x) > 0.2 && y < 0.96],
  ['rest', 10_000, () => true],
]

/** Makes the skin lighter place by place. The edge between two places stays as it is, so nothing gapes there. */
function skinOf({ places, index }: Mesh): Mesh {
  const home = (at: number) =>
    FINE.findIndex(([, , is]) => is(places[index[at] * 3], places[index[at] * 3 + 1]))
  const made = FINE.flatMap(([, triangles], place) => {
    const own = index.filter((_, at) => home(at - (at % 3)) === place)
    return [...MeshoptSimplifier.simplify(own, places, 3, triangles * 3, 1, ['LockBorder'])[0]]
  })
  const kept = new Map<number, number>()
  const out: number[] = []
  for (const i of made)
    if (!kept.has(i)) {
      kept.set(i, out.length / 3)
      out.push(...places.subarray(i * 3, i * 3 + 3))
    }
  return { places: Float32Array.from(out), index: Uint32Array.from(made, (i) => kept.get(i)!) }
}

const file = process.argv[2]
if (!file) throw new Error('Name the file with the parts')

const parts = [...stored(resolve(file))].map(([part, mesh]): [string, Mesh] => [
  part,
  part === 'skin' ? skinOf(mesh) : mesh,
])
writeFileSync(join(import.meta.dirname, 'woman-body.bin.gz'), packed(parts))
for (const [part, { index }] of parts) console.log(part, index.length / 3)
