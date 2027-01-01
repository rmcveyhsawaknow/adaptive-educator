import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { goToWork } from '../../src/app/lab/start'
import clock from '../../content/models/wind-up-clock.json'
import engine from '../../content/models/petrol-engine.json'
import type { EnvironmentId } from '../../src/engine/environment'
import { STUDY_STAND, WORK_TABLE } from '../../src/env/equipment/order'
import { describePlace } from '../../src/env/interaction/describe'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, ROOMS } from '../../src/env/registry'
import { shownAs, STUDY_MODEL } from '../../src/env/study/model'
import type { StudyRequest } from '../../src/env/study/world'
import type { Lab, StudyModel } from '../../src/schema/content'

const study: StudyRequest = {
  id: 'engine',
  name: 'Old petrol engine',
  model: engine as StudyModel,
  media: (file) => file,
}
const material = { id: 'engine', name: 'Old petrol engine', equipment: STUDY_MODEL, model: 'petrol-engine' }
const open = (room: EnvironmentId, others: Lab['materials'] = []) =>
  openWorld(ROOMS[room]!, { materials: [material, ...others], study })

describe.each(Object.keys(ROOMS) as EnvironmentId[])('a study model in the %s', (room) => {
  it('stands ready where the learner starts, and nothing else is set out for it', async () => {
    const world = await open(room)
    expect(world.station).toBe(STUDY_STAND)
    expect(world.reachable.map(({ id }) => id)).toEqual([
      'engine',
      ...engine.parts.map(({ id }) => `engine-${id}`),
    ])
    expect(world.stations.some(({ id }) => id === WORK_TABLE)).toBe(false)
    // The room is there as well.
    expect(world.stations.length).toBeGreaterThan(1)
    world.perform(world.actions.find(({ deed }) => deed.action === 'travel')!.id)
    world.tidy()
    expect(world.station).toBe(STUDY_STAND)
  })

  it('lets a lab ask for a view, a part, a step and a setting', async () => {
    const step = (id: string, action: string, target: string, check: object, more: object = {}) => ({
      id,
      instruction: 'Do it.',
      action,
      target,
      check,
      hints: [],
      ...more,
    })
    const lab = {
      goal: 'Find out how an engine works.',
      materials: [material],
      hazards: [],
      stages: [
        {
          id: 'look',
          title: 'Look inside',
          ordered: true,
          steps: [
            step('open', 'set', 'engine', { type: 'equals', property: 'view', value: 'cutaway' }),
            step('find', 'inspect', 'engine-piston', { type: 'done' }, { find: true }),
            step(
              'second',
              'inspect',
              'engine-crankshaft',
              { type: 'done' },
              { find: true, also: ['engine-crankcase'] },
            ),
            step('burn', 'set', 'engine', { type: 'equals', property: 'step', value: 3 }),
            step('fast', 'set', 'engine', {
              type: 'range',
              property: 'engine-speed',
              min: 5900,
              max: 6000,
            }),
            step('run', 'switch-on', 'engine', { type: 'equals', property: 'running', value: true }),
          ],
        },
      ],
    } as unknown as Lab
    const world = await open(room)
    const session = new ProcedureSession({
      procedure: lab,
      place: { course: 'x', type: 'lab', activity: 'x' },
      skills: [],
      difficulty: 0,
      guidance: 'guided',
      now: () => 0,
    })
    session.attach(world)
    session.begin()
    world.perform('choose.view.cutaway:engine')
    // Another part is no miss, also when a later step asks for it, but the learner hears that it is not the one.
    for (const part of ['engine-barrel', 'engine-crankshaft']) {
      expect(world.perform(`inspect:${part}`).done).toBe(true)
      expect(session.feedback).toMatchObject({ kind: 'find' })
      expect(session.feedback!.text).toMatch(/^That is the \S+, not what you have to find/)
    }
    world.perform('inspect:engine-piston')
    expect(session.isDone('find')).toBe(true)
    expect(session.isDone('second')).toBe(false)
    // What stands for the same is right too.
    world.perform('inspect:engine-crankcase')
    expect(session.isDone('second')).toBe(true)
    world.set('engine', 'step', 3)
    expect(world.set('engine', 'throttle', 100).message).toBe(
      'Throttle: 100 %. Engine speed: 6,000 turns a minute.',
    )
    world.perform('switch.running:engine')
    expect(lab.stages[0]!.steps.map(({ id }) => session.isDone(id))).toEqual(Array(6).fill(true))
    expect(session.result).toMatchObject({ accuracy: 1 })
  })
})

describe('what a study model does', () => {
  it('leaves the start to the table when a lab brings other things too', async () => {
    const world = await open('study-nook', [{ id: 'ruler', name: 'Ruler', equipment: 'ruler' }])
    expect(world.station).toBe(WORK_TABLE)
    expect(world.perform(`travel:${STUDY_STAND}`).message).toMatch(
      /^You are at the stand with the old petrol engine\./,
    )
  })

  it('says what a view shows, and why a part inside a closed model cannot be looked at', async () => {
    const world = await open('museum')
    expect(world.perform('inspect:engine-piston')).toMatchObject({
      done: false,
      message: 'The piston is inside. Make the old petrol engine transparent or cut it open first.',
    })
    expect(world.perform('inspect:engine-cams').message).toContain('The cams are inside.')
    expect(world.perform('inspect:engine-barrel').done).toBe(true)
    expect(world.value('engine', 'part')).toBe('barrel')
    expect(world.perform('choose.view.transparent:engine').message).toMatch(/clear like glass/)
    expect(world.value('engine', 'part')).toBe('none')
    expect(world.perform('inspect:engine-piston').message).toMatch(/slides up and down/)
    expect(world.perform('inspect:engine').message).toMatch(/clear like glass/)
  })

  it('holds still at a step, and leaves it to run', async () => {
    const world = await open('classroom')
    world.perform('switch.running:engine')
    expect(world.set('engine', 'step', 1).message).toMatch(/The inlet valve is open/)
    expect(world.value('engine', 'running')).toBe(false)
    world.perform('switch.running:engine')
    expect(world.value('engine', 'step')).toBe(0)
  })

  it('brings all parts back when the learner turns away', async () => {
    const world = await open('museum')
    world.setFocus('engine-barrel')
    world.perform('inspect:engine-barrel')
    world.setFocus('engine-head')
    expect(world.value('engine', 'part')).toBe('barrel')
    world.setFocus(null)
    expect(world.value('engine', 'part')).toBe('none')
  })

  it('has its readings in the description at any time', async () => {
    const world = await open('classroom')
    expect(describePlace(world)).toMatch(/engine speed [\d,]+ turns a minute/)
    world.set('engine', 'throttle', 100)
    expect(describePlace(world)).toContain('engine speed 6,000 turns a minute')
  })

  it('does not look at a part that a view has taken off', async () => {
    const layers = [{ id: 'open', name: 'without its cover', hides: ['cover'] }]
    const world = await openWorld(ROOMS.museum!, { study: { ...study, model: { ...study.model, layers } } })
    world.perform('choose.view.open:engine')
    expect(world.perform('inspect:engine-cover')).toMatchObject({
      done: false,
      message: 'The valve cover is taken off in this view. Choose another view to see it.',
    })
    expect(world.perform('inspect:engine-head').done).toBe(true)
  })

  it('is in the guide for lab authors', () => {
    expect(readFileSync('docs/environments/labs.md', 'utf8')).toContain('`study-model`')
  })
})

it('does not call a model closed when the learner made it transparent and has to cut it open', async () => {
  const lab = {
    goal: 'Find out how an engine works.',
    materials: [material],
    hazards: [],
    stages: [
      {
        id: 'look',
        title: 'Look inside',
        ordered: true,
        steps: [
          {
            id: 'open',
            instruction: 'Set the view to cut open.',
            action: 'set',
            target: 'engine',
            check: { type: 'equals', property: 'view', value: 'cutaway' },
            hints: [],
            feedback: 'The engine is still closed.',
          },
          {
            id: 'run',
            instruction: 'Let the engine run.',
            action: 'switch-on',
            target: 'engine',
            check: { type: 'equals', property: 'running', value: true },
            hints: [],
          },
        ],
      },
    ],
  } as unknown as Lab
  const world = await open('workshop')
  const session = new ProcedureSession({
    procedure: lab,
    place: { course: 'x', type: 'lab', activity: 'x' },
    skills: [],
    difficulty: 0,
    guidance: 'guided',
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  // Watching it move is a way of looking, also when a later step asks for it.
  expect(world.perform('switch.running:engine').done).toBe(true)
  session.check()
  expect(session.feedback!.text).toBe('There is nothing new to check yet. Next: Set the view to cut open.')
  world.perform('choose.view.transparent:engine')
  session.check()
  expect(session.feedback!.text).toBe(
    'You can see inside, but the old petrol engine is not cut open yet. Set the view to cut open.',
  )
  world.perform('choose.view.cutaway:engine')
  session.check()
  expect(session.isDone('open')).toBe(true)
  expect(session.isDone('run')).toBe(true)
  expect(session.result).toMatchObject({ order: 1 })
})

it('takes the place of a tool with the same id, so that the room still opens', async () => {
  const model = { ...study.model, id: 'pencil' }
  const world = await openWorld(ROOMS.workshop!, { study: { ...study, id: 'pencil', model } })
  expect(world.things.filter(({ id }) => id === 'pencil')).toMatchObject([{ equipment: 'study-model' }])
  // What a lab brings is never lost without a word.
  const wrench = { id: 'engine-piston', name: 'Wrench', equipment: 'lug-wrench' }
  await expect(open('workshop', [wrench])).rejects.toThrow('used twice')
})

describe('a lab with a study model and other things', () => {
  const card = { id: 'card', name: 'Card', equipment: 'card' }
  const first = (step: object) => ({
    materials: [material, card],
    stages: [{ steps: [step] }] as unknown as Lab['stages'],
  })
  const begin = async (step: object, guidance: 'guided' | 'independent' = 'guided') => {
    const world = await openWorld(ROOMS.classroom!, { ...first(step), study, modelFirst: true })
    expect(world.station).toBe(STUDY_STAND)
    goToWork(world, first(step), guidance)
    return world
  }

  it('opens at the model only when it asks for that', async () => {
    const world = await openWorld(ROOMS.classroom!, { ...first({}), study })
    expect(world.station).not.toBe(STUDY_STAND)
  })

  it('stays at the model when the work begins there', async () => {
    for (const target of ['engine', 'engine-piston'])
      expect((await begin({ target })).station).toBe(STUDY_STAND)
  })

  it('goes to what the first step needs, also when the learner works alone', async () => {
    for (const guidance of ['guided', 'independent'] as const) {
      const world = await begin({ target: 'card', to: 'engine' }, guidance)
      expect(world.reachable.map(({ id }) => id)).toContain('card')
    }
  })

  it('leaves a learner alone who has walked somewhere, and a lab without a model', async () => {
    const world = await openWorld(ROOMS.classroom!, { ...first({}), study, modelFirst: true })
    const elsewhere = world.stations.find(
      ({ id }) => id !== STUDY_STAND && id !== world.stationOf('card'),
    )!.id
    world.pointAt(elsewhere)
    goToWork(world, first({ target: 'card' }), 'guided')
    expect(world.station).toBe(elsewhere)
    goToWork(world, { ...first({ target: 'card' }), materials: [card] }, 'guided')
    expect(world.station).toBe(elsewhere)
  })
})

describe('a clock that the learner has to read', () => {
  const time = /o'clock|half past|\d:\d\d/i
  const show = async (stepNames?: false) => {
    const model = shownAs(clock as StudyModel, { stepNames })
    const world = await openWorld(ROOMS.classroom!, {
      materials: [{ id: 'clock', name: 'Clock', equipment: STUDY_MODEL, model: clock.id }],
      study: { id: 'clock', name: 'Clock', model, media: (file) => file },
      modelFirst: true,
    })
    world.pointAt('clock')
    return world
  }
  const words = (world: Awaited<ReturnType<typeof show>>) =>
    [describePlace(world), ...world.actions.map(({ label }) => label)].join('\n')

  it('says the time in the name of a step, unless the activity keeps the names to itself', async () => {
    const [named, unnamed] = [await show(), await show(false)]
    for (const world of [named, unnamed]) world.set('clock', 'step', 6)
    expect(words(named)).toContain('step 6, Half past four')
    expect(words(unnamed)).toContain('step 6')
  })

  it('never says the time at any step, and describes the hands', async () => {
    const world = await show(false)
    for (let step = 0; step <= clock.steps.length; step++) {
      const outcome = world.set('clock', 'step', step)
      expect(`${words(world)} ${outcome.message}`, `step ${step}`).not.toMatch(time)
      // The words stay in the description, for a learner who comes back to it.
      if (step) expect(describePlace(world)).toContain(clock.steps[step - 1]!.body.replace(/\.$/, ''))
    }
    world.perform('switch.running:clock')
    expect(describePlace(world)).not.toContain('points to')
  })

  it('leaves the model as it is for every other activity', () => {
    shownAs(clock as StudyModel, { stepNames: false })
    expect(clock.steps[5]!.name).toBe('Half past four')
    expect(shownAs(clock as StudyModel, {})).toBe(clock)
  })
})
