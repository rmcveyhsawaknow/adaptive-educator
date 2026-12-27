import { expect, it } from 'vitest'
import { mathInWords, speakable } from '../../src/app/text/speakable'

it.each([
  ['\\frac{1}{4}', '1 over 4'],
  ['\\frac{\\frac{1}{2}}{3}', '1 over 2 over 3'],
  ['3 \\times 4 = 12', '3 times 4 equals 12'],
  ['x^2 - 1', 'x squared minus 1'],
  ['x^{23}', 'x to the power of 23'],
  ['-5 + 2', '-5 plus 2'],
  ['a \\leq b', 'a is at most b'],
  ['\\left(a\\right)', '(a)'],
  ['\\sqrt{9}', 'the square root of 9'],
])('says %s', (tex, words) => {
  expect(mathInWords(tex)).toBe(words)
})

it('reads Markdown without its marks', () => {
  expect(speakable('One **bold** word\n\n- first\n- is $\\frac{1}{2}$\n\nDone!')).toBe(
    'One bold word. first. is 1 over 2. Done!',
  )
})
