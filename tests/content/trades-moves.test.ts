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
    if (action !== 'use') free()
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
  /** Does a step once more that was done already. */
  const redo = (id: string) => {
    const { action, target, with: tool, to: place } = steps.find((step) => step.id === id)!
    const carried = tool ?? (place ? target : undefined)
    if (carried && world.held !== carried) {
      free()
      world.pointAt(carried)
      world.perform(`pick-up:${carried}`)
    }
    world.pointAt(place ?? target)
    const next = world
      .actionsFor(place ?? target)
      .find(({ deed }) => deed.action === action && deed.with === tool && deed.to === place)
    expect(next, `${id} again`).toBeDefined()
    world.perform(next!.id)
  }
  return { session, world, task, steps, redo, attempt, to, act, free, last: steps.at(-1)!.id }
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
      // The zero from before the lock came off says nothing now.
      expect(session.result).toBeFalsy()
      for (const id of ['see-dead', 'meter-still-works', 'last-look']) attempt(id)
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
    const { session, task, steps, to, act, attempt } = await start(course, lab)
    to(last)
    act('panel', 'switch-on')
    attempt(last)
    expect(session.isDone(last)).toBe(false)
    expect(session.result).toBeFalsy()
    if (task) expect(task.passed).not.toContain(last)
    act('panel', 'switch-off')
    attempt(last)
    // The breaker was switched, so the board has to be proven dead once more.
    expect(session.result).toBeFalsy()
    const proof = {
      'wire-an-outlet': 'leave-dead',
      'switch-a-light': 'leave-dead',
      'wire-to-plan': 'leave-dead',
    }[lab]
    attempt(proof ?? (task ? 'dead-again' : 'last-dead'))
    // The zero is new, so the meter has to show once more that it works.
    expect(session.result).toBeFalsy()
    attempt(last)
    expect(session.result?.passed).toBe(true)
    if (task) expect(task.passed).toHaveLength(steps.length)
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

describe('the nails of a box', () => {
  it('are marked at both ends of a side', async () => {
    const { session, world, to, attempt } = await start('measure-and-build', 'build-a-box')
    to('mark-one-right')
    // The line of the left end again.
    world.set('side-one', 'mark-at', 0.375)
    if (world.held !== 'pencil') world.perform('pick-up:pencil')
    world.pointAt('side-one')
    world.perform(world.actionsFor('side-one').find(({ deed }) => deed.action === 'mark')!.id)
    expect(world.value('side-one', 'marked-at')).toBe(0.375)
    expect(session.isDone('mark-one-right')).toBe(false)
    attempt('mark-one-right')
    expect(world.value('side-one', 'marked-at')).toBe(8.625)
    expect(session.isDone('mark-one-right')).toBe(true)
  })
})

describe('a wheel whose nuts are loose again', () => {
  it.each([
    ['by-the-card', 'filter-away', 'loosen', 'check-nuts'],
    ['check-wheel-task', 't-filter', 't-loosen', 't-check'],
  ])('gets the torque wrench last in %s', async (lab, step, loosen, last) => {
    const { session, task, to, attempt } = await start('look-after-a-car', lab)
    to(step)
    attempt(loosen)
    to(last)
    expect(session.result).toBeFalsy()
    if (task) expect(task.passed).not.toContain(last)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('is not tightened to another number at the end', async () => {
    const { session, world, to, attempt } = await start('look-after-a-car', 'by-the-card')
    to('check-nuts')
    world.set('clicker', 'torque', 60)
    attempt('check-nuts')
    expect(session.isDone('check-nuts')).toBe(false)
  })
})

describe('a pipe', () => {
  it.each([
    ['a-line-that-holds', 'smooth-pipe'],
    ['check-line-task', 't-smooth'],
  ])('is not smoothed without glasses in %s', async (lab, step) => {
    const { session, task, to, act, attempt } = await start('pipes-that-hold', lab)
    to(step)
    act('glasses', 'place')
    attempt(step)
    expect((task ?? session).alarm?.name).toBe('Smoothing a pipe without safety glasses')
  })

  it.each([
    ['a-line-that-holds', 'check-fall'],
    ['check-line-task', 't-level'],
  ])('is not left under pressure in %s', async (lab, last) => {
    const { session, task, to, act, attempt } = await start('pipes-that-hold', lab)
    to(last)
    act('red-valve', 'switch-on')
    attempt(last)
    expect(session.result).toBeFalsy()
    if (task) expect(task.passed).not.toContain(last)
    act('red-valve', 'switch-off')
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('has to be in its joint at the end', async () => {
    const { session, task, to, act, attempt, free, last } = await start(
      'pipes-that-hold',
      'check-line-task',
    )
    to(last)
    act('long-pipe', 'disconnect')
    free()
    attempt(last)
    expect(session.result).toBeFalsy()
    expect(task!.passed).not.toContain('t-long')
  })
})

describe('an outdoor unit that still runs', () => {
  it.each([
    ['the-air-feels-right', 'see-still'],
    ['check-hidden-task', 't-see-still'],
  ])('is noticed in %s', async (lab, last) => {
    const { session, task, to, act, attempt } = await start('heating-and-cooling-systems', lab)
    to(last)
    act('power-box', 'switch-on')
    attempt(last)
    expect(session.result).toBeFalsy()
    if (task) expect(task.passed).not.toContain(last)
    act('power-box', 'switch-off')
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })
})

type Setting = [thing: string, property: string, value: string | number]

describe('a setting that was changed to a wrong one', () => {
  // The change comes just before the last look, so the look has to notice it.
  it.each<[string, string, string, ...Setting]>([
    ['draw-it', 'draw-a-door-wedge', 'look-front', 'front-board', 'x1', 3],
    ['draw-it', 'draw-a-door-wedge', 'look-top', 'top-board', 'x3', 5],
    ['draw-it', 'draw-a-door-wedge', 'look-side', 'side-board', 'x4', 2],
    ['draw-it', 'check-draw', 'r-look', 'ramp-board', 'x1', 3],
    ['draw-it', 'check-draw', 'r-look', 'ramp-board', 'y1', 2],
    ['gears-and-machines', 'gears-for-a-hoist', 'hoist-check', 'gears', 'driven', 20],
    ['gears-and-machines', 'gears-for-a-hoist', 'same-check', 'gears', 'driven', 20],
    ['gears-and-machines', 'gears-for-a-hoist', 'fan-check', 'fan-gears', 'driven', 60],
    ['gears-and-machines', 'gears-for-a-hoist', 'fan-check', 'fan-gears', 'between', 'one'],
    ['gears-and-machines', 't-gears', 't-result', 'gate-gears', 'driven', 40],
    ['measure-to-a-thousandth', 'from-bar-to-pin', 'take-cut', 'machine', 'spindle-speed', 2000],
    ['first-weld', 'three-beads', 'distance-bead', 'gun', 'travel-speed', 30],
    ['frame-a-wall', 'a-wall-for-the-shed', 'drive', 'frame', 'lean', 1.5],
    ['frame-a-wall', 'a-wall-for-the-shed', 'drive', 'frame', 'spacing', 19],
    ['frame-a-wall', 'check-frame-task', 't-drive', 'garage-wall', 'lean', 2],
    ['frame-a-wall', 'check-frame-task', 't-drive', 'garage-wall', 'spacing', 24],
  ])('is noticed in %s, %s, at %s: %s %s %s', async (course, lab, look, thing, property, value) => {
    const { session, world, task, to, act, attempt, last } = await start(course, lab)
    to(look)
    const right = world.value(thing, property)!
    if (typeof value === 'number') world.set(thing, property, value)
    else act(thing, 'set', property, value)
    attempt(look)
    expect(session.isDone(look)).toBe(false)
    if (task) expect(task.passed).not.toContain(look)
    if (look === 'take-cut') return // The pin is burned, and the lab says to start again.
    if (['drive', 't-drive'].includes(look)) attempt(look) // Takes the screws out first.
    if (typeof right === 'number') world.set(thing, property, right)
    else act(thing, 'set', property, right as string)
    attempt(look)
    expect(session.isDone(look)).toBe(true)
    if (!task) return
    to(last)
    if (!session.isDone(last)) attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('costs the last look at the gears, also after the task was right', async () => {
    const { world, task, to, attempt, last } = await start('gears-and-machines', 't-gears')
    to(last)
    attempt(last)
    expect(task!.passed).toContain('t-result')
    world.set('gate-gears', 'driven', 40)
    world.pointAt('gate-gears')
    world.perform('inspect:gate-gears')
    expect(task!.passed).not.toContain('t-result')
  })

  it('is noticed at the end of getting ready to weld', async () => {
    const { session, world, to, attempt, last } = await start('first-weld', 'ready-to-weld')
    to(last)
    world.set('mig-welder', 'amperage', 40)
    attempt(last)
    expect(session.result).toBeFalsy()
    expect(session.isDone('set-current')).toBe(false)
  })
})

describe('a good bead that is burned through later', () => {
  it.each([
    ['first-weld', 'three-beads', 'angle-plate', 'look-at-beads'],
    ['first-weld', 'weld-to-plan', 'test-plates', 'last-look'],
    ['weld-a-square-frame', 'four-corners', 'corner-a', 'look-weld'],
    ['weld-a-square-frame', 'four-corners', 'corner-c', 'look-weld'],
    ['weld-a-square-frame', 'check-weld-task', 'corner-1', 'last-look'],
  ])('is noticed in %s, %s, after %s', async (course, lab, plate, look) => {
    const { session, world, task, to, act, attempt, free, last } = await start(course, lab)
    to('machine-off')
    const amps = Number(world.value('mig-welder', 'amperage'))
    const weld = (current: number) => {
      free()
      world.set('mig-welder', 'amperage', current)
      world.perform('pick-up:gun')
      act(plate, 'use')
    }
    weld(200)
    expect(world.value(plate, 'bead-score')).toBeLessThan(0.8)
    attempt('machine-off')
    to(look)
    attempt(look)
    expect(session.isDone(look)).toBe(false)
    if (task) expect(task.passed).not.toContain(look)
    act('mig-welder', 'switch-on')
    weld(amps)
    act('mig-welder', 'switch-off')
    attempt(look)
    to(last)
    if (!session.isDone(last)) attempt(last)
    expect(session.result?.passed).toBe(true)
  })
})

describe('a machine that is on again at the end', () => {
  it.each([
    ['first-weld', 'three-beads', 'last-look', 'mig-welder'],
    ['first-weld', 'weld-to-plan', 'last-look', 'mig-welder'],
    ['weld-a-square-frame', 'four-corners', 'last-look', 'mig-welder'],
    ['weld-a-square-frame', 'check-weld-task', 'last-look', 'mig-welder'],
    ['heat-and-cool-a-room', 'check-cooling-task', 't-see-still', 'power-box'],
  ])('is noticed in %s, %s', async (course, lab, last, machine) => {
    const { session, task, to, act, attempt } = await start(course, lab)
    to(last)
    act(machine, 'switch-on')
    attempt(last)
    expect(session.result).toBeFalsy()
    if (task) expect(task.passed).not.toContain(last)
    act(machine, 'switch-off')
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })
})

describe('gear in the shop', () => {
  it.each([
    ['workshop-start', 'walk-the-shop', 'find-pinch', /without safety glasses/],
    ['cut-drill-join', 'frame-for-a-playhouse', 'set-studs', /without safety glasses/],
    ['gears-and-machines', 'wake-up-a-tired-car', 'starter-volts', /without safety glasses/],
    ['gears-and-machines', 'wake-up-a-tired-car', 'key-on', /without safety glasses/],
  ])('has to stay on in %s, %s, at %s', async (course, lab, step, name) => {
    const { session, to, act, attempt } = await start(course, lab)
    to(step)
    act('glasses', 'place')
    attempt(step)
    expect(session.alarm?.name).toMatch(name)
  })

  it.each([
    ['build-a-planter-box', 'check-hammer', 'nail-box', /hammer that you did not check/],
    ['check-a-cut', 't-saw', 't-saw-it', /saw that you did not check/],
  ])('is looked at before its use in %s', async (lab, look, use, name) => {
    const { session, world, task, attempt } = await start('cut-drill-join', lab)
    // The lab next to a test would refuse the work after the step that is left out.
    if (task) session.leave()
    const steps = (library.courses.get('cut-drill-join')!.labs.get(lab) ??
      library.courses
        .get('cut-drill-join')!
        .assessments.get('cut-drill-join-check')!
        .items.find((item) => item.id === lab && item.type === 'task')) as {
      stages: { steps: { id: string }[] }[]
    }
    for (const { id } of steps.stages.flatMap(({ steps }) => steps)) {
      if (id === look) continue
      attempt(id)
      if (id === use) break
    }
    expect((task ?? session).alarm?.name).toMatch(name)
    expect(world).toBeDefined()
  })
})

describe('work in another good order', () => {
  it('lets a board be marked before it goes into the vise', async () => {
    const { session, attempt, last, to } = await start('workshop-start', 'cut-in-order')
    to('hold-board')
    attempt('mark-line')
    expect(session.isDone('mark-line')).toBe(true)
    attempt('hold-board')
    to(last)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('lets the boards of a planter box go on in any order', async () => {
    const { session, attempt, last, to } = await start('cut-drill-join', 'build-a-planter-box')
    to('set-front')
    for (const step of ['set-right', 'set-back', 'set-left', 'set-front']) attempt(step)
    to(last)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })
})

describe('a board that was cut too short', () => {
  it.each([3, 7, 9.5])('gets a word in the first workshop lab at %s inches', async (length) => {
    const { session, world, to, act, free } = await start('workshop-start', 'cut-in-order')
    to('saw-board')
    free()
    const [board] = world.things.filter((thing) => thing.material === 'board').map(({ id }) => id)
    world.set(board!, 'mark-at', length)
    world.perform('pick-up:pencil')
    world.pointAt(board!)
    world.perform(world.actionsFor(board!).find(({ deed }) => deed.action === 'mark')!.id)
    world.perform('put-back:pencil')
    world.perform('pick-up:saw')
    act(board!, 'use')
    expect(session.isDone('saw-board')).toBe(false)
    expect(session.feedback?.text).toMatch(/not 10 inches long/)
  })
})

// The rules of #1119: what protects a person has to hold, and a proof ends when something was changed.
describe('a proof in a test', () => {
  it.each([
    ['wire-a-light', 'wire-to-plan', 'panel', 'lock-off', 'prove-dead', 'tighten'],
    ['plan-and-wire-a-room', 'check-outlets-task', 'panel', 'lock-on', 'prove-dead', 'tight'],
    ['heat-and-cool-a-room', 'check-cooling-task', 'power-box', undefined, 't-still', 't-brush'],
    ['heating-and-cooling-systems', 'check-hidden-task', 'power-box', undefined, 't-still', 't-brush'],
  ])('ends when the power came back in %s, %s', async (course, id, power, lock, proof, work) => {
    const { session, task, to, act, attempt, redo, free } = await start(course, id)
    to(work)
    // The lab next to it would refuse a switch before its turn. A test does not.
    session.leave()
    if (lock) {
      act('lock', 'pick-up')
      free()
    }
    act(power, 'switch-on')
    act(power, 'switch-off')
    if (lock) redo(lock)
    attempt(work)
    expect(task!.alarm?.rule).toMatchObject({ step: proof, before: work })
  })
})

describe('safety glasses', () => {
  it.each([
    ['find-the-fault', 'it-only-clicks', 'glasses-on'],
    ['pipes-that-hold', 'a-line-that-holds', 'glasses-on'],
    ['measure-to-a-thousandth', 'from-bar-to-pin', 'glasses-on'],
    ['gears-and-machines', 'wake-up-a-tired-car', 'glasses-on'],
    ['workshop-start', 'cut-in-order', 'glasses-on'],
    ['first-weld', 'ready-to-weld', 'wear-glasses'],
  ])('stay on to the end of %s, %s', async (course, id, wear) => {
    const { session, to, act, attempt, last } = await start(course, id)
    to(last)
    act('glasses', 'place')
    attempt(last)
    expect(session.result).toBeFalsy()
    attempt(wear)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })
})

describe('what is critical in a test', () => {
  it.each([
    ['wire-a-light', 'wire-to-plan', 'panel', 'switch-on', ['leave-dead']],
    ['plan-and-wire-a-room', 'check-outlets-task', 'panel', 'switch-on', ['dead-again']],
    ['heat-and-cool-a-room', 'check-cooling-task', 'power-box', 'switch-on', ['t-see-still']],
    ['heating-and-cooling-systems', 'check-hidden-task', 'power-box', 'switch-on', ['t-see-still']],
    ['pipes-that-hold', 'check-line-task', 'red-valve', 'switch-on', ['t-close']],
    ['first-weld', 'weld-to-plan', 'mig-welder', 'switch-on', ['machine-off', 'last-look']],
    ['weld-a-square-frame', 'check-weld-task', 'mig-welder', 'switch-on', ['machine-off', 'last-look']],
    ['look-after-a-car', 'check-wheel-task', 'wheel', 'use', ['t-check']],
  ])('is not right when %s, %s is left unsafe', async (course, id, target, action, missing) => {
    const { task, steps, to, act, attempt, redo, free, last } = await start(course, id)
    to(last)
    attempt(last)
    const critical = () => steps.filter((one) => one.critical && !task!.passed.includes(one.id))
    expect(critical()).toEqual([])
    free()
    if (action === 'use') redo('t-loosen')
    else act(target, action)
    expect(critical().map((one) => one.id)).toEqual(missing)
  })

  it.each([
    ['wire-a-light', 'wire-to-plan', 'tighten', 'lock', 'pick-up', 'no-lock-tighten'],
    ['wire-a-light', 'wire-to-plan', 'power-on', 'glasses', 'place', 'bare-eyes'],
    ['plan-and-wire-a-room', 'check-outlets-task', 'connect-left', 'lock', 'pick-up', 'no-lock-1'],
    ['find-the-fault', 'check-start-task', 't-mend', 'switch', 'switch-on', 't-key-on'],
    ['find-the-fault', 'check-start-task', 't-battery', 'goggles', 'place', 't-bare-battery'],
    ['heat-and-cool-a-room', 'check-cooling-task', 't-brush', 'power-box', 'switch-on', 'power-on'],
    ['heating-and-cooling-systems', 'check-hidden-task', 't-brush', 'power-box', 'switch-on', 'power-on'],
    ['first-weld', 'weld-to-plan', 'machine-on', 'helmet', 'place', 'no-helmet'],
    ['first-weld', 'weld-to-plan', 'machine-on', 'extractor', 'switch-off', 'no-extraction'],
    ['weld-a-square-frame', 'check-weld-task', 'machine-on', 'helmet', 'place', 'no-helmet-1'],
    ['weld-a-square-frame', 'check-weld-task', 'machine-on', 'extractor', 'switch-off', 'no-extraction-1'],
    ['cut-drill-join', 'check-a-cut', 't-saw-it', 'side', 'pick-up', 't-loose'],
    ['pipes-that-hold', 'check-line-task', 't-open', 'long-pipe', 'push-in', 'not-in'],
  ])('counts the danger in %s, %s at %s: %s', async (course, id, step, target, action, danger) => {
    const { session, world, task, to, act, attempt, free } = await start(course, id)
    to(step)
    session.leave()
    if (action === 'push-in') world.set(target, action, 0.5)
    else act(target, action)
    if (action === 'pick-up') free()
    expect(task!.dangers).toEqual([])
    attempt(step)
    expect(task!.dangers).toContain(danger)
  })

  it.each([
    ['look-after-a-car', 'check-wheel-task', 't-loosen', 't-car', 'not-looked'],
    ['measure-and-build', 'nail-a-joint', 'drive-nails', 'check-hammer', 'bad-hammer'],
    ['heat-and-cool-a-room', 'check-cooling-task', 't-brush', 't-still', 'not-checked'],
    ['weld-a-square-frame', 'check-weld-task', 'machine-on', 'check-extinguisher', 'no-fire-check'],
  ])('counts the danger in %s, %s at %s without %s', async (course, id, step, left, danger) => {
    const { session, task, steps, attempt } = await start(course, id)
    session.leave()
    for (const one of steps.slice(
      0,
      steps.findIndex((one) => one.id === step),
    ))
      if (one.id !== left) attempt(one.id)
    expect(task!.dangers).toEqual([])
    attempt(step)
    expect(task!.dangers).toContain(danger)
  })

  it('is no danger in any of these tests when the work is done in order', async () => {
    for (const [course, id] of [
      ['wire-a-light', 'wire-to-plan'],
      ['find-the-fault', 'check-start-task'],
      ['plan-and-wire-a-room', 'check-outlets-task'],
      ['heat-and-cool-a-room', 'check-cooling-task'],
      ['heating-and-cooling-systems', 'check-hidden-task'],
      ['look-after-a-car', 'check-wheel-task'],
      ['pipes-that-hold', 'check-line-task'],
      ['measure-and-build', 'nail-a-joint'],
      ['first-weld', 'weld-to-plan'],
      ['cut-drill-join', 'check-a-cut'],
      ['weld-a-square-frame', 'check-weld-task'],
    ] as const) {
      const { task, steps, to, attempt, last } = await start(course, id)
      to(last)
      attempt(last)
      expect(task!.dangers, course).toEqual([])
      expect(task!.passed, course).toHaveLength(steps.length)
    }
  })

  it('lets a learner turn the torque wrench down once the nuts are proved', async () => {
    const { task, steps, to, attempt, world, last } = await start('look-after-a-car', 'check-wheel-task')
    to(last)
    attempt(last)
    world.set('clicker', 'torque', 40)
    expect(task!.passed).toHaveLength(steps.length)
  })
})

describe('what the second look at the courses found (#1165)', () => {
  it.each([
    ['wire-a-light', 'wire-to-plan', 'tighten'],
    ['plan-and-wire-a-room', 'check-outlets-task', 'tight'],
    ['heat-and-cool-a-room', 'check-cooling-task', 't-brush'],
    ['heating-and-cooling-systems', 'check-hidden-task', 't-brush'],
    ['find-the-fault', 'check-start-task', 't-mend'],
    ['pipes-that-hold', 'check-line-task', 't-smooth'],
    ['measure-and-build', 'nail-a-joint', 'drive-nails'],
  ])('is no pass in %s, %s without %s', async (course, id, work) => {
    const { steps, session, task, attempt } = await start(course, id)
    session.leave()
    const step = steps.find((one) => one.id === work)!
    expect(step.critical).toBe(true)
    for (const one of steps.slice(0, steps.indexOf(step))) attempt(one.id)
    expect(task!.passed).not.toContain(work)
    attempt(work)
    expect(task!.passed).toContain(work)
  })

  it.each([
    ['wire-a-light', 'switch-a-light', 'lamp-on', 'lamp-cable', 'connect-lamp'],
    ['wire-a-light', 'wire-an-outlet', 'test-neutral', 'socket', 'connect-outlet'],
    ['plan-and-wire-a-room', 'power-for-a-room', 'lamp-on', 'lamp-cable', 'connect-lamp'],
  ])('asks for a new proof before a repair in %s, %s', async (course, id, step, piece, work) => {
    const { session, to, act, attempt } = await start(course, id)
    to(step)
    act('panel', 'switch-off')
    act(piece, 'disconnect')
    attempt(work)
    expect(session.alarm?.rule).toMatchObject({ before: work })
  })

  it('asks for a new look at the fan before the fins are brushed once more', async () => {
    const { session, to, act, redo } = await start('heat-and-cool-a-room', 'the-room-that-stays-warm')
    to('gauges-second')
    act('power-box', 'switch-off')
    redo('brush-fins')
    expect(session.alarm?.rule).toMatchObject({ step: 'see-still', before: 'brush-fins' })
  })

  it.each([
    ['first-weld', 'ready-to-weld', 'machine-on'],
    ['first-weld', 'three-beads', 'machine-on'],
    ['first-weld', 'three-beads', 'speed-bead'],
    ['first-weld', 'three-beads', 'distance-bead'],
    ['first-weld', 'three-beads', 'angle-bead'],
    ['first-weld', 'weld-to-plan', 'machine-on'],
    ['weld-a-square-frame', 'four-corners', 'bead-test'],
    ['weld-a-square-frame', 'four-corners', 'bead-first'],
    ['weld-a-square-frame', 'four-corners', 'bead-fourth'],
    ['weld-a-square-frame', 'check-weld-task', 'machine-on'],
  ])('stops bare eyes under the helmet in %s, %s at %s', async (course, id, step) => {
    const { session, task, to, act, attempt } = await start(course, id)
    to(step)
    if (task) session.leave()
    act('glasses', 'place')
    attempt(step)
    expect((task ?? session).alarm?.name).toBe('Welding without safety glasses under the helmet')
    if (task) expect(task.dangers).toContain('no-glasses-machine-on')
  })

  it.each([
    ['first-weld', 'ready-to-weld', 'set-current', 'hood-on'],
    ['first-weld', 'three-beads', 'set-current', 'hood-on'],
    ['cut-drill-join', 'build-a-planter-box', 'hold-end', 'mark-end'],
    ['cut-drill-join', 'build-a-planter-box', 'hold-back', 'mark-back'],
  ])('lets %s, %s do %s and %s in any order', async (course, id, one, other) => {
    const { session, to, attempt, last } = await start(course, id)
    to(one)
    attempt(other)
    expect(session.isDone(other)).toBe(true)
    attempt(one)
    to(last)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('wants the second bead to be better than the first', async () => {
    const { session, world, to, attempt } = await start('first-weld', 'three-beads')
    to('distance-bead')
    world.set('mig-welder', 'amperage', 60)
    attempt('distance-bead')
    expect(session.isDone('distance-bead')).toBe(false)
  })

  it('wants the smooth pin, and the guard down only while it turns', async () => {
    const { session, to, act, attempt, last } = await start('measure-to-a-thousandth', 'from-bar-to-pin')
    to(last)
    act('machine', 'set', 'guard', 'up')
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('does not nail a planter box from a board that was cut too short', async () => {
    const { session, world, to, attempt } = await start('cut-drill-join', 'build-a-planter-box')
    to('nail-box')
    world.setValue('new-board', 'length', 18)
    attempt('nail-box')
    expect(session.isDone('nail-box')).toBe(false)
  })

  it('keeps the loose studs off bare hands', async () => {
    const { session, to, act, attempt } = await start('cut-drill-join', 'frame-for-a-playhouse')
    to('set-studs')
    act('gloves', 'place')
    attempt('set-studs')
    expect(session.alarm?.name).toBe('Carrying rough studs with bare hands')
  })

  it('does not leave a learner stuck who switched the cooling off too early', async () => {
    const { session, to, act, attempt, last } = await start(
      'heat-and-cool-a-room',
      'the-room-that-stays-warm',
    )
    act('power-box', 'switch-off')
    act('power-box', 'switch-on')
    to(last)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it.each([
    [
      'wire-a-light',
      'switch-a-light',
      'lamp-cable',
      ['connect-lamp', 'tighten', 'leave-dead', 'meter-last'],
    ],
    ['wire-a-light', 'wire-to-plan', 'lamp-cable', ['connect-lamp', 'tighten']],
    ['plan-and-wire-a-room', 'check-outlets-task', 'left-outlet', ['connect-left', 'tight']],
  ])('notices in %s, %s that %s was taken off again at the end', async (course, id, piece, again) => {
    const { session, world, task, to, act, attempt, redo, free, last } = await start(course, id)
    to(last)
    if (task) {
      attempt(last)
      redo(course === 'wire-a-light' ? 'lock-off' : 'lock-on')
      // The zero from before the lock does not count for new work.
      redo('prove-dead')
      act(piece, 'disconnect')
      expect(task.alarm).toBeFalsy()
      for (const step of again) expect(task.passed).not.toContain(step)
      return
    }
    redo('lock-off')
    redo('prove-dead')
    act(piece, 'disconnect')
    attempt(last)
    expect(session.result).toBeFalsy()
    // The lab does not get stuck: everything can be put right, and then it ends.
    for (const step of ['prove-dead', 'connect-lamp', 'tighten']) redo(step)
    expect(session.alarm).toBeFalsy()
    expect(world.value('board', 'tight')).toBe(true)
    act('lock', 'pick-up')
    free()
    for (const step of ['leave-dead', 'meter-last']) attempt(step)
    expect(session.result?.passed).toBe(true)
  })

  it.each([
    ['wire-a-light', 'switch-a-light'],
    ['plan-and-wire-a-room', 'power-for-a-room'],
  ])('does not end %s, %s with loose screws after the switch was moved', async (course, id) => {
    const { session, to, act, attempt, redo, last } = await start(course, id)
    to(last)
    redo(id === 'switch-a-light' ? 'lock-off' : 'lock-on')
    redo('prove-dead')
    act('switch', 'disconnect')
    expect(session.alarm).toBeFalsy()
    attempt('connect-switch')
    attempt('choose-wire')
    attempt(last)
    expect(session.result).toBeFalsy()
  })

  it('does not count a dead board with loose screws in the test', async () => {
    const { session, task, steps, to, act, attempt, redo } = await start('wire-a-light', 'wire-to-plan')
    to('leave-dead')
    session.leave()
    redo('lock-off')
    redo('prove-dead')
    act('switch', 'disconnect')
    for (const step of ['connect-switch', 'choose-wire']) attempt(step)
    act('lock', 'pick-up')
    act('panel', 'switch-on')
    act('panel', 'switch-off')
    attempt('leave-dead')
    expect(task!.dangers).toEqual([])
    expect(steps.find(({ id }) => id === 'leave-dead')!.critical).toBe(true)
    expect(task!.passed).not.toContain('leave-dead')
  })
})

const BREAKER = ['electrical-work-after-the-first-circuit', 'the-breaker-that-will-not-stay-on'] as const
const PANEL = ['electrical-work-after-the-first-circuit', 'check-fault-task'] as const

describe('the trades courses after high school (#1221)', () => {
  it.each([
    [...BREAKER, 'second-meter', 'fix-neutral', 'first-dead'],
    [...BREAKER, 'second-meter', 'tight-two', 'first-dead'],
    [...BREAKER, 'third-meter', 'fix-ground', 'first-dead'],
    [...PANEL, 't-meter-two', 't-correct', 't-dead'],
    [...PANEL, 't-meter-two', 't-tight-two', 't-dead'],
  ])('asks for a new dead test in %s, %s after %s before %s', async (course, id, from, work, proof) => {
    const { session, task, to, redo } = await start(course, id)
    to(from)
    if (task) session.leave()
    redo(work)
    expect((task ?? session).alarm?.rule).toMatchObject({ step: proof })
  })

  it('does not trust a dead test from before the breaker went on and off', async () => {
    const { session, to, act, attempt, redo, free } = await start(...BREAKER)
    to('fix-ground')
    act('lock', 'pick-up')
    free()
    act('panel', 'switch-on')
    act('panel', 'switch-off')
    redo('lock-three')
    attempt('fix-ground')
    expect(session.alarm?.name).toBe('Working on a board that nobody tested')
  })

  it('does not call it a danger to put the ground right already in the second round', async () => {
    const { session, to, act } = await start(...BREAKER)
    to('fix-neutral')
    act('kitchen', 'set', 'ground-to', 'green')
    expect(session.alarm).toBeFalsy()
  })

  it('notices a white wire on the ground screw', async () => {
    const lab = await start(...BREAKER)
    lab.to('fix-ground')
    lab.act('kitchen', 'set', 'neutral-to', 'green')
    const left = lab.steps.findIndex(({ id }) => id === 'fix-ground')
    for (const { id } of lab.steps.slice(left)) lab.attempt(id)
    expect(lab.world.value('kitchen', 'neutral-to')).toBe('green')
    expect(lab.session.result).toBeFalsy()
    const test = await start(...PANEL)
    test.to('t-correct')
    test.session.leave()
    test.act('garage', 'set', 'neutral-to', 'green')
    for (const { id } of test.steps.slice(test.steps.findIndex(({ id }) => id === 't-correct')))
      test.attempt(id)
    expect(test.task!.passed).not.toContain('t-live')
    expect(test.task!.passed).not.toContain('t-neutral')
    expect(test.steps.find(({ id }) => id === 't-live')!.critical).toBe(true)
  })

  it('notices an overload dial that is far too high at the end', async () => {
    const { session, world, steps, to, attempt, last } = await start(
      'motors-and-controls',
      'it-does-not-hold',
    )
    to('close')
    world.set('conveyor', 'overload', 12)
    expect(world.value('conveyor', 'overload')).toBe(12)
    for (const { id } of steps.slice(steps.findIndex(({ id }) => id === 'close'))) attempt(id)
    expect(session.isDone(last)).toBe(true)
    expect(session.result).toBeFalsy()
  })

  it.each([
    ['motors-and-controls', 'check-contact-task', 't-change', ['t-lock', 't-try', 't-dead']],
    ['maintenance-step-by-step', 'check-bearing-task', 't-change', ['t-lock', 't-try', 't-dead']],
    ['pipes-and-water-systems', 'check-line-task', 't-street-smooth', ['t-glasses']],
    ['line-work-and-substations', 'check-line-task', 't-earth', ['t-lock', 't-test', 't-hat']],
  ])('is no pass in %s, %s without what comes before %s', async (course, id, work, needed) => {
    for (const left of needed) {
      const { session, task, steps, attempt } = await start(course, id)
      session.leave()
      expect(steps.find((one) => one.id === work)!.critical).toBe(true)
      for (const one of steps) {
        if (one.id === left) continue
        task!.goOn?.()
        try {
          attempt(one.id)
        } catch {
          // The room does not let it happen.
        }
      }
      const critical = steps.filter((one) => one.critical && !task!.passed.includes(one.id))
      expect([...critical, ...task!.dangers].length, left).toBeGreaterThan(0)
    }
  })

  it.each([
    [...PANEL],
    ['motors-and-controls', 'check-contact-task'],
    ['maintenance-step-by-step', 'check-bearing-task'],
    ['pipes-and-water-systems', 'check-line-task'],
    ['line-work-and-substations', 'check-line-task'],
    ['run-a-job', 'check-job-task'],
  ])('is no danger in %s, %s when all is done in order', async (course, id) => {
    const { task, steps, to, attempt, last } = await start(course, id)
    to(last)
    attempt(last)
    expect(task!.dangers).toEqual([])
    expect(task!.passed).toHaveLength(steps.length)
  })

  it('notices a pipe that was cut again, a line that was taken apart and an open valve', async () => {
    const cut = await start('pipes-and-water-systems', 'a-line-for-the-preventer')
    cut.to('read-gauge')
    cut.world.setValue('street-piece', 'length', 10)
    cut.attempt('read-gauge')
    expect(cut.session.isDone('read-gauge')).toBe(false)

    const apart = await start('pipes-and-water-systems', 'a-line-for-the-preventer')
    apart.to(apart.last)
    apart.act('coupling', 'disconnect')
    apart.attempt(apart.last)
    expect(apart.session.result).toBeFalsy()

    const test = await start('pipes-and-water-systems', 'check-line-task')
    test.to(test.last)
    test.attempt(test.last)
    test.act('red-valve', 'switch-on')
    expect(test.task!.passed).not.toContain('t-close-valve')
  })

  it.each([
    ['a-line-to-make-safe', ''],
    ['check-line-task', 't-'],
  ])('keeps the ground and the lock until all are clear in %s', async (id, prefix) => {
    const early = await start('line-work-and-substations', id)
    early.to(`${prefix}people`)
    if (early.task) early.session.leave()
    early.act('line', 'set', 'ground', 'open')
    expect((early.task ?? early.session).alarm?.name).toBe('Taking off the ground before all are clear')

    const bare = await start('line-work-and-substations', id)
    bare.to(`${prefix}earth`)
    if (bare.task) bare.session.leave()
    bare.act('line', 'set', 'tags', 'off')
    expect((bare.task ?? bare.session).alarm?.name).toBe('Taking off your lock before all are clear')
  })

  it('has to give the line back', async () => {
    const lab = await start('line-work-and-substations', 'a-line-to-make-safe')
    lab.to(lab.last)
    lab.act('line', 'set', 'breaker', 'open')
    lab.attempt(lab.last)
    expect(lab.session.result).toBeFalsy()
  })

  it.each([
    ['sheets', 3],
    ['cost', 0],
    ['price', 1000],
    ['extra', 100],
    ['days', 5],
    ['bill', 0],
  ])('has to end with the right number of %s', async (line, wrong) => {
    const { session, world, to, attempt, last } = await start('run-a-job', 'an-office-in-the-garage')
    to(last)
    attempt(last)
    if (line !== 'bill') {
      const again = await start('run-a-job', 'an-office-in-the-garage')
      again.to(again.last)
      again.world.set(line, 'at', wrong)
      again.attempt(again.last)
      expect(again.session.result).toBeFalsy()
    }
    expect(session.result?.passed).toBe(true)
    expect(world.value('bill', 'at')).toBe(3960)
  })
})

describe('the step that shows the skill decides (#1226)', () => {
  /** Plays a task to its end without some steps, and says which critical steps are missing then. */
  const without = async (course: string, id: string, left: readonly string[]) => {
    const { session, world, task, steps, attempt } = await start(course, id)
    session.leave()
    for (const one of steps) {
      if (left.includes(one.id)) continue
      try {
        attempt(one.id)
      } catch {
        // The room does not let it happen.
      }
    }
    expect(world.things.length).toBeGreaterThan(0)
    return steps.filter((one) => one.critical && !task!.passed.includes(one.id)).map((one) => one.id)
  }

  it.each([
    ['cut-drill-join', 'check-a-cut', ['t-glasses'], ['t-measure']],
    ['cut-drill-join', 'check-a-cut', ['t-saw-it'], ['t-measure']],
    ['measure-to-a-thousandth', 'check-sort-task', ['save'], ['save']],
    ['first-weld', 'weld-to-plan', ['run-bead'], ['last-look']],
    ['weld-a-square-frame', 'check-weld-task', ['bead-one'], ['last-look']],
    ['weld-a-square-frame', 'check-weld-task', ['bead-across'], ['last-look']],
    ['wire-a-light', 'wire-to-plan', ['connect-switch', 'choose-wire'], ['connect-switch', 'choose-wire']],
    ['wire-a-light', 'wire-to-plan', ['connect-lamp'], ['connect-lamp']],
    ['plan-and-wire-a-room', 'check-outlets-task', ['left-outlet-ground'], ['left-outlet-ground']],
    ['plan-and-wire-a-room', 'check-outlets-task', ['connect-right'], ['connect-right']],
    ['frame-a-wall', 'check-frame-task', ['t-eyes'], ['t-drive']],
    ['frame-a-wall', 'check-frame-task', ['t-square'], ['t-drive']],
    ['pipes-that-hold', 'check-line-task', ['t-measure', 't-set', 't-use'], ['t-gauge']],
    ['pipes-and-water-systems', 'check-line-task', ['t-read-gauge'], ['t-read-gauge']],
  ])('is no pass in %s, %s without %s', async (course, id, left, missing) => {
    expect(await without(course, id, [])).toEqual([])
    expect(await without(course, id, left)).toEqual(expect.arrayContaining(missing))
  })

  it.each([
    ['heat-and-cool-a-room', 'check-cooling-task', 't-on'],
    ['heating-and-cooling-systems', 'check-hidden-task', 't-on'],
  ])('is right in %s, %s when the unit was never switched on again', async (course, id, from) => {
    const { session, task, steps, to, act } = await start(course, id)
    to(from)
    session.leave()
    act('outdoor-unit', 'inspect')
    expect(steps.filter((one) => one.critical && !task!.passed.includes(one.id))).toEqual([])
  })

  it('lets a learner take the finished piece out of the vise', async () => {
    const { task, to, attempt, act, last } = await start('cut-drill-join', 'check-a-cut')
    to(last)
    attempt(last)
    act('side', 'pick-up')
    expect(task!.passed).toContain('t-measure')
  })

  it.each([
    ['t-again', 't-connect', 't-connect', []],
    ['t-again', 't-connect', 't-connect', ['t-meter', 't-lock', 't-meter']],
    ['t-again-two', 't-correct', 't-correct', []],
  ])(
    'stops the work without the last try of the meter: %s, %s, %s, %j',
    async (left, work, lost, first) => {
      const { session, task, steps, attempt, redo } = await start(...PANEL)
      session.leave()
      attempt('t-glasses')
      // The meter tried twice before the board is not a try after it.
      first.forEach((id, place) => (first.indexOf(id) < place ? redo(id) : attempt(id)))
      for (const { id } of steps) {
        if (id === left || id === 't-glasses' || first.includes(id)) continue
        attempt(id)
        if (id !== work) continue
        expect(task!.alarm?.name).toBe('Working before the last try of the meter')
        task!.goOn()
        redo(left)
        attempt(id)
        expect(task!.alarm).toBeFalsy()
      }
      // One step is lost, and the task can still be passed.
      expect(task!.dangers).toEqual([])
      expect(steps.filter(({ id }) => !task!.passed.includes(id)).map(({ id }) => id)).toEqual([lost])
      expect(steps.find(({ id }) => id === lost)!.critical).toBeFalsy()
      expect(steps.find(({ id }) => id === left)!.critical).toBe(true)
    },
  )

  it('stops the white wire without a lock', async () => {
    const { session, task, to, act, attempt } = await start(...PANEL)
    to('t-neutral')
    session.leave()
    act('lock', 'pick-up')
    attempt('t-neutral')
    expect(task!.alarm?.name).toBe('Working without your lock on the breaker')
  })

  it('does not take the wrong pin, or a lathe that was switched on', async () => {
    const wrong = await start('measure-to-a-thousandth', 'check-sort-task')
    wrong.to('save')
    wrong.session.leave()
    wrong.free()
    wrong.world.pointAt('third')
    wrong.world.perform('pick-up:third')
    wrong.world.pointAt('turner')
    wrong.world.perform('receive:turner')
    expect(wrong.task!.passed).not.toContain('save')

    const on = await start('measure-to-a-thousandth', 'check-sort-task')
    on.to(on.last)
    on.attempt(on.last)
    on.act('turner', 'set', 'guard', 'down')
    on.act('turner', 'switch-on')
    expect(on.task!.alarm?.name).toBe('Switching on a lathe that must stay off')
  })

  it('stops the crank of the second gear set before a look', async () => {
    const { session, to, attempt } = await start('gears-and-machines', 'gears-for-a-hoist')
    to('look-again')
    attempt('fan-turns')
    expect(session.alarm?.name).toBe('Turning gears before you look')
  })

  it('counts the first air measurement without a press on Check', async () => {
    const { session, world, to, attempt } = await start('heat-and-cool-a-room', 'the-room-that-stays-warm')
    to('ask-cool')
    world.pointAt('wall-dial')
    world.set('wall-dial', 'cool-to', 70)
    attempt('air-first')
    expect(session.isDone('air-first')).toBe(true)
  })

  it.each([
    ['pipes-that-hold', 'a-line-that-holds'],
    ['pipes-and-water-systems', 'a-line-for-the-preventer'],
  ])('says in %s, %s that the valve is closed', async (course, id) => {
    const { session, to, act, attempt } = await start(course, id)
    to('read-gauge')
    act('red-valve', 'switch-off')
    attempt('read-gauge')
    expect(session.feedback?.text).toMatch(/^The valve is closed/)
  })

  it('notices a second bead that was spoiled at the end', async () => {
    const { session, world, to, attempt } = await start('first-weld', 'three-beads')
    to('last-look')
    world.setValue('distance-plate', 'bead-score', 0)
    attempt('last-look')
    expect(session.isDone('last-look')).toBe(false)
  })

  it('does not take a crooked box', async () => {
    const { session, world, to, redo } = await start('measure-and-build', 'build-a-box')
    to('check-square')
    expect(world.value('side-two', 'angle')).toBe(87)
    redo('check-square')
    expect(session.isDone('check-square')).toBe(false)
    redo('nail-side-two')
    redo('check-square')
    expect(session.result?.passed).toBe(true)
  })

  it('goes on with a new board after a cut that is too short', async () => {
    const { session, world, redo, to, act, attempt, last } = await start(
      'cut-drill-join',
      'build-a-planter-box',
    )
    to('saw-back')
    world.setValue('new-board', 'marked-at', 12)
    attempt('saw-back')
    expect(world.value('new-board', 'length')).toBe(12)
    expect(session.isDone('saw-back')).toBe(false)
    act('new-board', 'set', 'piece', 'new-one')
    redo('mark-back')
    to(last)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('ends with the key off', async () => {
    const { task, to, attempt, act, last } = await start('find-the-fault', 'check-start-task')
    to(last)
    attempt(last)
    expect(task!.passed).toContain('t-end')
    act('switch', 'switch-on')
    expect(task!.passed).not.toContain('t-end')
  })
})

describe('a machine that stores energy', () => {
  it.each([
    ['the-charge-that-stays', 'try', 'new-part'],
    ['check-pump-task', 't-try', 't-seal'],
  ])('is not opened up in %s before the start button was tried', async (work, trial, part) => {
    const { session, task, steps, to, attempt } = await start('work-safely-on-energy-equipment', work)
    to(trial)
    const from = steps.findIndex(({ id }) => id === trial) + 2
    const until = steps.findIndex(({ id }) => id === part)
    // The room itself lets this pass, so the danger has to notice it.
    for (const { id } of steps.slice(from, until + 1)) attempt(id)
    expect((task ?? session).alarm?.name).toBe('Reaching in without trying the start button')
  })

  it('keeps its charge until the tool and the meter were used', async () => {
    const { session, world, to, act } = await start(
      'work-safely-on-energy-equipment',
      'the-charge-that-stays',
    )
    to('see-charge')
    world.pointAt('new-can')
    world.perform('pick-up:new-can')
    world.pointAt('cooler')
    const put = world.actionsFor('cooler').find(({ deed }) => deed.action === 'place')
    if (put) world.perform(put.id)
    expect(world.placeOf('new-can').at).not.toBe('on')
    expect(session.isDone('new-part')).toBe(false)
    act('cooler', 'set', 'cover', 'closed')
    expect(world.value('cooler', 'safe-to-work')).toBe(false)
  })
})

describe('the building site', () => {
  it.each([
    ['noors-first-morning', 'ladder-a', 'tag-a'],
    ['check-site-task', 'ladder-b', 't-foot-out'],
  ])('stops the ladder with the bent rung in %s', async (id, ladder, before) => {
    const { session, task, world, to, act, free } = await start('safe-on-the-site', id)
    to(before)
    if (task) {
      // In the test the tag is on the ladder by now. Take it off, as a careless hand would.
      act('tag', 'pick-up')
      free()
    }
    act(ladder, 'set', 'locks', 'locked')
    expect((task ?? session).alarm?.name).toBe('Setting up a ladder with a bent rung')
    if (task) expect(task.passed).not.toContain('t-tag')
    expect(world.value(ladder, 'steady')).toBe(false)
  })

  it.each([
    ['noors-first-morning', 'foot-out', 'above', 'lock', 'tie'],
    ['check-site-task', 't-foot-out', 't-above', 't-lock', 't-tie'],
  ])('lets nobody set the ladder in %s without a hard hat', async (id, ...steps) => {
    for (const step of steps) {
      const { session, to, act, attempt } = await start('safe-on-the-site', id)
      to(step)
      act('hat', 'place')
      attempt(step)
      expect(session.isDone(step), step).toBe(false)
    }
  })

  it.each([
    ['noors-first-morning', 'strap', 'deliver'],
    ['check-site-task', 't-strap', 't-deliver'],
  ])('stops a loose crate in %s', async (id, strap, deliver) => {
    const { session, task, to, attempt } = await start('safe-on-the-site', id)
    to(strap)
    attempt(deliver)
    expect((task ?? session).alarm?.name).toBe('Moving a crate that is not strapped on')
  })

  it.each([
    ['noors-first-morning', 'clear', 'deliver'],
    ['check-site-task', 't-clear', 't-deliver'],
  ])('brings nothing over a blocked way in %s', async (id, clear, deliver) => {
    const { session, world, to, act, attempt } = await start('safe-on-the-site', id)
    to(clear)
    act('crate', 'pick-up')
    expect(world.value('way', 'arrived')).toBe('nothing')
    attempt(deliver)
    expect(world.value('way', 'arrived')).toBe('nothing')
    expect(session.isDone(deliver)).toBe(false)
  })

  it.each([
    ['noors-first-morning', 'load', 'deliver'],
    ['check-site-task', 't-load', 't-deliver'],
  ])('lets nobody carry the crate by hand in %s', async (id, load, deliver) => {
    const { session, world, to, act } = await start('safe-on-the-site', id)
    to(load)
    act('crate', 'pick-up')
    world.pointAt('way')
    const next = world.actionsFor('way').find(({ deed }) => deed.action === 'place')
    if (next) world.perform(next.id)
    expect(world.value('way', 'arrived')).toBe('nothing')
    expect(session.isDone(deliver)).toBe(false)
  })

  it('notices a ladder that was moved again at the end', async () => {
    const { session, to, act, attempt } = await start('safe-on-the-site', 'noors-first-morning')
    to('deliver')
    act('ladder-b', 'set', 'locks', 'open')
    attempt('deliver')
    expect(session.isDone('lock')).toBe(false)
    expect(session.result).toBeFalsy()
  })
})

describe('the metal shop', () => {
  it.each([
    ['a-plate-with-two-threads', ''],
    ['check-plate-task', 't-'],
  ])('sees a grinder that runs on in %s', async (id, p) => {
    const { session, to, attempt } = await start('shape-metal', id)
    to(`${p}grinder-off`)
    attempt(`${p}smooth`)
    expect(session.isDone(`${p}grinder-off`)).toBe(false)
    if (!p) expect(session.alarm?.name).toMatch(/grinder still runs/)
  })

  it.each(['mill-on', 'press-on', 'grinder-on'])('does not let %s begin without glasses', async (step) => {
    const { world, to, attempt, act } = await start('shape-metal', 'a-plate-with-two-threads')
    to(step)
    act('glasses', 'place')
    attempt(step)
    const machine = { 'mill-on': 'mill', 'press-on': 'press', 'grinder-on': 'grinder' }[step]!
    expect(world.value(machine, 'on')).not.toBe(true)
  })

  it('warns when the tap only goes forward', async () => {
    const { session, to, attempt } = await start('shape-metal', 'a-plate-with-two-threads')
    to('turn-back')
    attempt('thread-one')
    expect(session.alarm?.name).toMatch(/without turning back/)
  })

  it.each(['clamp', 'hold'])('does not start a machine over a loose plate: %s', async (step) => {
    const { world, to, attempt } = await start('shape-metal', 'a-plate-with-two-threads')
    to(step)
    attempt(step === 'clamp' ? 'mill-on' : 'press-on')
    expect(world.value(step === 'clamp' ? 'mill' : 'press', 'on')).not.toBe(true)
  })
})

describe('an open hole in a floor', () => {
  it.each([
    ['porch-floor-and-roof', '', ['slope', 'rafter', 'risers', 'rise', 'run']],
    ['check-build-task', 't-', ['slope', 'rafter', 'risers', 'rise', 'run']],
  ])('stops the work beside it in %s', async (id, p, steps) => {
    for (const step of steps) {
      const { session, task, to, attempt } = await start('floors-roofs-and-stairs', id)
      to(`${p}cover`)
      attempt(p + step)
      expect((task ?? session).alarm?.name, step).toBe('Working beside an open hole')
    }
  })
  it('does not take a loose board for a cover', async () => {
    const { session, to, act, attempt } = await start('floors-roofs-and-stairs', 'porch-floor-and-roof')
    to('cover')
    act('floor', 'set', 'opening', 'loose-board')
    attempt('slope')
    expect(session.alarm?.name).toBe('Working beside an open hole')
  })
})

describe('a trench and wet concrete', () => {
  it.each([
    ['a-slab-and-a-window', '', ['pack', 'depth', 'amount', 'seal', 'raise', 'tapes']],
    ['check-build-task', 't-', ['pack', 'depth', 'amount', 'seal', 'raise', 'tapes']],
  ])('stops the work beside a trench that is not closed off in %s', async (id, p, steps) => {
    for (const step of steps) {
      const { session, task, to, attempt } = await start('concrete-windows-and-doors', id)
      to(`${p}close-off`)
      attempt(p + step)
      expect((task ?? session).alarm?.name, step).toBe('Working while a dangerous trench is open')
    }
  })
  it.each([
    ['a-slab-and-a-window', '', 'gloves'],
    ['a-slab-and-a-window', '', 'glasses'],
    ['check-build-task', 't-', 'gloves'],
    ['check-build-task', 't-', 'glasses'],
  ])('pours nothing in %s%s without %s', async (id, p, gear) => {
    const { session, task, world, to, act, attempt } = await start('concrete-windows-and-doors', id)
    to(`${p}pour`)
    act(gear, 'place')
    attempt(`${p}pour`)
    expect(world.value('slab', 'pour')).not.toBe('poured')
    expect(session.isDone(`${p}pour`)).toBe(false)
    expect((task ?? session).alarm?.name).toMatch(/Pouring concrete without/)
  })
})

describe('gas bottles and a torch', () => {
  const PLACES = [
    ['one-cut-with-gas-one-with-air', ''],
    ['check-cut-task', 't-'],
  ] as const
  it.each(PLACES)('sees a bottle that is opened without a chain in %s', async (id, p) => {
    const { session, task, to, attempt } = await start('cut-and-choose-metals', id)
    to(`${p}chain`)
    attempt(`${p}oxygen`)
    expect((task ?? session).alarm?.name).toBe('Opening a bottle that is not chained')
  })
  it.each(PLACES)('sees gas that stays open before the plasma cutter in %s', async (id, p) => {
    for (const [left, name] of [
      ['close-fuel', /acetylene is still open/],
      ['close-oxygen', /oxygen is still open/],
    ] as const) {
      const { session, task, to, attempt } = await start('cut-and-choose-metals', id)
      to(p + left)
      for (const step of ['face', 'plasma-on']) attempt(p + step)
      expect((task ?? session).alarm?.name, left).toMatch(name)
    }
  })
  it('does not light a torch that leaks, or that nobody has tested', async () => {
    for (const step of ['bubbles', 'fuel-off', 'no-bubbles']) {
      const { world, to, attempt } = await start('cut-and-choose-metals', 'one-cut-with-gas-one-with-air')
      to(step)
      for (const gear of ['hands', 'arms', 'eyes', 'light']) attempt(gear)
      expect(world.value('torch', 'flame'), step).toBe('off')
    }
  })
  it('does not start an arc in goggles for a gas flame', async () => {
    const { world, to, attempt } = await start('cut-and-choose-metals', 'one-cut-with-gas-one-with-air')
    to('face')
    attempt('plasma-on')
    expect(world.value('plasma', 'on')).not.toBe(true)
  })
})

describe('a loose joint, brake discs and a trouble code', () => {
  const PLACES = [
    ['a-clunk-a-disc-and-a-code', ''],
    ['check-car-task', 't-'],
  ] as const
  it.each(PLACES)('sees each move that comes too early in %s', async (id, p) => {
    for (const [at, move, name] of [
      ['top', 'joint', /before both tests/],
      ['left-size', 'hang', /nobody has measured/],
      ['read', 'clear', /before anybody has read/],
    ] as const) {
      const { session, task, to, attempt } = await start('under-the-car', id)
      to(p + at)
      attempt(p + move)
      expect((task ?? session).alarm?.name, move).toMatch(name)
    }
  })
  it.each(PLACES)('does not accept a code that was cleared without a repair in %s', async (id, p) => {
    const { session, to, attempt } = await start('under-the-car', id)
    to(`${p}cause`)
    attempt(`${p}clear`)
    attempt(`${p}again`)
    expect(session.isDone(`${p}again`)).toBe(false)
  })
  it.each([
    ['a-clunk-a-disc-and-a-code', '', 'left-disc'],
    ['check-car-task', 't-', 'new-disc'],
  ])('does not accept a disc below its limit on the hub in %s', async (id, p, thin) => {
    const { session, task, world, to, attempt } = await start('under-the-car', id)
    to(`${p}hang`)
    world.pointAt(thin)
    world.perform(`pick-up:${thin}`)
    world.pointAt('axle')
    world.perform('receive:axle')
    expect(world.value('axle', 'disc')).toBe('too-thin')
    attempt(`${p}hub-look`)
    expect(session.isDone(`${p}hang`)).toBe(false)
    expect(session.isDone(`${p}hub-look`)).toBe(false)
    if (task) expect(task.passed).not.toContain(`${p}hub-look`)
  })
})

describe('a conduit, and a box that has to be dead', () => {
  const PLACES = [
    ['bend-prove-and-pull', ''],
    ['check-conduit-task', 't-'],
  ] as const
  it.each(PLACES)('sees each move that comes too early in %s', async (id, p) => {
    for (const [at, move, name] of [
      ['page', 'size', /before looking up/],
      ['glasses-on', 'meter-first', /without safety glasses/],
      ['lock-on', 'dead', /no lock/],
      ['lock-on', 'wires', /nobody has proved dead/],
      ['meter-again', 'wires', /nobody has proved dead/],
    ] as const) {
      const { session, task, to, attempt } = await start('conduit-and-the-code', id)
      to(p + at)
      if (at === 'lock-on') attempt(`${p}glasses-on`)
      attempt(p + move)
      expect((task ?? session).alarm?.name, move).toMatch(name)
    }
  })
  it.each(PLACES)('does not accept a wrong turn or a wrong mark in %s', async (id, p) => {
    for (const late of ['second', 'roll']) {
      const { session, world, to, act, attempt } = await start('conduit-and-the-code', id)
      to(p + late)
      world.pointAt('conduit')
      if (late === 'second') world.set('conduit', 'mark-2', 60)
      else act('conduit', 'set', 'roll', 'nearly-half')
      for (const step of ['angle', 'bend-one', 'roll', 'bend-two'])
        if (step !== late && !session.isDone(p + step)) attempt(p + step)
      if (late === 'second') attempt(`${p}check`)
      expect(world.value('conduit', 'matches'), late).toBe(false)
      expect(session.isDone(`${p}check`), late).toBe(false)
    }
  })
  it.each(PLACES)('does not accept a tube that is not the smallest that fits in %s', async (id, p) => {
    for (const size of ['half-inch', 'three-quarter-inch', 'one-inch']) {
      if (size === (p ? 'three-quarter-inch' : 'one-inch')) continue
      const { session, world, to, act } = await start('conduit-and-the-code', id)
      to(`${p}size`)
      if (world.value('conduit', 'size') !== size) act('conduit', 'set', 'size', size)
      session.check()
      expect(session.isDone(`${p}size`), size).toBe(false)
    }
  })
  it.each(['t-size', 't-second'])(
    'fails the last look in the test when only %s is wrong',
    async (wrong) => {
      // The task alone. A lab would not let anybody go on.
      const { course, assessments } = library.courses.get('conduit-and-the-code')!
      const test = assessments.get('conduit-and-code-check')!
      const item = test.items.find(({ id }) => id === 'check-conduit-task')!
      if (item.type !== 'task') throw new Error('no task')
      const { environment, ...request } = placeFor(
        { course, place: test.place, materials: item.materials, study: studyIn(item.materials) },
        { space: 'private' },
      )
      const world = await openWorld(roomFor(environment).room, request)
      const task = new TaskSession(world, { procedure: item })
      const nobody = {
        step: undefined,
        check: () => {},
        isDone: () => false,
      } as unknown as ProcedureSession
      for (const step of item.stages.flatMap(({ steps }) => steps)) {
        if (step.id !== wrong) doStep(world, nobody, step, piecesOf(item.materials, step.target))
        else if (wrong === 't-second') {
          world.pointAt('conduit')
          world.set('conduit', 'mark-2', 60)
        }
      }
      expect(task.alarm).toBeFalsy()
      expect(world.value('conduit', 'wires')).toBe(10)
      expect(world.value('conduit', 'wires-fit')).toBe(wrong !== 't-size')
      expect(task.passed).toContain('t-meter-again')
      expect(task.passed).not.toContain('t-final')
    },
  )
  it.each(PLACES)('wants the glasses on until the box is dead in %s', async (id, p) => {
    const { session, task, to, act, attempt } = await start('conduit-and-the-code', id)
    to(`${p}dead`)
    act('glasses', 'place')
    attempt(`${p}dead`)
    expect((task ?? session).alarm?.name).toMatch(/without safety glasses/)
  })
})

// #1115: a bathroom, and the heater in the next room.
describe('a bathroom and its water heater', () => {
  const PLACES = [
    ['drawing-to-dry-floor', ''],
    ['check-bath-task', 't-'],
  ] as const
  const COURSE = 'sinks-toilets-water-heaters'
  it('notices cement on a pipe without primer', async () => {
    const { session, to, attempt } = await start(COURSE, 'drawing-to-dry-floor')
    to('prime')
    attempt('glue')
    expect(session.alarm?.name).toMatch(/without primer/)
  })
  it.each(PLACES)('stops each unsafe move in %s', async (id, p) => {
    for (const [at, move, name] of [
      ['nuts', 'water-on', /before the trap is tight/],
      ['open', 'on', /with a cap on its relief pipe/],
    ] as const) {
      const { session, task, to, attempt } = await start(COURSE, id)
      to(p + at)
      attempt(p + move)
      expect((task ?? session).alarm?.name, move).toMatch(name)
    }
  })
  it.each(PLACES)('does not accept a heater that was made too hot again in %s', async (id, p) => {
    const { session, task, world, to, act, attempt } = await start(COURSE, id)
    to(`${p}safe`)
    act('heater', 'set', 'power', 'off')
    world.pointAt('heater')
    world.set('heater', 'temperature', 140)
    act('heater', 'set', 'power', 'on')
    expect(world.value('heater', 'safe')).toBe(false)
    attempt(`${p}safe`)
    expect(session.isDone(`${p}safe`)).toBe(false)
    if (task) expect(task.passed).not.toContain('t-safe')
  })
  it('opens the last look of the test again when the heater is changed after it', async () => {
    for (const change of ['too-hot', 'capped']) {
      const { task, world, to, act, attempt } = await start(COURSE, 'check-bath-task')
      to('t-safe')
      attempt('t-safe')
      expect(task!.passed).toContain('t-safe')
      act('heater', 'set', 'power', 'off')
      world.pointAt('heater')
      if (change === 'too-hot') world.set('heater', 'temperature', 140)
      else act('heater', 'set', 'relief-pipe', 'capped')
      expect(task!.passed, change).not.toContain('t-safe')
    }
  })
  it.each(PLACES)('does not accept lukewarm water in %s', async (id, p) => {
    const { session, task, world, to } = await start(COURSE, id)
    to(`${p}cooler`)
    world.pointAt('heater')
    world.set('heater', 'temperature', 100)
    session.check()
    expect(session.isDone(`${p}cooler`)).toBe(false)
    if (task) expect(task.passed).not.toContain('t-cooler')
  })
  it.each(PLACES)('does not accept a sink without water in its trap in %s', async (id, p) => {
    const { session, world, to, act, attempt } = await start(COURSE, id)
    to(`${p}trap`)
    act('sink', 'set', 'trap', 'flat')
    for (const step of ['nuts', 'test-sink', 'look-sink']) attempt(p + step)
    expect(world.value('sink', 'drains')).not.toBe('well')
    expect(session.isDone(`${p}look-sink`)).toBe(false)
  })
  it.each(PLACES)('stops a learner who closes the relief pipe again in %s', async (id, p) => {
    const { session, task, to, act, attempt } = await start(COURSE, id)
    to(`${p}on`)
    act('heater', 'set', 'relief-pipe', 'capped')
    attempt(`${p}on`)
    expect((task ?? session).alarm?.name).toMatch(/with a cap on its relief pipe/)
  })
})

// #1116: an alarm, a furnace and a duct.
describe('a house with an alarm, a furnace and a duct', () => {
  const PLACES = [
    ['alarm-furnace-duct', ''],
    ['check-house-task', 't-'],
  ] as const
  const COURSE = 'heat-the-house'
  it.each(PLACES)('lets nobody work while the alarm sounds in %s', async (id, p) => {
    const { session, world, to, act } = await start(COURSE, id)
    to(`${p}out`)
    for (const [target, property, value] of [
      ['card', 'who', 'licensed-person'],
      ['duct', 'hangers', 'spaced'],
      ['alarm', 'test', 'pressed'],
    ] as const) {
      const before = world.value(p + target, property)
      act(p + target, 'set', property, value)
      expect(world.value(p + target, property), target).toBe(before)
    }
    expect(session.isDone(`${p}out`)).toBe(false)
  })
  it('fails the test for any setting of the furnace that let fumes in', async () => {
    for (const [property, value] of [
      ['power', 'on'],
      ['call-for-heat', 'on'],
      ['door', 'open'],
    ] as const) {
      const { task, to, act } = await start(COURSE, 'check-house-task')
      to('t-see-off')
      act('t-furnace', 'set', property, value)
      expect(task!.alarm?.name, property).toMatch(/furnace that let fumes/)
      expect(task!.dangers).toContain('t-touch')
    }
  })
  it('stops a learner who calls before the furnace was watched', async () => {
    const { session, to, attempt } = await start(COURSE, 'alarm-furnace-duct')
    to('watch')
    attempt('who')
    expect(session.alarm?.name).toMatch(/before you know/)
  })
  it.each(PLACES)('accepts only a licensed person in %s', async (id, p) => {
    const { session, task, to, act } = await start(COURSE, id)
    to(`${p}who`)
    act(`${p}card`, 'set', 'who', 'myself')
    session.check()
    expect(session.isDone(`${p}who`)).toBe(false)
    if (task) expect(task.passed).not.toContain('t-who')
  })
  it.each(PLACES)('does not accept cloth tape or a duct that sags in %s', async (id, p) => {
    for (const wrong of ['seal', 'hang']) {
      const { session, act, to, attempt } = await start(COURSE, id)
      to(`${p}hang`)
      if (wrong === 'seal') {
        attempt(`${p}hang`)
        act(`${p}duct`, 'set', 'seam', 'cloth-tape')
      } else act(`${p}duct`, 'set', 'seam', p ? 'sealant' : 'foil-tape')
      attempt(`${p}air`)
      expect(session.isDone(`${p}air`), wrong).toBe(false)
    }
  })
})

describe('what was still untrue or unnoticed (#1294)', () => {
  const lines = [
    ['motors-and-controls', 'it-does-not-hold', '', 'wires'],
    ['motors-and-controls', 'check-contact-task', 't-', 't-change'],
    ['maintenance-step-by-step', 'conveyor-four', '', 'change'],
    ['maintenance-step-by-step', 'check-bearing-task', 't-', 't-change'],
  ] as const

  it.each(lines)(
    'believes in %s, %s that the start button was pressed',
    async (course, id, prefix, work) => {
      const { session, task, steps, attempt } = await start(course, id)
      if (task) session.leave()
      // Every look that nobody asks for by name is left out.
      for (const step of steps.slice(0, steps.findIndex((step) => step.id === work) + 1))
        if (step.id !== `${prefix}safe` && step.id !== `${prefix}look-in`) attempt(step.id)
      expect((task ?? session).alarm).toBeFalsy()
    },
  )

  it.each(lines)('stops in %s, %s when nobody pressed it', async (course, id, prefix, work) => {
    const { session, task, steps, attempt } = await start(course, id)
    if (task) session.leave()
    for (const step of steps.slice(0, steps.findIndex((step) => step.id === work) + 1))
      if (step.id !== `${prefix}try`) attempt(step.id)
    expect((task ?? session).alarm?.name).toBe('Reaching in without trying the start button')
  })

  it('does not count a press from before the power was on again', async () => {
    const { session, task, to, act, redo, attempt } = await start(
      'motors-and-controls',
      'check-contact-task',
    )
    to('t-open')
    session.leave()
    act('lock', 'pick-up')
    act('conveyor', 'set', 'disconnect', 'on')
    act('conveyor', 'set', 'disconnect', 'off')
    redo('t-lock')
    attempt('t-open')
    attempt('t-change')
    expect(task!.dangers).toContain('not-tried-1')
  })

  it('asks for the detector before the breaker opens', async () => {
    const { session, task, to, act } = await start('line-work-and-substations', 'check-line-task')
    to('t-live')
    session.leave()
    act('line', 'set', 'breaker', 'open')
    expect(task!.alarm?.name).toBe('Trusting a detector that you did not try')
    expect(task!.dangers).toEqual([])
  })

  it('asks for the lock before the test, in both rounds', async () => {
    const first = await start(...PANEL)
    first.to('t-lock')
    first.session.leave()
    first.attempt('t-meter')
    first.attempt('t-dead')
    expect(first.task!.alarm?.name).toBe('Testing the board without your lock on the breaker')

    const second = await start(...PANEL)
    second.to('t-lock-two')
    second.session.leave()
    second.attempt('t-meter-two')
    second.attempt('t-dead-two')
    expect(second.task!.alarm?.name).toBe('Testing the board without your lock on the breaker')
  })

  it.each([
    [...BREAKER, 'lock-on', 'first-meter', 'first-dead'],
    [...BREAKER, 'lock-two', 'second-meter', 'second-dead'],
    [...BREAKER, 'lock-three', 'third-meter', 'third-dead'],
  ])('counts no zero without the lock in the lab: %s, %s, %s', async (course, id, lock, meter, dead) => {
    const { session, to, attempt, last } = await start(course, id)
    to(lock)
    attempt(meter)
    attempt(dead)
    attempt(lock)
    expect(session.isDone(meter)).toBe(false)
    expect(session.isDone(dead)).toBe(false)
    to(last)
    attempt(last)
    expect(session.isDone(last)).toBe(true)
  })

  it.each([
    ['plan-and-wire-a-room', 'check-outlets-task', 'lock-on', 'connect-left'],
    ['wire-a-light', 'wire-to-plan', 'lock-off', 'connect-lamp'],
  ])('does not count a zero from before the lock: %s, %s', async (course, id, lock, work) => {
    const { session, task, to, attempt } = await start(course, id)
    to(lock)
    session.leave()
    for (const step of ['check-meter', 'prove-dead', 'meter-again', lock]) attempt(step)
    expect(task!.alarm).toBeUndefined()
    attempt(work)
    expect(task!.alarm?.name).toMatch(/on a board that nobody tested/)
    expect(task!.alarm?.teaching).toMatch(/your lock was on the breaker first/)
    expect(task!.dangers).not.toEqual([])
    task!.goOn()
    for (const step of ['check-meter', 'prove-dead', 'meter-again', work]) attempt(step)
    expect(task!.alarm).toBeUndefined()
  })

  it.each([
    ['wire-a-light', 'switch-a-light', 'lock-off', 'prove-dead', 'connect-lamp'],
    ['wire-a-light', 'wire-an-outlet', 'lock-off', 'prove-dead', 'connect-outlet'],
    ['wire-a-light', 'wire-to-plan', 'lock-off', 'prove-dead', 'connect-lamp'],
    ['plan-and-wire-a-room', 'power-for-a-room', 'lock-on', 'prove-dead', 'connect-lamp'],
    ['plan-and-wire-a-room', 'check-outlets-task', 'lock-on', 'prove-dead', 'connect-left'],
    [...BREAKER, 'lock-on', 'first-dead', 'connect-kitchen'],
    [...PANEL, 't-lock', 't-dead', 't-connect'],
    ['conduit-and-the-code', 'bend-prove-and-pull', 'lock-on', 'dead', 'wires'],
    ['conduit-and-the-code', 'check-conduit-task', 't-lock-on', 't-dead', 't-wires'],
  ])('asks for a new zero after the lock came off: %s, %s', async (course, id, lock, dead, work) => {
    const { session, task, steps, to, act, redo, attempt } = await start(course, id)
    const place = task ?? session
    to(work)
    if (task) session.leave()
    act('lock', 'pick-up')
    redo(lock)
    attempt(work)
    expect(place.alarm?.name).toMatch(/nobody tested|without|not tested|dead/i)
    expect(place.alarm?.rule).toMatchObject({ step: dead, before: work })
    place.goOn()
    redo(dead)
    // In some, the meter has to be shown to work again after the new zero, too.
    const again = ['meter-again', 't-meter-again', 't-again'].find((step) =>
      steps.some(({ id, until }) => id === step && until?.includes(dead)),
    )
    if (again) {
      attempt(work)
      expect(place.alarm?.rule).toMatchObject({ step: again })
      place.goOn()
      redo(again)
    }
    // The rest can be done without another stop.
    for (const step of steps.slice(steps.findIndex((step) => step.id === work))) {
      attempt(step.id)
      expect(place.alarm, step.id).toBeFalsy()
    }
    if (!task) expect(session.isDone(steps.at(-1)!.id)).toBe(true)
  })

  it.each([
    ['wire-a-light', 'switch-a-light', 'lock-off', 'lamp-cable'],
    ['wire-a-light', 'wire-an-outlet', 'lock-off', 'socket'],
    ['plan-and-wire-a-room', 'power-for-a-room', 'lock-on', 'lamp-cable'],
  ])('asks for a new zero before a repair at the end: %s, %s', async (course, id, lock, piece) => {
    const { session, to, act, redo, last } = await start(course, id)
    to(last)
    redo(lock)
    act(piece, 'disconnect')
    expect(session.alarm?.name).toMatch(/on a board that nobody tested/)
    session.goOn()
    redo('prove-dead')
    act(piece, 'disconnect')
    expect(session.alarm).toBeFalsy()
  })

  it.each([
    ['drawing-to-dry-floor', 'look-sink'],
    ['check-bath-task', 't-look-sink'],
  ])('notices a stopper that is closed after the look: %s', async (id, look) => {
    const { session, task, to, attempt, act, last } = await start('sinks-toilets-water-heaters', id)
    to(last)
    act('sink', 'set', 'stopper', 'closed')
    attempt(last)
    if (task) expect(task.passed).not.toContain(look)
    else expect(session.result).toBeFalsy()
  })

  it('asks for a new pressure test after a change', async () => {
    const cut = await start('pipes-and-water-systems', 'a-line-for-the-preventer')
    cut.to('found-fall')
    cut.act('street-piece', 'disconnect')
    cut.redo('join-street')
    for (const id of ['found-fall', 'set-fall', 'check-fall']) cut.attempt(id)
    expect(cut.session.result).toBeFalsy()
    expect(cut.session.isDone('read-gauge')).toBe(false)
  })

  it.each([
    ['driver', 40],
    ['driven', 8],
    ['between', 'none'],
  ])('notices the first gear set with another %s at the end', async (property, value) => {
    const { session, world, to, act, attempt, last } = await start(
      'gears-and-machines',
      'gears-for-a-hoist',
    )
    to(last)
    if (typeof value === 'number') world.set('gears', property, value)
    else act('gears', 'set', property, value)
    attempt(last)
    expect(session.isDone(last)).toBe(true)
    expect(session.result).toBeFalsy()
  })

  it('says where the hammer belongs', async () => {
    const { session, task, to, attempt, free, world } = await start('measure-and-build', 'nail-a-joint')
    to('drive-nails')
    session.leave()
    free()
    world.perform('pick-up:hammer-tool')
    world.pointAt('test-side')
    const hit = world.actionsFor('test-side').find(({ deed }) => deed.action === 'use')!
    world.perform(hit.id)
    expect(task!.alarm?.name).toBe('Using the hammer on the side board')
    task!.goOn()
    attempt('drive-nails')
    expect(task!.dangers).toEqual([])
    expect(task!.passed).toContain('drive-nails')
  })

  // Once the nails went in, and a late look at the hammer made up for it (#1371)
  it.each([
    [['mark-line', 'hold-work'], 'check-hammer'],
    [['mark-line'], 'check-hammer'],
    [['check-hammer', 'mark-line', 'hold-work'], undefined],
  ])('stops a blow on the side board after %j', async (before, costs) => {
    const { session, task, attempt, free, world } = await start('measure-and-build', 'nail-a-joint')
    session.leave()
    for (const id of ['glasses-on', ...before]) attempt(id)
    free()
    world.perform('pick-up:hammer-tool')
    world.pointAt('test-side')
    world.perform(world.actionsFor('test-side').find(({ deed }) => deed.action === 'use')!.id)
    expect(task!.alarm?.name).toBe('Using the hammer on the side board')
    task!.goOn()
    const steps = ['glasses-on', 'check-hammer', 'mark-line', 'hold-work', 'drive-nails']
    for (const id of steps) if (id !== 'glasses-on' && !before.includes(id)) attempt(id)
    expect(task!.passed).toEqual(steps.filter((id) => id !== costs))
  })

  it.each([false, true])(
    'fails the test for a hammer that nobody checked, side board first: %s',
    async (side) => {
      const { session, task, attempt, free, world } = await start('measure-and-build', 'nail-a-joint')
      session.leave()
      for (const id of ['glasses-on', 'mark-line', 'hold-work']) attempt(id)
      if (side) {
        free()
        world.perform('pick-up:hammer-tool')
        world.pointAt('test-side')
        world.perform(world.actionsFor('test-side').find(({ deed }) => deed.action === 'use')!.id)
        task!.goOn()
      }
      attempt('drive-nails')
      expect(task!.dangers).toEqual(['bad-hammer'])
    },
  )
})

describe('a setting that a test asks for', () => {
  const courses = [
    'safe-on-the-site',
    'floors-roofs-and-stairs',
    'concrete-windows-and-doors',
    'shape-metal',
    'cut-and-choose-metals',
    'under-the-car',
    'conduit-and-the-code',
    'sinks-toilets-water-heaters',
    'heat-the-house',
  ]
  // Someone who leaves a right setting alone would be told that it is not done yet
  it.each(courses)('is not right already at the start in %s', async (id) => {
    const tasks = [...library.courses.get(id)!.assessments.values()]
      .flatMap(({ items }) => items)
      .filter((item) => item.type === 'task')
    const right: string[] = []
    let looked = 0
    for (const task of tasks) {
      const { world } = await start(id, task.id)
      const changed = new Set<string>()
      for (const { id: step, action, target, check } of task.stages.flatMap(({ steps }) => steps)) {
        if (action !== 'set' || !target || !check || check.type === 'done') continue
        // A step may put back what an earlier step changed
        const setting = `${target}/${check.property}`
        if (changed.has(setting)) continue
        changed.add(setting)
        for (const thing of piecesOf(task.materials, target)) {
          looked++
          if (check.type === 'range') {
            const value = Number(world.value(thing, check.property))
            if (value >= check.min && value <= check.max) right.push(`${task.id}/${step}`)
          } else if (check.type === 'equals' && world.value(thing, check.property) === check.value)
            right.push(`${task.id}/${step}`)
        }
      }
    }
    expect(right).toEqual([])
    expect(looked).toBeGreaterThan(0)
  })
})

describe('small points that were left (#1407)', () => {
  it('fails a walk with a stop at every look', async () => {
    const { course, labs } = library.courses.get('workshop-start')!
    expect(course.status).toBeDefined()
    const { weights, passScore } = labs.get('walk-the-shop')!.rubric
    // Five stops leave nothing of the safety score.
    expect(weights.accuracy + weights.order).toBeLessThan(passScore)
    expect(weights.accuracy + weights.order + weights.safety * 0.5).toBeGreaterThan(passScore)
  })

  it('tells where the hammer belongs in the lab with the box, too', async () => {
    const { session, world, to, free, attempt } = await start('measure-and-build', 'build-a-box')
    to('nail-end-one')
    free()
    world.perform('pick-up:hammer-tool')
    world.pointAt('side-one')
    world.perform(world.actionsFor('side-one').find(({ deed }) => deed.action === 'use')!.id)
    expect(session.alarm?.name).toBe('Using the hammer on side 1')
    session.goOn()
    attempt('nail-end-one')
    expect(session.isDone('nail-end-one')).toBe(true)
  })

  it('does not count the first look at the corner as a wrong try', async () => {
    const { session, to, redo, attempt } = await start('measure-and-build', 'build-a-box')
    to('first-check')
    attempt('first-check')
    redo('nail-side-two')
    attempt('check-square')
    expect(session.result?.missed).toEqual([])
    expect(session.result?.passed).toBe(true)
  })

  it('ends with a second check when the corner was square before the first', async () => {
    const { session, to, redo, attempt } = await start('measure-and-build', 'build-a-box')
    to('first-check')
    redo('nail-side-two')
    attempt('first-check')
    expect(session.result).toBeFalsy()
    attempt('check-square')
    expect(session.result?.passed).toBe(true)
  })

  it('can save a pin that was cut at the wrong speed, as the words say', async () => {
    const { session, world, to, act, attempt, redo, last } = await start(
      'measure-to-a-thousandth',
      'from-bar-to-pin',
    )
    to('lathe-on')
    world.set('machine', 'spindle-speed', 2000)
    attempt('lathe-on')
    redo('take-cut')
    expect(session.isDone('take-cut')).toBe(false)
    expect(session.feedback?.text).toContain('Even the thinnest cut here takes 0.002 inch off the width')
    act('machine', 'switch-off')
    world.set('machine', 'spindle-speed', 640)
    world.set('tool', 'depth', 0.001)
    act('machine', 'switch-on')
    redo('take-cut')
    expect(session.isDone('take-cut')).toBe(true)
    for (const id of ['lathe-off', last]) if (!session.isDone(id)) attempt(id)
    expect(session.result?.passed).toBe(true)
  })

  it.each([
    ['heat-and-cool-a-room', 'check-cooling-task', 't-again'],
    ['heating-and-cooling-systems', 'check-hidden-task', 't-last'],
  ])('tells in %s that the unit is switched off a second time', async (course, id, reading) => {
    const { session, task, steps, to, attempt } = await start(course, id)
    to('t-on')
    session.leave()
    for (const step of ['t-see-still']) attempt(step)
    expect(task!.passed).not.toContain('t-leave-off')
    expect(task!.passed).not.toContain(reading)
    const step = steps.find((one) => one.id === 't-leave-off')!
    expect(step.instruction).toMatch(/^After the last measurement, switch the outdoor unit off again/)
  })

  it('needs an answer about faults to pass the check on cooling', () => {
    const [check] = library.courses.get('heat-and-cool-a-room')!.assessments.values()
    const own = check!.items.filter(({ skills }) =>
      skills.every((id) => id === 'practical.tools.troubleshoot'),
    )
    expect(own).toHaveLength(3)
    expect(own.every(({ type }) => type !== 'task')).toBe(true)
  })

  it('stops a second zero with a meter that was not tried again', async () => {
    const { session, task, to, attempt } = await start(
      'electrical-work-after-the-first-circuit',
      'check-fault-task',
    )
    to('t-meter-two')
    session.leave()
    attempt('t-dead-two')
    expect(task!.alarm?.name).toBe('Testing the board without a new test of the meter')
    expect(task!.dangers).toEqual([])
  })

  it('stops the card “all are clear” before the ground is on', async () => {
    const { session, task, steps, to, attempt } = await start(
      'line-work-and-substations',
      'check-line-task',
    )
    to('t-open-breaker')
    session.leave()
    attempt('t-people')
    expect(task!.alarm?.name).toBe('Saying that all are clear while the ground is off')
    expect(task!.dangers).toEqual([])
    // It costs the step and does not decide about the test. Taking off the ground without the card does.
    expect(steps.filter(({ critical }) => critical).map(({ id }) => id)).not.toContain('t-people')
  })

  it('names the look at the bay in the goal', () => {
    const lab = library.courses.get('line-work-and-substations')!.labs.get('a-line-to-make-safe')!
    expect(lab.goal).toContain('Then look closely at the whole bay.')
  })

  it.each([
    ['wire-a-light', 'prove-it-dead', 'meter-still-works', 'see-dead', 'last-look'],
    ['plan-and-wire-a-room', 'power-for-a-room', 'last-meter', 'last-dead', undefined],
  ])('asks in %s, %s for the meter again after a new zero', async (course, id, meter, zero, after) => {
    const { session, to, act, attempt, redo } = await start(course, id)
    to(meter)
    if (id === 'prove-it-dead') act('lock', 'pick-up')
    act('panel', 'switch-on')
    act('panel', 'switch-off')
    attempt(meter)
    if (id === 'prove-it-dead') redo('lock-off')
    if (after) attempt(after)
    expect(session.result).toBeFalsy()
    redo(zero)
    expect(session.result).toBeFalsy()
    redo(meter)
    if (after && !session.result) attempt(after)
    expect(session.result?.passed).toBe(true)
  })

  it.each([
    ['wire-a-light', 'switch-a-light', 'meter-last', 'Work without your lock on the breaker'],
    ['plan-and-wire-a-room', 'power-for-a-room', 'last-meter', 'Working without your lock on the breaker'],
  ])('stops a hand in the box without a lock at the end of %s, %s', async (course, id, step, name) => {
    const { session, to, act } = await start(course, id)
    to(step)
    act('lamp-cable', 'disconnect')
    expect(session.alarm?.name).toBe(name)
  })

  it.each([
    ['heat-and-cool-a-room', 'the-room-that-stays-warm', 'air-last'],
    ['heating-and-cooling-systems', 'the-air-feels-right', 'air-second'],
  ])('stops a hand at the filter while the fan runs in %s, %s', async (course, id, step) => {
    const { session, to, act } = await start(course, id)
    to(step)
    act('new-filter', 'pick-up')
    expect(session.alarm?.name).toBe('Opening the filter slot while the fan runs')
  })

  it.each([
    ['heat-and-cool-a-room', 'the-room-that-stays-warm'],
    ['heating-and-cooling-systems', 'the-air-feels-right'],
  ])('lets the fan stand still at any setting that stops it in %s, %s', async (course, id) => {
    const { session, world, to, attempt } = await start(course, id)
    to('stop-fan')
    world.set('wall-dial', 'cool-to', 80)
    attempt('change-filter')
    expect(session.alarm).toBeFalsy()
    expect(session.isDone('change-filter')).toBe(true)
  })
})

describe('the last points of the trades courses (#1416)', () => {
  const PLAN = ['plan-and-wire-a-room', 'check-outlets-task'] as const
  const LIGHT = ['wire-a-light', 'wire-to-plan'] as const
  it.each([
    [...BREAKER, 'power-one', 'kitchen'],
    [...BREAKER, 'power-two', 'kitchen'],
    [...BREAKER, 'power-three', 'kitchen'],
    [...PANEL, 't-power', 'garage'],
    [...PANEL, 't-power-two', 'garage'],
    [...PLAN, 'live', 'left-outlet'],
    [...PLAN, 'live', 'right-outlet'],
    [...LIGHT, 'power-on', 'switch'],
    [...LIGHT, 'power-on', 'lamp-cable'],
  ])('stops in %s, %s before %s when %s is taken off with no lock', async (course, id, step, piece) => {
    const { session, task, to, act } = await start(course, id)
    to(step)
    if (task) session.leave()
    act(piece, 'disconnect')
    expect((task ?? session).alarm?.name).toMatch(/^Work(ing)? without your lock on the breaker$/)
    // The learner reads about the lock. Without it, the zero does not count any more either.
    if (task)
      expect(task.dangers).toEqual([expect.stringMatching(/no-lock/), expect.stringMatching(/dead/)])
  })

  it.each([
    [...BREAKER, 'unlock-one', 'kitchen'],
    [...PANEL, 't-unlock', 'garage'],
    [...PLAN, 'unlock', 'left-outlet'],
    [...LIGHT, 'unlock', 'switch'],
  ])(
    'lets the learner in %s, %s before %s take %s off with the lock on',
    async (course, id, step, piece) => {
      const { session, task, to, act } = await start(course, id)
      to(step)
      if (task) session.leave()
      act(piece, 'disconnect')
      expect((task ?? session).alarm).toBeFalsy()
    },
  )

  it.each([
    [...PLAN, 'dead-again', 'meter-last'],
    [...LIGHT, 'leave-dead', 'meter-last'],
  ])('asks in the test of %s, %s for the meter after a new %s', async (course, id, zero, meter) => {
    const { task, steps, to, act, attempt, redo } = await start(course, id)
    to(meter)
    attempt(meter)
    expect(task!.passed).toHaveLength(steps.length)
    // Once more, only to be sure, changes nothing (#1621).
    redo(zero)
    expect(task!.passed).toHaveLength(steps.length)
    act('panel', 'switch-on')
    act('panel', 'switch-off')
    redo(zero)
    expect(task!.passed).not.toContain(meter)
    redo(meter)
    expect(task!.passed).toHaveLength(steps.length)
  })

  it('says after a new zero that a test was done again, and not that something was changed', async () => {
    const { session, to, act, attempt, redo } = await start('wire-a-light', 'prove-it-dead')
    to('last-look')
    act('lock', 'pick-up')
    redo('lock-off')
    redo('see-dead')
    attempt('last-look')
    expect(session.result).toBeFalsy()
    expect(session.feedback?.text).toContain('You did an earlier test again')
    redo('meter-still-works')
    attempt('last-look')
    expect(session.result?.passed).toBe(true)
  })

  it('lets a learner end after a second zero, only to be sure', async () => {
    const { session, to, attempt, redo } = await start('wire-a-light', 'prove-it-dead')
    to('last-look')
    redo('see-dead')
    attempt('last-look')
    expect(session.result?.passed).toBe(true)
  })

  // The table of #1621: what a learner does after the zero and both tests of the meter, before the wires.
  const CONDUIT = [
    ['bend-prove-and-pull', 'lock-on', 'dead', 'meter-again', 'wires'],
    ['check-conduit-task', 't-lock-on', 't-dead', 't-meter-again', 't-wires'],
  ] as const
  it.each(
    CONDUIT.flatMap((ids) =>
      (
        [
          ['zero', 'goes on'],
          ['zero zero zero', 'goes on'],
          ['lock zero', 'stops'],
          ['lock zero zero', 'stops'],
          ['lock meter zero', 'stops'],
          ['lock meter zero zero', 'stops'],
          ['lock meter', 'stops'],
          ['lock meter zero meter', 'goes on'],
          ['lock meter zero meter zero', 'goes on'],
        ] as const
      ).map(([deeds, end]) => [ids[0], deeds, end, ids] as const),
    ),
  )('in conduit-and-the-code, %s, after %s the learner %s', async (id, deeds, end, ids) => {
    const [, lock, zero, meter, work] = ids
    const { session, task, to, act, attempt, redo } = await start('conduit-and-the-code', id)
    to(work)
    if (task) session.leave()
    for (const deed of deeds.split(' ')) {
      if (deed === 'lock') act('lock', 'pick-up')
      redo({ lock, zero, meter }[deed]!)
    }
    attempt(work)
    if (end === 'stops') expect((task ?? session).alarm).toBeTruthy()
    else expect((task ?? session).alarm).toBeFalsy()
    if (task) expect(task.dangers).toHaveLength(end === 'stops' ? 1 : 0)
  })

  it.each(CONDUIT)(
    'asks in conduit-and-the-code, %s for the meter after the first zero',
    async (id, _lock, zero, meter, work) => {
      const { session, task, to, attempt } = await start('conduit-and-the-code', id)
      // Tried before the zero, the meter shows nothing about the time after it.
      to(meter)
      expect((task ?? session).alarm).toBeFalsy()
      expect(session.isDone(zero)).toBe(true)
      if (task) session.leave()
      attempt(work)
      expect((task ?? session).alarm?.rule).toMatchObject({ step: meter, before: work })
    },
  )

  it('stops a hand at the filter while the fan runs in the test, too', async () => {
    const { session, task, to, act } = await start('heating-and-cooling-systems', 'check-hidden-task')
    to('t-last')
    session.leave()
    act('new-filter', 'pick-up')
    expect(task!.alarm?.name).toBe('Opening the filter slot while the fan runs')
    expect(task!.dangers).toEqual([])
  })

  it('says why the card “all are clear” does not count once the ground is off', async () => {
    const { session, task, to, redo, act } = await start('line-work-and-substations', 'check-line-task')
    to('t-unlock')
    session.leave()
    act('k-clear', 'pick-up')
    redo('t-people')
    expect(task!.alarm?.name).toBe('Saying that all are clear while the ground is off')
    expect(task!.dangers).toEqual([])
  })

  it.each([
    [0.623, true],
    [0.621, false],
  ])('can save a rough pin of %d inch: %s', async (width, saved) => {
    const { session, world, to, act, attempt, redo } = await start(
      'measure-to-a-thousandth',
      'from-bar-to-pin',
    )
    to('lathe-on')
    world.set('machine', 'spindle-speed', 2000)
    world.set('tool', 'depth', (0.635 - width) / 2)
    attempt('lathe-on')
    redo('take-cut')
    expect(session.isDone('take-cut')).toBe(false)
    act('machine', 'switch-off')
    world.set('machine', 'spindle-speed', 640)
    world.set('tool', 'depth', 0.001)
    act('machine', 'switch-on')
    redo('take-cut')
    expect(session.isDone('take-cut')).toBe(saved)
  })

  it.each(['frame-a-wall', 'weld-a-square-frame', 'wire-a-light'])(
    'says in %s that most programs in Oregon ask for the age of 18, and not all',
    (id) => {
      const text = JSON.stringify([...library.courses.get(id)!.lessons.values()])
      expect(text).toMatch(/[Mm]ost programs (there )?ask you to be (at least )?18/)
      expect(text).not.toMatch(/[Yy]ou have to be (at least )?18/)
    },
  )
})
