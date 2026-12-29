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
  ['2\\sqrt[3]{8}', '2 times the cube root of 8'],
  ['\\begin{bmatrix} 12 & -8 \\\\ 7 & 10 \\end{bmatrix}', 'matrix with row 1: 12, minus 8; row 2: 7, 10'],
  [
    '2 \\times \\begin{pmatrix} 1 \\\\ 4 \\end{pmatrix} = B',
    '2 times matrix with row 1: 1; row 2: 4; equals B',
  ],
  ['\\lim_{x \\to 3} f(x) = 6', 'the limit as x goes to 3 of f(x) equals 6'],
  ['\\lim_{x \\to 0^{+}} g', 'the limit as x goes to 0 from the right of g'],
  ['x = 3 \\pm \\sqrt{7}', 'x equals 3 plus or minus the square root of 7'],
  ['\\frac{-b \\pm \\sqrt{c}}{2a}', 'minus b plus or minus the square root of c, all over 2a'],
  ['\\frac{\\log 90}{12}', 'the log of 90, all over 12'],
  ['\\log_2 \\frac{1}{8}', 'the log base 2 of 1 over 8'],
  ['\\log_{0.5} 0.3', 'the log base 0.5 of 0.3'],
  ['y = 3\\sin(x) + 1', 'y equals 3 times the sine of (x) plus 1'],
  ['\\tan^{-1}(12)', 'the inverse tangent of (12)'],
  ['\\tan^{-1}', 'inverse tangent'],
  ['\\cos^2 x', 'the cosine squared of x'],
  ['\\vec{v}', 'vector v'],
  ["f'(a)", 'f prime (a)'],
  ["f''(a)", 'f double prime (a)'],
  ['\\frac{3}{4} = \\frac{?}{8}', '3 over 4 equals ? over 8'],
  ['\\frac{35}{?}', '35 over ?'],
  ['\\frac{5^{-1}}{5^2}', '5 to the power of minus 1, all over 5 squared'],
  ['6\\,\\mathrm{H_2O} \\xrightarrow{\\text{light}} x', '6 H 2 O, with light, gives x'],
  ['P(A \\mid B)', 'P(A given B)'],
  [
    'CH_4 + 2\\,O_2 \\rightarrow CO_2 + {?}\\,H_2O',
    'CH 4 plus 2 O 2 gives CO 2 plus an unknown number of H 2 O',
  ],
])('says %s', (tex, words) => {
  expect(mathInWords(tex)).toBe(words)
  expect(canSay(tex)).toBe(true)
})

it('knows which formulas it cannot say', () => {
  expect(canSay('1\\frac{1}{2} \\leq x^2')).toBe(true)
  expect(canSay('\\sum_{i=1}^{n} i')).toBe(false)
  expect(canSay('\\left\\lfloor x \\right\\rfloor')).toBe(false)
  expect(canSay('\\sin^3 x')).toBe(false)
  expect(canSay('\\sinh x')).toBe(false)
  expect(canSay('\\lim_{x \\to \\frac{1}{2}} f(x)')).toBe(false)
  expect(canSay('\\log_{\\frac{1}{2}} x')).toBe(false)
  expect(canSay('\\log_{10}^2 x')).toBe(false)
  expect(canSay('\\begin{cases} 1 \\\\ 2 \\end{cases}')).toBe(false)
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

it('says a mixed number with its whole number', () => {
  expect(speakable('Cut 1$\\frac{1}{2}$ inches.')).toBe('Cut 1 and 1 over 2 inches.')
})

it('has a word for an empty box and for a gap', () => {
  expect(speakable('$8 + \\square = 11$')).toBe('8 plus an empty box equals 11.')
  expect(canSay('8 + \\square = 11')).toBe(true)
  expect(speakable('What goes in the box? 6 × □ = 54')).toBe('What goes in the box? 6 × an empty box = 54.')
  expect(speakable('“The dog is ___ now.”')).toContain('is blank now')
  expect(speakable('The method __init__ runs first.')).toContain('__init__')
})
