// A hazard can ask for a press on the start button of a locked machine, which stays off (#1298).
import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import type { Procedure, Step } from '../../src/env/procedure/checks'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { createWorld } from '../../src/env/rooms/workshop.world'

const MOTOR = 'conveyor'
const materials: Procedure['materials'] = [
  { id: MOTOR, name: 'conveyor motor', equipment: 'conveyor-motor' },
  { id: 'lock', name: 'lock', equipment: 'personal-lock' },
]
const step = (id: string, action: Step['action'], property: string, value: string | boolean): Step => ({
  id,
  instruction: `Do ${id}.`,
  action,
  target: MOTOR,
  check: { type: 'equals', property, value },
})
const procedure = (first: Step, before = step('open', 'set', 'cover', 'open')): Procedure => ({
  goal: 'G',
  materials,
  stages: [{ id: 's', title: 'S', ordered: false, steps: [first, before] }],
  hazards: [
    {
      id: 'not-tried',
      name: 'Reaching in without trying the start button',
      severity: 'danger',
      teaching: 'Press start before you reach in.',
      critical: true,
      rule: { type: 'require-before', step: first.id, before: before.id },
    },
  ],
})
const pressed = step('try', 'switch-on', 'tried', true)

const choose = (world: World, property: string, value: string) =>
  world.perform(`choose.${property}.${value}:${MOTOR}`)
const lock = (world: World) => {
  if (world.value(MOTOR, 'disconnect') === 'on') choose(world, 'disconnect', 'off')
  world.perform('pick-up:lock')
  expect(world.perform(`receive:${MOTOR}`).done).toBe(true)
}
const start = (world: World) => world.perform(`switch.on:${MOTOR}`)
function shop() {
  const world = createWorld({ bay: 'motor-bay', materials })
  world.perform('travel:gear-wall')
  world.perform('wear:safety-glasses')
  world.perform('travel:motor-bay')
  return world
}

describe('a hazard that asks for a press on the start button of a locked machine', () => {
  it('lets a learner go on who pressed it', () => {
    const world = shop()
    const session = new TaskSession(world, { procedure: procedure(pressed) })
    lock(world)
    start(world)
    expect(world.value(MOTOR, 'on')).toBe(false)
    choose(world, 'cover', 'open')
    expect(session.alarm).toBeUndefined()
    expect(session.dangers).toEqual([])
    expect(world.value(MOTOR, 'cover')).toBe('open')
  })

  it('stops one who did not, in a task and in a lab', () => {
    const world = shop()
    const task = new TaskSession(world, { procedure: procedure(pressed) })
    lock(world)
    choose(world, 'cover', 'open')
    expect(task.dangers).toEqual(['not-tried'])

    const other = shop()
    const lab = new ProcedureSession({
      procedure: procedure(pressed),
      place: { type: 'lab', activity: 'lab' },
      skills: [],
      difficulty: 0,
      guidance: 'independent',
    })
    lab.attach(other)
    lab.begin()
    lock(other)
    choose(other, 'cover', 'open')
    expect(lab.alarm?.id).toBe('not-tried')
    lab.goOn()
    start(other)
    choose(other, 'cover', 'open')
    expect(lab.alarm).toBeUndefined()
    expect(other.value(MOTOR, 'cover')).toBe('open')
  })

  it('does not count a press before the lock was on', () => {
    const world = shop()
    const session = new TaskSession(world, { procedure: procedure(pressed) })
    choose(world, 'disconnect', 'off')
    expect(start(world).message).toContain('Put your lock on')
    lock(world)
    choose(world, 'cover', 'open')
    expect(session.dangers).toEqual(['not-tried'])
  })

  it('does not count a press from before the lock came off', () => {
    const world = shop()
    const session = new TaskSession(world, { procedure: procedure(pressed) })
    lock(world)
    start(world)
    expect(world.value(MOTOR, 'tried')).toBe(true)
    expect(world.perform('pick-up:lock').done).toBe(true)
    world.perform(`receive:${MOTOR}`)
    choose(world, 'cover', 'open')
    expect(session.dangers).toEqual(['not-tried'])
  })

  it('still looks at the switch itself when the step checks that', () => {
    const world = shop()
    const running = step('run', 'switch-on', 'on', true)
    const session = new TaskSession(world, {
      procedure: procedure(running, step('off', 'set', 'disconnect', 'off')),
    })
    start(world)
    expect(world.value(MOTOR, 'on')).toBe(true)
    // The same button stops it.
    start(world)
    expect(world.value(MOTOR, 'on')).toBe(false)
    choose(world, 'disconnect', 'off')
    expect(session.dangers).toEqual(['not-tried'])
  })
})
