import { describe, expect, it } from 'vitest'
import model from '../../content/models/insulated-bottle.json'
import { LIFT, lidAt, shownAt, TIMES, type Heat } from '../../art/study/insulated-bottle-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const kinds = Object.keys(TIMES) as Heat[]

describe('the insulated bottle', () => {
  it('has the lid off only at the step that says so', () => {
    expect(lidAt(at('open'))).toBe(LIFT)
    for (const id of ['gap', 'shine', 'neck']) expect(lidAt(at(id)), id).toBe(0)
  })

  it('shows only the arrows that the text of a step is about', () => {
    const arrows: Record<string, Heat> = {
      open: 'steam',
      gap: 'touch-heat',
      shine: 'rays',
      neck: 'way-out',
    }
    for (const { id, parts } of model.steps)
      for (const kind of kinds) {
        expect(shownAt(kind, at(id)), `${kind} at ${id}`).toBe(arrows[id] === kind ? 1 : 0)
        expect(parts.includes(kind), `${kind} in ${id}`).toBe(arrows[id] === kind)
      }
  })

  it('lets steam out only while the lid is off', () => {
    for (let phase = 0; phase <= 1; phase += 0.005)
      if (shownAt('steam', phase) > 0) expect(lidAt(phase)).toBeGreaterThan(LIFT * 0.85)
  })

  it('ends as it starts', () => {
    expect(lidAt(1)).toBeCloseTo(lidAt(0), 9)
    for (const kind of kinds) expect(shownAt(kind, 1)).toBeCloseTo(shownAt(kind, 0), 9)
  })
})
