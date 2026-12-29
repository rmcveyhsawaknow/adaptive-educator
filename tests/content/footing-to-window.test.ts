import { describe, expect, it } from 'vitest'
import model from '../../content/models/footing-to-window.json'
import {
  flapAt,
  rainAt,
  sidesAt,
  sidingAt,
  sillAt,
  topAt,
  windowAt,
} from '../../art/study/footing-to-window-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** From the inside out, in the order of the work. */
const layers = [sillAt, windowAt, sidesAt, topAt, flapAt, sidingAt]

describe('the layers of a window', () => {
  it('are all on at the start and at the end of a cycle, without rain', () => {
    for (const phase of [0, 1]) {
      for (const layer of layers) expect(layer(phase)).toEqual({ out: 0, size: 1 })
      expect(rainAt(phase).size).toBe(0)
    }
  })

  it('go on from the bottom to the top, and each step shows what its text names', () => {
    const shown = (id: string) => layers.map((layer) => layer(at(id)))
    const on = (count: number) => layers.map((_, i) => (i < count ? 1 : 0))
    for (const [id, count] of [
      ['under-slab', 6],
      ['below-frost', 6],
      ['sill', 1],
      ['set-window', 2],
      ['sides-first', 3],
      ['top-last', 5],
    ] as const) {
      expect(shown(id).map(({ size }) => size), id).toEqual(on(count)) // prettier-ignore
      // What is on lies flat on the wall
      for (const { out } of shown(id).slice(0, count)) expect(out, id).toBe(0)
    }
    expect(rainAt(at('top-last')).size).toBe(1)
    expect(rainAt(at('sides-first')).size).toBe(0)
  })

  it('has a slider for the slab that tells the right amount of concrete', () => {
    const [thickness] = model.settings
    const [concrete] = model.readings
    const yards = (inches: number) => (81 * inches) / 12 / 27
    expect([concrete!.from, concrete!.to]).toEqual([yards(thickness!.min), yards(thickness!.max)])
    expect(concrete!.name).toContain('81 square feet')
  })
})
