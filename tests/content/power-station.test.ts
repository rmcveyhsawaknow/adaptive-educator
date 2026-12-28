import { describe, expect, it } from 'vitest'
import model from '../../content/models/power-station.json'
import {
  along,
  AXIS,
  COAL,
  DRIPS,
  DRUM,
  EXHAUST,
  flameAt,
  lengthOf,
  POOL,
  rounded,
  sizeAt,
  STACK,
  STEAM,
  TURNS,
  WATER,
} from '../../art/study/power-station-motion'

describe('the power station', () => {
  it('ends a cycle where it began', () => {
    expect(Number.isInteger(TURNS)).toBe(true)
    for (let flame = 0; flame < 9; flame++) expect(flameAt(1, flame)).toBeCloseTo(flameAt(0, flame), 6)
    expect(sizeAt(0)).toBeLessThan(0.05)
    expect(sizeAt(1)).toBeLessThan(0.05)
  })

  it('leads the steam from the drum past the shaft into the condenser', () => {
    expect(Math.hypot(STEAM[0]!.x - DRUM.x, STEAM[0]!.y - DRUM.y)).toBeLessThan(DRUM.radius)
    expect(STEAM.some(({ y }) => y === AXIS)).toBe(true)
    expect(STEAM.at(-1)!.y).toBeLessThan(AXIS)
    expect(STEAM.at(-1)!.y).toBeGreaterThan(POOL)
  })

  it('drips the water into the pool and takes it from there back to the boiler', () => {
    for (const drip of DRIPS) expect(drip.at(-1)!.y).toBe(POOL)
    expect(WATER[0]!.y).toBeLessThan(POOL)
    expect(WATER.at(-1)!.x).toBeLessThan(WATER[0]!.x)
  })

  it('leads the gas out of the top of the chimney, and the coal up', () => {
    expect(EXHAUST.at(-1)!.y).toBeGreaterThan(STACK.top)
    expect(COAL[1]!.y).toBeGreaterThan(COAL[0]!.y)
  })

  it('keeps the ends of a way when it rounds the corners', () => {
    const way = rounded(STEAM, 0.014, 9)
    expect(way[0]).toEqual(STEAM[0])
    expect(way.at(-1)).toEqual(STEAM.at(-1))
    expect(lengthOf(way)).toBeLessThan(lengthOf(STEAM))
    expect(along(way, lengthOf(way)).y).toBeCloseTo(STEAM.at(-1)!.y, 6)
  })

  it('turns a third of the heat into electricity and loses the rest, at both ends of the setting', () => {
    const [electricity, lost] = model.readings
    const { min, max } = model.settings[0]!
    for (const [heat, end] of [
      [min, 'from'],
      [max, 'to'],
    ] as const) {
      expect(electricity![end] * 3).toBe(heat)
      expect(electricity![end] + lost![end]).toBe(heat)
    }
  })
})
