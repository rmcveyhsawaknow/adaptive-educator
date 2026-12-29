import { describe, expect, it } from 'vitest'
import { EXAMPLE } from '../../browser/fixtures/example'
import { amount, barOf, resultWords, winner } from '../../src/app/example/words'

describe('an industry example', () => {
  it('writes amounts as people do', () => {
    expect(amount(12500, '$')).toBe('$12,500')
    expect(amount(6.5, '%')).toBe('6.5%')
    expect(amount(3, 'min')).toBe('3 min')
    expect(amount(0)).toBe('0')
    expect(amount(-3, '°C')).toBe('−3 °C')
    expect(amount(-2.5, '$')).toBe('−$2.5')
  })

  it('draws amounts below 0 to the left of 0', () => {
    expect(barOf(5, [0, 5, 10])).toEqual({ start: 0, length: 50, zero: 0 })
    expect(barOf(6, [6, 0, -4])).toEqual({ start: 40, length: 60, zero: 40 })
    expect(barOf(-2, [6, 0, -4])).toEqual({ start: 20, length: 20, zero: 40 })
    expect(barOf(0, [0])).toEqual({ start: 0, length: 0, zero: 0 })
  })

  it('says minus aloud', () => {
    const options = [{ label: 'One', result: -3, familiar: 6, says: 'Too warm.' }]
    const outcome = { name: 'To spare', unit: '°C' }
    const example = { ...EXAMPLE, input: { ...EXAMPLE.input, options }, outcome }
    expect(resultWords(example, 0)).toBe('To spare. Fractions: minus 3 °C. By eye: 6 °C. Too warm.')
  })

  it('knows which way does better', () => {
    expect([0, 1].map((chosen) => winner(EXAMPLE, chosen))).toEqual([undefined, 'method'])
    const more = { ...EXAMPLE, outcome: { name: 'Shelves', better: 'more' as const } }
    expect(winner(more, 1)).toBe('familiar')
    expect(winner({ ...EXAMPLE, outcome: { name: 'Shelves' } }, 1)).toBeUndefined()
  })

  it('reads money as money, not as a formula', () => {
    const says = 'It costs $5 instead of $8.'
    const example = {
      ...EXAMPLE,
      input: { ...EXAMPLE.input, options: [{ label: 'One', result: 5, familiar: 8, says }] },
      outcome: { name: 'Cost', unit: '$', better: 'less' as const },
    }
    expect(resultWords(example, 0)).toBe(
      'Cost. Fractions: $5. By eye: $8. Better here: Fractions. It costs $5 instead of $8.',
    )
  })
})
