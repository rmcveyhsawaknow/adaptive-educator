// Turns every model in art/models/ into a small one in public/assets/models/. Run `npm run assets` after adding
// or changing a source model, and commit both files. Guide: docs/design/art-direction.md.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { gzipSync } from 'node:zlib'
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
import { write, type StudySource, type Tier } from '../art/study/kit.ts'
import type {} from '../art/study/stills.ts'
import { viewsOf } from '../src/env/study/model.ts'
import type { StudyModel } from '../src/schema/content.ts'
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
  // A study model has a script that makes it at three levels of detail. Name some to build only those.
  // With --pictures, the shapes stay as they are and only the pictures are drawn, such as after a change of the light.
  const onlyPictures = process.argv.includes('--pictures')
  const wanted = process.argv.slice(2).filter((option) => !option.startsWith('--'))
  const made: string[] = []
  for (const file of readdirSync(join(root, 'content/models')).filter((name) => name.endsWith('.json'))) {
    const id = basename(file, '.json')
    if (wanted.length && !wanted.includes(id)) continue
    if (!existsSync(join(root, 'art/study', `${id}.ts`))) {
      console.log(`The study model ${id} has no script in art/study/ yet`)
      continue
    }
    if (onlyPictures) {
      made.push(id)
      continue
    }
    const { build } = (await import(`../art/study/${id}.ts`)) as { build(tier: Tier): StudySource }
    const media = join(root, 'content/models/media', id)
    mkdirSync(media, { recursive: true })
    for (const tier of ['low', 'medium', 'high'] as const)
      // Packed here, because GitHub Pages does not compress this kind of file.
      writeFileSync(
        join(media, `${tier}.glbz`),
        gzipSync(await io.writeBinary(await write(build(tier))), { level: 9 }),
      )
    made.push(id)
    console.log(`Built the study model ${id}`)
  }
  if (made.length) await drawStills(root, made)
}

/** Pictures for 2D mode: every view of a model, at rest and at every step. */
async function drawStills(root: string, ids: readonly string[]) {
  const { chromium } = await import('@playwright/test')
  const { createServer } = await import('vite')
  // Without hmr, or the page would load again in the middle when a file changes.
  const server = await createServer({
    root,
    logLevel: 'error',
    server: { port: 0, host: '127.0.0.1', hmr: false },
  })
  await server.listen()
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    for (const id of ids) {
      const model = JSON.parse(
        readFileSync(join(root, 'content/models', `${id}.json`), 'utf8'),
      ) as StudyModel
      const page = await browser.newPage()
      await page.goto(new URL('art/study/stills.html', server.resolvedUrls!.local[0]).href)
      await page.waitForFunction(() => 'openModel' in window)
      await page.evaluate(async (id) => void (window.drawModel = await window.openModel(id)), id)
      for (const { value } of viewsOf(model))
        for (let step = 0; step <= (model.steps?.length ?? 0); step++) {
          const picture = await page.evaluate(([view, step]) => window.drawModel!(view, step), [
            value,
            step,
          ] as const)
          const file = join(root, 'content/models/media', id, `${value}-${step}.webp`)
          writeFileSync(file, Buffer.from(picture.split(',')[1], 'base64'))
        }
      await page.close()
      console.log(`Drew the pictures of ${id}`)
    }
  } finally {
    await browser.close()
    await server.close()
  }
}
