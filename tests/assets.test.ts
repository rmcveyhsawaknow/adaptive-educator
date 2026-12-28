import { Document } from '@gltf-transform/core'
import { describe, expect, it } from 'vitest'
import { compress } from '../scripts/build-assets'
import { checkEntry, measure, overBudget, sceneTotals, type ManifestEntry } from '../scripts/check-assets'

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
