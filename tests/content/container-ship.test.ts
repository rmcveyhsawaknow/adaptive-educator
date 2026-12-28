import { describe, expect, it } from 'vitest'
import model from '../../content/models/container-ship.json'
import {
  deckBoxAt,
  deckBoxSeen,
  holdBoxAt,
  holdBoxSeen,
  lidAt,
  lidSeen,
  RISE,
  TIMES,
  TURNS,
  turnsAt,
} from '../../art/study/container-ship-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the container ship', () => {
  it('ends a trip where it began', () => {
    for (const seen of [holdBoxSeen, lidSeen, deckBoxSeen]) {
      expect(seen(0)).toBeCloseTo(0, 6)
      expect(seen(1)).toBeCloseTo(0, 6)
    }
    expect(turnsAt(1)).toBe(TURNS)
    expect(Number.isInteger(TURNS)).toBe(true)
  })

  it('fills the hold, closes it and then loads the deck', () => {
    for (const phase of moments) {
      if (lidAt(phase) < RISE) expect(holdBoxAt(phase)).toBe(0)
      if (deckBoxAt(phase) < RISE) expect(lidAt(phase)).toBe(0)
      if (phase < TIMES.clear[0] && turnsAt(phase) > 0) expect(deckBoxAt(phase)).toBe(0)
    }
  })

  it('shows in each step what its text says', () => {
    const moves = (of: (phase: number) => number, phase: number) => of(phase + 0.005) < of(phase)
    expect(moves(holdBoxAt, at('load'))).toBe(true)
    expect(moves(lidAt, at('close'))).toBe(true)
    expect(moves(deckBoxAt, at('stack'))).toBe(true)
    expect(turnsAt(at('sail') + 0.005)).toBeGreaterThan(turnsAt(at('sail')))
  })

  it('counts a fixed cost and the same cost for each further thousand containers', () => {
    const [cost, income] = model.readings
    expect((cost!.to - cost!.from) / 9).toBe(300)
    expect(cost!.from - 300).toBe(2000)
    expect(income!.from * 10).toBe(income!.to)
  })
})
