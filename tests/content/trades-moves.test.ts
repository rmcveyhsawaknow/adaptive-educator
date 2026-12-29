import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, studyIn } from './play'

// Unsafe or undone moves that the trades labs and tests once let pass (#1069, #1070). Each one is played here, and
// has to be noticed.

async function start(courseId: string, id: string) {
  const { course, labs, assessments } = library.courses.get(courseId)!
  const lab = labs.get(id)
  const test = [...assessments.values()].find(({ items }) => items.some((item) => item.id === id))
  const item = test?.items.find((item) => item.id === id)
  const work = lab ?? (item?.type === 'task' ? item : undefined)
  if (!work) throw new Error(`${courseId} has no ${id}`)
  const { environment, ...request } = placeFor(
    {
      course,
      place: (lab ?? test)!.place,
      materials: work.materials,
      study: studyIn(work.materials),
    },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: work,
    place: { course: courseId, type: 'lab', activity: id },
    skills: [],
    difficulty: 0,
    guidance: 'independent',
    now: () => 0,
  })
  session.attach(world)
  const task = lab ? undefined : new TaskSession(world, { procedure: work })
  session.begin()
  const steps = work.stages.flatMap(({ steps }) => steps)
  const attempt = (id: string) => {
    const step = steps.find((step) => step.id === id)!
    doStep(world, session, step, piecesOf(work.materials, step.target))
  }
  const to = (id: string) => {
    for (const step of steps.slice(
      0,
      steps.findIndex((step) => step.id === id),
    ))
      if (!session.isDone(step.id)) attempt(step.id)
    expect(session.alarm, `before ${id}`).toBeFalsy()
  }
  const free = () => {
    if (world.held) world.perform(`put-back:${world.held}`)
  }
  /** Does something that no step asks for now. */
  const act = (target: string, action: string, property?: string, value?: string) => {
    free()
    world.pointAt(target)
    const next = world
      .actionsFor(target)
      .find(
        ({ deed }) =>
          deed.action === action && (!property || (deed.property === property && deed.value === value)),
      )
    expect(next, `${action} ${target}`).toBeDefined()
    world.perform(next!.id)
  }
  return { session, world, task, attempt, to, act, free, last: steps.at(-1)!.id }
}

describe('eyes at a battery', () => {
  it.each(['rest', 'key-on', 'battery-load', 'starter-load', 'starter-again'])(
    'stops %s in the lab without glasses',
    async (step) => {
      const { session, to, act, attempt } = await start('find-the-fault', 'it-only-clicks')
      to(step)
      act('glasses', 'place')
      attempt(step)
      expect(session.alarm?.name).toMatch(/without safety glasses/)
    },
  )

  it.each(['t-on', 't-battery', 't-starter', 't-mend'])(
    'stops %s in the test without glasses',
    async (step) => {
      const { task, to, act, attempt } = await start('find-the-fault', 'check-start-task')
      to(step)
      act('goggles', 'place')
      attempt(step)
      // The room keeps the charger from bare eyes as well, already when a hand reaches for it.
      if (step !== 't-mend') expect(task!.alarm?.name).toMatch(/without safety glasses/)
      expect(task!.passed).not.toContain(step)
    },
  )
})

describe('the lock on the breaker', () => {
  it.each(['see-dead', 'last-look'])(
    'has to be there at the end, also when it came off at %s',
    async (step) => {
      const { session, to, act, attempt, free, last } = await start('wire-a-light', 'prove-it-dead')
      to(step)
      act('lock', 'pick-up')
      free()
      to(last)
      attempt(last)
      expect(session.result).toBeFalsy()
      expect(session.isDone('lock-off')).toBe(false)
      attempt('lock-off')
      expect(session.result?.passed).toBe(true)
    },
  )

  it.each(
    ['window', 'door'].flatMap((outlet) => ['neutral', 'ground'].map((wire) => `${outlet}-outlet-${wire}`)),
  )('has to be there for %s', async (step) => {
    const { session, to, act, attempt } = await start('plan-and-wire-a-room', 'power-for-a-room')
    to(step)
    act('lock', 'pick-up')
    attempt(step)
    expect(session.alarm?.name).toBe('Working without your lock on the breaker')
  })

  it.each(
    ['left', 'right'].flatMap((outlet) => ['neutral', 'ground'].map((wire) => `${outlet}-outlet-${wire}`)),
  )('has to be there in the test for %s', async (step) => {
    const { task, to, act, attempt } = await start('plan-and-wire-a-room', 'check-outlets-task')
    to(step)
    act('lock', 'pick-up')
    attempt(step)
    expect(task!.alarm?.name).toBe('Working without your lock on the breaker')
  })
})

describe('a board that was left live', () => {
  it.each([
    ['wire-a-light', 'wire-an-outlet', 'meter-last'],
    ['wire-a-light', 'switch-a-light', 'meter-last'],
    ['wire-a-light', 'wire-to-plan', 'meter-last'],
    ['plan-and-wire-a-room', 'power-for-a-room', 'last-meter'],
    ['plan-and-wire-a-room', 'check-outlets-task', 'meter-last'],
  ])('is noticed in %s, %s', async (course, lab, last) => {
    const { session, task, to, act, attempt } = await start(course, lab)
    to(last)
    act('panel', 'switch-on')
    attempt(last)
    expect(session.isDone(last)).toBe(false)
    expect(session.result).toBeFalsy()
    if (task) expect(task.passed).not.toContain(last)
    act('panel', 'switch-off')
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })
})

describe('the wires of an outlet', () => {
  it.each(['silver', 'none'])(
    'are measured to ground at the window, with the bare wire on %s',
    async (screw) => {
      const { session, to, act, attempt } = await start('plan-and-wire-a-room', 'power-for-a-room')
      to('tighten')
      act('window-outlet', 'set', 'ground-to', screw)
      attempt('tighten')
      to('window-ground')
      attempt('window-ground')
      expect(session.isDone('window-ground')).toBe(false)
    },
  )

  it('have to be right at the end, too', async () => {
    const { session, task, to, act, attempt, last } = await start(
      'plan-and-wire-a-room',
      'check-outlets-task',
    )
    to(last)
    act('left-outlet', 'set', 'ground-to', 'none')
    attempt(last)
    expect(session.result).toBeFalsy()
    expect(task!.passed).not.toContain('left-outlet-ground')
  })

  it.each(['door-ground', 'holder-dead', 'door-still-live'])(
    'are not measured without glasses at %s',
    async (step) => {
      const { session, to, act, attempt } = await start('plan-and-wire-a-room', 'power-for-a-room')
      to(step)
      act('glasses', 'place')
      attempt(step)
      expect(session.alarm?.name).toBe('Near live parts without safety glasses')
    },
  )
})
