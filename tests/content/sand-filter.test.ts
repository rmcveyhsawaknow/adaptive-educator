import { describe, expect, it } from 'vitest'
import model from '../../content/models/sand-filter.json'
import {
  basinAt,
  flowAt,
  FLOOR,
  GRAVEL,
  inflowAt,
  layerAt,
  leftAt,
  OUTLET,
  rowAt,
  ROWS,
  SAND,
  scraperAt,
  speckAt,
  SPECKS,
  TANK,
  THICK,
  waterAt,
} from '../../art/study/sand-filter-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const specks = (phase: number) =>
  Array.from({ length: SPECKS }, (_, i) => speckAt(i, phase)).filter((s) => s.shown > 0.9)

describe('the sand filter', () => {
  it('has its layers in order, and an outlet above the sand', () => {
    expect(FLOOR).toBeLessThan(GRAVEL)
    expect(GRAVEL).toBeLessThan(SAND)
    expect(OUTLET).toBeGreaterThan(SAND)
    expect(SAND + Math.max(...model.steps.map((step) => waterAt(step.at)))).toBeLessThan(TANK.top)
  })

  it('stops the dirt at the top of the sand while the water goes on', () => {
    for (let i = 0; i <= 200; i++)
      for (const speck of specks(i / 200)) expect(speck.y).toBeGreaterThan(SAND + layerAt(i / 200))
    expect(specks(at('in')).some((speck) => speck.down < 1)).toBe(true)
    expect(specks(at('stop')).some((speck) => speck.down === 1)).toBe(true)
    expect(flowAt(at('collect'))).toBeGreaterThan(0.9)
    expect(basinAt(at('collect'))).toBeGreaterThan(basinAt(at('in')))
  })

  it('lets little water through when the top is clogged, so the water stands highest', () => {
    const clog = at('clog')
    expect(layerAt(clog)).toBeCloseTo(THICK, 4)
    expect(flowAt(clog)).toBeLessThan(0.3)
    expect(flowAt(clog)).toBeGreaterThan(0.1)
    for (const step of model.steps)
      if (step.id !== 'clog') expect(waterAt(step.at)).toBeLessThan(waterAt(clog) * 0.7)
    expect(specks(clog)).toHaveLength(SPECKS)
  })

  it('is cleaned with no water in it', () => {
    const scrape = at('scrape')
    expect([inflowAt(scrape), flowAt(scrape), waterAt(scrape)]).toEqual([0, 0, 0])
    expect(scraperAt(scrape).shown).toBe(1)
    expect(leftAt(scrape)).toBeGreaterThan(0.2)
    expect(leftAt(scrape)).toBeLessThan(0.8)
  })

  it('starts again with clean sand', () => {
    const fresh = at('fresh')
    expect(specks(fresh)).toHaveLength(0)
    expect(scraperAt(fresh).shown).toBe(0)
    expect(layerAt(fresh)).toBe(0)
    expect(inflowAt(fresh)).toBe(1)
    expect(waterAt(fresh)).toBeGreaterThan(0.01)
  })

  it('looks at the end of the cycle as it did at the start', () => {
    for (const part of [layerAt, flowAt, inflowAt, waterAt, basinAt])
      expect(part(1), part.name).toBeCloseTo(part(0), 3)
    for (let i = 0; i < ROWS; i++) expect(rowAt(i, 1).y).toBeCloseTo(rowAt(i, 0).y, 6)
  })
})
