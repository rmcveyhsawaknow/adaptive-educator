import { describe, expect, it } from 'vitest'
import model from '../../content/models/pendulum-clock.json'
import {
  armOutline,
  escapeAt,
  escapeOutline,
  greatAt,
  HANGS,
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

type Spot = readonly [number, number]
const turned = (points: Spot[], angle: number, up = 0): Spot[] =>
  points.map(([x, y]) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle) + up,
  ])
const left = (a: Spot, b: Spot, c: Spot) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
/** Whether the outlines of two flat shapes cross. */
const cross = (one: Spot[], two: Spot[]) =>
  one.some((a, i) => {
    const b = one[(i + 1) % one.length]!
    return two.some((c, n) => {
      const d = two[(n + 1) % two.length]!
      return left(a, c, d) !== left(b, c, d) && left(a, b, c) !== left(a, b, d)
    })
  })
const armAt = (side: 1 | -1, second: number) => turned(armOutline(side), swingAt(second / SECONDS), HANGS)
const wheelAt = (second: number, more = 0) => turned(escapeOutline(), escapeAt(second / SECONDS) + more)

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

  it('has ticked 15, 30 and 60 times in the steps that say so', () => {
    expect(ticksAt(at('quarter'))).toBeCloseTo(15, 5)
    expect(ticksAt(at('half'))).toBeCloseTo(30, 5)
    expect(escapeAt(at('half')) / TURN).toBeCloseTo(0.5, 5)
    expect(ticksAt(at('minute'))).toBeCloseTo(60, 5)
    expect(escapeAt(at('minute')) / TURN).toBeCloseTo(1, 5)
  })

  it('has an anchor whose arms never go through the teeth', () => {
    for (let second = 0; second <= 4; second += 1 / 64)
      for (const side of [1, -1] as const)
        expect(cross(armAt(side, second), wheelAt(second)), `${side} at ${second}`).toBe(false)
  })

  it('stops the wheel with one arm and then with the other', () => {
    for (const [second, side] of [
      [0, -1],
      [0.4, -1],
      [0.7, 1],
      [1, 1],
      [1.4, 1],
      [1.7, -1],
      [2, -1],
    ] as const) {
      // One degree further, a tooth would be in the arm that holds it
      const more = wheelAt(second, -Math.PI / 180)
      expect(cross(armAt(side, second), more), `at ${second}`).toBe(true)
    }
  })

  it('has turned the wheel by half a tooth in the step that shows a tick', () => {
    expect(ticksAt(at('tick')) - ticksAt(at('swing'))).toBeCloseTo(1, 3)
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
