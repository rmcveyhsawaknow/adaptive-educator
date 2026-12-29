import { describe, expect, it } from 'vitest'
import model from '../../content/models/air-monitor.json'
import {
  COUNT,
  CYCLONE,
  DETECTOR,
  dustAt,
  EACH,
  type Flow,
  flowAt,
  gap,
  HEAD,
  SHELF,
  SOURCE,
  SPOT,
  spotAt,
  WAYS,
  WINDOWS,
} from '../../art/study/air-monitor-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const FLOWS = Object.keys(WAYS) as Flow[]
/** What can be seen of a flow at a moment. */
const seen = (flow: Flow, phase: number) =>
  WAYS[flow].flatMap((_, way) =>
    Array.from({ length: EACH[flow] }, (_, nth) => flowAt(flow, way, nth, phase)).filter(
      (g) => g.size > 0.5,
    ),
  )
const shown = (phase: number) => FLOWS.filter((flow) => seen(flow, phase).length > 0).sort()

describe('the air quality station', () => {
  it('runs its hour in order, and ends as it began', () => {
    const order: Flow[] = ['beta-clean', 'fine', 'coarse-spun', 'beta-dust']
    for (const [i, flow] of order.slice(1).entries())
      expect(WINDOWS[order[i]!][0], flow).toBeLessThan(WINDOWS[flow][0])
    for (const phase of [0, 1]) expect(shown(phase)).toEqual([])
    expect(dustAt(0)).toBeCloseTo(0)
    expect(dustAt(1)).toBeCloseTo(0)
  })

  it('shows at each step what its text tells', () => {
    expect(shown(at('counts-clean'))).toEqual(['beta-clean'])
    expect(shown(at('draws-in'))).toEqual(['air', 'coarse-top', 'fine'])
    expect(shown(at('spins-out'))).toEqual(['air', 'coarse-spun', 'fine'])
    expect(shown(at('collects'))).toEqual(['air', 'fine'])
    expect(shown(at('counts-again'))).toEqual(['beta-dust'])
    expect(shown(at('records'))).toEqual([])
  })

  it('keeps the coarse particles out of the instrument', () => {
    for (const flow of ['coarse-top', 'coarse-spun'] as const)
      for (const way of WAYS[flow]) {
        expect(way[0]![1]).toBeGreaterThan(way.at(-1)![1])
        expect(way.at(-1)![1]).toBeGreaterThan(SPOT[1])
      }
    // The ones thrown out in the cyclone stay in its cup
    for (const way of WAYS['coarse-spun'])
      expect(way.at(-1)![1]).toBeGreaterThan(CYCLONE.at[1] - CYCLONE.high)
  })

  it('takes air and fine particles from above the head down to the spot on the tape', () => {
    for (const flow of ['fine', 'air'] as const)
      for (const way of WAYS[flow]) {
        expect(way[0]![1]).toBeGreaterThan(HEAD[1])
        expect(Math.abs(way[0]![0] - HEAD[0])).toBeLessThan(6)
        expect(way.some((place) => gap(place, SPOT) < 4)).toBe(true)
      }
    // The fine ones stay on the spot, and the air goes on to the pump
    for (const way of WAYS.fine) expect(gap(way.at(-1)!, SPOT)).toBeLessThan(4)
    for (const way of WAYS.air) expect(way.at(-1)![1]).toBeLessThan(DETECTOR[1])
  })

  it('takes the air round the end of the shelf, not through it', () => {
    for (const way of WAYS.air)
      for (const [i, place] of way.entries()) {
        const next = way[i + 1]
        if (!next) continue
        // No piece of the way may pass through the slab of the shelf
        for (let n = 0; n <= 20; n++) {
          const [x, y] = [0, 1].map((k) => place[k]! + ((next[k]! - place[k]!) * n) / 20)
          expect(y! > SHELF.top + 0.5 || x! < SHELF.from - 0.5, `${x}, ${y}`).toBe(true)
        }
      }
  })

  it('keeps the beta particles out of the solid parts: they end above the detector', () => {
    for (const flow of ['beta-clean', 'beta-dust'] as const)
      for (const way of WAYS[flow])
        for (const place of way) expect(place[1]).toBeGreaterThan(DETECTOR[1] + 3)
  })

  it('carries the counted spot of tape under the nozzle and back under the source', () => {
    expect(spotAt(at('counts-clean'))).toBeCloseTo(COUNT[0])
    expect(spotAt(at('collects'))).toBeCloseTo(SPOT[0])
    expect(spotAt(at('counts-again'))).toBeCloseTo(COUNT[0])
    expect(spotAt(0)).toBeCloseTo(spotAt(1))
  })

  it('counts the dust on the spot: fewer beta particles arrive the second time', () => {
    const reach = (flow: 'beta-clean' | 'beta-dust') =>
      WAYS[flow].filter((way) => gap(way.at(-1)!, DETECTOR) < 5).length
    expect(reach('beta-clean')).toBe(3)
    expect(reach('beta-dust')).toBe(2)
    for (const flow of ['beta-clean', 'beta-dust'] as const)
      for (const way of WAYS[flow]) {
        expect(gap(way[0]!, SOURCE)).toBeLessThan(5)
        expect(way.some((place) => Math.abs(place[1] - SPOT[1]) < 1.2)).toBe(true)
      }
  })

  it('has dust on the spot while it is counted the second time, and none at the first count', () => {
    expect(dustAt(at('counts-again'))).toBeGreaterThan(0.9)
    expect(dustAt(at('counts-clean'))).toBe(0)
    expect(dustAt(at('collects'))).toBeGreaterThan(0)
  })
})
