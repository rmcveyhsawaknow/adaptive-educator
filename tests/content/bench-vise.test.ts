import { describe, expect, it } from 'vitest'
import model from '../../content/models/bench-vise.json'
import {
  BOARD,
  boardAt,
  gapAt,
  pathAt,
  PITCH,
  pushAt,
  REACH,
  turnAt,
  TURNS,
} from '../../art/study/bench-vise-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the vise', () => {
  it('ends a cycle where it began, open and with the board above it', () => {
    for (const phase of [0, 1]) {
      expect(gapAt(phase)).toBeCloseTo(BOARD.thick + TURNS * PITCH, 9)
      expect(turnAt(phase)).toBeCloseTo(0, 9)
      expect(boardAt(phase)).toBeCloseTo(0.24, 9)
    }
  })

  it('moves the jaw by one pitch for each turn of the screw', () => {
    for (const phase of phases)
      expect(gapAt(phase) + (turnAt(phase) / (2 * Math.PI)) * PITCH).toBeCloseTo(
        BOARD.thick + TURNS * PITCH,
        9,
      )
  })

  it('puts the board in before it closes, and takes it out only when it is open', () => {
    expect(boardAt(at('board-in'))).toBe(0)
    expect(gapAt(at('board-in'))).toBeGreaterThan(BOARD.thick + 0.02)
    for (const phase of phases) {
      expect(gapAt(phase)).toBeGreaterThanOrEqual(BOARD.thick - 1e-9)
      if (gapAt(phase) < BOARD.thick + 0.02) expect(boardAt(phase)).toBe(0)
    }
  })

  it('shows the push only while the board is held', () => {
    expect([pushAt(at('hold')), gapAt(at('hold'))]).toEqual([1, BOARD.thick])
    for (const phase of phases) if (pushAt(phase) > 0) expect(gapAt(phase)).toBeCloseTo(BOARD.thick, 9)
    expect([pathAt(at('turn')), pathAt(at('hold'))]).toEqual([1, 0])
  })

  it('states the way of the jaw and of the hand in one turn', () => {
    const text = model.facts[1]!.text
    expect(text).toContain(`${Math.round(PITCH * 1000)} millimeters`)
    expect(text).toContain(`${Math.round(2 * Math.PI * REACH * 100)} centimeters`)
  })
})
