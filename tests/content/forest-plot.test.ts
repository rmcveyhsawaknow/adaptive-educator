import { describe, expect, it } from 'vitest'
import model from '../../content/models/forest-plot.json'
import {
  EACH,
  ENDS,
  endOf,
  type Flow,
  flowAt,
  groundAt,
  OPEN,
  TREES,
  WAYS,
  WIDE,
  WINDOWS,
} from '../../art/study/forest-plot-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const FLOWS = Object.keys(WAYS) as Flow[]
/** The groups of a flow that can be seen at a moment. */
const seen = (flow: Flow, phase: number) =>
  WAYS[flow].flatMap((_, way) =>
    Array.from({ length: EACH[flow] }, (_, nth) => flowAt(flow, way, nth, phase)).filter(
      (g) => g.size > 0.5,
    ),
  )
const heights = (flow: Flow, way: number) => WAYS[flow][way]!.map((place) => place[1])

describe('the forest plot', () => {
  it('has its layers of soil in order', () => {
    for (let x = -WIDE; x <= WIDE; x += 2)
      for (const z of [-50, 0, 50]) {
        expect(endOf('litter', x, z)).toBeLessThan(groundAt(x, z))
        expect(endOf('topsoil', x, z)).toBeLessThan(endOf('litter', x, z))
        expect(endOf('mineral', x, z)).toBeLessThan(endOf('topsoil', x, z))
      }
    expect(ENDS.mineral).toBeGreaterThan(ENDS.topsoil)
  })

  it('keeps every tree but the open one behind the cut', () => {
    expect(OPEN.z).toBe(0)
    for (const tree of TREES) expect(tree.z + tree.trunk).toBeLessThan(0)
  })

  it.each([
    ['takes-in', 'in'],
    ['breathes', 'breath'],
    ['water-up', 'water'],
    ['leaves-fall', 'fall'],
    ['rots', 'rot'],
    ['nitrogen-up', 'nitrogen'],
  ] as const)('shows at "%s" only what its text tells', (step, flow) => {
    for (const other of FLOWS)
      expect(seen(other, at(step)).length > 0, `${other} at ${step}`).toBe(other === flow)
    expect(seen(flow, at(step)).length).toBeGreaterThanOrEqual(3)
  })

  it.each([
    ['water-up', 'water'],
    ['nitrogen-up', 'nitrogen'],
  ] as const)('shows at "%s" some of it in the ground and some in the tree', (step, flow) => {
    const high = seen(flow, at(step)).map((group) => group.at[1])
    expect(Math.min(...high)).toBeLessThan(-1)
    expect(Math.max(...high)).toBeGreaterThan(20)
  })

  it('lets carbon go down into the crowns, and up out of them and out of the ground', () => {
    WAYS.in.forEach((_, way) => expect(heights('in', way)[0]).toBeGreaterThan(heights('in', way).at(-1)!))
    WAYS.breath.forEach((_, way) => expect(heights('breath', way)[0]).toBeLessThan(heights('breath', way).at(-1)!)) // prettier-ignore
    WAYS.rot.forEach((_, way) => {
      expect(heights('rot', way)[0]).toBeLessThan(0)
      expect(heights('rot', way).at(-1)).toBeGreaterThan(20)
    })
  })

  it('moves water and nitrogen from the soil into the crown, and leaves down to the ground', () => {
    for (const flow of ['water', 'nitrogen'] as const)
      WAYS[flow].forEach((_, way) => {
        expect(heights(flow, way)[0]).toBeLessThan(0)
        expect(heights(flow, way).at(-1)).toBeGreaterThan(OPEN.low)
      })
    WAYS.fall.forEach((_, way) => {
      expect(heights('fall', way)[0]).toBeGreaterThan(80)
      expect(Math.abs(heights('fall', way).at(-1)!)).toBeLessThan(2)
    })
  })

  it('ends as it began', () => {
    for (const flow of FLOWS) {
      expect(seen(flow, 0)).toHaveLength(0)
      expect(seen(flow, 1)).toHaveLength(0)
      expect(WINDOWS[flow][0]).toBeLessThan(WINDOWS[flow][1])
    }
  })
})
