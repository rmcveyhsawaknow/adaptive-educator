import { expect, it } from 'vitest'
import model from '../../content/models/centrifugal-pump.json'
import {
  bubblesAt,
  dropAt,
  DROPS,
  leaksAt,
  ROOM,
  roomAt,
  VANES,
  WHEEL,
  wheelAt,
  bendAt,
} from '../../art/study/centrifugal-pump-motion'

const step = (id: string) => model.steps.find((one) => one.id === id)!
const drops = (phase: number) =>
  Array.from({ length: DROPS }, (_, i) => dropAt(i, phase)).flatMap((d) => d ?? [])

it('has water in each part of its way at every step', () => {
  for (const { at } of model.steps)
    for (const where of ['room', 'outlet'] as const)
      expect(
        drops(at).some((drop) => drop.where === where),
        `${where} at ${at}`,
      ).toBe(true)
  expect(drops(step('enters').at).some(({ where }) => where === 'inlet')).toBe(true)
  expect(drops(step('flung').at).some(({ where }) => where === 'wheel')).toBe(true)
})

it('keeps each drop between two vanes and inside the casing', () => {
  for (let phase = 0; phase < 1; phase += 0.0011)
    for (const { at, radius, where } of drops(phase)) {
      if (where === 'wheel') {
        // The angle to the vanes stays half a gap
        const turned = Math.atan2(at[1], at[0]) - wheelAt(phase) - bendAt(radius)
        const gap = (2 * Math.PI) / VANES
        expect(Math.abs((((turned % gap) + gap) % gap) - gap / 2)).toBeLessThan(0.01)
      }
      if (where === 'room') {
        const angle = (Math.atan2(at[1], at[0]) + 2 * Math.PI) % (2 * Math.PI)
        expect(angle).toBeGreaterThan(ROOM.from)
        expect(radius).toBeGreaterThanOrEqual(WHEEL.rim - 0.01)
        expect(radius).toBeLessThan(roomAt(angle) - 6)
      }
    }
})

it('has drops that never jump', () => {
  for (let i = 0; i < DROPS; i++)
    for (let phase = 0; phase < 0.99; phase += 0.001) {
      const [a, b] = [dropAt(i, phase), dropAt(i, phase + 0.001)]
      if (a && b && !(b.where === 'inlet' && a.where !== 'inlet'))
        expect(Math.hypot(...a.at.map((n, k) => n - b.at[k]!)), `${i} at ${phase}`).toBeLessThan(9)
    }
})

it('shows the leak and the bubbles only at their steps', () => {
  for (const { id, at } of model.steps) {
    expect(leaksAt(at)).toBe(id === 'leaks-back')
    expect(bubblesAt(at) !== undefined).toBe(id === 'bubbles')
  }
  expect(bubblesAt(step('bubbles').at)!).toBeLessThan(0.8)
})

it('works out the speed of the rim', () => {
  const { min, max } = model.settings[0]!
  const [speed] = model.readings
  const width =
    Number(/(\d+) mm across/.exec(model.parts.find(({ id }) => id === 'impeller')!.about)![1]) / 1000
  expect(speed!.from).toBeCloseTo((Math.PI * width * min) / 60, 1)
  expect(speed!.to).toBeCloseTo((Math.PI * width * max) / 60, 1)
})
