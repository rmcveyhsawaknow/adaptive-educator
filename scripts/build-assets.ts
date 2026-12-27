// Turns every model in art/models/ into a small one in public/assets/models/. Run `npm run assets` after adding
// or changing a source model, and commit both files. Guide: docs/design/art-direction.md.
import { mkdirSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { NodeIO, type Document } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  dedup,
  flatten,
  join as joinMeshes,
  prune,
  quantize,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import budgets from './asset-budgets.json' with { type: 'json' }

/**
 * Joins parts, drops detail too small to see, stores vertices as short integers and textures as WebP.
 * three.js reads the result without a decoder, so the content security policy can keep WebAssembly blocked.
 */
export async function compress(document: Document): Promise<void> {
  const { textureSize } = budgets.model
  await MeshoptSimplifier.ready
  await document.transform(
    dedup(),
    flatten(),
    joinMeshes(),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: 0.0005 }),
    prune(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [textureSize, textureSize],
      quality: 85,
    }),
    quantize(),
  )
}

if (import.meta.main) {
  const root = join(import.meta.dirname, '..')
  const target = join(root, 'public/assets/models')
  mkdirSync(target, { recursive: true })
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  for (const file of readdirSync(join(root, 'art/models')).filter((name) => name.endsWith('.glb'))) {
    const document = await io.read(join(root, 'art/models', file))
    await compress(document)
    await io.write(join(target, basename(file)), document)
    console.log(`Built ${file}`)
  }
}
