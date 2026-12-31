import { describe, expect, it } from 'vitest'
import { buildMath } from '../../src/env/equipment/math-models'
import { describePlace } from '../../src/env/interaction/describe'
import { TaskSession } from '../../src/env/procedure/task'
import { ProcedureSession, type Step } from '../../src/env/procedure/session'
import { createWorld } from '../../src/env/rooms/study-nook.world'

const sheet = (values: Record<string, number> = {}) => [
  { id: 'sheet', name: 'Sheet', equipment: 'protractor-board', values },
]
const board = (values?: Record<string, number>) => createWorld({ materials: sheet(values) })
describe('the protractor board', () => {
  it('starts at a right angle to the right, or as the lab says', () => {
    const [usual, own] = [board(), board({ 'start-angle': 20, 'opens-left': 1 })]
    expect([usual, own].map((world) => world.value('sheet', 'angle'))).toEqual([90, 20])
    expect(usual.thing('sheet').about).toContain('The green ray points to the right')
    expect(own.thing('sheet').about).toContain('The green ray points to the left')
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
    // Looking closely says it again.
    expect(world.perform('inspect:sheet').message).toContain('The red ray is at 40 on the inner scale')
    const left = board({ 'opens-left': 1 })
    expect(left.set('sheet', 'angle', 48).message).toBe(
      'The red ray is 2 marks past 130 on the inner scale, 8 marks past 40 on the outer scale.',
    )
  })

  it('never says how large the angle is', () => {
    for (const left of [0, 1]) {
      const world = board({ 'opens-left': left })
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
        if (angle > 9) expect(numbers, `${angle}, left: ${left}`).not.toContain(String(angle))
        expect(said).not.toMatch(/degrees? (large|wide)|right angle|acute|obtuse/i)
      }
    }
  })

  const procedure = (materials: ReturnType<typeof sheet>) => ({
    goal: 'G',
    materials,
    hazards: [],
    stages: [
      {
        id: 's',
        title: 'S',
        ordered: true,
        steps: materials.map(({ id }): Step => ({
          id: `draw-${id}`,
          instruction: id,
          action: 'set',
          target: id,
          check: { type: 'range', property: 'angle', min: 47, max: 49 },
          feedback: 'Count up from the green ray.',
        })),
      },
    ],
  })
  const both = [
    { ...sheet()[0]!, id: 'right' },
    { ...sheet({ 'opens-left': 1 })[0]!, id: 'left' },
  ]

  it('lets a task ask for an angle on each side, and the wrong scale is wrong', () => {
    const world = createWorld({ materials: both })
    const task = new TaskSession(world, { procedure: procedure(both) })
    world.set('right', 'angle', 48)
    world.set('left', 'angle', 132)
    world.perform('inspect:left')
    expect(task.passed).toEqual(['draw-right'])
    world.set('left', 'angle', 48)
    world.perform('inspect:left')
    expect(task.passed).toEqual(['draw-right', 'draw-left'])
    // What was drawn has to stay.
    world.set('right', 'angle', 60)
    world.perform('inspect:right')
    expect(task.passed).toEqual(['draw-left'])
  })

  it('lets a lab check each angle, with the feedback of the lab', () => {
    const world = createWorld({ materials: both })
    const session = new ProcedureSession({
      procedure: procedure(both),
      place: { type: 'lab', activity: 'lab' },
      skills: [],
      difficulty: 0,
      guidance: 'guided',
    })
    session.attach(world)
    session.begin()
    world.set('right', 'angle', 132)
    session.check()
    expect(session.feedback?.text).toBe('Count up from the green ray.')
    for (const id of ['right', 'left']) {
      world.set(id, 'angle', 48)
      session.check()
    }
    expect(session.result).toBeDefined()
  })

  it('has a model for every place', () => {
    const { follow, object } = buildMath('protractor-board')
    expect(object.name).toBe('protractor-board')
    expect(() => follow!(() => 0)).not.toThrow()
  })
})
