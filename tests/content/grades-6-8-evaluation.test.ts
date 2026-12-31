import { describe, expect, it } from 'vitest'
import { library } from './play'

/** The points of the state evaluation for grades 6 to 8 (#1465). */
describe('the courses for grades 6 to 8 after the state evaluation', () => {
  it('answer the usual wrong numbers in all typed questions about circuits', () => {
    const { lessons, assessments } = library.courses.get('electric-circuits')!
    const asked = [
      ...[...lessons.values()].flatMap(({ steps }) =>
        steps.flatMap((step) => (step.type === 'check' ? [step.item, ...(step.others ?? [])] : [])),
      ),
      ...[...assessments.values()].flatMap(({ items }) => items),
    ].filter((item) => item.type === 'numeric')
    expect(asked).toHaveLength(17)
    for (const { id, mistakes } of asked) expect(mistakes?.length ?? 0, id).toBeGreaterThan(0)
  })

  it('does not let the garden alone pass the water cycle', () => {
    const { items, parts } = library.courses
      .get('weather-water-and-climate')!
      .assessments.get('weather-water-climate-check')!
    const all = items.filter(({ skills }) => skills.includes('science.earth.water-cycle'))
    const total = all.reduce((sum, { points }) => sum + (points ?? 1), 0)
    const garden = all.find(({ id }) => id === 'check-garden')!
    const floor = parts!.find(({ id }) => id === 'water-cycle')!.floor!
    expect((garden.points ?? 1) / total).toBeLessThan(floor)
  })

  it('names the length of the right penguin in each step of the second test', () => {
    const lab = library.courses.get('what-data-can-tell')!.labs.get('teach-a-machine')!
    const steps = lab.stages.flatMap(({ steps }) => steps)
    for (const [id, length] of [
      ['test-again', '208 mm'],
      ['test-late', '212 mm'],
    ] as const) {
      const step = steps.find((step) => step.id === id)!
      expect(lab.materials.find(({ id }) => id === step.target)?.name, id).toContain(length)
      expect(step.instruction, id).toContain(length)
      expect(step.hint, id).toContain(length)
    }
  })
})
