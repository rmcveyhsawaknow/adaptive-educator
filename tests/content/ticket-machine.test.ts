import { expect, it } from 'vitest'
import {
  checkAt,
  choiceAt,
  COIN,
  coinAt,
  feedAt,
  INCH,
  INK,
  inkAt,
  INSIDE,
  PAPER,
  ticketAt,
  TOUCH,
  WIRES,
} from '../../art/study/ticket-machine-motion.ts'
import model from '../../content/models/ticket-machine.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const cycle = Array.from({ length: 1001 }, (_, i) => i / 1001)

it('has everything that people touch between 15 and 48 inches above the floor', () => {
  for (const { y, half } of Object.values(TOUCH)) {
    expect(y - half).toBeGreaterThanOrEqual(15 * INCH)
    expect(y + half).toBeLessThanOrEqual(48 * INCH)
  }
})

it('shows two choices on their way to the same computer at step 1', () => {
  const { way, seen } = choiceAt(at('choose'))
  expect(seen).toBe(1)
  expect(way).toBeGreaterThan(0.2)
  expect(way).toBeLessThan(0.8)
  const [screen, keys] = [WIRES.screen.at(-1)!, WIRES.keys.at(-1)!]
  expect(Math.hypot(...screen.map((v, i) => v - keys[i]!))).toBeLessThan(0.01)
})

it('checks the coin between the rings, and then drops it into the box', () => {
  const check = coinAt(at('check-coin'))
  expect(check.place).toEqual([TOUCH.slot.x, COIN.check, INSIDE])
  expect(checkAt(at('check-coin'))).toBe(1)
  const falling = coinAt(at('keep-coin'))
  expect(falling.place[1]).toBeLessThan(COIN.check - 0.03)
  expect(falling.place[1]).toBeGreaterThan(COIN.box)
  expect(coinAt(0.5).place[1]).toBeCloseTo(COIN.box)
  // It only ever goes down
  for (const phase of cycle)
    expect(coinAt(phase + 0.001).place[1]).toBeLessThanOrEqual(coinAt(phase).place[1] + 1e-9)
})

it('prints after the coin is in the box, and drops the ticket after it is cut off', () => {
  expect(feedAt(0.46)).toBe(0)
  const print = at('print')
  expect(feedAt(print + 0.005)).toBeGreaterThan(feedAt(print))
  // The first part of the ink is there, and the rest is still to come
  expect(inkAt(print, 'code')).toBe(1)
  expect(inkAt(print, 'words')).toBeGreaterThan(0.1)
  expect(inkAt(print, 'words')).toBeLessThan(0.7)
  expect(ticketAt(print).slant).toBe(0)
  // All of it is past the knife before it falls
  expect(ticketAt(0.76).place[0] - PAPER.long / 2).toBeGreaterThanOrEqual(PAPER.knife)
  const { place, slant } = ticketAt(at('take'))
  expect(Math.abs(place[1] - TOUCH.pocket.y)).toBeLessThan(TOUCH.pocket.half)
  expect(slant).toBeGreaterThan(1)
})

it('turns the paper dark only after it has passed the heaters', () => {
  for (const kind of ['code', 'words'] as const) {
    const [left, right] = INK[kind]
    for (const phase of cycle.filter((value) => value > 0.5 && value < 0.76)) {
      const shown = inkAt(phase, kind)
      if (shown > 0)
        expect(ticketAt(phase).place[0] + right - shown * (right - left)).toBeGreaterThanOrEqual(
          PAPER.head - 1e-9,
        )
    }
    expect(inkAt(0.5, kind)).toBeLessThan(0.03)
    expect(inkAt(0.9, kind)).toBe(1)
  }
})

it('ends as it starts', () => {
  for (const seen of [coinAt, ticketAt, choiceAt].map((of) => [of(0).seen, of(0.999).seen]))
    expect(seen).toEqual([0, 0])
  expect(checkAt(0)).toBe(checkAt(0.999))
})
