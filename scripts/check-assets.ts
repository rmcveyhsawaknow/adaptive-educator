// Reports the size of every shipped model and fails when one breaks its budget, when a scene's models add up
// to too much, or when a file has no license entry. Run it with `npm run check:assets`.
// The limits are in asset-budgets.json. The reasons are in docs/design/art-direction.md.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import { NodeIO, type Document } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { getSceneVertexCount, VertexCountMethod } from '@gltf-transform/functions'
import type { QualityTier } from '../src/env/core/quality.ts'
import { viewsOf } from '../src/env/study/model.ts'
import type { StudyModel } from '../src/schema/content.ts'
import budgets from './asset-budgets.json' with { type: 'json' }

export interface Cost {
  kilobytes: number
  triangles: number
  drawCalls: number
  /** Longest side of the largest texture, in pixels. */
  textureSize: number
  /** Memory on the graphics card, where textures are not compressed. */
  textureMegabytes: number
}

export interface ManifestEntry {
  author: string
  license: string
  source: string
  changes: string
  /** The license text in public/licenses/, for a license that asks to pass it on. */
  notice?: string
  /** The environments that load this model. Their totals are checked too. */
  scenes: string[]
}

/** docs/licensing.md allows these. NC, ND and share-alike licenses are not allowed. */
const LICENSES = new Set(['CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'MIT', 'Apache-2.0', 'public-domain'])

export function measure(document: Document, bytes: number): Cost {
  const root = document.getRoot()
  let drawCalls = 0
  let vertices = 0
  for (const scene of root.listScenes()) {
    vertices += getSceneVertexCount(scene, VertexCountMethod.RENDER)
    scene.traverse((node) => (drawCalls += node.getMesh()?.listPrimitives().length ?? 0))
  }
  const sizes = root.listTextures().map((texture) => texture.getSize() ?? [0, 0])
  return {
    kilobytes: bytes / 1024,
    triangles: vertices / 3,
    drawCalls,
    textureSize: Math.max(0, ...sizes.flat()),
    // Four bytes per pixel, plus a third for the smaller copies used at a distance.
    textureMegabytes: sizes.reduce((sum, [w, h]) => sum + (w * h * 4 * 4) / 3, 0) / 1024 ** 2,
  }
}

/** One message for every limit that `cost` is over. */
export function overBudget(name: string, cost: Cost, budget: Partial<Cost>): string[] {
  return (Object.keys(budget) as (keyof Cost)[])
    .filter((key) => cost[key] > budget[key]!)
    .map((key) => `${name}: ${key} is ${Math.ceil(cost[key])}, and the limit is ${budget[key]}`)
}

export function checkEntry(name: string, entry: ManifestEntry | undefined): string[] {
  if (!entry) return [`${name}: has no entry in art/manifest.json`]
  const problems = (['author', 'license', 'source', 'changes'] as const)
    .filter((field) => !entry[field])
    .map((field) => `${name}: the manifest entry has no ${field}`)
  if (entry.license && !LICENSES.has(entry.license)) {
    problems.push(`${name}: the license ${entry.license} is not allowed by docs/licensing.md`)
  }
  if (entry.license === 'Apache-2.0' && !entry.notice)
    problems.push(`${name}: Apache-2.0 asks for its license text, so name the file in "notice"`)
  if (entry.notice && !existsSync(join(import.meta.dirname, '../public/licenses', entry.notice)))
    problems.push(`${name}: public/licenses/${entry.notice} does not exist`)
  if (!entry.scenes?.length) problems.push(`${name}: the manifest entry names no scenes`)
  return problems
}

export function sceneTotals(
  costs: ReadonlyMap<string, Cost>,
  manifest: Record<string, ManifestEntry>,
): Map<string, Cost> {
  const totals = new Map<string, Cost>()
  for (const [name, cost] of costs) {
    for (const scene of manifest[name]?.scenes ?? []) {
      const total = totals.get(scene)
      totals.set(scene, {
        kilobytes: (total?.kilobytes ?? 0) + cost.kilobytes,
        triangles: (total?.triangles ?? 0) + cost.triangles,
        drawCalls: (total?.drawCalls ?? 0) + cost.drawCalls,
        textureSize: Math.max(total?.textureSize ?? 0, cost.textureSize),
        textureMegabytes: (total?.textureMegabytes ?? 0) + cost.textureMegabytes,
      })
    }
  }
  return totals
}

/** Problems of the files that `npm run assets` makes for one study model. `files` are the names in its folder. */
export function checkStudyModel(
  model: Pick<StudyModel, 'id' | 'parts' | 'steps' | 'layers'>,
  files: ReadonlySet<string>,
  shapes: ReadonlyMap<QualityTier, { document: Document; bytes: number }>,
): string[] {
  const problems: string[] = []
  const say = (message: string) => problems.push(`study model ${model.id}: ${message}`)
  for (const [tier, limits] of Object.entries(budgets.study) as [QualityTier, Partial<Cost>][]) {
    const shape = shapes.get(tier)
    if (!shape) {
      say(`${tier}.glbz is missing. Run npm run assets`)
      continue
    }
    problems.push(
      ...overBudget(`study model ${model.id}, ${tier}`, measure(shape.document, shape.bytes), limits),
    )
    const nodes = shape.document.getRoot().listNodes()
    for (const { id } of model.parts) {
      let drawn = false
      nodes.find((node) => node.getName() === id)?.traverse((node) => (drawn ||= node.getMesh() !== null))
      if (!drawn) say(`the part "${id}" has no shape in ${tier}.glbz`)
    }
    const known = new Set(model.parts.map(({ id }) => id))
    for (const scene of shape.document.getRoot().listScenes())
      for (const node of scene.listChildren())
        if (!known.has(node.getName())) say(`"${node.getName()}" in ${tier}.glbz is no part of the model`)
  }
  for (const { value } of viewsOf(model))
    for (let step = 0; step <= (model.steps?.length ?? 0); step++)
      if (!files.has(`${value}-${step}.webp`)) say(`the picture ${value}-${step}.webp is missing`)
  return problems
}

const names = (folder: string) =>
  existsSync(folder)
    ? readdirSync(folder)
        .filter((file) => file.endsWith('.glb'))
        .map((file) => file.slice(0, -4))
    : []

const rounded = (cost: Cost) =>
  Object.fromEntries(Object.entries(cost).map(([key, value]) => [key, Math.round(value * 10) / 10]))

if (import.meta.main) {
  const root = join(import.meta.dirname, '..')
  const shipped = join(root, 'public/assets/models')
  const models = join(root, 'content/models')
  const manifest: Record<string, ManifestEntry> = JSON.parse(
    readFileSync(join(root, 'art/manifest.json'), 'utf8'),
  ).models
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  const problems: string[] = []
  const costs = new Map<string, Cost>()
  for (const name of names(shipped)) {
    const file = join(shipped, `${name}.glb`)
    const cost = measure(await io.read(file), statSync(file).size)
    costs.set(name, cost)
    problems.push(...checkEntry(name, manifest[name]), ...overBudget(name, cost, budgets.model))
  }
  const totals = sceneTotals(costs, manifest)
  for (const [scene, cost] of totals) problems.push(...overBudget(`scene ${scene}`, cost, budgets.scene))

  const sources = new Set(names(join(root, 'art/models')))
  for (const name of sources) if (!costs.has(name)) problems.push(`${name}: not built. Run npm run assets`)
  for (const name of costs.keys())
    if (!sources.has(name)) problems.push(`${name}: has no source in art/models`)
  for (const name of Object.keys(manifest))
    if (!costs.has(name) && !existsSync(join(models, 'media', name.replace(/^study\//, ''))))
      problems.push(`${name}: in the manifest, but not shipped`)

  const studied: Record<string, Partial<Cost>> = {}
  for (const file of readdirSync(models).filter((name) => name.endsWith('.json'))) {
    const model = JSON.parse(readFileSync(join(models, file), 'utf8')) as StudyModel
    const folder = join(models, 'media', model.id)
    // content:check refuses a course that shows a model without shapes.
    if (!existsSync(folder)) continue
    const shapes = new Map<QualityTier, { document: Document; bytes: number }>()
    for (const tier of ['low', 'medium', 'high'] as const) {
      const path = join(folder, `${tier}.glbz`)
      if (!existsSync(path)) continue
      const bytes = readFileSync(path)
      const document = await io.readBinary(gunzipSync(bytes))
      shapes.set(tier, { document, bytes: bytes.length })
      studied[`${model.id} ${tier}`] = rounded(measure(document, bytes.length))
    }
    problems.push(...checkStudyModel(model, new Set(readdirSync(folder)), shapes))
    problems.push(...checkEntry(`study/${model.id}`, manifest[`study/${model.id}`]))
  }

  console.table(Object.fromEntries([...costs].map(([name, cost]) => [name, rounded(cost)])))
  console.table(Object.fromEntries([...totals].map(([name, cost]) => [`scene ${name}`, rounded(cost)])))
  console.table(studied)
  if (problems.length > 0) {
    console.error(`${problems.join('\n')}\n\nSee "Models" in docs/design/art-direction.md.`)
    process.exit(1)
  }
  console.log('Every model is within budget and has a license entry.')
}
