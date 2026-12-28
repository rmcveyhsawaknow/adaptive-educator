import { describe, expect, it } from 'vitest'
import model from '../../content/models/water-beaker.json'
import {
  BUBBLE,
  MANY,
  ROOM,
  blockAt,
  bottomAt,
  bubbleAt,
  dropAt,
  follow,
  heatAt,
  levelAt,
  temperatureAt,
} from '../../art/study/water-beaker-motion'

const FRAMES = 192
const seen = follow(FRAMES)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const molecules = (id: string) => seen[Math.round(at(id) * FRAMES)]!
const count = (id: string, state: string) => molecules(id).filter((one) => one.state === state).length

describe('the beaker of water', () => {
  it('keeps every molecule in the beaker', () => {
    for (const frame of seen) {
      expect(frame).toHaveLength(MANY)
      for (const { x, y } of frame) {
        expect(Math.abs(x)).toBeLessThan(ROOM.radius)
        expect(y).toBeGreaterThan(0)
        expect(y).toBeLessThan(ROOM.lid)
      }
    }
  })

  it('stays at one temperature while ice melts, water boils and water freezes', () => {
    for (const [id, degrees] of [
      ['melting', 0],
      ['boiling', 100],
      ['freezing', 0],
    ] as const)
      for (const near of [-0.02, 0, 0.02]) expect(temperatureAt(at(id) + near)).toBe(degrees)
    expect(temperatureAt(at('liquid') + 0.02)).toBeGreaterThan(temperatureAt(at('liquid')))
    expect(temperatureAt(at('drops') + 0.02)).toBeLessThan(temperatureAt(at('drops')))
  })

  it('takes in heat until the plate cools', () => {
    expect(['solid', 'melting', 'liquid', 'boiling'].map((id) => heatAt(at(id)))).toEqual([1, 1, 1, 1])
    expect(['drops', 'freezing'].map((id) => heatAt(at(id)))).toEqual([-1, -1])
  })

  it('has the molecules where the text of each step says', () => {
    expect(count('solid', 'ice')).toBe(MANY)
    expect(count('melting', 'ice')).toBeGreaterThan(5)
    expect(count('melting', 'liquid')).toBeGreaterThan(5)
    expect(count('liquid', 'liquid')).toBe(MANY)
    expect(count('boiling', 'vapor')).toBe(8)
    expect([0, 1, 2].some((i) => bubbleAt(i, at('boiling')).size > 0.5)).toBe(true)
    expect(count('drops', 'drop')).toBeGreaterThan(5)
    for (const i of [0, 1, 2]) expect(dropAt(i, at('drops')).size).toBeGreaterThan(0.8)
    expect(count('freezing', 'ice')).toBeGreaterThan(5)
    expect(count('freezing', 'liquid')).toBeGreaterThan(5)
  })

  it('never lets two molecules run into each other', () => {
    for (const frame of seen)
      frame.forEach((one, i) => {
        for (const other of frame.slice(i + 1))
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(6.4)
      })
  })

  it('keeps the vapor apart, and two molecules in each bubble', () => {
    const all = molecules('boiling')
    const apart = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      Math.hypot(a.x - b.x, a.y - b.y)
    for (const one of all.filter(({ state, y }) => state === 'vapor' && y > levelAt(at('boiling')) + 9))
      for (const other of all)
        if (other !== one) expect(apart(one, other)).toBeGreaterThan(other.state === 'vapor' ? 18 : 10)
    for (const i of [1, 2]) {
      const bubble = bubbleAt(i, at('boiling'))
      const inside = all.filter((one) => apart(one, bubble) < BUBBLE)
      expect(inside.map(({ state }) => state)).toEqual(['vapor', 'vapor'])
      for (const one of inside) expect(apart(one, bubble)).toBeLessThan(BUBBLE - 5)
    }
  })

  it('floats the ice, with a little of it above the water', () => {
    for (const phase of [0.2, 0.25, 0.88]) {
      const [bottom, high] = [bottomAt(phase), ROOM.ice * blockAt(phase)]
      const above = (bottom + high - levelAt(phase)) / high
      expect(bottom).toBeGreaterThan(0)
      expect(above).toBeCloseTo(1 - 1 / 1.095, 2)
    }
  })

  it('ends a cycle with a molecule in every place where one began', () => {
    const [first, last] = [seen[0]!, seen[FRAMES]!]
    for (const { x, y } of first)
      expect(Math.min(...last.map((one) => Math.hypot(one.x - x, one.y - y)))).toBeLessThan(2)
    expect(temperatureAt(1)).toBe(temperatureAt(0))
  })

  it('melts as much ice as the power of the plate allows', () => {
    // 6.0 kJ melt 18.0 g of ice
    const [reading] = model.readings
    const [setting] = model.settings
    for (const [watts, grams] of [
      [setting!.min, reading!.from],
      [setting!.max, reading!.to],
    ] as const)
      expect((watts * 60) / (6000 / 18)).toBeCloseTo(grams, 9)
  })
})
