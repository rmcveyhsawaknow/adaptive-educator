import { describe, expect, it } from 'vitest'
import model from '../../content/models/pea-flower.json'
import {
  NEW,
  PEA,
  PEAS,
  STIGMA,
  cellAt,
  fallAt,
  grainAt,
  growAt,
  inPod,
  isRound,
  openAt,
  peaAt,
  pieceAt,
  PIECES,
  podSize,
  seedAt,
  type Point,
} from '../../art/study/pea-flower-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const apart = (a: Point, b: Point) => Math.hypot(...a.map((n, axis) => n - b[axis]!))
const all = PEAS.map((_, i) => i)

describe('the pea flower', () => {
  it('is closed while the pollen lands, and opens after that', () => {
    expect(openAt(at('closed'))).toBe(0)
    expect(openAt(at('pollen'))).toBe(0)
    expect(openAt(at('tubes'))).toBe(1)
    expect(fallAt(at('meet'))).toBe(0)
    expect(fallAt(at('pod'))).toBe(1)
  })

  it('drops its own pollen on the stigma', () => {
    for (const i of all) expect(grainAt(i, at('closed')).there).toBe(false)
    const near = all.filter((i) => {
      const grain = grainAt(i, at('pollen'))
      return grain.there && apart(grain.at, STIGMA) < 8
    })
    expect(near.length).toBeGreaterThan(3)
  })

  it('has the cells on their way when the tubes grow, and one in each ovule when they meet', () => {
    for (const i of all) {
      const [way, end] = [cellAt(i, at('tubes')), cellAt(i, at('meet'))]
      expect(way.there).toBe(true)
      expect(apart(way.at, STIGMA)).toBeGreaterThan(5)
      expect(apart(way.at, seedAt(i))).toBeGreaterThan(8)
      expect(end.there).toBe(true)
      expect(apart(end.at, seedAt(i))).toBeLessThan(4)
    }
    expect(PIECES.every((_, i) => pieceAt(i, at('meet')) > 0.999)).toBe(true)
  })

  it('keeps the peas in the pod, and apart from each other', () => {
    for (let phase = 0.58; phase < NEW; phase += 0.01) {
      const places = all.map((i) => inPod(seedAt(i), phase)[0])
      for (const i of all.slice(1)) expect(places[i]! - places[i - 1]!).toBeGreaterThan(2 * peaAt(phase))
    }
    expect(growAt(at('pod'))).toBeGreaterThan(0.4)
    expect(growAt(at('pod'))).toBeLessThan(0.9)
    expect(peaAt(at('peas'))).toBe(PEA)
  })

  it('makes a pea wrinkled only with two r', () => {
    expect(all.filter((i) => !isRound(i))).toEqual([3])
    expect(PEAS[3]).toEqual(['r', 'r'])
    // The plant is Rr, so both letters come from both sides
    for (const side of [0, 1]) expect(new Set(PEAS.map((pair) => pair[side]))).toEqual(new Set(['R', 'r']))
  })

  it('starts again with a closed flower', () => {
    for (const phase of [NEW, 1]) {
      expect([openAt(phase), fallAt(phase), peaAt(phase)]).toEqual([0, 0, 0])
      expect(podSize(phase)).toEqual(podSize(0))
      expect(all.some((i) => cellAt(i, phase).there || grainAt(i, phase).there)).toBe(false)
    }
  })
})
