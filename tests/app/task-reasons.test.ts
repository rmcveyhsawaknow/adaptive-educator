import { expect, it } from 'vitest'
import { reasonFor } from '../../src/app/assessment/task-reasons'

const step = (id: string, action: string, more: object = {}) => ({
  id,
  instruction: `Do ${id}.`,
  action,
  target: 'torch',
  check: { type: 'done' },
  feedback: `Not ${id}.`,
  ...more,
})
const steps = [
  step('look', 'inspect', {
    given: [{ target: 'torch', check: {}, feedback: 'The gas is closed already.' }],
  }),
  step('amps', 'set'),
]
const hazards = [{ id: 'arc', name: 'Arc beside open gas', teaching: 'Close it first.' }]
const item = { stages: [{ id: 's', title: 'S', ordered: true, steps }], hazards } as never
const reason = (id: string, more: object = {}) =>
  reasonFor(item, id, { type: 'task', passed: [], ...more } as never)

it('gives the feedback of the step, or of what was missing first', () => {
  expect(reason('look')).toBe('Not look.')
  expect(reasonFor(item, 'look', undefined)).toBe('Not look.')
  expect(reason('look', { missing: { look: 0 } })).toBe('The gas is closed already.')
  expect(reason('look', { passed: ['look'] })).toBeUndefined()
})

it('names the danger before anything else', () => {
  const all = { unsafe: ['look'], undone: ['look'], missing: { look: 0 } }
  expect(reason('look', { ...all, stoppedBy: { look: 'arc' } })).toBe(
    'This does not count because of a danger: Arc beside open gas. Close it first.',
  )
  // A rule of the room, an answer that was saved before this was kept, or a hazard that is gone.
  for (const more of [{}, { stoppedBy: { look: 'gone' } }])
    expect(reason('look', { ...all, ...more })).toBe(
      'This does not count, because something here was not safe.',
    )
})

it('says that something was changed, with the right value of a setting', () => {
  expect(reason('look', { undone: ['look'] })).toBe('This was right, but something you did later undid it.')
  expect(reason('amps', { undone: ['amps'] })).toBe(
    'This was right, but something you did later undid it. Not amps.',
  )
})
