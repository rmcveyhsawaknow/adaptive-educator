// A learner sets a bar right, and changes it by mistake while working on the next one (#1040).
import { expect, it } from 'vitest'
import { library, play } from './play'

it(
  'no lab ends, and no task counts a step, while a drawing was changed after its step',
  { timeout: 120_000 },
  async () => {
    let steps = 0
    const missed: string[] = []
    for (const [id, { course, labs, assessments }] of library.courses) {
      const tasks = [...assessments.values()].flatMap(({ items, place }) =>
        items.flatMap((item) => (item.type === 'task' ? [{ ...item, place }] : [])),
      )
      for (const each of [...labs.values(), ...tasks]) {
        const equipment = each.materials.map((material) => material.equipment ?? '')
        if (
          !['bar-chart', 'graph-board', 'tile-grid', 'grid-board'].some((name) => equipment.includes(name))
        )
          continue
        const { drawn } = await play(course, each, each.place, 'private')
        for (const step of drawn) {
          steps++
          const { noticed, problems } = await play(course, each, each.place, 'private', step)
          if (!noticed) missed.push(`${id}/${each.id}#${step}`)
          else if (problems.includes('does not end after it was put right'))
            missed.push(`${id}/${each.id}#${step} does not end`)
        }
      }
    }
    expect(missed).toEqual([])
    expect(steps).toBeGreaterThan(250)
  },
)
