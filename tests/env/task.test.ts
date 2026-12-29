import { globSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import unitCheck from '../../content/courses/sample-fractions/assessments/unit-check.json'
import type { World } from '../../src/env/interaction/world'
import type { Procedure, Step } from '../../src/env/procedure/checks'
import { TaskSession } from '../../src/env/procedure/task'
import { createWorld as nook } from '../../src/env/rooms/study-nook.world'
import { createWorld as science } from '../../src/env/rooms/science-lab.world'
import { createWorld as workshop } from '../../src/env/rooms/workshop.world'
import { scoreItem } from '../../src/app/assessment/score'
import { openWorld, placeFor, roomFor, ROOMS } from '../../src/env/registry'
import type { Assessment, Item } from '../../src/schema/content'
import { studyIn } from '../content/play'
import { follow } from './follow'

const TASK = unitCheck.items.find(({ type }) => type === 'task') as Extract<Item, { type: 'task' }>
const step = (id: string, action: Step['action'], target: string, more = {}): Step => ({
  id,
  instruction: `Do ${id}.`,
  action,
  target,
  check: { type: 'done' },
  ...more,
})
const range = (property: string, min: number, max = min) => ({
  check: { type: 'range', property, min, max },
})
const kit = (...ids: string[]) => ids.map((id) => ({ id, name: id, equipment: id }))
const task = (
  world: World,
  materials: Procedure['materials'],
  steps: Step[],
  hazards: Procedure['hazards'] = [],
) => {
  let changes = 0
  const session = new TaskSession(world, {
    procedure: { goal: 'G', materials, hazards, stages: [{ id: 's', title: 'S', ordered: true, steps }] },
    onChange: () => changes++,
  })
  return { session, changes: () => changes }
}
const put = (world: World, id: string, on: string) => {
  world.perform(`pick-up:${id}`)
  return world.perform(`receive:${on}`)
}

describe('a practical task', () => {
  it('takes a step for each card on a chart where it does not belong', () => {
    const materials: Procedure['materials'] = [
      ...['dog', 'cat', 'oak'].map((id) => ({ id, name: id, equipment: 'card' })),
      { id: 'animals', name: 'Animals', equipment: 'chart', only: true },
    ]
    const world = nook({ materials })
    const steps = ['dog', 'cat'].map((id) => step(id, 'place', id, { to: 'animals' }))
    const { session } = task(world, materials, steps)
    for (const { id } of materials.slice(0, 3)) put(world, id, 'animals')
    expect(session.passed).toEqual(['dog'])
    world.perform('pick-up:oak')
    expect(session.passed).toEqual(['dog', 'cat'])
  })

  describe('that asks for parts of a study model', () => {
    const materials = [
      { id: 'hill', name: 'Hill', equipment: 'study-model', model: 'hillside' },
    ] as Procedure['materials']
    const start = async (...parts: string[]) => {
      const world = await openWorld(ROOMS['study-nook'], { materials, study: studyIn(materials) })
      const { session } = task(
        world,
        materials,
        parts.map((part) => step(part, 'inspect', `hill-${part}`)),
      )
      const look = (...ids: string[]) => {
        for (const id of ids) expect(world.perform(`inspect:hill-${id}`).done, id).toBe(true)
        return session.passed
      }
      return { session, look, world }
    }

    it('takes the part that was looked at last as the answer', async () => {
      const { session, look, world } = await start('soil')
      expect(session.looked).toBeUndefined()
      expect(look('soil')).toEqual(['soil'])
      expect(session.looked).toEqual({ names: [world.thing('hill-soil').name], count: 1 })
      expect(look('rock')).toEqual([])
      expect(session.touched).toBe(true)
      expect(look('soil')).toEqual(['soil'])
    })

    it('takes as many parts as it asks for, in any order and also when one is looked at twice', async () => {
      const { look } = await start('soil', 'rock')
      expect(look('rock', 'soil', 'soil')).toEqual(['soil', 'rock'])
      expect(look('cloud')).toEqual(['soil'])
      expect(look('rock')).toEqual(['rock'])
      expect(look('soil')).toEqual(['soil', 'rock'])
    })
  })

  it('takes the marks at the end as the answer', () => {
    const materials = [
      { id: 'fact', name: 'Fact', equipment: 'card' },
      { id: 'opinion', name: 'Opinion', equipment: 'card' },
      { id: 'yellow', name: 'Highlighter', equipment: 'highlighter' },
    ]
    const world = nook({ materials })
    const { session } = task(world, materials, [step('f', 'mark', 'fact', { with: 'yellow' })])
    world.perform('pick-up:yellow')
    const after = (id: string) => {
      world.perform(`mark:${id}`)
      return session.passed
    }
    expect(after('fact')).toEqual(['f'])
    expect(after('opinion')).toEqual([]) // every card marked
    expect(after('opinion')).toEqual(['f'])
    expect(after('fact')).toEqual([])
  })

  it('is scored from what the learner did, and the last try counts', () => {
    const world = nook({ materials: TASK.materials })
    const session = new TaskSession(world, { procedure: TASK })
    const score = () => scoreItem(TASK, { type: 'task', passed: session.passed })
    world.perform('inspect:whole')
    world.perform('pick-up:fourths')
    expect([session.touched, score()]).toEqual([false, 0])
    world.perform('receive:whole')
    expect([session.touched, score()]).toEqual([true, 1])
    put(world, 'fourths-2', 'whole')
    expect(score()).toBe(0)
    world.perform('pick-up:fourths-2')
    expect(score()).toBe(1)
  })

  const CIRCUIT = kit('power-supply', 'circuit-board', 'bulb', 'voltmeter')
  const at = (id: string, volts: number) =>
    step(id, 'measure', 'circuit-board', {
      with: 'voltmeter',
      ...range('voltage', volts - 0.2, volts + 0.2),
    })

  it('says nothing about right or wrong, and refuses no order', () => {
    const world = science({ bay: 'circuit-bench', materials: CIRCUIT })
    const { session } = task(world, CIRCUIT, [
      step('volts', 'set', 'power-supply', range('voltage', 6)),
      step('on', 'switch-on', 'power-supply'),
      at('six', 6),
      at('nine', 9),
    ])
    put(world, 'bulb', 'circuit-board')
    expect(world.perform('switch.on:power-supply').done).toBe(true)
    world.set('power-supply', 'voltage', 9)
    expect(session.passed).toEqual(['on'])
    world.perform('pick-up:voltmeter')
    world.perform('measure:circuit-board')
    expect(session.passed).toEqual(['on', 'nine'])
    // A setting counts while it is right, and stays right once the learner goes on from it.
    world.set('power-supply', 'voltage', 6)
    expect(session.passed).toEqual(['volts', 'on', 'nine'])
    world.perform('measure:circuit-board')
    expect(session.passed).toEqual(['volts', 'on', 'six', 'nine'])
    world.perform('measure:circuit-board')
    world.set('power-supply', 'voltage', 9)
    world.perform('measure:circuit-board')
    expect(session.passed).toContain('six')
  })

  it('stops at a danger, teaches, and gives nothing for that step', () => {
    const gear = ['welding-helmet', 'welding-gloves', 'welding-jacket']
    const materials = kit('welder', 'steel-plate', 'welding-gun')
    const world = workshop({ bay: 'welding-booth', materials })
    const hazard = {
      id: 'dirty',
      name: 'Look first',
      severity: 'danger' as const,
      rule: { type: 'require-before' as const, step: 'look', before: 'weld' },
      teaching: 'Look at the plates first.',
    }
    const { session, changes } = task(
      world,
      materials,
      [
        step('on', 'switch-on', 'welder'),
        step('look', 'inspect', 'steel-plate'),
        step('weld', 'use', 'steel-plate', { with: 'welding-gun' }),
      ],
      [hazard],
    )
    world.perform('travel:gear-wall')
    for (const id of gear) world.perform(`wear:${id}`)
    world.perform('travel:welding-booth')
    world.perform('switch.on:welder')
    world.perform('pick-up:welding-gun')
    expect(world.perform('use:steel-plate')).toMatchObject({ done: false, unsafe: true })
    expect(session.alarm).toEqual(hazard)
    expect(world.perform('inspect:steel-plate').done).toBe(false)
    const before = changes()
    session.goOn()
    expect(changes()).toBe(before + 1)
    world.perform('inspect:steel-plate')
    expect(world.perform('use:steel-plate').done).toBe(true)
    expect(session.passed).toEqual(['on', 'look'])
  })

  it('counts the safety rules of the room, but not reaching for a tool too early', () => {
    const materials = kit('welder', 'steel-plate', 'welding-gun')
    const world = workshop({ bay: 'welding-booth', materials })
    const { session } = task(world, materials, [step('on', 'switch-on', 'welder')])
    expect(world.perform('pick-up:welding-gun').unsafe).toBe(true)
    expect(session.touched).toBe(false)
    expect(world.perform('switch.on:welder').unsafe).toBe(true)
    expect(session.touched).toBe(true)
    expect(session.warning).toBeTruthy()
    session.leave()
  })

  it.each([
    ['taking a part out', ['disconnect:bulb'], ['connect']],
    ['choosing the wiring', ['choose.layout.parallel:circuit-board'], ['wiring']],
    ['one that no step asks for', ['choose.layout.parallel:circuit-board'], [], false],
  ])('counts a change to a live circuit: %s', (_, deeds, unsafe, asksForWiring = true) => {
    const world = science({ bay: 'circuit-bench', materials: CIRCUIT })
    const { session } = task(world, CIRCUIT, [
      step('connect', 'connect', 'bulb', { to: 'circuit-board' }),
      step('volts', 'set', 'power-supply', range('voltage', 9)),
      ...(asksForWiring
        ? [
            step('wiring', 'set', 'circuit-board', {
              check: { type: 'equals', property: 'layout', value: 'parallel' },
            }),
          ]
        : []),
    ])
    put(world, 'bulb', 'circuit-board')
    world.perform('switch.on:power-supply')
    for (const deed of deeds) expect(world.perform(deed)).toMatchObject({ done: false, unsafe: true })
    expect(session.unsafe).toEqual(unsafe)
    expect(session.warningCosts).toBe(unsafe.length > 0)
    expect(session.warning).toMatch(/^Switch off the power.supply first/)
    // The same mistake costs no second step.
    for (const deed of deeds) world.perform(deed)
    expect(session.unsafe).toEqual(unsafe)
    // With the power off it is allowed, and the warning goes.
    world.perform('switch.on:power-supply')
    expect(world.perform(deeds[0]!).done).toBe(true)
    expect(session.warning).toBeUndefined()
  })

  it('gives one measurement for one step, until the work in between was tried', () => {
    const materials = kit('power-supply', 'circuit-board', 'bulb', 'voltmeter')
    const world = science({ bay: 'circuit-bench', materials })
    const zero = (id: string) =>
      step(id, 'measure', 'circuit-board', { with: 'voltmeter', ...range('voltage', 0) })
    const { session } = task(world, materials, [
      zero('dead'),
      step('bulb', 'connect', 'bulb', { to: 'circuit-board' }),
      zero('dead-again'),
      zero('and-again'),
    ])
    world.perform('pick-up:voltmeter')
    for (let i = 0; i < 3; i++) world.perform('measure:circuit-board')
    expect(session.passed).toEqual(['dead'])
    world.perform('put-back:voltmeter')
    put(world, 'bulb', 'circuit-board')
    world.perform('pick-up:voltmeter')
    world.perform('measure:circuit-board')
    expect(session.passed).toEqual(['dead', 'bulb', 'dead-again'])
    world.perform('measure:circuit-board')
    expect(session.passed).toEqual(['dead', 'bulb', 'dead-again', 'and-again'])
  })

  it('does not take going back and forth between two measurements for work', () => {
    const materials = kit('practice-board', 'test-point', 'multimeter', 'electrical-cable')
    const world = workshop({ bay: 'electrical-bench', materials })
    const volts = (id: string, target: string, value: number) =>
      step(id, 'measure', target, { with: 'multimeter', ...range('voltage', value) })
    const { session } = task(world, materials, [
      volts('meter', 'test-point', 120),
      volts('dead', 'practice-board', 0),
      volts('meter-again', 'test-point', 120),
      step('cable', 'connect', 'electrical-cable', { to: 'practice-board' }),
      volts('still-dead', 'practice-board', 0),
      volts('meter-last', 'test-point', 120),
    ])
    world.perform('pick-up:multimeter')
    for (let i = 0; i < 4; i++) {
      world.perform('measure:test-point')
      world.perform('measure:practice-board')
    }
    expect(session.passed).toEqual(['meter', 'dead', 'meter-again'])
    world.perform('put-back:multimeter')
    put(world, 'electrical-cable', 'practice-board')
    world.perform('pick-up:multimeter')
    world.perform('measure:practice-board')
    world.perform('measure:test-point')
    expect(session.passed).toHaveLength(6)
  })

  it('takes picking up a lock for removing it only after it was put on', () => {
    const materials = kit('breaker', 'breaker-lock')
    const world = workshop({ bay: 'electrical-bench', materials })
    const { session } = task(world, materials, [
      step('lock', 'place', 'breaker-lock', { to: 'breaker' }),
      step('unlock', 'pick-up', 'breaker-lock'),
    ])
    put(world, 'breaker-lock', 'breaker')
    expect(session.passed).toEqual(['lock'])
    world.perform('pick-up:breaker-lock')
    expect(session.passed).toEqual(['lock', 'unlock'])
  })

  it('counts a step only while what it needs is true', () => {
    const materials = kit('power-supply', 'circuit-board', 'bulb', 'voltmeter')
    const world = science({ bay: 'circuit-bench', materials })
    const { session } = task(world, materials, [
      step('look', 'inspect', 'circuit-board', {
        given: [
          {
            target: 'power-supply',
            check: { type: 'equals', property: 'on', value: true },
            feedback: 'Leave the power on.',
          },
        ],
      }),
    ])
    world.perform('inspect:circuit-board')
    expect(session.passed).toEqual([])
    world.perform('switch.on:power-supply')
    world.perform('inspect:circuit-board')
    expect(session.passed).toEqual(['look'])
  })

  it('takes a step back when its work is undone or moved', () => {
    const materials = kit('counter', 'tray')
    materials.push({ id: 'tray-b', name: 'tray b', equipment: 'tray' })
    const world = nook({ materials })
    const { session } = task(world, materials, [step('sort', 'place', 'counter', { to: 'tray' })])
    put(world, 'counter', 'tray')
    expect(session.passed).toEqual(['sort'])
    put(world, 'counter', 'tray-b')
    expect(session.passed).toEqual([])
    put(world, 'counter', 'tray')
    expect(session.passed).toEqual(['sort'])
    world.perform('pick-up:counter')
    world.perform('put-back:counter')
    expect([session.touched, session.passed]).toEqual([true, []])
  })

  it('counts only boxes that have their number at the end when the steps say so', () => {
    const materials: Procedure['materials'] = [
      ...kit('a', 'b').map((one) => ({ ...one, equipment: 'tray' })),
      { id: 'dot', name: 'dot', equipment: 'counter', quantity: 2 },
    ]
    const passed = (stays: boolean) => {
      const world = nook({ materials })
      const one = { check: { type: 'equals', property: 'placed', value: 1 }, stays }
      const { session } = task(world, materials, [
        step('in-a', 'place', 'dot', { to: 'a', ...one }),
        step('in-b', 'place', 'dot', { to: 'b', ...one }),
      ])
      put(world, 'dot', 'a')
      put(world, 'dot-2', 'b')
      expect(session.passed).toEqual(['in-a', 'in-b'])
      put(world, 'dot', 'b')
      return session.passed
    }
    expect(passed(true)).toEqual([])
    // A setting, too, also when other work came after it.
    const line = [
      { id: 'line', name: 'line', equipment: 'number-line', values: { from: 0, to: 100, step: 10 } },
    ]
    const set: Procedure['materials'] = [...line, ...kit('tray')]
    const world = nook({ materials: set })
    const { session } = task(world, set, [
      step('to-60', 'set', 'line', { check: { type: 'equals', property: 'at', value: 60 }, stays: true }),
      step('look', 'inspect', 'tray'),
    ])
    world.set('line', 'at', 60)
    world.perform('inspect:tray')
    expect(session.passed).toEqual(['to-60', 'look'])
    world.set('line', 'at', 50)
    world.perform('inspect:tray')
    expect(session.passed).toEqual(['look'])
    world.set('line', 'at', 60)
    expect(session.passed).toEqual(['to-60', 'look'])
    expect(passed(false)).toEqual(['in-a'])
  })

  it('keeps a step that a later one moves on from', () => {
    const world = science({ bay: 'circuit-bench', materials: CIRCUIT })
    const { session } = task(world, CIRCUIT, [
      step('bulb', 'connect', 'bulb', { to: 'circuit-board' }),
      step('volts', 'set', 'power-supply', range('voltage', 6)),
      step('on', 'switch-on', 'power-supply'),
      at('six', 6),
    ])
    put(world, 'bulb', 'circuit-board')
    world.perform('disconnect:bulb')
    // The supply starts at 6 volts, and nobody has to touch what is right already.
    expect(session.passed).toEqual(['volts'])
    world.perform('receive:circuit-board')
    world.set('power-supply', 'voltage', 6)
    world.perform('switch.on:power-supply')
    world.perform('pick-up:voltmeter')
    world.perform('measure:circuit-board')
    world.perform('switch.on:power-supply')
    world.perform('put-back:voltmeter')
    world.perform('disconnect:bulb')
    expect(session.passed).toEqual(['bulb', 'volts', 'on', 'six'])
  })

  it.each([
    ['in any order', [9, 0, 6], ['six', 'nine']],
    ['one right after the other', [6, 9, 0], ['nine']],
    ['back and forth', [6, 0, 9, 0, 6, 0], ['six', 'nine']],
    ['and never right', [5, 0, 7, 0], []],
  ])('gives points for each value of a control, %s', (_, values, passed) => {
    const world = science({ bay: 'circuit-bench', materials: CIRCUIT })
    const { session } = task(world, CIRCUIT, [
      step('six', 'set', 'power-supply', range('voltage', 6)),
      step('nine', 'set', 'power-supply', range('voltage', 9)),
    ])
    // Zero stands for doing something else.
    for (const value of values)
      if (value) world.set('power-supply', 'voltage', value)
      else world.perform('inspect:circuit-board')
    expect(session.passed).toEqual(passed)
  })

  it('gives nothing for a dangerous step when the task is done again', () => {
    const world = nook({ materials: TASK.materials })
    const session = new TaskSession(world, { procedure: TASK, unsafe: ['place-one'] })
    const ids = TASK.stages.flatMap(({ steps }) => steps.map(({ id }) => id))
    put(world, 'fourths', 'whole')
    expect(session.passed).toEqual(ids.filter((id) => id !== 'place-one'))
    expect(session.unsafe).toEqual(['place-one'])
  })

  it('keeps a setting that has been used, and lets the learner try others after it', () => {
    const world = science({ bay: 'circuit-bench', materials: CIRCUIT })
    const { session } = task(world, CIRCUIT, [
      step('volts', 'set', 'power-supply', range('voltage', 6)),
      step('on', 'switch-on', 'power-supply'),
      at('six', 6),
    ])
    put(world, 'bulb', 'circuit-board')
    world.set('power-supply', 'voltage', 4)
    expect(session.passed).toEqual([])
    world.set('power-supply', 'voltage', 6)
    world.perform('switch.on:power-supply')
    world.perform('pick-up:voltmeter')
    world.perform('measure:circuit-board')
    world.set('power-supply', 'voltage', 9)
    world.perform('measure:circuit-board')
    expect(session.passed).toEqual(['volts', 'on', 'six'])
  })

  // tests/content/courses.test.ts plays the tasks of every course as labs. These three are scored as in an assessment.
  const COURSES = '{sample-fractions,electric-circuits,measure-and-build}'
  const TASKS = globSync(`content/courses/${COURSES}/assessments/*.json`).flatMap((file) => {
    const { items, place } = JSON.parse(readFileSync(file, 'utf8')) as Assessment
    const course = JSON.parse(readFileSync(join(dirname(file), '../course.json'), 'utf8'))
    return (items ?? []).flatMap((item) =>
      item.type === 'task' ? [{ name: item.id, item, course, place }] : [],
    )
  })

  it.each(TASKS)(
    'gives full points to a learner who does everything: $name',
    async ({ item, course, place }) => {
      for (const space of ['shared', 'private'] as const) {
        const { environment, ...request } = placeFor(
          { course, place, materials: item.materials, study: studyIn(item.materials) },
          { space },
        )
        const world = await openWorld(roomFor(environment).room, request)
        const session = new TaskSession(world, { procedure: item })
        expect(scoreItem(item, { type: 'task', passed: session.passed })).toBeLessThan(0.5)
        follow(world, item.stages)
        expect(scoreItem(item, { type: 'task', passed: session.passed })).toBe(1)
        expect(session.unsafe).toEqual([])
      }
    },
  )
})
