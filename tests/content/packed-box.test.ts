import { describe, expect, it } from 'vitest'
import model from '../../content/models/packed-box.json'
import { COUNT, cubesAt, GROUPS } from '../../art/study/packed-box-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the box of cubes', () => {
  it('holds as many cubes at each step as its text says', () => {
    const cubes = { cube: 1, row: 5, layer: 20, 'two-layers': 40, full: 60 }
    for (const [id, count] of Object.entries(cubes)) expect(cubesAt(at(id)), id).toBe(count)
  })

  it('is as full as its three sides allow, at the start and at the end', () => {
    const { length, width, height } = COUNT
    expect(GROUPS.reduce((sum, { cubes }) => sum + cubes, 0)).toBe(length * width * height)
    for (const phase of [0, 1]) expect(cubesAt(phase)).toBe(60)
  })
})
