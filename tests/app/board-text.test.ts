import { describe, expect, it } from 'vitest'
import { boardMath, boardText } from '../../src/app/text/board-text.ts'

describe('text for the board of a room', () => {
  it('writes fractions the way a teacher would', () => {
    expect(boardText('Add $1\\frac{5}{6} + 2\\frac{3}{4}$.')).toBe('Add 1 5/6 + 2 3/4.')
    expect(boardText('It is −1$\\frac{1}{2}$ °C.')).toBe('It is −1 1/2 °C.')
    expect(boardMath('\\frac{1}{2} \\times 3 = \\frac{3}{2}')).toBe('1/2 × 3 = 3/2')
    expect(boardMath('6 \\div 2')).toBe('6 ÷ 2')
  })

  it('says a formula in words when signs in a line cannot show it', () => {
    for (const tex of ['x^{12}', '\\sqrt{2}', '\\frac{\\frac{1}{2}}{3}']) {
      expect(boardMath(tex)).not.toMatch(/[\\{}^_]/)
      expect(boardMath(tex)).not.toBe('')
    }
  })

  it('writes the names of functions, and says what a line cannot show', () => {
    expect(boardMath('\\sin 30° = \\frac{1}{2}')).toBe('sin 30° = 1/2')
    expect(boardMath('\\frac{3}{2} \\pm 2i')).toBe('3/2 ± 2i')
    expect(boardMath('\\begin{bmatrix} 12 & 8 \\\\ 7 & 10 \\end{bmatrix}')).toBe(
      'matrix with row 1: 12, 8; row 2: 7, 10',
    )
  })

  it('points beside the room for a formula without good words', () => {
    expect(boardText('Work out $\\int x$.')).toBe('Work out (see the formula beside the room).')
  })

  it('gives each part of a list a line', () => {
    expect(boardText('Do **this**:\n\n- one\n- two')).toBe('Do this:\n• one\n• two')
    expect(boardText('1. one\n\n2. two\n\nWait.\n\n3. three')).toBe('1. one\n2. two\nWait.\n3. three')
  })
})
