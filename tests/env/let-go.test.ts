// A lever or trigger is let go after its work. The step that asked for the press still counts (#1483).
import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import type { Procedure, Step } from '../../src/env/procedure/checks'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { createWorld } from '../../src/env/rooms/workshop.world'

const GEAR = ['welding-helmet', 'welding-gloves', 'welding-jacket']
const materials: Procedure['materials'] = ['plasma', ...GEAR].map((id) => ({
  id,
  name: id,
  equipment: id === 'plasma' ? 'plasma-cutter' : id,
}))
const step = (
  id: string,
  action: Step['action'],
  property?: string,
  value: string | boolean = '',
): Step => ({
  id,
  instruction: `Do ${id}.`,
  action,
  target: 'plasma',
  check: property ? { type: 'equals', property, value } : { type: 'done' },
  feedback: `No ${id}.`,
})
const on = step('on', 'switch-on')
const pull = step('pull', 'set', 'trigger', 'pressed')
const look = step('look', 'inspect', 'cut-quality', 'clean')
const letGo = step('let-go', 'set', 'trigger', 'released')
const off = step('off', 'switch-off')
const all = [on, pull, look, letGo, off]

const procedure = (steps: Step[]): Procedure => ({
  goal: 'G',
  materials,
  hazards: [],
  stages: [{ id: 's', title: 'S', ordered: true, steps }],
})
const bay = () => {
  const world = createWorld({ bay: 'cutting-bay', materials })
  for (const id of GEAR) {
    world.pointAt(id)
    world.perform(`wear:${id}`)
  }
  world.pointAt('plasma')
  for (const [name, value] of Object.entries({ amperage: 45, 'travel-speed': 50, 'air-pressure': 90 }))
    world.set('plasma', name, value)
  return world
}
const trigger = (world: World, to: 'pressed' | 'released') =>
  expect(world.perform(`choose.trigger.${to}:plasma`).done).toBe(true)
const toggle = (world: World) => expect(world.perform('switch.on:plasma').done).toBe(true)
const see = (world: World) => world.perform('inspect:plasma')

describe('a trigger that is let go before the look', () => {
  const task = (steps = all) => {
    const world = bay()
    return { world, session: new TaskSession(world, { procedure: procedure(steps) }) }
  }

  it('counts in a task, with the step that asks to let go', () => {
    const { world, session } = task()
    toggle(world)
    trigger(world, 'pressed')
    trigger(world, 'released')
    see(world)
    toggle(world)
    expect(session.passed).toEqual(all.map(({ id }) => id))
  })

  it('counts in a task that never asks to let go', () => {
    const { world, session } = task([on, pull, look])
    toggle(world)
    trigger(world, 'pressed')
    trigger(world, 'released')
    see(world)
    expect(session.passed).toEqual(['on', 'pull', 'look'])
  })

  it('counts for one press only, and never without one', () => {
    const again = [
      { ...pull, id: 'pull-again' },
      { ...look, id: 'look-again' },
    ]
    const { world, session } = task([on, pull, look, letGo, ...again])
    toggle(world)
    see(world)
    expect(session.passed).not.toContain('pull')
    trigger(world, 'pressed')
    trigger(world, 'released')
    see(world)
    expect(session.passed).toEqual(['on', 'pull', 'look', 'let-go'])
    trigger(world, 'pressed')
    trigger(world, 'released')
    see(world)
    expect(session.passed).toContain('pull-again')
  })

  it('says why a good cut that was looked at too late does not count', () => {
    const late = {
      ...look,
      given: [
        {
          target: 'plasma',
          check: { type: 'equals' as const, property: 'on', value: true },
          feedback: 'Look before you switch it off.',
        },
      ],
    }
    const { world, session } = task([on, pull, late])
    toggle(world)
    see(world)
    // Nothing was cut yet, so the feedback of the step is the right one.
    expect(session.missing).toEqual({})
    trigger(world, 'pressed')
    trigger(world, 'released')
    toggle(world)
    see(world)
    expect(session.passed).not.toContain('look')
    expect(session.missing).toEqual({ look: 0 })
    toggle(world)
    // It is on again, so that is not what is missing now.
    expect(session.missing).toEqual({})
    see(world)
    expect(session.passed).toContain('look')
    expect(session.missing).toEqual({})
  })

  const lab = (guidance: 'guided' | 'independent', steps = all) => {
    const world = bay()
    const session = new ProcedureSession({
      procedure: procedure(steps),
      place: { type: 'lab', activity: 'lab' },
      skills: [],
      difficulty: 0,
      guidance,
    })
    session.attach(world)
    session.begin()
    return { world, session }
  }

  it.each(['guided', 'independent'] as const)('counts in a %s lab', (guidance) => {
    const { world, session } = lab(guidance)
    toggle(world)
    trigger(world, 'pressed')
    trigger(world, 'released')
    see(world)
    toggle(world)
    expect(session.result).toMatchObject({ accuracy: 1, order: 1, safety: 1 })
  })

  it('counts with a press of Check, and a trigger that nobody pressed does not', () => {
    const { world, session } = lab('independent')
    toggle(world)
    session.check()
    expect(session.isDone('pull')).toBe(false)
    trigger(world, 'pressed')
    trigger(world, 'released')
    session.check()
    expect(session.isDone('pull')).toBe(true)
  })

  it('does not count in a lab when a setting before it was not right yet', () => {
    const speed = step('speed', 'set', 'travel-speed')
    speed.check = { type: 'range', property: 'travel-speed', min: 40, max: 45 }
    const { world, session } = lab('independent', [on, speed, pull, look])
    toggle(world)
    trigger(world, 'pressed')
    trigger(world, 'released')
    world.set('plasma', 'travel-speed', 45)
    session.check()
    session.check()
    expect(session.isDone('speed')).toBe(true)
    expect(session.isDone('pull')).toBe(false)
  })

  it('does not count as let go while it is pressed again', () => {
    const { world, session } = lab('independent')
    toggle(world)
    trigger(world, 'pressed')
    trigger(world, 'released')
    see(world)
    trigger(world, 'pressed')
    session.check()
    expect(session.isDone('let-go')).toBe(false)
  })
})
