import { describe, expect, it } from 'vitest'
import model from '../../content/models/metronome.json'
import {
  ABOVE,
  armAt,
  clicksAt,
  dotAt,
  dotPlace,
  escapeAt,
  FAST,
  HIGH,
  LOW,
  SECONDS,
  SLOW,
  springAt,
  stopOutline,
  SWING,
  TEETH,
  weightAt,
  wheelOutline,
} from '../../art/study/metronome-motion'

type Spot = readonly [number, number]
const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const lit = (phase: number, from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => dotAt(from + i, phase)).filter((size) => size > 0.99).length
const rows = (phase: number) => [lit(phase, 0, SLOW), lit(phase, SLOW, SLOW + FAST)]

const turned = (points: Spot[], angle: number, up = 0): Spot[] =>
  points.map(([x, y]) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle) + up,
  ])
const left = (a: Spot, b: Spot, c: Spot) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
const cross = (one: Spot[], two: Spot[]) =>
  one.some((a, i) => {
    const b = one[(i + 1) % one.length]!
    return two.some((c, n) => {
      const d = two[(n + 1) % two.length]!
      return left(a, c, d) !== left(b, c, d) && left(a, b, c) !== left(a, b, d)
    })
  })
const stopAt = (side: 1 | -1, phase: number) => turned(stopOutline(side), armAt(phase), ABOVE)
const wheelAt = (phase: number, more = 0) => turned(wheelOutline(), escapeAt(phase) + more)

describe('the metronome', () => {
  it('clicks four times in four seconds, and then eight times in four seconds', () => {
    expect(clicksAt(0)).toBeCloseTo(0, 5)
    expect(clicksAt(4 / SECONDS)).toBeCloseTo(SLOW, 5)
    expect(clicksAt(5 / SECONDS)).toBeCloseTo(SLOW, 5)
    expect(clicksAt(9 / SECONDS)).toBeCloseTo(SLOW + FAST, 5)
    expect(model.speed.from * SECONDS).toBeCloseTo(1, 6)
  })

  it('shows as many dots as it has clicked', () => {
    expect(['swing', 'click', 'slow', 'push', 'fast'].map((id) => rows(at(id)))).toEqual([
      [1, 0],
      [2, 0],
      [4, 0],
      [4, 0],
      [4, 8],
    ])
    expect(dotPlace(1) - dotPlace(0)).toBeCloseTo(2 * (dotPlace(SLOW + 1) - dotPlace(SLOW)), 9)
  })

  it('has the weight high for the slow beat and low for the fast one', () => {
    for (const phase of [0, 0.2, 0.4]) expect(weightAt(phase)).toBeCloseTo(HIGH, 9)
    for (const phase of [0.5, 0.7, 0.9]) expect(weightAt(phase)).toBeCloseTo(LOW, 9)
    // The arm stands still while the weight moves
    for (const phase of [0.41, 0.45, 0.49, 0.92, 0.97]) expect(armAt(phase)).toBeCloseTo(SWING, 9)
  })

  it('has a catch that never goes through the teeth', () => {
    for (let i = 0; i <= 1280; i++)
      for (const side of [1, -1] as const)
        expect(cross(stopAt(side, i / 1280), wheelAt(i / 1280)), `${side} at ${i}`).toBe(false)
  })

  it('stops the wheel with one side of the catch and then with the other', () => {
    for (const [second, side] of [
      [0.3, -1],
      [0.8, 1],
      [1.3, 1],
      [1.8, -1],
      [5.4, 1],
      [5.9, -1],
    ] as const)
      expect(
        cross(stopAt(side, second / SECONDS), wheelAt(second / SECONDS, -Math.PI / 90)),
        `${second}`,
      ).toBe(true)
  })

  it('looks at the end of the cycle as it did at the start', () => {
    expect(armAt(1)).toBeCloseTo(armAt(0), 9)
    expect(weightAt(1)).toBeCloseTo(weightAt(0), 9)
    expect(rows(1)).toEqual([0, 0])
    // The wheel looks the same after two teeth, because of its seven holes, and the gear after each tooth
    const [wheel, gear] = [
      (escapeAt(1) / (2 * Math.PI)) * (TEETH.escape / 2),
      (springAt(1) / (2 * Math.PI)) * TEETH.spring,
    ]
    expect(wheel).toBeCloseTo(Math.round(wheel), 5)
    expect(gear).toBeCloseTo(Math.round(gear), 5)
  })
})
