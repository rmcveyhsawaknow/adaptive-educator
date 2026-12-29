import { Document } from '@gltf-transform/core'
import { describe, expect, it } from 'vitest'
import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three'
import { creased, write, type Body, type Tier } from '../art/study/kit'
import { compress } from '../scripts/build-assets'
import {
  checkEntry,
  checkStudyModel,
  measure,
  overBudget,
  sceneTotals,
  type ManifestEntry,
} from '../scripts/check-assets'

/** A flat sheet of `cells` by `cells` squares, drawn by `copies` nodes. */
function sheet(cells: number, copies = 1): Document {
  const document = new Document()
  const buffer = document.createBuffer()
  const points: number[] = []
  for (let x = 0; x < cells; x++) {
    for (let y = 0; y < cells; y++) {
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ])
        points.push(x + dx, y + dy, 0)
    }
  }
  const position = document
    .createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array(points))
    .setBuffer(buffer)
  const mesh = document
    .createMesh()
    .addPrimitive(
      document.createPrimitive().setAttribute('POSITION', position).setMaterial(document.createMaterial()),
    )
  const scene = document.createScene()
  for (let i = 0; i < copies; i++)
    scene.addChild(document.createNode().setMesh(mesh).setTranslation([0, 0, i]))
  return document
}

const entry: ManifestEntry = {
  author: 'A',
  license: 'CC0-1.0',
  source: 'https://example.com',
  changes: 'None',
  scenes: ['lab'],
}

describe('asset check', () => {
  it('counts what is drawn, so a mesh used twice counts twice', () => {
    expect(measure(sheet(4, 2), 2048)).toMatchObject({
      kilobytes: 2,
      triangles: 64,
      drawCalls: 2,
      textureSize: 0,
    })
  })

  it('names each limit that is broken', () => {
    const cost = measure(sheet(4), 2048)
    expect(overBudget('sheet', cost, { triangles: 32, kilobytes: 1 })).toEqual([
      'sheet: kilobytes is 2, and the limit is 1',
    ])
  })

  it('adds up the models of a scene', () => {
    const cost = measure(sheet(4), 1024)
    const totals = sceneTotals(
      new Map([
        ['a', cost],
        ['b', cost],
      ]),
      { a: entry, b: entry },
    )
    expect(totals.get('lab')).toMatchObject({ kilobytes: 2, triangles: 64, drawCalls: 2 })
  })

  it('needs a complete entry with a license the project allows', () => {
    expect(checkEntry('a', entry)).toEqual([])
    expect(checkEntry('a', undefined)).toHaveLength(1)
    expect(checkEntry('a', { ...entry, license: 'CC-BY-NC-4.0' })[0]).toContain('not allowed')
    expect(checkEntry('a', { ...entry, license: 'Apache-2.0' })[0]).toContain('license text')
    expect(checkEntry('a', { ...entry, license: 'Apache-2.0', notice: 'none.txt' })[0]).toContain(
      'not exist',
    )
    expect(checkEntry('a', { ...entry, author: '', scenes: [] })).toHaveLength(2)
  })
})

describe('asset build', () => {
  it('joins parts and removes detail that does not change the shape', async () => {
    const document = sheet(20, 3)
    await compress(document)
    const cost = measure(document, 0)
    expect(cost.drawCalls).toBe(1)
    expect(cost.triangles).toBeLessThan(100)
    expect(
      document
        .getRoot()
        .listExtensionsRequired()
        .map((e) => e.extensionName),
    ).toEqual(['KHR_mesh_quantization'])
  })
})

describe('study model files', () => {
  const model = {
    id: 'pump',
    parts: [{ id: 'case', name: 'Case', about: 'A box.', layer: 'shell' as const }],
  }
  const shape = async (part: string) => {
    const body: Body = {
      part,
      name: 'box',
      pieces: [{ geometry: new BoxGeometry(1, 1, 1), surface: 'cast', color: 0xffffff }],
    }
    return { document: await write({ bodies: [body] }), bytes: 1000 }
  }
  const pictures = new Set(['complete-0.webp', 'transparent-0.webp', 'cutaway-0.webp'])

  it('needs every part, level and picture', async () => {
    const right = await shape('case')
    const all = new Map(['low', 'medium', 'high'].map((tier) => [tier as Tier, right]))
    expect(checkStudyModel(model, pictures, all)).toEqual([])
    expect(checkStudyModel(model, new Set(), all)).toHaveLength(3)
    expect(checkStudyModel(model, pictures, new Map([...all].slice(1)))[0]).toContain('low.glbz is missing')
    expect(checkStudyModel(model, pictures, new Map([...all, ['low', await shape('lid')]]))).toEqual([
      'study model pump: the part "case" has no shape in low.glbz',
      'study model pump: "lid" in low.glbz is no part of the model',
    ])
  })

  it('keeps the light right on a shape that turns by more than a quarter', async () => {
    const plate: Body = {
      part: 'case',
      name: 'plate',
      pieces: [{ geometry: new BoxGeometry(1, 1, 1), surface: 'cast', color: 0xffffff }],
      // Upside down
      morphs: [(point) => point.set(point.x, -point.y, -point.z)],
    }
    const document = await write({ bodies: [plate] })
    const [shape] = document.getRoot().listMeshes()[0]!.listPrimitives()
    const [rest, turn] = [shape!, shape!.listTargets()[0]!].map((from) => from.getAttribute('NORMAL')!)
    for (let i = 0; i < rest!.getCount(); i++) {
      const [a, b] = [rest!.getElement(i, []), turn!.getElement(i, [])]
      expect(a[1]! + b[1]!).toBeCloseTo(-a[1]!, 1)
      expect(a[2]! + b[2]!).toBeCloseTo(-a[2]!, 1)
    }
  })

  it('gives each point of a small round shape its own light', () => {
    // A strip of 1 mm steps that bends a little at each. Its first and last face look 27 degrees apart.
    const at = Array.from({ length: 10 }, (_, i) => [0.02 * Math.sin(i / 19), 0.02 * Math.cos(i / 19)])
    const points = at.slice(1).flatMap(([x, y], i) => {
      const [a, b] = at[i]
      return [a, b, 0, a, b, 0.01, x, y, 0.01, a, b, 0, x, y, 0.01, x, y, 0]
    })
    const strip = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3))
    const { position, normal } = creased(strip, 35).attributes
    expect([...position.array]).toEqual([...strip.attributes.position.array])
    for (let i = 0; i < position.count; i++) {
      // On a round shape the light follows the place. At the two ends there is only one face to go by.
      const along = (normal.getX(i) * position.getX(i) + normal.getY(i) * position.getY(i)) / 0.02
      expect(Math.abs(along)).toBeGreaterThan(0.9995)
    }
    const box = creased(new BoxGeometry(0.004, 0.004, 0.004), 35).attributes.normal
    for (let i = 0; i < box.count; i++)
      expect([box.getX(i), box.getY(i), box.getZ(i)].filter((n) => Math.abs(n) > 0.001)).toHaveLength(1)
  })

  it('holds each level to its limit', async () => {
    const heavy = { ...(await shape('case')), bytes: 200 * 1024 }
    const all = new Map(['low', 'medium', 'high'].map((tier) => [tier as Tier, heavy]))
    expect(checkStudyModel(model, pictures, all)).toEqual([
      'study model pump, low: kilobytes is 200, and the limit is 150',
    ])
  })
})
