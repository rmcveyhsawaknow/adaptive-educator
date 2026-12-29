import { describe, expect, it } from 'vitest'
import { ALL, APART, cellOf, holds, MIDDLE, place, RADIUS, STRANDS, tip } from '../../art/study/dividing-cell-motion'
import model from '../../content/models/dividing-cell.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const CELLS = ['left-top', 'left-bottom', 'right-top', 'right-bottom']

describe('the cell that makes sex cells', () => {
  it('gives each of the four cells one long and one short strand', () => {
    for (const cell of CELLS) expect(holds(cell).map(({ size }) => size)).toEqual(['long', 'short'])
  })

  it('makes four cells that all differ, with half of the strands traded', () => {
    expect(new Set(CELLS.map((cell) => JSON.stringify(holds(cell)))).size).toBe(4)
    expect(CELLS.flatMap(holds).filter(({ from, tip: end }) => from !== end)).toHaveLength(4)
  })

  it('draws every strand inside the cell that it belongs to', () => {
    for (const one of ALL) {
      const { size } = one
      const reach = Math.max(STRANDS[size].upper, STRANDS[size].lower + STRANDS[size].tip)
      const start = place(one, at('start')).at
      expect(Math.hypot(...start) + reach).toBeLessThan(RADIUS.one)
      const [x, y] = place(one, at('four')).at
      const [side, end] = cellOf(one).split('-')
      const middle = [side === 'left' ? -APART.across : APART.across, end === 'top' ? APART.up : -APART.up]
      expect(Math.hypot(x - middle[0]!, y - middle[1]!) + reach).toBeLessThan(RADIUS.four)
    }
    expect(MIDDLE).toBeGreaterThan(APART.up + RADIUS.four)
  })

  it('shows one strand at the start and two after the copy', () => {
    const drawn = (phase: number) => ALL.filter((one) => place(one, phase).size > 0.5).length
    expect([drawn(at('start')), drawn(at('copy'))]).toEqual([4, 8])
  })

  it('leaves each tip on the strand that it was traded to', () => {
    for (const one of ALL) {
      const holder = ALL.find(({ id }) => id === one.tipGoesTo)!
      const [a, b] = [tip(one, at('four')).at, place(holder, at('four')).at]
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(STRANDS[one.size].lower, 6)
    }
  })

  it('counts four sex cells and four traded strands for each cell', () => {
    expect(model.readings.map(({ to }) => to / model.settings[0]!.max)).toEqual([4, 4])
  })
})
