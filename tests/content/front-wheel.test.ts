import { describe, expect, it } from 'vitest'
import model from '../../content/models/front-wheel.json'
import {
  ARM,
  BALL,
  BUMP,
  HINGE,
  RACK,
  armAt,
  liftAt,
  rackAt,
  spinAt,
  steerAt,
  tieRodAt,
} from '../../art/study/front-wheel-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the front wheel', () => {
  it('ends a round where it began', () => {
    for (const phase of [0, 1]) {
      expect(liftAt(phase)).toBeCloseTo(0)
      expect(steerAt(phase)).toBeCloseTo(0)
      expect(Math.sin(spinAt(phase))).toBeCloseTo(0)
    }
  })

  it('shows in each step what its text says', () => {
    expect([liftAt(at('carry')), steerAt(at('carry')), spinAt(at('carry'))]).toEqual([0, 0, 0])
    expect(liftAt(at('bump'))).toBe(BUMP)
    expect(liftAt(at('calm') + 0.01)).toBeLessThan(liftAt(at('calm') - 0.01))
    expect(Math.abs(steerAt(at('steer')))).toBeGreaterThan(0.3)
    expect(spinAt(at('drive') + 0.01)).toBeGreaterThan(spinAt(at('drive') - 0.01))
    expect(Math.abs(steerAt(at('drive')))).toBeGreaterThan(0.3)
  })

  it('keeps the length of the tie rod, and holds the end of the arm at the ball joint', () => {
    const long = Math.hypot(ARM[0] - RACK[0], ARM[1] - RACK[1])
    for (let phase = 0; phase <= 1; phase += 0.01) {
      const { wheel, rack } = tieRodAt(steerAt(phase))
      expect(Math.hypot(wheel[0] - rack[0], wheel[1] - rack[1])).toBeCloseTo(long)
      // The outer end of the arm, turned around its hinge, is where the ball is
      const lift = liftAt(phase)
      const [x, y] = [-HINGE[0], BALL - HINGE[1]]
      const turn = armAt(lift)
      expect(HINGE[1] + x * Math.sin(turn) + y * Math.cos(turn)).toBeCloseTo(BALL + lift)
      expect(Math.abs(HINGE[0] + x * Math.cos(turn) - y * Math.sin(turn))).toBeLessThan(0.3)
    }
  })

  it('moves the rack to one side for each side of the steering', () => {
    expect(rackAt(0)).toBeCloseTo(0)
    expect(rackAt(0.3) * rackAt(-0.3)).toBeLessThan(0)
  })
})
