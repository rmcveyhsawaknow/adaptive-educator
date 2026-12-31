// What makes work safe has to be so to the end, and a proof counts only until something was changed (#1076).
import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { StepChecks, type Procedure, type Step } from '../../src/env/procedure/checks'
import { Proofs } from '../../src/env/procedure/proofs'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { createWorld as science } from '../../src/env/rooms/science-lab.world'
import { createWorld } from '../../src/env/rooms/workshop.world'

const materials: Procedure['materials'] = [
  ['board', 'practice-board'],
  ['breaker', 'breaker'],
  ['lock', 'breaker-lock'],
  ['cable', 'electrical-cable'],
  ['meter', 'multimeter'],
  ['glasses', 'safety-glasses'],
].map(([id, equipment]) => ({ id: id!, name: id!, equipment: equipment! }))

const step = (id: string, action: Step['action'], target: string, more: Partial<Step> = {}): Step => ({
  id,
  instruction: `Do ${id}.`,
  action,
  target,
  check: { type: 'done' },
  ...more,
})
const isOn = (value: boolean): Step['check'] => ({ type: 'equals', property: 'on', value })
const dead = (id: string, more: Partial<Step> = {}) =>
  step(id, 'measure', 'board', {
    with: 'meter',
    check: { type: 'equals', property: 'voltage-at-feed', value: 0 },
    until: ['breaker'],
    ...more,
  })
const hazard: Procedure['hazards'][number] = {
  id: 'untested',
  name: 'Working on a board that nobody tested',
  severity: 'danger',
  teaching: 'Measure first.',
  rule: { type: 'require-before', step: 'dead', before: 'feed' },
}
const procedure = (steps: Step[], hazards: Procedure['hazards'] = []): Procedure => ({
  goal: 'G',
  materials,
  hazards,
  stages: [{ id: 's', title: 'S', ordered: true, steps }],
})
const bench = () => createWorld({ bay: 'electrical-bench', materials })

const lab = (steps: Step[], hazards?: Procedure['hazards']) => {
  const world = bench()
  const session = new ProcedureSession({
    procedure: procedure(steps, hazards),
    place: { type: 'lab', activity: 'lab' },
    skills: [],
    difficulty: 0,
    guidance: 'guided',
  })
  session.attach(world)
  session.begin()
  return { world, session }
}
const task = (steps: Step[], hazards?: Procedure['hazards'], dangers?: string[]) => {
  const world = bench()
  return { world, session: new TaskSession(world, { procedure: procedure(steps, hazards), dangers }) }
}

const flip = (world: World, to: 'on' | 'off') => world.perform(`switch.on:breaker`).done && to
const measure = (world: World) => {
  if (world.held !== 'meter') {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.perform('pick-up:meter')
  }
  return world.perform('measure:board')
}
const connect = (world: World) => {
  if (world.held) world.perform(`put-back:${world.held}`)
  world.perform('pick-up:cable')
  return world.perform('receive:board')
}

describe('a switch that has to stay', () => {
  const steps = [
    step('on', 'switch-on', 'breaker', { check: isOn(true) }),
    step('off', 'switch-off', 'breaker', { check: isOn(false), stays: true }),
    step('look', 'inspect', 'board'),
    step('last', 'inspect', 'cable'),
  ]

  it('opens its step again at the end of a lab when it was turned back', () => {
    const { world, session } = lab(steps)
    flip(world, 'on')
    flip(world, 'off')
    world.perform('inspect:board')
    flip(world, 'on')
    world.perform('inspect:cable')
    expect(session.result).toBeUndefined()
    expect(session.step?.id).toBe('off')
    expect(session.feedback?.text).toBe('The breaker is on. Switch it off again.')
    flip(world, 'off')
    expect(session.result?.passed).toBe(true)
  })

  it('earns nothing in a task while it is turned back', () => {
    const { world, session } = task(steps)
    flip(world, 'on')
    flip(world, 'off')
    world.perform('inspect:board')
    world.perform('inspect:cable')
    expect(session.passed).toEqual(['on', 'off', 'look', 'last'])
    flip(world, 'on')
    expect(session.passed).toEqual(['on', 'look', 'last'])
    flip(world, 'off')
    expect(session.passed).toEqual(['on', 'off', 'look', 'last'])
  })
})

it('gear that has to stay on has to be put on again at the end', () => {
  const { world, session } = lab([
    step('glasses-on', 'wear', 'glasses', { stays: true }),
    step('look', 'inspect', 'board'),
  ])
  world.perform('travel:gear-wall')
  world.perform('wear:glasses')
  world.perform('take-off:glasses')
  world.perform('travel:electrical-bench')
  world.perform('inspect:board')
  expect(session.step?.id).toBe('glasses-on')
  expect(session.feedback?.text).toBe('The glasses are off. Put them on again.')
  world.perform('travel:gear-wall')
  world.perform('wear:glasses')
  expect(session.result?.passed).toBe(true)
})

describe('a proof that counts until something is changed', () => {
  const work = [
    dead('dead'),
    step('feed', 'connect', 'cable', { to: 'board' }),
    step('live', 'switch-on', 'breaker', { check: isOn(true) }),
    step('look', 'inspect', 'board'),
  ]

  it('is asked for again before the learner works on the board once more, in a lab', () => {
    const { world, session } = lab(work, [hazard])
    measure(world)
    connect(world)
    expect(session.alarm).toBeUndefined()
    flip(world, 'on')
    // The lab asked for this, so nothing opens again.
    expect(session.step?.id).toBe('look')
    flip(world, 'off')
    expect(world.perform('disconnect:cable').done).toBe(false)
    expect(session.alarm?.id).toBe('untested')
    session.goOn()
    expect(measure(world).done).toBe(true)
    world.perform('put-back:meter')
    expect(world.perform('disconnect:cable').done).toBe(true)
    expect(connect(world).done).toBe(true)
    expect(session.alarm).toBeUndefined()
  })

  it('is asked for again in a task, where the danger costs the step', () => {
    const { world, session } = task(work, [hazard])
    measure(world)
    connect(world)
    flip(world, 'on')
    expect(session.passed).toEqual(['dead', 'feed', 'live'])
    flip(world, 'off')
    expect(world.perform('disconnect:cable').done).toBe(false)
    expect(session.unsafe).toEqual(['feed'])
    session.goOn()
    measure(world)
    world.perform('put-back:meter')
    expect(world.perform('disconnect:cable').done).toBe(true)
  })

  it('ends when something is taken off with the meter still in hand', () => {
    const steps = [
      step('locked', 'place', 'lock', { to: 'breaker' }),
      dead('dead', { until: ['breaker', 'lock'] }),
      step('feed', 'connect', 'cable', { to: 'board' }),
    ]
    const { world, session } = lab(steps, [hazard])
    const { world: room, session: test } = task(steps, [hazard])
    for (const each of [world, room]) {
      each.perform('pick-up:lock')
      each.perform('receive:breaker')
      measure(each)
      each.perform('pick-up:lock')
      expect(connect(each).done).toBe(false)
    }
    expect(session.alarm?.id).toBe('untested')
    expect(test.unsafe).toEqual(['feed'])
  })

  it('needs the right reading, also when it comes early', () => {
    const { world, session } = lab(
      [
        step('look', 'inspect', 'board'),
        step('on', 'switch-on', 'breaker', { check: isOn(true) }),
        dead('dead', { check: { type: 'equals', property: 'voltage-at-feed', value: 120 } }),
        step('tidy', 'inspect', 'meter'),
      ],
      [{ ...hazard, rule: { type: 'require-before', step: 'dead', before: 'tidy' } }],
    )
    measure(world)
    world.perform('inspect:meter')
    expect(session.alarm?.id).toBe('untested')
  })

  it('does not end when the thing is only looked at, or measured', () => {
    const { world, session } = lab(work, [hazard])
    measure(world)
    world.perform('inspect:breaker')
    measure(world)
    expect(connect(world).done).toBe(true)
    expect(session.alarm).toBeUndefined()
  })

  it('opens its step again at the end when it has to stay', () => {
    const steps = [dead('dead', { stays: true }), step('look', 'inspect', 'board')]
    const { world, session } = lab(steps)
    connect(world)
    measure(world)
    flip(world, 'on')
    flip(world, 'off')
    world.perform('inspect:board')
    expect(session.result).toBeUndefined()
    expect(session.step?.id).toBe('dead')
    expect(session.feedback?.text).toBe(
      'Something was changed after you measured the board. Measure it again.',
    )
    // With the power on, the measurement proves nothing.
    flip(world, 'on')
    measure(world)
    expect(session.result).toBeUndefined()
    flip(world, 'off')
    measure(world)
    expect(session.result?.passed).toBe(true)

    const { world: room, session: test } = task(steps)
    measure(room)
    room.perform('inspect:board')
    expect(test.passed).toEqual(['dead', 'look'])
    flip(room, 'on')
    flip(room, 'off')
    expect(test.passed).toEqual(['look'])
    measure(room)
    expect(test.passed).toEqual(['dead', 'look'])
  })

  it('does not count early for a later step once it has ended', () => {
    const { world, session } = lab([
      step('on', 'switch-on', 'breaker', { check: isOn(true) }),
      step('off', 'switch-off', 'breaker', { check: isOn(false) }),
      step('look', 'inspect', 'breaker', { until: ['breaker'], stays: true }),
    ])
    world.perform('inspect:breaker')
    flip(world, 'on')
    flip(world, 'off')
    expect(session.step?.id).toBe('look')
    world.perform('inspect:breaker')
    expect(session.result?.passed).toBe(true)
  })
})

describe('a proof that another one ends', () => {
  const steps = [
    dead('dead'),
    step('meter-works', 'inspect', 'meter', { until: ['dead'], stays: true }),
    step('look', 'inspect', 'board'),
  ]

  const change = (world: World) => {
    flip(world, 'on')
    flip(world, 'off')
  }

  it('goes on counting when the other one is shown once more, only to be sure', () => {
    const { world, session } = lab(steps)
    const { world: room, session: test } = task(steps)
    for (const each of [world, room]) {
      measure(each)
      each.perform('inspect:meter')
      measure(each)
      each.perform('inspect:board')
    }
    expect(session.result?.passed).toBe(true)
    expect(test.passed).toEqual(['dead', 'meter-works', 'look'])
  })

  it('does not count when it was shown before the first zero', () => {
    const { world, session } = task(steps)
    world.perform('inspect:meter')
    measure(world)
    expect(session.passed).toEqual(['dead'])
  })

  it('does not count for a new zero when it was shown before it', () => {
    const { world, session } = task(steps)
    measure(world)
    world.perform('inspect:meter')
    change(world)
    world.perform('inspect:meter')
    measure(world)
    // Measuring once more does not mend it either.
    measure(world)
    expect(session.passed).toEqual(['dead'])
  })

  it('has to be shown again when one deed changes a thing and shows the other one anew', () => {
    const works = [
      step('tight', 'use', 'board', { until: ['board'] }),
      step('meter-works', 'inspect', 'meter', { until: ['tight'] }),
    ]
    const proofs = new Proofs()
    const checks = new StepChecks(bench(), works)
    const tighten = () => proofs.follow(checks, works, { action: 'use', target: 'board' })
    tighten()
    proofs.follow(checks, works, { action: 'inspect', target: 'meter' })
    expect([...proofs.lapsed]).toEqual([])
    tighten()
    expect([...proofs.lapsed]).toEqual(['meter-works'])
  })

  it('has to be shown again after a new zero, in a lab', () => {
    const { world, session } = lab(steps)
    measure(world)
    world.perform('inspect:meter')
    change(world)
    measure(world)
    world.perform('inspect:board')
    expect(session.result).toBeUndefined()
    expect(session.step?.id).toBe('meter-works')
    expect(session.feedback?.text).toBe(
      'You did an earlier test again after you looked at the meter. Look at it closely again.',
    )
    world.perform('inspect:meter')
    expect(session.result?.passed).toBe(true)
  })

  it('earns nothing in a task until it is shown again', () => {
    const { world, session } = task(steps)
    measure(world)
    world.perform('inspect:meter')
    world.perform('inspect:board')
    expect(session.passed).toEqual(['dead', 'meter-works', 'look'])
    change(world)
    measure(world)
    expect(session.passed).toEqual(['dead', 'look'])
    world.perform('inspect:meter')
    expect(session.passed).toEqual(['dead', 'meter-works', 'look'])
  })

  it('goes on counting when the measurement shows something else', () => {
    const { world, session } = task(steps)
    connect(world)
    measure(world)
    world.perform('inspect:meter')
    flip(world, 'on')
    measure(world)
    // The board is live, so this is no new zero.
    expect(session.passed).toEqual(['dead', 'meter-works'])
  })
})

describe('a hazard that also looks at taking apart', () => {
  const steps = [
    step('locked', 'place', 'lock', { to: 'breaker', stays: true }),
    step('feed', 'connect', 'cable', { to: 'board' }),
    step('look', 'inspect', 'board'),
    step('last', 'inspect', 'meter'),
  ]
  const unlocked = (apart?: boolean): Procedure['hazards'] => [
    {
      ...hazard,
      id: 'unlocked',
      rule: { type: 'require-before', step: 'locked', before: 'feed', ...(apart && { apart }) },
    },
  ]
  const wire = (world: World) => {
    world.perform('pick-up:lock')
    world.perform('receive:breaker')
    connect(world)
    world.perform('inspect:board')
  }
  const unlock = (world: World) => {
    world.perform('pick-up:lock')
    world.perform('put-back:lock')
  }

  it('stops a wire from being taken off with no lock on, in a lab and in a task', () => {
    const { world, session } = lab(steps, unlocked(true))
    const { world: room, session: test } = task(steps, unlocked(true))
    for (const each of [world, room]) {
      wire(each)
      unlock(each)
      expect(each.perform('disconnect:cable').done).toBe(false)
    }
    expect(session.alarm?.id).toBe('unlocked')
    expect(test.unsafe).toEqual(['feed'])
  })

  it('lets it go while the lock is on, or without the word', () => {
    const { world, session } = task(steps, unlocked(true))
    wire(world)
    expect(world.perform('disconnect:cable').done).toBe(true)
    expect(session.alarm).toBeUndefined()

    const { world: other, session: old } = task(steps, unlocked())
    wire(other)
    unlock(other)
    expect(other.perform('disconnect:cable').done).toBe(true)
    expect(old.alarm).toBeUndefined()
  })

  it('stops it also when a later step takes the wire off', () => {
    const more = [...steps, step('off-again', 'disconnect', 'cable')]
    const { world, session } = lab(more, unlocked(true))
    const { world: room, session: test } = task(more, unlocked(true))
    for (const each of [world, room]) {
      wire(each)
      unlock(each)
      expect(each.perform('disconnect:cable').done).toBe(false)
    }
    expect(session.alarm?.id).toBe('unlocked')
    expect(test.unsafe).toEqual(['feed'])
  })

  it('leaves the lock to be asked for at the end', () => {
    const { world, session } = lab(steps, unlocked(true))
    wire(world)
    unlock(world)
    world.perform('inspect:meter')
    expect(session.result).toBeUndefined()
    expect(session.step?.id).toBe('locked')
  })
})

it('a danger that belongs to no step does not cost a critical one', () => {
  const limit: Procedure['hazards'][number] = {
    ...hazard,
    rule: { type: 'forbid', action: 'inspect', target: 'meter' },
  }
  const { world, session } = task(
    [step('feed', 'connect', 'cable', { to: 'board', critical: true }), step('look', 'inspect', 'board')],
    [limit],
  )
  world.perform('inspect:meter')
  session.goOn()
  connect(world)
  expect(session.unsafe).toEqual(['look'])
  expect(session.passed).toEqual(['feed'])
})

describe('a critical danger in a task', () => {
  const steps = [
    dead('dead'),
    step('locked', 'place', 'lock', { to: 'breaker' }),
    step('feed', 'connect', 'cable', { to: 'board' }),
  ]
  const unlocked: Procedure['hazards'][number] = {
    ...hazard,
    id: 'unlocked',
    critical: true,
    rule: { type: 'require-before', step: 'locked', before: 'feed' },
  }

  it('is kept beside the step it costs, also when another danger comes first', () => {
    const { world, session } = task(steps, [hazard, unlocked])
    connect(world)
    expect(session.alarm?.id).toBe('unlocked')
    expect(session.dangers).toEqual(['unlocked'])
    expect(session.unsafe).toEqual(['feed'])
    session.goOn()
    expect(session.alarm).toBeUndefined()
  })

  it('can be a deed that no step asks for', () => {
    const { world, session } = task(steps, [
      {
        ...hazard,
        id: 'on',
        critical: true,
        rule: { type: 'forbid', action: 'switch-on', target: 'breaker' },
      },
    ])
    flip(world, 'on')
    expect(world.value('breaker', 'on')).toBe(false)
    expect(session.dangers).toEqual(['on'])
  })

  it('is the one that is told when two limits are passed at once', () => {
    const board = [{ id: 'plate', name: 'Hot plate', equipment: 'hot-plate' }]
    const world = science({ materials: board })
    const [property, max] = ['temperature', 80]
    const limit = (id: string, more: object) => ({
      ...hazard,
      id,
      rule: { type: 'limit' as const, target: 'plate', property, max: max - 2 },
      ...more,
    })
    const session = new TaskSession(world, {
      procedure: {
        ...procedure(
          [step('look', 'inspect', 'plate')],
          [limit('plain', {}), limit('hot', { critical: true })],
        ),
        materials: board,
      },
    })
    // What follows from a deed, and not the deed itself.
    world.addEffect(({ action }) => void (action === 'inspect' && world.setValue('plate', property, max)))
    const { station } = world.thing('plate')
    if (station !== world.station) world.perform(`travel:${station}`)
    world.perform('inspect:plate')
    expect(session.alarm?.id).toBe('hot')
    expect(session.dangers).toEqual(['hot'])
  })

  it('is not kept when the hazard is not critical, and stays when the task is done again', () => {
    const { world, session } = task(steps, [hazard], ['unlocked'])
    connect(world)
    expect(session.alarm?.id).toBe('untested')
    expect(session.dangers).toEqual(['unlocked'])
  })
})
