import type { BufferAttribute } from 'three'
import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import model from '../../content/models/rain-garden.json'
import { build } from '../../art/study/rain-garden'
import {
  BOWL,
  edgeAt,
  EMPTY,
  frontAt,
  FULL,
  groundAt,
  GROUPS,
  heapAt,
  HEAPS,
  heapSpot,
  landAt,
  levelAt,
  looseAt,
  mix,
  mulchAt,
  PLANTS,
  puffAt,
  rainAt,
  SAND,
  SEEP,
  seepAt,
  sipAt,
  tailAt,
} from '../../art/study/rain-garden-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the rain garden', () => {
  it('has a hollow with mulch on loose soil, above the groundwater', () => {
    const { x } = BOWL
    expect(groundAt(x, 0)).toBeLessThan(-10)
    expect(groundAt(-90, 0)).toBeCloseTo(0)
    expect(mulchAt(x, 0)).toBeGreaterThan(groundAt(x, 0))
    expect(looseAt(x, 0)).toBeLessThan(groundAt(x, 0) - 20)
    expect(looseAt(x, 0)).toBeGreaterThan(SAND + 10)
    expect(looseAt(-90, 0)).toBeCloseTo(groundAt(-90, 0))
  })

  it('has a pool that never flows over the edge, and stands on the mulch', () => {
    for (const phase of phases) expect(levelAt(phase)).toBeLessThan(-1)
    expect(EMPTY).toBeCloseTo(mulchAt(BOWL.x, 0))
  })

  it('fills while it rains, and is empty in the last step', () => {
    expect(levelAt(at('storm'))).toBeLessThan((FULL + EMPTY) / 2)
    expect(rainAt(at('storm')) && rainAt(at('full'))).toBe(true)
    expect(frontAt(at('storm'))).toBe(1)
    expect(levelAt(at('full'))).toBeGreaterThan(FULL - 1)
    expect(rainAt(at('sink'))).toBe(false)
    expect(tailAt(at('sink'))).toBe(1)
    expect(levelAt(at('sink'))).toBeLessThan(levelAt(at('full')))
    expect(levelAt(at('sink'))).toBeGreaterThan(EMPTY + 2)
    expect(levelAt(at('dry'))).toBe(EMPTY)
  })

  it('leads water down to the groundwater, then into the roots, and then into the air', () => {
    const deep = Array.from({ length: GROUPS }, (_, i) => seepAt(i, at('deep')))
    const height = (way: number) => mix(...SEEP, way)
    expect(deep.some((way) => height(way) < SAND && way < 1)).toBe(true)
    // While the pool sinks in, no water has left the garden soil. So only one step shows water at the groundwater
    for (const id of ['storm', 'full', 'sink'])
      for (let i = 0; i < GROUPS; i++) expect(height(seepAt(i, at(id)))).toBeGreaterThan(looseAt(BOWL.x, 0))
    expect(sipAt(0, at('deep'))).toBeGreaterThan(0)
    expect(puffAt(1, at('dry'))).toBeGreaterThan(0)
    const first = (of: (phase: number) => number) => phases.find((phase) => of(phase) > 0)!
    expect(first((phase) => seepAt(0, phase))).toBeLessThan(first((phase) => sipAt(0, phase)))
    expect(first((phase) => sipAt(0, phase))).toBeLessThan(first((phase) => puffAt(0, phase)))
  })

  it('lets no drop of rain fall through the roof, the ground or the mulch', () => {
    const source = build('low')
    const rain = source.bodies.find(({ name }) => name === 'rain')!
    let onRoof = 0
    for (const { geometry } of rain.pieces) {
      const { position } = geometry.attributes
      for (let i = 0; i < position!.count; i++) {
        const start = new Vector3().fromBufferAttribute(position as BufferAttribute, i)
        const land = landAt(start.x * 1000, start.z * 1000)
        for (const shape of [(p: Vector3) => p, ...rain.morphs!])
          expect(shape(start.clone()).y * 1000).toBeGreaterThan(land - 0.01)
        if (land > 40) onRoof++
      }
    }
    expect(onRoof).toBeGreaterThan(0)
  })

  it('leaves the dirt on top of the mulch', () => {
    for (let heap = 0; heap < HEAPS; heap++) {
      const [x, y, z] = heapSpot(heap)
      expect(y).toBeGreaterThan(mulchAt(x, z))
      for (const phase of phases) expect(heapAt(heap, phase).at[1]).toBeGreaterThanOrEqual(y - 1e-9)
      for (const phase of phases) {
        const [atX, atY, atZ] = heapAt(heap, phase).at
        if (edgeAt(atX, atZ) < 1) expect(atY).toBeGreaterThan(mulchAt(atX, atZ))
      }
      expect(heapAt(heap, at('dry')).at).toEqual([x, y, z])
      expect(heapAt(heap, at('dry')).size).toBe(1)
    }
  })

  it('has roots that stay in the garden soil', () => {
    for (const { x, z, deep } of PLANTS) expect(groundAt(x, z) - deep).toBeGreaterThan(looseAt(x, z))
  })

  it('hides whatever goes back to its start, also between two frames', () => {
    const source = build('low')
    const [pose, frames, jumps] = [source.pose!, source.frames!, source.jumps!]
    for (let i = 0; i < frames; i++) {
      if (jumps.some((jump) => Math.abs(jump * frames - (i + 1)) < 0.01)) continue
      const [now, next] = [pose(i / frames), pose(((i + 1) % frames) / frames)]
      for (const { name } of source.bodies) {
        const [a, b] = [now[name], next[name]]
        if (!a?.position || !b?.position || a.position.distanceTo(b.position) < 0.0095) continue
        const seen = [a, b].map(({ scale }) => (scale ? Math.min(...scale.toArray()) : 1))
        expect(Math.max(...seen), `${name} at frame ${i}`).toBeLessThan(0.001)
      }
    }
  })
})
