import { expect, it } from 'vitest'
import { beginning } from '../../src/env/question-card'

const upTo = (length: number) => (part: string) => part.length <= length

it('takes the first sentences that fit', () => {
  expect(beginning('One is here. Two is here. Three.', upTo(26))).toBe('One is here. Two is here.')
})

it('never leaves the number of a list item alone at the end', () => {
  const list = 'Do this:\n1. Look at it.\n2. Turn it off. Wait.'
  for (let length = 1; length <= list.length; length++)
    expect(beginning(list, upTo(length))).not.toMatch(/\d\.$/)
  expect(beginning(list, upTo(28))).toBe('Do this:\n1. Look at it.')
  expect(beginning(list, upTo(99))).toBe(list)
})
