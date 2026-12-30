import { expect, it } from 'vitest'
import { EXAMPLES_SHOWN, orderExamples } from '../../src/app/example/order'

const industries = new Map(
  ['Wholesale', 'Retail', 'Oil', 'Mining', 'Insurance', 'Farming', 'Energy', 'Banking'].map((title) => [
    title.toLowerCase(),
    { title },
  ]),
)
const examples = [...industries.keys()].map((industry) => ({ id: industry, title: 'A case', industry }))
const ids = (some: { id: string }[]) => some.map(({ id }) => id)

it('leaves a short list as the course has it', () => {
  const few = examples.slice(0, EXAMPLES_SHOWN)
  expect(orderExamples(few, industries)).toEqual({ shown: few, folded: [] })
})

it('puts a long list in the order of the industries, and folds the end', () => {
  const { shown, folded } = orderExamples(examples, industries)
  expect(ids(shown)).toEqual(['banking', 'energy', 'farming', 'insurance', 'mining', 'oil'])
  expect(ids(folded)).toEqual(['retail', 'wholesale'])
})

it('starts with the industries of the chosen fields', () => {
  const { shown, folded } = orderExamples(examples, industries, [{ industries: ['wholesale', 'oil'] }])
  expect(ids(shown)).toEqual(['oil', 'wholesale', 'banking', 'energy', 'farming', 'insurance'])
  expect(ids(folded)).toEqual(['mining', 'retail'])
})
