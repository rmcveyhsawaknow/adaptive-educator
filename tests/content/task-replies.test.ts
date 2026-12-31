import { expect, it } from 'vitest'
import { library } from './play'

/**
 * The review of a practical task shows the feedback of each step that did not count (docs/environments/labs.md). A
 * machine that nobody switched on did not "still run", and what nobody opened is not "still open" (#1465).
 */
it('a reply about switching off is also true when nothing was switched on', () => {
  const wrong: string[] = []
  let read = 0
  for (const [id, { assessments }] of library.courses)
    for (const item of [...assessments.values()].flatMap(({ items }) => items)) {
      if (item.type !== 'task') continue
      const steps = item.stages.flatMap(({ steps }) => steps)
      for (const [at, { id: stepId, action, target, feedback = '' }] of steps.entries()) {
        const before = steps.slice(0, at)
        if (
          action !== 'switch-off' ||
          !before.some((one) => one.action === 'switch-on' && one.target === target)
        )
          continue
        read++
        if (/\bstill\b/.test(feedback) && !/\bor\b/.test(feedback))
          wrong.push(`${id} ${stepId}: ${feedback}`)
      }
    }
  expect(read).toBeGreaterThan(5)
  expect(wrong).toEqual([])
})
