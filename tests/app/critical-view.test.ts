// @vitest-environment node
import { expect, it, vi } from 'vitest'
import type { TaskHazard, TaskStep } from '../../src/app/assessment/score'

vi.mock('../../src/ui', () => ({
  el: (_tag: string, _attributes: object, ...children: unknown[]) => children.flat(9).join(' '),
  note: (_kind: string, ...children: unknown[]) => children.flat(9).join(' '),
}))
vi.mock('../../src/app/text/markdown', async (original) => ({
  ...(await original<object>()),
  inlineMarkdown: (text: string) => [text],
}))
vi.mock('../../src/app/assessment/item-view', () => ({}))
const { withCritical } = await import('../../src/app/assessment/view')

const step = (instruction: string) => ({ instruction }) as TaskStep
const screen = { title: 'Not there yet', words: 'Not there yet.', body: [] }

it('names the critical steps that were missing, on the page and aloud', () => {
  const lead = 'You need this step to pass. It was missing or not safe:'
  const one = withCritical({ critical: [step('Put your lock on the breaker.')] }, screen)
  expect(one.words).toBe(`Not there yet. ${lead} Put your lock on the breaker.`)
  expect(one.body).toEqual([`${lead} Put your lock on the breaker.`])
  expect(withCritical({ critical: [step('A.'), step('B.')] }, screen).words).toContain(
    'You need these steps',
  )
  expect(withCritical({}, screen)).toBe(screen)
})

it('names the dangers that decided', () => {
  const dangers = [{ name: 'Sawing without safety glasses' }] as TaskHazard[]
  const lead = 'You did not pass because of this danger:'
  const both = withCritical({ dangers, critical: [step('A.')] }, screen)
  expect(both.body).toEqual([
    `${lead} Sawing without safety glasses`,
    'You need this step to pass. It was missing or not safe: A.',
  ])
  expect(both.words).toContain(`Not there yet. ${lead} Sawing without safety glasses`)
})
