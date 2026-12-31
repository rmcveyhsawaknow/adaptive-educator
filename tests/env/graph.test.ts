import { describe, expect, it } from 'vitest'
import { endOf } from '../../src/env/equipment/graph'
import { buildGraph } from '../../src/env/equipment/graph-models'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const graph = (values: Record<string, number> = {}, equipment = 'graph-board') =>
  createWorld({ materials: [{ id: 'graph', name: 'graph', equipment, quantity: 1, values }] })
type Room = ReturnType<typeof graph>
const set = (world: Room, values: Record<string, number>) => {
  for (const [property, value] of Object.entries(values)) world.set('graph', property, value)
}
const read = (world: Room, ...properties: string[]) =>
  properties.map((property) => world.value('graph', property))
const controls = (world: Room) => world.thing('graph').controls!.map(({ property }) => property)

describe('the graph board', () => {
  it('has one point to place, and keeps it on the grid', () => {
    const world = graph({ 'x-from': 0, 'x-to': 8, 'y-from': 0, 'y-to': 6 })
    expect(controls(world)).toEqual(['x1', 'y1'])
    set(world, { x1: 3, y1: 9 })
    expect(read(world, 'x1', 'y1')).toEqual([3, 6])
  })

  it('gives the slope and the start of a line through two points', () => {
    const world = graph({ points: 2, join: 1 })
    set(world, { x1: -2, y1: -1, x2: 2, y2: 7 })
    expect(read(world, 'join-slope', 'join-start')).toEqual([2, 3])
    expect(world.noteOf('graph')).toBe('a line through both points goes up to the right')
    set(world, { x2: -2 })
    expect(read(world, 'join-slope', 'join-start', 'length')).toEqual(['none', 'none', 8])
    set(world, { y2: -1 })
    expect(world.noteOf('graph')).toBe('both points are in the same place')
  })

  it('gives the area and the perimeter of a shape', () => {
    const world = graph({ points: 3, join: 2 })
    set(world, { x1: 0, y1: 0, x2: 4, y2: 0, x3: 4, y3: 3 })
    expect(read(world, 'area', 'perimeter')).toEqual([6, 12])
  })

  it('says where two lines cross', () => {
    const world = graph({ lines: 2 })
    set(world, { slope: 2, start: -1, 'slope-2': -1, 'start-2': 5 })
    expect(read(world, 'cross-x', 'cross-y')).toEqual([2, 3])
    expect(world.noteOf('graph')).toBe('the lines cross at (2, 3)')
    set(world, { 'slope-2': 1.5, 'start-2': 9 })
    expect(world.noteOf('graph')).toBe('the lines cross outside the grid')
    set(world, { 'slope-2': 2 })
    expect(read(world, 'cross-x')).toEqual(['none'])
    expect(world.noteOf('graph')).toBe('the lines never cross')
  })

  it('compares a line with the dots of the lab', () => {
    const dots = { 'dot-1-x': 1, 'dot-1-y': 2, 'dot-2-x': 2, 'dot-2-y': 5, 'dot-3-x': 3, 'dot-3-y': 5 }
    const world = graph({ lines: 1, ...dots })
    expect(world.thing('graph').about).toContain('Dots are drawn at (1, 2), (2, 5), (3, 5).')
    set(world, { slope: 1.5, start: 1 })
    expect(read(world, 'miss')).toEqual([(0.5 + 1 + 0.5) / 3].map((value) => Number(value.toFixed(6))))
    expect(world.noteOf('graph')).toBe('1 dot is above the line, 2 dots are below it and 0 dots are on it')
  })

  it('describes the line or the parabola that the lab has drawn', () => {
    expect(graph({ 'given-slope': 2, 'given-start': 1 }).thing('graph').about).toContain(
      'A dashed straight line is drawn through (−5, −9), (−3, −5), (0, 1), (4, 9).',
    )
    const { about } = graph({ 'given-stretch': 1, 'given-vertex-x': 2, 'given-vertex-y': -3 }).thing(
      'graph',
    )
    expect(about).toContain('(2, −3)')
  })

  it('has a parabola, growth and a wave, and says how steep they are', () => {
    const parabola = graph({ curve: 1, tangent: 1 })
    expect(controls(parabola)).toEqual(['vertex-x', 'vertex-y', 'stretch', 'at'])
    set(parabola, { 'vertex-x': 1, 'vertex-y': -4, stretch: 1, at: 3 })
    expect(read(parabola, 'steepness')).toEqual([4])
    set(parabola, { at: 1 })
    expect(parabola.noteOf('graph')).toBe('the touching line is level and goes near (1, −4) and (3, −4)')
    expect(controls(graph({ curve: 2 }))).toEqual(['first', 'factor'])
    expect(controls(graph({ curve: 3 }))).toEqual(['height', 'period', 'middle'])
  })

  it('never keeps a result under the name of a setting', () => {
    const more = { 'given-slope': 1, 'dot-1-x': 1, 'dot-1-y': 1 }
    const world = graph({ points: 2, join: 1, lines: 2, curve: 1, tangent: 1, ...more })
    for (const { property } of world.thing('graph').controls!) {
      world.set('graph', property, 3)
      expect(world.value('graph', property), property).toBe(3)
    }
  })

  it('does not take crossed sides for a shape', () => {
    const world = graph({ points: 4, join: 2 })
    set(world, { x1: 0, y1: 0, x2: 6, y2: 4, x3: 6, y3: 0, x4: 0, y4: 2 })
    expect(read(world, 'area')).toEqual(['none'])
    expect(world.noteOf('graph')).toBe('two sides cross each other')
    set(world, { y2: 0, y3: 4 })
    expect(read(world, 'area')).toEqual([18])
  })

  it('says whether the point is on the dashed line, and says it after each change', () => {
    const world = graph({ 'given-slope': 2, 'given-start': 1 })
    set(world, { x1: 3 })
    expect(world.set('graph', 'y1', 6).message).toContain('The point is below the dashed line.')
    expect(world.set('graph', 'y1', 7).message).toContain('The point is on the dashed line.')
    expect(read(world, 'on-line')).toEqual([true])
  })

  it('lets the slope, the stretch and the factor go where the lab needs them', () => {
    const range = (values: Record<string, number>, name: string) =>
      graph(values)
        .thing('graph')
        .controls!.find(({ property }) => property === name)
    const miles = { lines: 1, 'x-from': 0, 'y-from': 0, 'y-to': 600, 'y-step': 50, 'slope-step': 5 }
    expect(range(miles, 'slope')).toMatchObject({ min: -300, max: 300 })
    expect(range({ curve: 1, 'stretch-step': 0.1 }, 'stretch')).toMatchObject({ min: -5, step: 0.1 })
    expect(range({ curve: 2, 'factor-step': 0.05 }, 'factor')).toMatchObject({ min: 0.05, max: 4 })
  })

  it('draws a ray from A through B, and says which way it goes', () => {
    const world = graph({ points: 2, join: 3 })
    const ray = (x2: number, y2: number) => {
      set(world, { x1: 1, y1: 1, x2, y2 })
      return world.noteOf('graph')
    }
    expect(ray(1, 4)).toBe('the ray from A through B goes straight up, on to the edge of the grid')
    expect(ray(1, -4)).toContain('straight down')
    expect(ray(4, 1)).toContain('level to the right')
    expect(ray(-4, 1)).toContain('level to the left')
    expect(ray(3, 5)).toContain('up and to the right')
    expect(read(world, 'join-slope', 'join-start')).toEqual([2, -1])
    expect(ray(-1, -1)).toContain('down and to the left')
    expect(ray(1, 1)).toBe('both points are in the same place')
    expect(world.value('graph', 'length')).toBeUndefined()
    expect(world.thing('graph').about).toContain('A ray starts at point A and goes on through point B.')
  })

  it('ends a ray at the edge of the grid', () => {
    const values = { 'x-from': 0, 'x-to': 12, 'y-from': 0, 'y-to': 10 }
    const end = (from: [number, number], to: [number, number]) => endOf([from, to], values)
    expect(end([4, 2], [4, 5])).toEqual([4, 10])
    expect(end([4, 2], [2, 2])).toEqual([0, 2])
    expect(end([1, 1], [2, 2])).toEqual([10, 10])
    expect(end([5, 5], [7, 4])).toEqual([12, 1.5])
    expect(end([0, 10], [0, 10])).toEqual([0, 10])
    expect(end([3, 6], [3, 10])).toEqual([3, 10])
  })

  it('joins A to B and C to D in ways of their own', () => {
    const world = graph({ points: 4, join: 4, 'join-2': 3 })
    set(world, { x1: 1, y1: 7, x2: 5, y2: 7, x3: 9, y3: 2, x4: 9, y4: 8 })
    expect(read(world, 'join-slope', 'length', 'join-slope-2', 'length-2')).toEqual([
      0,
      4,
      'none',
      undefined,
    ])
    expect(world.noteOf('graph')).toBe(
      'the segment from A to B is level, the ray from C through D goes straight up, on to the edge of the grid',
    )
    set(world, { x2: 1, y2: 7, x4: 9, y4: 2 })
    expect(world.noteOf('graph')).toBe(
      'both points are in the same place, points C and D are in the same place',
    )
    // The second pair alone, as a line
    const alone = graph({
      points: 4,
      'join-2': 1,
      'start-x3': 0,
      'start-y3': 0,
      'start-x4': 2,
      'start-y4': 4,
    })
    expect(read(alone, 'join-slope', 'join-slope-2')).toEqual([undefined, 2])
    expect(alone.noteOf('graph')).toBe('a line through points C and D goes up to the right')
    // Without the points for it there is nothing to join.
    expect(graph({ points: 3, join: 1, 'join-2': 3 }).thing('graph').about).not.toContain('ray')
    expect(graph({ points: 4, join: 2, 'join-2': 3 }).thing('graph').about).not.toContain('ray')
  })

  it('starts the points in different places', () => {
    for (const [from, to] of [
      [2000, 2020],
      [-10, 0],
    ]) {
      const world = graph({ points: 4, 'x-from': from!, 'x-to': to! })
      expect(new Set(read(world, 'x1', 'x2', 'x3', 'x4')).size).toBe(4)
    }
  })

  it('stays in its ranges for any axes and can be built without a browser', () => {
    const boards: Record<string, number>[] = [
      { curve: 3, 'x-from': 0, 'x-to': 1, 'x-step': 0.1 },
      { curve: 2, 'y-from': 0, 'y-to': 500, 'y-step': 20 },
      { lines: 2, 'y-from': 20, 'y-to': 40, 'slope-step': 3 },
      { curve: 3, 'y-from': -8, 'y-to': -2 },
      { points: 9, join: 2, 'x-to': -20 },
      { points: 4, join: 3, 'join-2': 4 },
      { curve: 2, tangent: 1, 'x-from': 1900, 'x-to': 2000, 'dot-1-x': 1950, 'dot-1-y': 2 },
    ]
    for (const values of boards) {
      const world = graph(values)
      for (const control of world.thing('graph').controls!) {
        if (control.type !== 'number') throw new Error('A graph only has numbers.')
        const { min, max, value, step, property } = control
        expect(max, property).toBeGreaterThan(min)
        expect(value, property).toBeGreaterThanOrEqual(min)
        expect(value, property).toBeLessThanOrEqual(max)
        expect(step, property).toBeGreaterThan(0)
        for (const end of [min, max]) world.set('graph', property, end)
      }
      expect(world.noteOf('graph')).not.toMatch(/NaN|Infinity/)
      buildGraph('graph-board', values).follow!((property) => Number(world.value('graph', property) ?? 0))
    }
  })
})

describe('the bar chart', () => {
  it('adds up its bars', () => {
    const world = graph({ bars: 3, most: 20, step: 2, 'start-bar-2': 4 }, 'bar-chart')
    set(world, { 'bar-1': 7, 'bar-3': 20 })
    expect(read(world, 'bar-1', 'bar-2', 'bar-3', 'total', 'mean')).toEqual([8, 4, 20, 32, 10.666667])
  })
})
