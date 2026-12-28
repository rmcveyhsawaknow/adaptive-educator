import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { explored } from '../../src/app/study/explored.ts'
import type { StudyModel } from '../../src/schema/content.ts'

const model = JSON.parse(readFileSync('content/models/petrol-engine.json', 'utf8')) as StudyModel
const study = { id: 'thing', model }
const set = (property: string, value: string | number) =>
  explored(study, { action: 'set', target: 'thing', property, value })

it('names what the learner looked at on the study model', () => {
  expect(set('view', 'cutaway')).toEqual({ model: 'petrol-engine', what: 'view', object: 'cutaway' })
  expect(set('step', 2)).toEqual({ model: 'petrol-engine', what: 'step', object: 'squeeze' })
  expect(set('throttle', 80)).toEqual({ model: 'petrol-engine', what: 'setting', object: 'throttle' })
  expect(explored(study, { action: 'inspect', target: 'thing-piston' })).toEqual({
    model: 'petrol-engine',
    what: 'part',
    object: 'piston',
  })
})

it('leaves out what is not about the model, and what only ends something', () => {
  expect(set('step', 0)).toBeUndefined()
  expect(explored(study, { action: 'inspect', target: 'thing' })).toBeUndefined()
  expect(explored(study, { action: 'inspect', target: 'hammer' })).toBeUndefined()
  expect(
    explored(study, { action: 'switch-off', target: 'thing', property: 'running', value: false }),
  ).toBeUndefined()
})
