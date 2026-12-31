import { describe, expect, it } from 'vitest'
import { hasColumns, layOut, type Anchor, type Area } from '../../src/env/study/labels'
import { StudyOrbit } from '../../src/env/study/orbit'

const area: Area = { width: 1000, top: 10, bottom: 400, from: 350, to: 650 }
const size = () => ({ width: 100, height: 24 })
const part = (id: string, x: number, y: number): Anchor => ({ id, x, y })

describe('the labels of a study model', () => {
  it('stand on the side of their part, beside the model', () => {
    const [left, right] = layOut([part('a', 400, 100), part('b', 600, 200)], area, size)
    expect(left).toMatchObject({ id: 'a', side: 'left', y: 88 })
    expect(left.x + 100).toBeLessThan(area.from)
    expect(right).toMatchObject({ id: 'b', side: 'right', y: 188 })
    expect(right.x).toBeGreaterThan(area.to)
  })

  it('never cover each other or leave the picture', () => {
    const many = Array.from({ length: 24 }, (_, i) => part(`p${i}`, 400 + (i % 5) * 50, 380 + i))
    const spots = layOut(many, area, size)
    expect(spots).toHaveLength(24)
    for (const side of ['left', 'right']) {
      const tops = spots.filter((spot) => spot.side === side).map(({ y }) => y)
      tops.slice(1).forEach((top, i) => expect(top - tops[i]).toBeGreaterThanOrEqual(28))
      expect(tops[0]).toBeGreaterThanOrEqual(area.top)
      expect(tops.at(-1)! + 24).toBeLessThanOrEqual(area.bottom)
    }
  })

  it('have lines that do not cross', () => {
    // Both on the left, and the higher one is further away.
    const spots = layOut([part('far', 480, 100), part('near', 360, 101)], { ...area, top: 200 }, size)
    expect(spots.map(({ id }) => id)).toEqual(['near', 'far'])
  })

  it('keeps the left column below the words of the page', () => {
    const spots = layOut([part('a', 400, 10), part('b', 600, 10)], { ...area, topLeft: 90 }, size)
    expect(spots.find(({ side }) => side === 'left')!.y).toBe(90)
    expect(spots.find(({ side }) => side === 'right')!.y).toBeLessThan(90)
  })

  it('leave out the last ones when there is no room, and keep out of the way of a close-up', () => {
    const many = Array.from({ length: 10 }, (_, i) => part(`p${i}`, 360, 100))
    const small = layOut(many, { ...area, bottom: 100, bottomLeft: 40 }, size)
    expect(small.map(({ id }) => id).sort()).toEqual(['p0', 'p1', 'p2', 'p3'])
    expect(small.filter(({ side }) => side === 'left')).toHaveLength(1)
  })

  it('stay on their side while their part is near the middle', () => {
    const at = (before?: 'left' | 'right') =>
      layOut([part('a', 505, 100)], area, size, () => before)[0].side
    expect(at('left')).toBe('left')
    expect(at('right')).toBe('right')
  })

  it('need a column on both sides', () => {
    expect(hasColumns(area, 120)).toBe(true)
    expect(hasColumns({ ...area, width: 700 }, 120)).toBe(false)
  })
})

describe('turning a study model', () => {
  const make = () =>
    new StudyOrbit(
      0.2,
      () => true,
      () => false,
    )
  const settle = (orbit: StudyOrbit) => orbit.update(0, true)

  it('goes all the way round in twelve presses, and back to the front the short way', () => {
    const orbit = make()
    for (let i = 0; i < 11; i++) orbit.step('left')
    settle(orbit)
    expect(orbit.now.turn).toBeCloseTo((-11 / 12) * 2 * Math.PI)
    orbit.reset()
    expect(Math.abs(orbit.now.turn)).toBeCloseTo((1 / 12) * 2 * Math.PI)
    settle(orbit)
    expect(orbit.now).toEqual({ turn: 0, tilt: 0.2, zoom: 1 })
  })

  it('stays between looking up at it and looking down on it, and within reach', () => {
    const orbit = make()
    orbit.turn(0, 9)
    orbit.zoom(100)
    settle(orbit)
    expect(orbit.now.tilt).toBeLessThan(Math.PI / 2)
    expect(orbit.now.zoom).toBe(3)
    expect([orbit.canZoom(2), orbit.canZoom(0.5), orbit.canZoom(1)]).toEqual([false, true, true])
    orbit.turn(0, -9)
    orbit.zoom(0.01)
    settle(orbit)
    expect(orbit.now.tilt).toBeGreaterThan(-Math.PI / 4)
    expect(orbit.now.zoom).toBe(1)
  })

  it('stops where the stand is in the way, so that the next press up is seen', () => {
    const orbit = make()
    orbit.lowest = -0.1
    for (let i = 0; i < 4; i++) orbit.step('down')
    orbit.step('up')
    settle(orbit)
    expect(orbit.now.tilt).toBeCloseTo(-0.1 + Math.PI / 12)
  })

  it('takes a moment, or none with less motion', () => {
    const orbit = make()
    orbit.step('right')
    orbit.update(0.016, false)
    expect(orbit.now.turn).toBeGreaterThan(0)
    expect(orbit.now.turn).toBeLessThan(0.2)
    settle(orbit)
    expect(orbit.now.turn).toBeCloseTo(Math.PI / 6)
  })
})
