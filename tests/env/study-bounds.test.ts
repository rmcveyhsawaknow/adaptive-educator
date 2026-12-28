import { BoxGeometry, BufferAttribute, Group, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { boundsOf } from '../../src/env/study/bounds'

const box = (shift: number) => {
  const geometry = new BoxGeometry(2, 2, 2)
  const { count } = geometry.attributes.position!
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [
    new BufferAttribute(
      Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 0 ? shift : 0)),
      3,
    ),
  ]
  return new Mesh(geometry)
}

describe('boundsOf', () => {
  it('holds the first and the last shape of a part that changes, and no more', () => {
    const group = new Group().add(box(-5))
    group.position.y = 10
    const { min, max } = boundsOf(group)
    expect([min.toArray(), max.toArray()]).toEqual([
      [-6, 9, -1],
      [1, 11, 1],
    ])
  })

  it('takes a part that keeps its shape as it is', () => {
    const mesh = new Mesh(new BoxGeometry(2, 4, 6))
    expect(boundsOf(mesh).max.toArray()).toEqual([1, 2, 3])
  })
})
