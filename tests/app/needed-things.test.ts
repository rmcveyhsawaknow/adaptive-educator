import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { itemWords, neededThings, thingsToLeave } from '../../src/app/text/item-words'
import type { Item, Lab } from '../../src/schema/content'

const lab = (path: string): Lab =>
  JSON.parse(readFileSync(new URL(`../../content/courses/${path}.json`, import.meta.url), 'utf8'))

it('tells apart what a lab needs and what nobody may touch', () => {
  const order = lab('workshop-start/labs/cut-in-order')
  expect(thingsToLeave(order)).toBe('Band saw, Breaker, Welder')
  expect(neededThings(order)).not.toMatch(/Band saw|Breaker|Welder/)
})

it('still needs a machine that a step uses, although one action on it is forbidden', () => {
  const walk = lab('workshop-start/labs/walk-the-shop')
  expect(thingsToLeave(walk)).toBe('Welder')
  expect(neededThings(walk)).toContain('Band saw')
})

it('has nothing to leave alone where nothing is forbidden', () => {
  const strips = { materials: [{ id: 'a', name: 'Strip', quantity: 2 }], stages: [], hazards: [] }
  expect(thingsToLeave(strips as unknown as Lab)).toBe('')
  expect(neededThings(strips as unknown as Lab)).toBe('Strip (2)')
})

it('does not name the forbidden machines when a test task is read aloud', () => {
  const { goal, materials, stages, hazards } = lab('workshop-start/labs/cut-in-order')
  const task = {
    type: 'task',
    id: 't',
    skills: ['x.y'],
    prompt: 'Do it.',
    goal,
    materials,
    stages,
    hazards,
  }
  expect(itemWords(task as unknown as Item, 1)).not.toMatch(/Band saw|Breaker|Welder/)
})
