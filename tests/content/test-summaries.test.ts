import { expect, it } from 'vitest'
import { library } from './play'

const ONES =
  'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const TENS = ['twenty', 'thirty', 'forty', 'fifty']
const NUMBERS = new Map([
  ...ONES.map((word, i) => [word, i + 1] as const),
  ...TENS.flatMap((ten, i) => [
    [ten, 20 + 10 * i] as const,
    ...ONES.slice(0, 9).map((one, k) => [`${ten}-${one}`, 21 + 10 * i + k] as const),
  ]),
])

/** To correct when these courses change the next time. They need a new review then. */
const LATER = ['safe-on-the-site', 'shape-metal', 'under-the-car']

/** Learners read this number before they start (#1636). */
it('the summary of a test names the right number of questions', () => {
  const wrong: string[] = []
  let read = 0
  for (const [id, { assessments }] of library.courses)
    for (const { summary, items } of assessments.values()) {
      const said = /^([a-z-]+) (?:short )?questions\b/i.exec(summary ?? '')?.[1]?.toLowerCase()
      const count = said && NUMBERS.get(said)
      if (!count) continue
      read++
      const tasks = items.filter(({ type }) => type === 'task').length
      if (![items.length, items.length - tasks].includes(count) && !LATER.includes(id))
        wrong.push(`${id} says ${said}, but has ${items.length}, ${tasks} of them tasks`)
    }
  expect(read).toBeGreaterThan(200)
  expect(wrong).toEqual([])
})
