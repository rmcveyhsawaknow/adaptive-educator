import { describe, expect, it } from 'vitest'
import model from '../../content/models/wind-up-clock.json'
import {
  REACH,
  SWINGS,
  TEETH,
  barrelAt,
  betweenAt,
  hourAt,
  minuteAt,
  minutesAt,
  swingAt,
  tickAt,
} from '../../art/study/wind-up-clock-motion'

const TURN = 2 * Math.PI
const moments = Array.from({ length: 101 }, (_, i) => i / 100)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** What part of a turn a hand has made since 12, clockwise, from 0 to 1. */
const around = (angle: number) => {
  const turns = -angle / TURN
  return turns - Math.floor(turns + 1e-3)
}

describe('the wind-up clock', () => {
  it('turns the hour hand once while the minute hand turns twelve times', () => {
    expect(hourAt(1)).toBeCloseTo(-TURN, 9)
    expect(minuteAt(1)).toBeCloseTo(-12 * TURN, 9)
  })

  it('moves as many teeth on each two wheels that touch, the other way around', () => {
    for (const phase of moments) {
      const minute = minuteAt(phase)
      expect(barrelAt(phase) * TEETH.barrel).toBeCloseTo(-minute * TEETH.barrelPinion, 9)
      expect(tickAt(phase) * TEETH.tick).toBeCloseTo(-minute * TEETH.center, 9)
      expect(betweenAt(phase) * TEETH.between).toBeCloseTo(-minute * TEETH.cannon, 9)
      expect(hourAt(phase) * TEETH.hour).toBeCloseTo(-betweenAt(phase) * TEETH.betweenPinion, 9)
    }
  })

  it('has room for both pairs of wheels between the hands on the same two shafts', () => {
    expect(TEETH.cannon + TEETH.between).toBe(TEETH.betweenPinion + TEETH.hour)
  })

  it('ends a cycle where it began', () => {
    for (const angle of [minuteAt, hourAt, betweenAt, barrelAt, tickAt]) {
      const turns = angle(1) / TURN
      expect(turns).toBeCloseTo(Math.round(turns), 9)
    }
    expect(swingAt(1)).toBeCloseTo(swingAt(0), 9)
  })

  it('lets one pointed tooth go by with each swing, four times an hour as its text says', () => {
    expect((tickAt(1 / SWINGS) * TEETH.escape) / TURN).toBeCloseTo(1, 9)
    expect(SWINGS / 12).toBe(4)
    expect(model.simplifies.join(' ')).toContain('Here it swings 4 times.')
    expect(Math.abs(swingAt(at('tick')))).toBeGreaterThan(REACH * 0.9)
  })

  it('shows the time that each step names', () => {
    for (const [id, minutes, long, short] of [
      ['three', 180, 0, 3 / 12],
      ['half-past', 210, 6 / 12, 3.5 / 12],
      ['four', 240, 0, 4 / 12],
      ['half-four', 270, 6 / 12, 4.5 / 12],
    ] as const) {
      expect(minutesAt(at(id))).toBeCloseTo(minutes, 2)
      expect(around(minuteAt(at(id)))).toBeCloseTo(long, 3)
      expect(around(hourAt(at(id)))).toBeCloseTo(short, 3)
    }
  })
})
