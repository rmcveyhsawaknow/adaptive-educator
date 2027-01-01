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
    for (const { items, parts, passScore } of library.courses.get(id)!.assessments.values()) {
      const skills = new Set(items.flatMap((item) => item.skills))
      // A test of one skill can't have parts. Its pass mark is the mark of the skill, and its task must not reach it alone.
      if (skills.size === 1 && !parts) {
        const points = (list: typeof items) => list.reduce((sum, item) => sum + (item.points ?? 1), 0)
        const tasks = points(items.filter(({ type }) => type === 'task'))
        expect(tasks / points(items)).toBeLessThan(passScore)
        continue
      }
      expect(new Set(parts?.flatMap(({ domains }) => domains))).toEqual(skills)
      for (const part of parts!) {
        const mine = items.filter(({ skills }) => partOf(parts!, skills) === part)
        const points = (list: typeof mine) => list.reduce((sum, item) => sum + (item.points ?? 1), 0)
        const alone = points(mine.filter(({ type }) => type === 'task')) / points(mine)
        expect(alone, `${part.title}: the task alone is not enough`).toBeLessThan(part.floor)
      }
    }
  })
})

/** The trades courses. In these, a task with the model or the only task of a skill could fill its part alone. */
const TRADES = [
  'concrete-windows-and-doors',
  'conduit-and-the-code',
  'electrical-work-after-the-first-circuit',
  'floors-roofs-and-stairs',
  'heat-the-house',
  'maintenance-step-by-step',
  'motors-and-controls',
  'pipes-and-water-systems',
  'run-a-job',
  'safe-on-the-site',
  'shape-metal',
  'sinks-toilets-water-heaters',
  'under-the-car',
] as const

describe('the pass marks of the trades courses', () => {
  it.each(TRADES)('%s asks for a right answer beside the task', (id) => {
    for (const { items, parts } of library.courses.get(id)!.assessments.values())
      for (const part of parts ?? []) {
        const mine = items.filter(({ skills }) => partOf(parts!, skills) === part)
        const points = (list: typeof mine) => list.reduce((sum, item) => sum + (item.points ?? 1), 0)
        const alone = points(mine.filter(({ type }) => type === 'task')) / points(mine)
        expect(alone, part.title).toBeLessThan(part.floor)
      }
  })
})
