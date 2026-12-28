import { describe, expect, it } from 'vitest'
import {
  AMPLIFIER,
  ballAt,
  BALLS,
  CHAMBER,
  CHIP,
  DAMPERS,
  PLATES,
  pulseAt,
  RETURN,
  SEND,
  STAY,
} from '../../art/study/quantum-refrigerator-motion'
import model from '../../content/models/quantum-refrigerator.json'

const moments = Array.from({ length: 400 }, (_, i) => i / 400)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const balls = (phase: number) => Array.from({ length: BALLS }, (_, i) => ballAt(i, phase))

describe('helium-3 in the refrigerator', () => {
  it('goes down on the left, crosses into the dark liquid and comes up on the right', () => {
    const [ball, step] = [0, 0.001]
    for (const phase of moments) {
      const [now, next] = [ballAt(ball, phase), ballAt(ball, phase + step)]
      if (next.y < now.y - 1e-5) expect(now.x).toBeLessThanOrEqual(1e-6)
      if (next.y > now.y + 1e-5) expect(now.x).toBeGreaterThanOrEqual(-1e-6)
    }
    const inside = balls(at('mix')).filter(({ y }) => y < CHAMBER.top - 0.002)
    expect(inside.length).toBeGreaterThan(0)
  })

  it('looks the same at the end of a cycle as at its start', () => {
    const places = (phase: number) =>
      balls(phase)
        .filter(({ size }) => size > 0.01)
        .map(({ x, y, z }) => [x, y, z].map((n) => (n + 1e-9).toFixed(6)).join())
        .sort()
    expect(places(1 - 1e-12)).toEqual(places(0))
  })
})

describe('the pulse', () => {
  it('gets weaker at each attenuator and reaches the chip', () => {
    const down = moments.filter((t) => t >= SEND.from && t < SEND.to).map((t) => pulseAt(t)!)
    const sizes = down.map(({ size }) => size)
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a))
    expect(new Set(sizes).size).toBe(DAMPERS.length + 1)
    const act = pulseAt(at('act'))!
    expect(Math.abs(act.x)).toBeLessThan(CHIP.half)
    expect(Math.abs(act.y - CHIP.y)).toBeLessThan(CHIP.half)
  })

  it('is under way when its step says so, and is stronger after the amplifier', () => {
    const send = pulseAt(at('send'))!
    expect(send.y).toBeLessThan(DAMPERS[0]!)
    expect(send.y).toBeGreaterThan(PLATES.mixing.y)
    for (const t of moments.filter((t) => t >= STAY && t < RETURN.to)) {
      const { y, size } = pulseAt(t)!
      expect(size > 0.5).toBe(y > AMPLIFIER)
    }
    expect(pulseAt(at('answer'))!.y).toBeGreaterThan(AMPLIFIER)
    expect(pulseAt(0)).toBeNull()
  })
})
