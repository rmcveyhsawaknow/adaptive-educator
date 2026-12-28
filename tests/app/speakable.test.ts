import { expect, it } from 'vitest'
import { shuffleEntries } from '../../src/app/assessment/shuffle'
import { itemWords } from '../../src/app/text/item-words'
import { canSay, mathInWords } from '../../src/app/text/math-words'
import { speakable } from '../../src/app/text/speakable'

it.each([
  ['\\frac{1}{4}', '1 over 4'],
  ['\\frac{\\frac{1}{2}}{3}', '1 over 2 over 3'],
  ['3 \\times 4 = 12', '3 times 4 equals 12'],
  ['x^2 - 1', 'x squared minus 1'],
  ['x^{23}', 'x to the power of 23'],
  ['-5 + 2', 'minus 5 plus 2'],
  ['-\\frac{3}{4}', 'minus 3 over 4'],
  ['-(-6)', 'minus (minus 6)'],
  ['4 - -3', '4 minus minus 3'],
  ['2 \\times (-3)', '2 times (minus 3)'],
  ['x^{-1}', 'x to the power of minus 1'],
  ['\\text{well-known} - 1', 'well-known minus 1'],
  ['\\text{-3 °C}', 'minus 3 °C'],
  ['a \\leq b', 'a is at most b'],
  ['\\left(a\\right)', '(a)'],
  ['\\frac12', '1 over 2'],
  ['1\\frac{1}{2}', '1 and 1 over 2'],
  ['90^{\\circ}', '90 degrees'],
  ['a \\lt b', 'a is less than b'],
  ['1{,}000', '1,000'],
  ['\\text{one-half}', 'one-half'],
  ['\\sqrt{9}', 'the square root of 9'],
])('says %s', (tex, words) => {
  expect(mathInWords(tex)).toBe(words)
})

it('knows which formulas it cannot say', () => {
  expect(canSay('1\\frac{1}{2} \\leq x^2')).toBe(true)
  expect(canSay('\\sum_{i=1}^{n} i')).toBe(false)
  expect(canSay('\\left\\lfloor x \\right\\rfloor')).toBe(false)
})

it('reads choices in the order on screen, not the order of the answer', () => {
  const entries = ['one', 'two', 'three', 'four'].map((text) => ({ id: text, text }))
  const base = { id: 'sort', skills: ['math.a'], prompt: 'Sort.', explanation: '', difficulty: 0 }
  const order = { ...base, type: 'order' as const, entries }
  const shown = shuffleEntries(entries, 1, 'sort').map(({ text }) => `${text}.`)
  expect(itemWords(order, 1)).toBe(['Sort.', ...shown].join(' '))
  expect(shown).not.toEqual(entries.map(({ text }) => `${text}.`))
})

it('reads Markdown without its marks', () => {
  expect(speakable('One **bold** word\n\n- first\n- is $\\frac{1}{2}$\n\nDone!')).toBe(
    'One bold word. first. is 1 over 2. Done!',
  )
})
