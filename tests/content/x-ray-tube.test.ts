import { describe, expect, it } from 'vitest'
import model from '../../content/models/x-ray-tube.json'
import {
  BAR,
  electronAt,
  hasPicture,
  HIT,
  isHot,
  LOST,
  lostAt,
  PLATE,
  rayAt,
  RAYS,
  spotGlows,
  START,
  STOPPED,
} from '../../art/study/x-ray-tube-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the X-ray tube', () => {
  it('heats the wire first, and electrons wait beside it', () => {
    expect(isHot(0)).toBe(false)
    expect(isHot(at('glow'))).toBe(true)
    expect(electronAt(at('glow'), 0)![0]).toBeCloseTo(START[0], 6)
    expect(rayAt(at('glow'), 0, PLATE)).toBeNull()
  })

  it('pulls the electrons faster and faster to the target', () => {
    const [a, b, c] = [0.2, 0.26, 0.32].map((phase) => electronAt(phase, 0)![0])
    expect(c! - b!).toBeGreaterThan(b! - a!)
    const x = electronAt(at('race'), 0)![0]
    expect(x).toBeGreaterThan(START[0])
    expect(x).toBeLessThan(HIT[0])
  })

  it('makes heat and X-rays only when the electrons are stopped', () => {
    expect(spotGlows(at('race'))).toBe(false)
    expect(spotGlows(at('stop'))).toBe(true)
    expect(electronAt(at('stop'), 0)).toBeNull()
    expect(rayAt(at('stop'), RAYS[0], PLATE)).not.toBeNull()
  })

  it('lets some through the block, stops others at the bars and in the lead', () => {
    const last = at('picture')
    for (const x of RAYS) expect(rayAt(last, x, PLATE)![1]).toBeCloseTo(PLATE, 5)
    for (const x of STOPPED)
      expect(rayAt(last, x, BAR.y + BAR.radius)![1]).toBeCloseTo(BAR.y + BAR.radius, 5)
    LOST.forEach((spot, i) =>
      lostAt(last, i)!.forEach((value, k) => expect(value).toBeCloseTo(spot[k]!, 5)),
    )
    expect(hasPicture(at('leave'))).toBe(false)
    expect(hasPicture(last)).toBe(true)
  })

  it('has rays that miss both bars', () => {
    for (const x of RAYS)
      for (const stop of STOPPED)
        expect(Math.abs(x - stop) * ((HIT[1] - BAR.y) / (HIT[1] - PLATE))).toBeGreaterThan(BAR.radius)
  })

  it('ends as it starts', () => {
    for (const phase of [0, 1]) {
      expect(isHot(phase)).toBe(false)
      expect(hasPicture(phase)).toBe(false)
      expect(electronAt(phase, 0)).toBeNull()
      expect(rayAt(phase, 0, PLATE)).toBeNull()
    }
  })
})
