// A learner sets a bar right, and changes it by mistake while working on the next one (#1040).
import { expect, it } from 'vitest'
import { library, play } from './play'

const DRAWINGS = ['bar-chart', 'graph-board', 'tile-grid', 'grid-board', 'row', 'timeline', 'gallery-wall']

it(
  'no lab ends, and no task counts a step, while a drawing was changed after its step',
  { timeout: 120_000 },
  async () => {
    const wrong: string[] = []
    let tried = 0
    for (const [id, { course, labs, assessments }] of library.courses) {
      const tasks = [...assessments.values()].flatMap(({ items, place }) =>
        items.flatMap((item) => (item.type === 'task' ? [{ ...item, place }] : [])),
      )
      for (const each of [...labs.values(), ...tasks]) {
        const drawings = each.materials.filter(({ equipment = '' }) => DRAWINGS.includes(equipment))
        const steps = each.stages
          .flatMap((stage) => stage.steps)
          .filter(
            ({ action, target, check, stays }) =>
              action === 'set' &&
              check.type !== 'done' &&
              stays === undefined &&
              drawings.some((material) => material.id === target),
          )
        if (!steps.length) continue
        const { drawn } = await play(course, each, each.place, 'private')
        for (const [i, step] of steps.entries()) {
          const name = `${id}/${each.id}#${step.id}`
          if (!drawn.includes(step.id)) {
            // Only a later step that draws something else there lets it go.
            if (!steps.slice(i + 1).some(({ target }) => target === step.target))
              wrong.push(`${name} is free`)
            continue
          }
          tried++
          const { noticed, problems } = await play(course, each, each.place, 'private', step.id)
          if (!noticed) wrong.push(name)
          else if (problems.includes('does not end after it was put right'))
            wrong.push(`${name} does not end`)
        }
      }
    }
    expect(wrong).toEqual([])
    expect(tried).toBeGreaterThan(250)
  },
)
