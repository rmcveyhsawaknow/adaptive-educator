import { describe, expect, it } from 'vitest'
import model from '../../content/models/pendulum-clock.json'
import {
  escapeAt,
  greatAt,
  hourAt,
  middleAt,
  minuteAt,
  SECONDS,
  SWING,
  swingAt,
  TEETH,
  ticksAt,
} from '../../art/study/pendulum-clock-motion'

const TURN = -2 * Math.PI
const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** Just before the slow wheels go back for a new start. */
const END = 0.9999

describe('the pendulum clock', () => {
  it('swings from one side to the other in one second', () => {
    for (let second = 0; second <= SECONDS; second++)
      expect(swingAt(second / SECONDS)).toBeCloseTo(second % 2 ? -SWING : SWING, 6)
  })

  it('ticks once in each second, when the pendulum is in the middle', () => {
    for (let second = 0; second < SECONDS; second++) {
      expect(ticksAt((second + 0.49) / SECONDS)).toBeCloseTo(second, 5)
      expect(ticksAt((second + 0.7) / SECONDS)).toBeCloseTo(second + 1, 5)
    }
  })

  it('has ticked 30 and 60 times in the steps that say so', () => {
    expect(ticksAt(at('half'))).toBeCloseTo(30, 5)
    expect(escapeAt(at('half')) / TURN).toBeCloseTo(0.5, 5)
    expect(ticksAt(at('minute'))).toBeCloseTo(60, 5)
    expect(escapeAt(at('minute')) / TURN).toBeCloseTo(1, 5)
  })

  it('has wheels whose teeth make the minute hand 60 times as slow as the second hand', () => {
    expect(((TEETH.middle / TEETH.pinion) * TEETH.minute) / TEETH.pinion).toBe(60)
    expect(minuteAt(END) / TURN).toBeCloseTo(1 / 60, 5)
    expect(hourAt(END) / TURN).toBeCloseTo(1 / 720, 6)
    // Wheels that touch turn in opposite directions
    expect(Math.sign(middleAt(END))).toBe(-Math.sign(escapeAt(END)))
    expect(Math.sign(greatAt(END))).toBe(-Math.sign(minuteAt(END)))
  })

  it('runs at its real speed, one minute in one minute', () => {
    expect(model.speed.from * SECONDS).toBeCloseTo(1, 4)
  })
})
