import { describe, expect, it } from 'vitest'
import model from '../../content/models/flashlight.json'
import { closedAt, CLOSES, dotAt, DOTS, lightAt, OPENS, switchAt } from '../../art/study/flashlight-motion'

const moments = Array.from({ length: 201 }, (_, i) => i / 200)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the flashlight', () => {
  it('shines and has a current only while the metal piece closes the gap', () => {
    for (const phase of moments) {
      if (lightAt(phase) > 0 && phase < OPENS) expect(closedAt(phase), `at ${phase}`).toBe(true)
      const moves = dotAt(0, phase + 0.001) !== dotAt(0, phase)
      if (moves) expect(closedAt(phase) || closedAt(phase + 0.001), `at ${phase}`).toBe(true)
    }
    expect(closedAt(CLOSES)).toBe(true)
  })

  it('is open and dark in the first step, closed in the next, and bright in the others', () => {
    expect(closedAt(at('off'))).toBe(false)
    expect(lightAt(at('off'))).toBe(0)
    expect(closedAt(at('press'))).toBe(true)
    for (const id of ['around', 'glow', 'beam']) expect(lightAt(at(id))).toBe(1)
  })

  it('ends the cycle as it began, with every dot in the place of another one', () => {
    expect(switchAt(1)).toBe(switchAt(0))
    expect(lightAt(1)).toBe(0)
    const places = (phase: number) =>
      Array.from({ length: DOTS }, (_, i) => dotAt(i, phase).toFixed(6)).sort()
    expect(places(1)).toEqual(places(0))
  })
})
