import { describe, expect, it } from 'vitest'
import { buildMath } from '../../src/env/equipment/math-models'
import { describePlace } from '../../src/env/interaction/describe'
import { TaskSession } from '../../src/env/procedure/task'
import type { Step } from '../../src/env/procedure/checks'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const sheet = (values: Record<string, number> = {}) => [
  { id: 'sheet', name: 'Sheet', equipment: 'protractor-board', values },
]
const board = (values?: Record<string, number>) => createWorld({ materials: sheet(values) })
const flip = (world: ReturnType<typeof board>, to: 'left' | 'right') =>
  world.perform(`choose.opens.${to}:sheet`)

describe('the protractor board', () => {
  it('starts at a right angle to the right, or as the lab says', () => {
    const [usual, own] = [board(), board({ 'start-angle': 20, 'opens-left': 1 })]
    expect([usual.value('sheet', 'angle'), usual.value('sheet', 'opens')]).toEqual([90, 'right'])
    expect([own.value('sheet', 'angle'), own.value('sheet', 'opens')]).toEqual([20, 'left'])
    expect(board({ 'start-angle': 400 }).value('sheet', 'angle')).toBe(180)
  })

  it('turns by single degrees with the keys, and stops at a straight line', () => {
    const world = board({ 'start-angle': 178 })
    world.perform('raise.angle:sheet')
    world.perform('raise.angle:sheet')
    expect(world.value('sheet', 'angle')).toBe(180)
    expect(world.actionsFor('sheet').map(({ id }) => id)).not.toContain('raise.angle:sheet')
  })

  it('says where the red ray crosses both scales', () => {
    const world = board()
    expect(world.set('sheet', 'angle', 48).message).toBe(
      'The red ray is 8 marks past 40 on the inner scale, 2 marks past 130 on the outer scale.',
    )
    expect(world.set('sheet', 'angle', 41).message).toContain('1 mark past 40 on the inner scale, 9 marks')
    expect(world.set('sheet', 'angle', 40).message).toContain(
      'at 40 on the inner scale, at 140 on the outer',
    )
    expect(describePlace(world)).toContain('the green ray points right, to 0 on the inner scale')
  })

  it('leaves the red ray where it is when the green one goes to the other side', () => {
    const world = board()
    world.set('sheet', 'angle', 48)
    const before = world.set('sheet', 'angle', 47).message
    const after = flip(world, 'left')
    expect(after.message).toContain('The green ray points left, to 0 on the outer scale.')
    expect(after.message).toContain(before)
    expect(world.value('sheet', 'angle')).toBe(133)
    flip(world, 'right')
    expect(world.value('sheet', 'angle')).toBe(47)
  })

  it('never says how large the angle is', () => {
    const world = board({ 'opens-left': 1 })
    for (const side of ['left', 'right'] as const) {
      if (world.value('sheet', 'opens') !== side) flip(world, side)
      // Numbers at tens are printed on both scales, so there both are said.
      for (let angle = 1; angle < 180; angle += angle % 10 === 9 ? 2 : 1) {
        const said = [
          world.set('sheet', 'angle', angle).message,
          world.perform('inspect:sheet').message,
          describePlace(world),
          ...world.actions.map(({ label }) => label),
        ].join(' ')
        const numbers: string[] = said.match(/\d+/g) ?? []
        // One digit counts the marks, so a small angle can have its number there.
        if (angle > 9) expect(numbers, `${angle} to the ${side}`).not.toContain(String(angle))
        expect(said).not.toMatch(/degrees? (large|wide)|right angle|acute|obtuse/i)
      }
    }
  })

  it('lets a task ask for an angle on each side', () => {
    const step = (id: string, check: Step['check']): Step => ({
      id,
      instruction: id,
      action: 'set',
      target: 'sheet',
      check,
    })
    const world = board()
    const task = new TaskSession(world, {
      procedure: {
        goal: 'G',
        materials: sheet(),
        hazards: [],
        stages: [
          {
            id: 's',
            title: 'S',
            ordered: true,
            steps: [
              step('side', { type: 'equals', property: 'opens', value: 'left' }),
              step('size', { type: 'range', property: 'angle', min: 47, max: 49 }),
            ],
          },
        ],
      },
    })
    flip(world, 'left')
    // On the wrong scale
    world.set('sheet', 'angle', 132)
    world.perform('inspect:sheet')
    expect(task.passed).toEqual(['side'])
    world.set('sheet', 'angle', 48)
    world.perform('inspect:sheet')
    expect(task.passed).toEqual(['side', 'size'])
    // What was drawn has to stay.
    flip(world, 'right')
    world.perform('inspect:sheet')
    expect(task.passed).toEqual([])
  })

  it('has a model for every place', () => {
    const { follow, object } = buildMath('protractor-board')
    expect(object.name).toBe('protractor-board')
    expect(() => follow!(() => 0)).not.toThrow()
  })
})
