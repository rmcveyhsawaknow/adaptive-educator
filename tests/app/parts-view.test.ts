// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { scoreParts, type Part } from '../../src/engine/parts'

vi.mock('../../src/ui', () => ({ el: () => undefined }))
const { partsResultInWords } = await import('../../src/app/assessment/parts-view')

const part = (id: string, floor: number): Part => ({ id, title: id, domains: [`m.${id}`], floor })
const words = (passed: boolean, scores: Record<string, [score: number, floor: number]>) => {
  const parts = Object.entries(scores).map(([id, [, floor]]) => part(id, floor))
  const answers = Object.entries(scores).map(([id, [earned]]) => ({
    skills: [`m.${id}.x`],
    earned,
    possible: 1,
  }))
  const result = { passed } as Parameters<typeof partsResultInWords>[0]
  return partsResultInWords(result, scoreParts(parts, answers), 0.7).words
}

it('names what missed its floor first, then the weakest', () => {
  expect(words(false, { A: [0.55, 0.6], B: [0.4, 0.25], C: [0.3, 0.25] })).toBe(
    'Not there yet. Practice more: A, C. Then try again.',
  )
})

it('still says what to practice after a pass, and nothing when all went well', () => {
  expect(words(true, { A: [1, 0.25], B: [0.4, 0.25] })).toBe('You can do this. Practice more: B.')
  expect(words(true, { A: [1, 0.25], B: [0.8, 0.25] })).toBe('You can do this.')
})
