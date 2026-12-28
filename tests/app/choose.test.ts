import { describe, expect, it } from 'vitest'
import { effectOf } from '../../src/app/screens/fields/choose.ts'
import type { PlanRecord } from '../../src/engine/records.ts'

const plan = (today: string[], later: string[]) =>
  ({
    day: 5,
    items: [...today.map((id) => ({ id, day: 5 })), ...later.map((id) => ({ id, day: 6 }))],
  }) as unknown as PlanRecord

describe('when a choice changes the plan', () => {
  const now = plan(['a', 'b'], ['c'])
  it.each([
    ['today', plan(['a', 'x'], ['c']), 'Some of today’s work changes too.'],
    ['later', plan(['a', 'b'], ['x']), 'Today stays as it is, and the days after change.'],
    ['never', plan(['a', 'b'], ['c']), 'This week stays as it is.'],
    ['not known', undefined, undefined],
  ])('%s', (_, after, words) => expect(effectOf(now, after)).toBe(words))
})
