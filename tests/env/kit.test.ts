import { Box3, Mesh, Scene, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { chamferBox, Kit, lightRoom, MAX_LAMPS } from '../../src/env/look'

describe('chamferBox', () => {
  it('keeps the outside size and points every facet outward', () => {
    const geometry = chamferBox(1, 0.5, 0.25)
    geometry.computeBoundingBox()
    expect(geometry.boundingBox!.getSize(new Vector3()).toArray()).toEqual([1, 0.5, 0.25])
    // 6 faces and 12 cut edges of two triangles, and 8 corners of one.
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    expect(position.count / 3).toBe(44)
    for (let i = 0; i < position.count; i++) {
      const point = new Vector3().fromBufferAttribute(position, i)
      expect(point.dot(new Vector3().fromBufferAttribute(normal, i))).toBeGreaterThan(0)
    }
  })
})

describe('Kit', () => {
  it('joins every part of the same finish into one mesh', () => {
    const kit = new Kit()
    for (let i = 0; i < 20; i++) kit.box([0.1, 0.1, 0.1], 0xff0000, { at: [i, 0, 0] })
    kit.cylinder(0.1, 1, 0x00ff00, { finish: 'metal' }).tube(
      [
        [5, 0, 0],
        [5, 1, 0],
        [6, 1, 0],
      ],
      0.02,
      0x0000ff,
    )
    const group = kit.build()
    expect(group.children.map((child) => child.name)).toEqual(['matte', 'metal'])
    const size = new Box3().setFromObject(group.children[0]).getSize(new Vector3())
    expect(size.x).toBeCloseTo(19.1)
    expect(kit.build().children).toHaveLength(0)
  })

  it('keeps each part’s color', () => {
    const group = new Kit().box([1, 1, 1], 0xffffff).box([1, 1, 1], 0x000000).build()
    const { array } = (group.children[0] as Mesh).geometry.getAttribute('color')
    expect([array[0], array[array.length - 1]]).toEqual([1, 0])
  })
})

describe('lightRoom', () => {
  it('refuses more lamps than a phone can draw', () => {
    const lamps = Array.from({ length: MAX_LAMPS + 1 }, () => ({ at: [0, 1, 0] as const }))
    expect(() => lightRoom(new Scene(), 'day', { lamps })).toThrow(/2 lamps/)
  })
})
