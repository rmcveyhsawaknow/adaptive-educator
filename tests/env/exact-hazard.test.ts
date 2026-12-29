// A hazard can look at the value that is set, so that closing a switch is not taken for opening it (#1225).
import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import type { Procedure, Step } from '../../src/env/procedure/checks'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { createWorld } from '../../src/env/rooms/grid-control.world'
import { createWorld as workshop } from '../../src/env/rooms/workshop.world'

const step = (id: string, action: Step['action'], target: string, check: Step['check']): Step => ({
  id,
  instruction: `Do ${id}.`,
  action,
  target,
  check,
})
const ground = (value: string) => ({ type: 'equals' as const, property: 'ground', value })
const materials: Procedure['materials'] = [
  ['line', 'line-bay'],
  ['stick', 'voltage-detector'],
  ['hat', 'hard-hat'],
  ['shield', 'face-shield'],
  ['gloves', 'insulating-gloves'],
].map(([id, equipment]) => ({ id: id!, name: id!, equipment: equipment! }))

const procedure = (exact?: boolean, critical?: boolean): Procedure => ({
  goal: 'G',
  materials,
  stages: [
    {
      id: 's',
      title: 'S',
      ordered: false,
      steps: [
        step('earth', 'set', 'line', ground('closed')),
        step('people', 'inspect', 'stick', { type: 'done' }),
        step('unground', 'set', 'line', ground('open')),
      ],
    },
  ],
  hazards: [
    {
      id: 'crew',
      name: 'Taking the ground off while people work',
      severity: 'danger',
      teaching: 'Ask everybody first.',
      ...(critical && { critical }),
      rule: { type: 'require-before', step: 'people', before: 'unground', ...(exact && { exact }) },
    },
  ],
})

/** A line that is dead, locked and tested, so that the room lets the learner ground it. */
function ready() {
  const world = createWorld({ bay: 'substation-yard', materials })
  const go = (id: string) => {
    const { station } = world.thing(id)
    if (station !== world.station) world.perform(`travel:${station}`)
  }
  for (const id of ['hat', 'shield', 'gloves']) {
    go(id)
    world.perform(`wear:${id}`)
  }
  go('stick')
  world.perform('pick-up:stick')
  go('line')
  world.perform('choose.breaker.open:line')
  world.perform('choose.isolators.open:line')
  world.perform('choose.tags.on:line')
  world.perform('measure:line')
  return world
}
const turn = (world: World, to: string) => world.perform(`choose.ground.${to}:line`)

describe('a hazard that asks for the exact value', () => {
  it('stops the opening of a switch in a lab, and not the closing', () => {
    const world = ready()
    const session = new ProcedureSession({
      procedure: procedure(true),
      place: { type: 'lab', activity: 'lab' },
      skills: [],
      difficulty: 0,
      guidance: 'guided',
    })
    session.attach(world)
    session.begin()
    turn(world, 'closed')
    expect(world.value('line', 'ground')).toBe('closed')
    expect(session.alarm).toBeUndefined()
    turn(world, 'open')
    expect(session.alarm?.id).toBe('crew')
    expect(world.value('line', 'ground')).toBe('closed')
    session.goOn()
    world.perform('inspect:stick')
    turn(world, 'open')
    expect(session.alarm).toBeUndefined()
    expect(world.value('line', 'ground')).toBe('open')
  })

  it('works in a task, also when it is critical', () => {
    const world = ready()
    const session = new TaskSession(world, { procedure: procedure(true, true) })
    turn(world, 'closed')
    expect(session.dangers).toEqual([])
    turn(world, 'open')
    expect(session.dangers).toEqual(['crew'])
  })

  it('looks only at the control without it, as before', () => {
    const world = ready()
    const session = new TaskSession(world, { procedure: procedure() })
    turn(world, 'closed')
    expect(session.alarm?.id).toBe('crew')
  })

  it('tells two numbers of one control apart', () => {
    const machine = [{ id: 'machine', name: 'MIG welder', equipment: 'welder' }]
    const world = workshop({ bay: 'welding-booth', materials: machine })
    const { station } = world.thing('machine')
    if (station !== world.station) world.perform(`travel:${station}`)
    const amps = () => world.value('machine', 'amperage') as number
    const start = amps()
    world.perform('raise.amperage:machine')
    const notch = amps() - start
    world.perform('lower.amperage:machine')
    const is = (value: number) => ({ type: 'equals' as const, property: 'amperage', value })
    const session = new TaskSession(world, {
      procedure: {
        ...procedure(true),
        materials: machine,
        stages: [
          {
            id: 's',
            title: 'S',
            ordered: true,
            steps: [
              step('people', 'set', 'machine', is(start - notch)),
              step('unground', 'set', 'machine', is(start + 2 * notch)),
            ],
          },
        ],
      },
    })
    world.perform('raise.amperage:machine')
    expect(session.alarm).toBeUndefined()
    world.perform('raise.amperage:machine')
    expect(session.alarm?.id).toBe('crew')
    expect(amps()).toBe(start + notch)
  })
})
