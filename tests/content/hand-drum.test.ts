import { describe, expect, it } from 'vitest'
import model from '../../content/models/hand-drum.json'
import { pushAt, QUIET, SHAKES, TAP, waveAt, WAVES } from '../../art/study/hand-drum-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 2001 }, (_, i) => i / 2000)
const wavesAt = (phase: number) =>
  Array.from({ length: WAVES }, (_, i) => waveAt(phase, i)).filter((way) => way !== undefined)

describe('the hand drum', () => {
  it('is still before the tap and at the end, with no waves', () => {
    for (const phase of [0, at('still'), TAP, QUIET, 1]) expect(pushAt(phase)).toBeCloseTo(0, 9)
    expect(wavesAt(at('still'))).toEqual([])
    expect(wavesAt(1)).toEqual([])
  })

  it('goes down first, and as often as its text says', () => {
    expect(pushAt(at('tap'))).toBeGreaterThan(0.6)
    const downs = moments.filter(
      (phase, i) => i > 0 && pushAt(moments[i - 1]!) <= 0 && pushAt(phase) > 1e-9,
    )
    expect(downs).toHaveLength(SHAKES)
    expect(model.simplifies.join(' ')).toContain(`Here it shakes ${SHAKES} times`)
  })

  it('shakes less and less', () => {
    const most = (from: number, to: number) =>
      Math.max(
        ...moments.filter((phase) => phase >= from && phase < to).map((phase) => Math.abs(pushAt(phase))),
      )
    expect(most(0.1, 0.3)).toBeGreaterThan(most(0.3, 0.5))
    expect(most(0.3, 0.5)).toBeGreaterThan(most(0.5, 0.9))
    expect(most(0, 1)).toBeLessThanOrEqual(1)
  })

  it('shows waves when its text speaks of the air', () => {
    expect(wavesAt(at('air'))).toHaveLength(WAVES)
  })
})
