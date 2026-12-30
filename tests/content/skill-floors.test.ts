import { describe, expect, it } from 'vitest'
import { partOf } from '../../src/engine/parts'
import { library } from './play'

/** The courses of the fields that got a pass mark for each skill (#1465, from #887). */
const COURSES = [
  'air-lift-and-drag',
  'circuit-analysis',
  'design-a-machine',
  'design-for-making',
  'drawings-and-tolerances',
  'embedded-systems',
  'energy-and-matter-in-ecosystems',
  'energy-systems',
  'evidence-in-numbers',
  'fluids-at-rest-and-in-motion',
  'from-sand-to-switch',
  'gates-to-a-computer',
  'ground-and-foundations',
  'heat-and-power',
  'industrial-networks',
  'machines-in-motion',
  'motors-generators-power',
  'nuclear-power',
  'oil-gas-and-ground-heat',
  'pipes-pumps-turbines',
  'signals-and-control',
  'software-engineering',
  'statics',
  'strength-of-materials',
  'structures-that-stand',
  'sun-and-wind-power',
  'survey-and-build',
  'systems-engineering',
  'trade-growth-and-development',
  'use-less-buildings',
  'water-and-roads',
  'water-and-soil',
] as const

describe('the pass marks of the field courses', () => {
  it.each(COURSES)('%s asks for something right on each skill', (id) => {
    for (const { items, parts } of library.courses.get(id)!.assessments.values()) {
      expect(new Set(parts?.flatMap(({ domains }) => domains))).toEqual(
        new Set(items.flatMap(({ skills }) => skills)),
      )
      for (const part of parts!) {
        const mine = items.filter(({ skills }) => partOf(parts!, skills) === part)
        const points = (list: typeof mine) => list.reduce((sum, item) => sum + (item.points ?? 1), 0)
        const alone = points(mine.filter(({ type }) => type === 'task')) / points(mine)
        expect(alone, `${part.title}: the task alone is not enough`).toBeLessThan(part.floor)
      }
    }
  })
})
