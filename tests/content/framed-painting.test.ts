import { expect, it } from 'vitest'
import { LAYERS, layerAt, pathOf, type Layer } from '../../art/study/framed-painting-motion.ts'
import model from '../../content/models/framed-painting.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const there = (layer: Layer, phase: number) => {
  const { away, seen } = layerAt(layer, phase)
  return seen === 1 && away === 0
}
const absent = (layer: Layer, phase: number) => layerAt(layer, phase).seen === 0

it('starts and ends with the finished painting', () => {
  for (const layer of LAYERS) {
    expect(there(layer, 0)).toBe(true)
    expect(there(layer, 1 - 1e-9)).toBe(true)
  }
})

it('puts each layer on the one below only when that one is in place', () => {
  const picture: Layer[] = [
    'canvas',
    'size',
    'ground',
    'sketch',
    'first-paint',
    'paint',
    'varnish',
    'frame',
  ]
  for (let phase = 0.07; phase < 1; phase += 0.002)
    for (let i = 1; i < picture.length; i++)
      if (!absent(picture[i]!, phase)) expect(there(picture[i - 1]!, phase)).toBe(true)
})

it('shows at each step what its text says', () => {
  expect(there('canvas', at('stretch')) && absent('size', at('stretch'))).toBe(true)
  expect(there('ground', at('prepare')) && absent('sketch', at('prepare'))).toBe(true)
  expect(there('sketch', at('draw')) && absent('first-paint', at('draw'))).toBe(true)
  // The next layer is on its way, so that both can be seen
  expect(there('first-paint', at('colors'))).toBe(true)
  for (const [layer, step] of [
    ['paint', 'colors'],
    ['varnish', 'finish'],
    ['frame', 'protect'],
    ['board', 'protect'],
    ['wire', 'protect'],
  ] as const) {
    const { away, seen } = layerAt(layer, at(step))
    expect(seen).toBe(1)
    expect(away).toBeGreaterThan(0.05)
    expect(away).toBeLessThan(0.6)
  }
})

it('keeps the canvas behind the paint, and its folded edges out of the wood', () => {
  const front = (layer: Layer, phase: number) => pathOf(layer, phase)[1] * layerAt(layer, phase).away
  for (let phase = 0; phase < 0.06; phase += 0.001)
    for (const layer of ['size', 'ground', 'sketch', 'first-paint', 'paint', 'varnish'] as const)
      expect(front('canvas', phase)).toBeLessThanOrEqual(front(layer, phase))
  for (let phase = 0; phase < 1; phase += 0.01) expect(pathOf('canvas', phase)[0]).toBe(0)
})
