import { describe, expect, it } from 'vitest'
import model from '../../content/models/electric-bell.json'
import {
  beadAt,
  BEADS,
  buttonAt,
  COILS,
  CORE,
  CORE_END,
  flowsAt,
  goneAt,
  HIT,
  LEAF,
  leanAt,
  OPENS,
  pressedAt,
  pullAt,
  roomAt,
  soundAt,
  STRIP,
  tipAt,
  touchesAt,
  turnedAt,
} from '../../art/study/electric-bell-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moves = (phase: number) => goneAt(phase + 0.002) - goneAt(phase - 0.002) > 0
const falls = (phase: number) => leanAt(phase + 0.002) < leanAt(phase - 0.002)

describe('the electric bell', () => {
  it('has a closed loop and a magnet when the button is pressed', () => {
    for (const id of ['press', 'pull', 'again']) {
      expect(pressedAt(at(id)), id).toBe(true)
      expect(flowsAt(at(id)), id).toBe(true)
      expect(moves(at(id)), id).toBe(true)
      expect(pullAt(at(id)), id).toBe(1)
    }
    expect(leanAt(at('press'))).toBe(0)
    expect(leanAt(at('pull'))).toBeGreaterThan(0.025)
    expect(leanAt(at('again'))).toBe(0)
  })

  it('opens its own loop when the hammer hits', () => {
    const hit = at('hit')
    expect(leanAt(hit)).toBeCloseTo(HIT, 3)
    expect(soundAt(hit)).toBeGreaterThan(0.95)
    expect(pressedAt(hit)).toBe(true)
    expect([touchesAt(hit), flowsAt(hit), moves(hit), pullAt(hit)]).toEqual([false, false, false, 0])
    expect(tipAt(leanAt(hit))[0]).toBeLessThan(LEAF.tip[0] - 0.003)
  })

  it('goes back without the magnet, and still has a gap on the way', () => {
    const back = at('back')
    expect(falls(back)).toBe(true)
    expect([touchesAt(back), pullAt(back)]).toEqual([false, 0])
    expect(tipAt(leanAt(back))[0]).toBeLessThan(LEAF.tip[0] - 0.0018)
    expect(roomAt(leanAt(back))).toBeGreaterThan(0.003)
    expect(soundAt(back)).toBe(0)
  })

  it('rests with the gap in the button', () => {
    const end = at('release')
    expect([buttonAt(end), leanAt(end), soundAt(end), pullAt(end)]).toEqual([0, 0, 0, 0])
    expect([touchesAt(end), flowsAt(end), moves(end)]).toEqual([true, false, false])
  })

  it('lets the hammer touch the gong and the strip not touch the core', () => {
    expect(roomAt(HIT)).toBeGreaterThan(0)
    expect(roomAt(HIT)).toBeLessThan(0.0007)
    const [x] = turnedAt([STRIP, COILS[1] + CORE], HIT)
    expect(x).toBeGreaterThan(CORE_END + 0.0005)
  })

  it('keeps the spring on the tip of the screw until the loop opens', () => {
    for (let lean = 0; lean <= OPENS; lean += 0.005)
      expect(Math.hypot(tipAt(lean)[0] - LEAF.tip[0], tipAt(lean)[1] - LEAF.tip[1])).toBeLessThan(0.0005)
  })

  it('looks at the end of the cycle as it did at the start', () => {
    expect([buttonAt(1), leanAt(1), soundAt(1)]).toEqual([buttonAt(0), leanAt(0), soundAt(0)])
    for (let i = 0; i < BEADS; i++) {
      const [end, next] = [beadAt(i, 1), beadAt((i + 1) % BEADS, 0)]
      expect(end.shown).toBe(next.shown)
      end.spot.forEach((value, n) => expect(value).toBeCloseTo(next.spot[n]!, 6))
    }
  })
})
