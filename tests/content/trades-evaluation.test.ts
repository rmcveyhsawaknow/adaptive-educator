import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { reasonFor } from '../../src/app/assessment/task-reasons'
import { doStep, library, piecesOf, studyIn } from './play'

// What the state evaluation found in the trades courses (#1340, #1360, #1371, #1392). Each fault is played here, and has to be noticed.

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
  /** Does all steps before this one, except those that are left out. */
  const to = (id: string) => {
    for (const step of steps.slice(
      0,
      steps.findIndex((step) => step.id === id),
    ))
      if (!session.isDone(step.id)) attempt(step.id)
  }
  const finish = () => {
    for (const step of steps) if (!session.isDone(step.id)) attempt(step.id)
  }
  /** Turns a control to this value by hand, with nothing in the hand. */
  const act = (target: string, action: string, property?: string, value?: unknown) => {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.pointAt(target)
    const found = world
      .actionsFor(target)
      .find(
        ({ deed }) =>
          deed.action === action &&
          (property === undefined || deed.property === property) &&
          (value === undefined || deed.value === value),
      )
    if (!found) throw new Error(`${target} has no ${action} ${property} ${value}`)
    world.perform(found.id)
  }
  const alarm = () => (task ?? session).alarm?.name
  return { world, session, task, steps, attempt, to, finish, act, alarm }
}

describe('a step of a study model that a course asks for', () => {
  it.each([
    ['safe-on-the-site', 'check-model-task', 't-step', 'above-roof'],
    ['floors-roofs-and-stairs', 'check-model-task', 't-step', 'triangle'],
    ['concrete-windows-and-doors', 'check-model-task', 't-window-in', 'set-window'],
    ['concrete-windows-and-doors', 'check-model-task', 't-step', 'top-last'],
    ['shape-metal', 'check-model-task', 't-front', 'front-back'],
    ['shape-metal', 'check-model-task', 't-cut', 'cut-slot'],
    ['under-the-car', 'a-clunk-a-disc-and-a-code', 'see-steer', 'steer'],
    ['under-the-car', 'check-model-task', 't-lift', 'bump'],
    ['under-the-car', 'check-model-task', 't-still', 'calm'],
    ['cut-and-choose-metals', 'one-cut-with-gas-one-with-air', 'see-cut', 'cut-steel'],
    ['cut-and-choose-metals', 'check-model-task', 't-smoky', 'smoky'],
    ['cut-and-choose-metals', 'check-model-task', 't-shut', 'shut-off'],
    ['conduit-and-the-code', 'bend-prove-and-pull', 'see-missing', 'no-strap'],
    ['conduit-and-the-code', 'check-model-task', 't-loose', 'fault'],
    ['conduit-and-the-code', 'check-model-task', 't-tripped', 'trip'],
    ['sinks-toilets-water-heaters', 'drawing-to-dry-floor', 'see-open', 'opens'],
    ['sinks-toilets-water-heaters', 'check-model-task', 't-use', 'use'],
    ['sinks-toilets-water-heaters', 'check-model-task', 't-stuck', 'too-hot'],
    ['heat-the-house', 'alarm-furnace-duct', 'see-air', 'air'],
    ['heat-the-house', 'check-model-task', 't-nest', 'blocked'],
    ['heat-the-house', 'check-model-task', 't-dusty', 'filter'],
  ])('has the number that the learner sees in %s, %s, %s', (courseId, work, stepId, name) => {
    const { labs, assessments } = library.courses.get(courseId)!
    const item = [...assessments.values()].flatMap(({ items }) => items).find(({ id }) => id === work)
    const procedure = labs.get(work) ?? (item?.type === 'task' ? item : undefined)
    const step = procedure!.stages.flatMap(({ steps }) => steps).find(({ id }) => id === stepId)!
    const { model } = procedure!.materials.find(({ id }) => id === step.target)!
    const at = library.models.get(model!)!.steps!.findIndex(({ id }) => id === name)
    expect(at).toBeGreaterThanOrEqual(0)
    // Steps count from 1, and 0 means none
    expect(step.check).toMatchObject({ property: 'step', value: at + 1 })
  })
})

describe('a stair', () => {
  it.each([
    ['porch-floor-and-roof', 'rise', 7.5],
    ['check-build-task', 't-rise', 7.125],
  ])('has to have equal steps in %s', async (id, step, right) => {
    for (const off of [-0.0625, 0.0625]) {
      const { world, session, to } = await start('floors-roofs-and-stairs', id)
      to(step)
      world.set('stair', 'rise', right + off)
      session.check()
      expect(session.isDone(step), `${off}`).toBe(false)
      world.set('stair', 'rise', right)
      session.check()
      expect(session.isDone(step)).toBe(true)
      expect(world.value('stair', 'last-step')).toBe(0)
    }
  })
})

describe('the drawings of a house', () => {
  it.each(['porch-floor-and-roof', 'check-build-task'])('agree with each other in %s', (id) => {
    const { labs, assessments } = library.courses.get('floors-roofs-and-stairs')!
    const item = [...assessments.values()].flatMap(({ items }) => items).find((item) => item.id === id)
    const { materials } = labs.get(id) ?? (item as { materials: { id: string; values?: object }[] })
    const values = (id: string) => materials.find((one) => one.id === id)!.values as Record<string, number>
    const sheets = values('drawings')
    expect(sheets.width).toBe(sheets['joist-span'])
    expect(sheets.width).toBe(sheets.span)
    expect(values('roof').span).toBe(sheets.span)
    expect(values('stair')['total-rise']).toBe(sheets['total-rise'])
  })
  it.each([
    ['porch-floor-and-roof', 'rafter'],
    ['check-build-task', 't-rafter'],
  ])('give a rafter that fits in %s', async (id, step) => {
    const { world, session, to, attempt } = await start('floors-roofs-and-stairs', id)
    to(step)
    attempt(step)
    expect(session.isDone(step)).toBe(true)
    expect(world.value('roof', 'fits')).toBe(true)
  })
})

describe('a trench that the crew may use', () => {
  it('has its soil at least 2 feet from the edge', async () => {
    const { world } = await start('concrete-windows-and-doors', 'check-build-task')
    expect(world.value('trench-a', 'soil')).toBeGreaterThanOrEqual(2)
  })
  it('stays open until the end', async () => {
    const { world, session, to, finish } = await start('concrete-windows-and-doors', 'check-build-task')
    to('t-last')
    expect(session.isDone('t-leave-open')).toBe(true)
    if (world.held) world.perform(`put-back:${world.held}`)
    world.pointAt('trench-a')
    const close = world.actionsFor('trench-a').find(({ deed }) => deed.value === 'closed')!
    world.perform(close.id)
    finish()
    expect(world.value('trench-a', 'barrier')).toBe('closed')
    expect(session.isDone('t-leave-open')).toBe(false)
    expect(session.result).toBeFalsy()
  })
})

describe('a steel plate', () => {
  it.each([
    ['a-plate-with-two-threads', 'pass', 'thin'],
    ['check-plate-task', 't-pass', 't-thin'],
  ])('is not right with a burned or torn face in %s', async (id, cut, look) => {
    for (const [property, value] of [
      ['speed', 2500],
      ['feed', 20],
    ] as const) {
      const { world, session, to, attempt } = await start('shape-metal', id)
      const good = { speed: 800, feed: 4.8 }
      to(cut)
      world.set('mill', property, value)
      attempt(cut)
      world.set('mill', property, good[property])
      expect(world.value('plate', 'face')).not.toBe('smooth')
      to(look)
      attempt(look)
      expect(session.isDone(look), property).toBe(false)
    }
  })
  it.each([
    ['a-plate-with-two-threads', 'drill-right', 'see-right'],
    ['check-plate-task', 't-drill-b', 't-b-look'],
  ])('is not right with a rough hole in %s', async (id, drill, look) => {
    const { world, session, to, attempt } = await start('shape-metal', id)
    to(drill)
    world.set('press', 'speed', 200)
    attempt(drill)
    attempt(look)
    expect(world.value('plate', 'finish')).not.toBe('smooth')
    expect(session.isDone(look)).toBe(false)
  })
  it('is not right with holes at another height', async () => {
    const { world, session, to, attempt } = await start('shape-metal', 'a-plate-with-two-threads')
    to('left-lines')
    world.set('plate', 'mark-y', 2.25)
    to('see-holes')
    attempt('see-holes')
    expect(world.value('plate', 'hole-1-y')).toBe(2.25)
    expect(session.isDone('see-holes')).toBe(false)
  })
})

describe('a box that was proven dead', () => {
  it.each([
    ['bend-prove-and-pull', ''],
    ['check-conduit-task', 't-'],
  ])('is not dead any more when the breaker was touched in %s', async (id, p) => {
    const { world, attempt, to, act, alarm } = await start('conduit-and-the-code', id)
    to(`${p}wires`)
    act('lock', 'pick-up')
    act('panel', 'switch-on')
    act('panel', 'switch-off')
    attempt(`${p}lock-on`)
    expect(world.value('panel', 'on')).toBe(false)
    attempt(`${p}wires`)
    expect(alarm()).toBe('Putting wires into a box that nobody has proved dead')
  })
  it.each([
    ['bend-prove-and-pull', ''],
    ['check-conduit-task', 't-'],
  ])('is not safe without its lock in %s', async (id, p) => {
    const { attempt, to, act, alarm } = await start('conduit-and-the-code', id)
    to(`${p}wires`)
    act('lock', 'pick-up')
    attempt(`${p}wires`)
    expect(alarm()).toBe('Wires in while the breaker has no lock')
  })
})

describe('gas and an arc', () => {
  const PLACES = [
    ['one-cut-with-gas-one-with-air', ''],
    ['check-cut-task', 't-'],
  ] as const
  /** Sets both pressures to 0, so that a bottle may be opened. */
  const loosen = (world: World) => {
    for (const gas of ['oxygen', 'fuel']) world.set('torch', `${gas}-pressure`, 0)
  }
  it.each(PLACES)('do not go together after the machine was switched on in %s', async (id, p) => {
    for (const [valve, name] of [
      ['fuel-valve', 'Arc beside open acetylene'],
      ['oxygen-valve', 'Arc beside open oxygen'],
    ] as const) {
      const { world, attempt, to, act, alarm } = await start('cut-and-choose-metals', id)
      to(`${p}pull`)
      loosen(world)
      act('torch', 'set', valve, 'open')
      attempt(`${p}pull`)
      expect(alarm()).toBe(name)
    }
  })
  it.each(PLACES)(
    'do not go together while the arc burns: the room keeps the bottles closed in %s',
    async (id, p) => {
      for (const gas of ['oxygen', 'fuel']) {
        const { world, to, act } = await start('cut-and-choose-metals', id)
        to(`${p}see`)
        loosen(world)
        act('torch', 'set', `${gas}-valve`, 'open')
        expect(world.value('torch', `${gas}-valve`), gas).toBe('closed')
      }
    },
  )
  it.each(PLACES)('need a new look after a bottle was open at the end in %s', async (id, p) => {
    const { world, attempt, to, act, session } = await start('cut-and-choose-metals', id)
    to(`${p}plasma-off`)
    loosen(world)
    act('torch', 'set', 'fuel-valve', 'open')
    act('torch', 'set', 'fuel-valve', 'closed')
    attempt(`${p}plasma-off`)
    expect(session.result?.passed ?? false).toBe(false)
  })
  it.each(PLACES)('start with loose regulators in %s', async (id, p) => {
    const { attempt, to, alarm } = await start('cut-and-choose-metals', id)
    to(`${p}oxygen-loose`)
    attempt(`${p}oxygen`)
    expect(alarm()).toBe('A bottle opened without making sure that both screws are loose')
  })
  it.each(PLACES)('ask for the test before the repair, and let the work go on, in %s', async (id, p) => {
    const { world, attempt, to, act, alarm, task, session, finish, steps } = await start(
      'cut-and-choose-metals',
      id,
    )
    to(`${p}oxygen-loose`)
    act('torch', 'set', 'joints', 'tightened')
    expect(alarm()).toBe('Repairing a joint before the test')
    expect(world.value('torch', 'joints')).toBe('as-found')
    if (!task) {
      session.goOn()
      finish()
      expect(session.result?.passed).toBe(true)
      return
    }
    task.goOn()
    for (const step of steps.slice(1)) attempt(step.id)
    expect(steps.map(({ id }) => id).filter((id) => !task.passed.includes(id))).toEqual(['t-tighten'])
  })
  it('count a look at the loose screws before the chain is on, and before the repair', async () => {
    const { to, attempt, finish, alarm, session } = await start(
      'cut-and-choose-metals',
      'one-cut-with-gas-one-with-air',
    )
    for (const id of ['oxygen-loose', 'fuel-loose', 'loose', 'chain', 'oxygen']) attempt(id)
    expect(alarm()).toBeUndefined()
    to('oxygen-loose-again')
    for (const id of ['oxygen-loose-again', 'fuel-loose-again', 'loose-again']) attempt(id)
    expect(session.isDone('loose-again')).toBe(true)
    attempt('tighten')
    finish()
    expect(alarm()).toBeUndefined()
    expect(session.result?.missed).toEqual([])
    expect(session.result?.passed).toBe(true)
  })
  it('give a reason that is true when the screws are loose and only the look is missing', async () => {
    const { attempt, alarm, world } = await start('cut-and-choose-metals', 'one-cut-with-gas-one-with-air')
    for (const id of ['chain', 'oxygen-loose', 'fuel-loose', 'oxygen']) attempt(id)
    expect(world.value('torch', 'oxygen-pressure')).toBe(0)
    expect(alarm()).toBe('A bottle opened without making sure that both screws are loose')
  })
  it.each(PLACES)('start with loose regulators after a repair, too, in %s', async (id, p) => {
    for (const gas of ['oxygen', 'fuel']) {
      const { world, attempt, to, act, alarm } = await start('cut-and-choose-metals', id)
      to(`${p}oxygen-loose-again`)
      if (world.value('torch', 'joints') !== 'tightened') attempt(`${p}tighten`)
      act('torch', 'set', `${gas}-valve`, 'open')
      expect(alarm(), gas).toBe('A bottle opened without making sure that both screws are loose')
      expect(world.value('torch', `${gas}-valve`), gas).toBe('closed')
    }
  })
  it.each(PLACES)('pass when all is done in order, without an alarm, in %s', async (id) => {
    const { session, finish, alarm } = await start('cut-and-choose-metals', id)
    finish()
    expect(alarm()).toBeUndefined()
    expect(session.result?.missed).toEqual([])
    expect(session.result?.passed).toBe(true)
  })
  it.each(PLACES)('let the screws be loosened before the joint is tightened in %s', async (id, p) => {
    const { session, to, attempt, finish, alarm } = await start('cut-and-choose-metals', id)
    to(`${p}tighten`)
    for (const step of ['oxygen-loose-again', 'fuel-loose-again', 'tighten']) attempt(p + step)
    finish()
    expect(alarm()).toBeUndefined()
    expect(session.result?.missed).toEqual([])
  })
})

describe('an alarm for carbon monoxide', () => {
  it.each([
    ['alarm-furnace-duct', 'door'],
    ['check-house-task', 't-door'],
  ])('lets a learner go outside at once in %s', async (id, door) => {
    const { session, act, finish } = await start('heat-the-house', id)
    act(door, 'set', 'place', 'outside')
    finish()
    expect(session.result?.passed).toBe(true)
    expect(session.result?.missed).toEqual([])
  })
})

describe('a last look in a test', () => {
  const swap = (world: World, off: string, on: string) => {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.pointAt(off)
    world.perform(`pick-up:${off}`)
    world.perform(`put-back:${off}`)
    world.pointAt(on)
    world.perform(`pick-up:${on}`)
    world.pointAt('axle')
    world.perform('receive:axle')
  }
  it('needs the right disc on the hub at the end, and nothing else', async () => {
    const { world, task, finish, steps } = await start('under-the-car', 'check-car-task')
    const all = steps.map(({ id }) => id)
    finish()
    expect(task!.passed).toEqual(all)
    swap(world, 'left-disc', 'new-disc')
    expect(steps.find(({ id }) => id === 't-hang')!.critical).toBe(true)
    expect(task!.passed).not.toContain('t-hang')
    swap(world, 'new-disc', 'left-disc')
    expect(task!.passed).toEqual(all)
  })
  it('still counts when a written decision is corrected after it', async () => {
    const { task, to, act, finish, steps } = await start('under-the-car', 'check-car-task')
    to('t-read')
    act('right-disc', 'set', 'verdict', 'replace')
    act('right-disc', 'set', 'verdict', 'keep')
    finish()
    expect(task!.passed).toEqual(steps.map(({ id }) => id))
  })
  it('does not count for a window that was moved after it', async () => {
    const { world, session, attempt, to } = await start('concrete-windows-and-doors', 'check-build-task')
    to('t-tapes')
    attempt('t-last')
    expect(session.isDone('t-last')).toBe(true)
    world.pointAt('window')
    world.perform('raise.shim-right:window')
    session.check()
    attempt('t-tapes')
    expect(world.value('window', 'out-of-level')).not.toBe(0)
    expect(session.isDone('t-last')).toBe(false)
  })
})

describe('a pipe joint', () => {
  const LAB = ['sinks-toilets-water-heaters', 'drawing-to-dry-floor'] as const
  const use = (world: World, tool: string) => {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.perform(`pick-up:${tool}`)
    world.pointAt('pipe')
    world.perform('use:pipe')
  }
  it('needs primer on each new pipe', async () => {
    const { world, to, act, alarm, attempt } = await start(...LAB)
    to('sheet')
    act('pipe', 'set', 'piece', 'new-one')
    attempt('smooth')
    use(world, 'cement')
    expect(alarm()).toBe('Putting on cement without primer')
  })
  it('has to be sound at the end', async () => {
    const { world, session, attempt, to, act } = await start(...LAB)
    to('sheet')
    act('pipe', 'set', 'piece', 'new-one')
    // No turn, so the cement does not spread
    attempt('smooth')
    use(world, 'primer')
    use(world, 'cement')
    attempt('hold')
    expect(world.value('pipe', 'joint')).toBe('weak')
    to('safe')
    attempt('safe')
    expect(session.isDone('safe')).toBe(true)
    expect(session.result).toBeFalsy()
  })
})

describe('a course that is played as it asks', () => {
  it.each([
    ['floors-roofs-and-stairs', 'porch-floor-and-roof'],
    ['shape-metal', 'a-plate-with-two-threads'],
    ['concrete-windows-and-doors', 'a-slab-and-a-window'],
    ['under-the-car', 'a-clunk-a-disc-and-a-code'],
    ['safe-on-the-site', 'noors-first-morning'],
    ['conduit-and-the-code', 'bend-prove-and-pull'],
    ['cut-and-choose-metals', 'one-cut-with-gas-one-with-air'],
    ['sinks-toilets-water-heaters', 'drawing-to-dry-floor'],
    ['heat-the-house', 'alarm-furnace-duct'],
  ])('ends as right: %s', async (course, id) => {
    const { session, finish } = await start(course, id)
    finish()
    expect(session.result?.passed).toBe(true)
  })
})

describe('a turning drill bit', () => {
  const PLACES = [
    ['a-plate-with-two-threads', '', 'drill-right', 'see-right'],
    ['check-plate-task', 't-', 't-drill-b', 't-b-look'],
  ] as const
  it.each(PLACES)('is not looked at closely in %s', async (id, _, drill, look) => {
    for (const lever of ['down', 'up']) {
      const { to, act, attempt, alarm } = await start('shape-metal', id)
      to(drill)
      act('press', 'set', 'lever', 'down')
      if (lever === 'up') act('press', 'set', 'lever', 'up')
      attempt(look)
      expect(alarm(), lever).toBe('A close look while the drill bit turns')
    }
  })
  it.each(PLACES)('is no cutter of a mill that runs in %s', async (id, p, _, look) => {
    const { to, attempt, alarm } = await start('shape-metal', id)
    to(`${p}pass`)
    attempt(look)
    expect(alarm()).toBe('A close look while the mill runs')
  })
  it('costs nothing when it stands still, in the test', async () => {
    const { task, finish, steps, alarm } = await start('shape-metal', 'check-plate-task')
    finish()
    expect(alarm()).toBeUndefined()
    expect(task!.passed).toEqual(steps.map(({ id }) => id))
  })
})

describe('right work in another order', () => {
  it('is accepted for two threads', async () => {
    const { world, session, to, attempt, finish } = await start('shape-metal', 'a-plate-with-two-threads')
    to('thread-one')
    world.set('plate', 'mark-x', 3.25)
    attempt('thread-one')
    world.set('plate', 'mark-x', 0.75)
    world.pointAt('plate')
    world.perform('use:plate')
    expect(session.isDone('thread-other')).toBe(true)
    finish()
    expect(session.result?.passed).toBe(true)
  })
  it('is accepted for a lock before the glasses', async () => {
    const { session, to, attempt, alarm } = await start('conduit-and-the-code', 'bend-prove-and-pull')
    to('lock-on')
    expect(session.isDone('glasses-on')).toBe(false)
    attempt('lock-on')
    expect(session.isDone('lock-on')).toBe(true)
    expect(alarm()).toBeUndefined()
  })
  it('is accepted for glasses before the lock', async () => {
    const { session, to, attempt, finish } = await start('conduit-and-the-code', 'bend-prove-and-pull')
    to('lock-on')
    attempt('glasses-on')
    attempt('lock-on')
    finish()
    expect(session.result?.passed).toBe(true)
    expect(session.result?.missed).toEqual([])
  })
  it.each([
    ['drawing-to-dry-floor', ''],
    ['check-bath-task', 't-'],
  ])('is accepted for each way to test a sink in %s', async (id, p) => {
    for (const way of [
      ['supply on', 'stopper closed', 'stopper open'],
      ['stopper closed', 'supply on', 'stopper open'],
      ['stopper closed', 'supply on', 'supply off', 'stopper open', 'look', 'supply on'],
      ['stopper closed', 'supply on', 'stopper open', 'supply off', 'look', 'supply on'],
    ]) {
      const { session, task, steps, to, attempt, act, finish } = await start(
        'sinks-toilets-water-heaters',
        id,
      )
      to(`${p}nuts`)
      attempt(`${p}nuts`)
      for (const deed of way)
        if (deed === 'look') act('sink', 'inspect')
        else act('sink', 'set', ...(deed.split(' ') as [string, string]))
      // The look says how the sink is left. After a change, it has to be done again (#1465).
      if (way.includes('look')) {
        if (task) expect(task.passed, way.join()).not.toContain(`${p}look-sink`)
        else expect(session.isDone(`${p}look-sink`), way.join()).toBe(false)
      }
      act('sink', 'inspect')
      finish()
      if (!task) {
        expect(session.result?.passed, way.join()).toBe(true)
        expect(session.result?.missed, way.join()).toEqual([])
      }
      if (task) expect(task.passed, way.join()).toEqual(steps.map(({ id }) => id))
    }
  })
})

describe('the test of a sink', () => {
  const PLACES = [
    ['drawing-to-dry-floor', ''],
    ['check-bath-task', 't-'],
  ] as const
  it.each(PLACES)('does not blame a right trap in %s', async (id, p) => {
    const { session, to, attempt, act, steps } = await start('sinks-toilets-water-heaters', id)
    to(`${p}nuts`)
    attempt(`${p}nuts`)
    act('sink', 'set', 'supply', 'on')
    act('sink', 'inspect')
    // In the test, the valves are a step of their own
    if (p) session.check()
    session.check()
    expect(session.isDone(`${p}test-sink`)).toBe(false)
    const { feedback } = steps.find((step) => step.id === `${p}test-sink`)!
    expect(session.feedback?.text).toBe(
      p ? 'There is nothing new to check yet. Work on the sink next.' : feedback,
    )
  })
  it.each(PLACES)('has to be done again after the trap was off in %s', async (id, p) => {
    const { world, session, task, to, act, finish } = await start('sinks-toilets-water-heaters', id)
    to(`${p}ring`)
    act('sink', 'set', 'supply', 'off')
    act('sink', 'set', 'trap', 'none')
    act('sink', 'set', 'trap', 'right')
    act('sink', 'set', 'slip-nuts', 'hand-tight')
    act('sink', 'set', 'supply', 'on')
    expect(world.value('sink', 'leak')).toBe('untested')
    if (task) {
      finish()
      expect(task.passed).not.toContain('t-test-sink')
    } else {
      for (const step of ['ring', 'bolts', 'firm']) to(step)
      finish()
      expect(world.value('sink', 'leak') === 'none' || session.result === undefined).toBe(true)
    }
  })
})

describe('a learner who went outside and came back at once', () => {
  it('does not lose a critical step in the test', async () => {
    const { task, act, finish, steps } = await start('heat-the-house', 'check-house-task')
    act('t-door', 'set', 'place', 'outside')
    act('t-door', 'set', 'place', 'inside')
    finish()
    const lost = steps.filter(({ id }) => !task!.passed.includes(id))
    expect(lost.filter(({ critical }) => critical)).toEqual([])
  })
  it('cannot pass without going outside at all', async () => {
    const { task, steps, attempt } = await start('heat-the-house', 'check-house-task')
    for (const { id } of steps.filter(({ target }) => target !== 't-door')) attempt(id)
    const lost = steps.filter(({ id }) => !task!.passed.includes(id))
    expect(lost.some(({ critical }) => critical)).toBe(true)
  })
})

describe('the end of the work', () => {
  it.each([
    ['one-cut-with-gas-one-with-air', ''],
    ['check-cut-task', 't-'],
  ])('may have loose regulators in %s', async (id, p) => {
    const { world, session, task, steps, to, attempt, finish, alarm } = await start(
      'cut-and-choose-metals',
      id,
    )
    to(`${p}oxygen-loose-end`)
    // A look before the screws are loose is no danger. It has to be done again.
    attempt(`${p}closed`)
    for (const gas of ['oxygen', 'fuel']) world.set('torch', `${gas}-pressure`, 0)
    finish()
    attempt(`${p}closed`)
    expect(world.value('torch', 'oxygen-pressure')).toBe(0)
    expect(world.value('torch', 'fuel-pressure')).toBe(0)
    expect(alarm()).toBeUndefined()
    expect(session.result?.missed).toEqual([])
    expect(session.result?.passed).toBe(true)
    if (task) expect(task.passed).toEqual(steps.map(({ id }) => id))
  })
  it.each([
    ['grinder', 't-grinder-off'],
    ['press', 't-drill-a'],
    ['mill', 't-mill-off'],
  ])('has no %s that runs', async (machine, step) => {
    const { world, task, act, finish } = await start('shape-metal', 'check-plate-task')
    finish()
    expect(task!.passed).toContain(step)
    if (world.held) world.perform(`put-back:${world.held}`)
    // The mill only starts with its table at the start
    if (machine === 'mill') act('mill', 'set', 'table', 'at-the-start')
    act(machine, 'switch-on')
    expect(world.value(machine, 'on')).toBe(true)
    expect(task!.passed).not.toContain(step)
  })
  it.each([
    ['one-cut-with-gas-one-with-air', ''],
    ['check-cut-task', 't-'],
  ])('is no danger when the screws are loosened after the look in %s', async (id, p) => {
    const { world, session, to, attempt, finish, alarm } = await start('cut-and-choose-metals', id)
    to(`${p}oxygen-loose-end`)
    attempt(`${p}closed`)
    for (const gas of ['oxygen', 'fuel']) world.set('torch', `${gas}-pressure`, 0)
    finish()
    expect(alarm()).toBeUndefined()
    expect(session.result?.missed ?? []).toEqual([])
  })
  it.each([
    ['one-cut-with-gas-one-with-air', ''],
    ['check-cut-task', 't-'],
  ])('needs loose screws in %s', async (id, p) => {
    const { session, task, steps, attempt } = await start('cut-and-choose-metals', id)
    if (task) session.leave()
    for (const step of steps) if (!step.id.endsWith('-loose-end')) attempt(step.id)
    expect(session.result?.passed ?? false).toBe(false)
    if (task) {
      expect(task.passed).not.toContain(`${p}oxygen-loose-end`)
      expect(task.passed).not.toContain(`${p}fuel-loose-end`)
    }
  })
  it('names the look at hole A when only that is missing', async () => {
    const { session, task, steps, attempt } = await start('shape-metal', 'check-plate-task')
    // The rules of a lab do not hold in a test
    session.leave()
    const all = steps.map(({ id }) => id)
    for (const id of all) if (id !== 't-a-look') attempt(id)
    expect(task!.passed).toEqual(all.filter((id) => id !== 't-a-look'))
  })
  it.each(['t-loose-again', 't-look', 't-closed'])(
    'names the look %s at the cutting set when only that is missing',
    async (left) => {
      const { session, task, steps, attempt } = await start('cut-and-choose-metals', 'check-cut-task')
      session.leave()
      const all = steps.map(({ id }) => id)
      for (const id of all) if (id !== left) attempt(id)
      expect(task!.passed).toEqual(all.filter((id) => id !== left))
    },
  )
  it('needs a new look when the plate is changed after the last one', async () => {
    const { task, finish, act, steps } = await start('shape-metal', 'check-plate-task')
    finish()
    expect(task!.passed).toEqual(steps.map(({ id }) => id))
    act('plate', 'set', 'mark-x')
    expect(task!.passed).not.toContain('t-last')
    act('plate', 'inspect')
    expect(task!.passed).toContain('t-last')
    act('plate', 'set', 'piece', 'new-one')
    expect(task!.passed).not.toContain('t-last')
    act('plate', 'inspect')
    expect(task!.passed).not.toContain('t-last')
  })
})

describe('the clamps of the mill', () => {
  // #1624
  const task = () => start('shape-metal', 'check-plate-task')

  it('have served once the cut is done', async () => {
    const { session, task: work, steps, to, act, attempt } = await task()
    to('t-pass')
    session.leave()
    attempt('t-pass')
    act('mill', 'set', 'table', 'at-the-start')
    act('mill', 'switch-off')
    act('mill', 'set', 'clamped', 'no')
    for (const { id } of steps.slice(steps.findIndex(({ id }) => id === 't-thin'))) attempt(id)
    expect(work!.passed).toEqual(steps.map(({ id }) => id))
  })

  it('are like the bit of the drill press, which has served once the hole is there', async () => {
    const { session, task: work, steps, to, act, attempt } = await task()
    to('t-a-look')
    session.leave()
    act('press', 'set', 'bit')
    for (const { id } of steps.slice(steps.findIndex(({ id }) => id === 't-a-look'))) attempt(id)
    expect(work!.passed).toEqual(steps.map(({ id }) => id))
  })

  it('are unlike a bit that was changed for a wrong hole', async () => {
    const { session, task: work, to, act } = await task()
    to('t-a-look')
    session.leave()
    expect(work!.passed).toContain('t-bit')
    act('press', 'set', 'bit', 'quarter-inch')
    act('press', 'switch-on')
    act('press', 'set', 'lever', 'down')
    act('press', 'set', 'lever', 'up')
    act('press', 'switch-off')
    expect(work!.passed).not.toContain('t-bit')
  })

  it('are unlike a bit that drilled nothing', async () => {
    const { task: work, to, act } = await task()
    to('t-back-x')
    act('press', 'set', 'bit')
    act('press', 'inspect')
    expect(work!.passed).not.toContain('t-bit')
  })

  it('do not count when they are loosened before the cut', async () => {
    const { task: work, to, act, attempt } = await task()
    to('t-mill-on')
    act('mill', 'set', 'clamped', 'no')
    act('mill', 'set', 'speed')
    expect(work!.passed).not.toContain('t-clamp')
    act('mill', 'set', 'clamped', 'yes')
    attempt('t-mill-speed')
    expect(work!.passed).toContain('t-clamp')
  })
})

// #1619
describe('the review of a task tells the true reason', () => {
  const why = async (
    courseId: string,
    id: string,
    play: (work: Awaited<ReturnType<typeof start>>) => void,
    stepId: string,
  ) => {
    const work = await start(courseId, id)
    work.session.leave()
    play(work)
    const { passed, unsafe, missing, stoppedBy, undone } = work.task!
    const item = [...library.courses.get(courseId)!.assessments.values()]
      .flatMap(({ items }) => items)
      .find((one) => one.id === id)!
    if (item.type !== 'task') throw new Error(`${id} is no task`)
    return reasonFor(item, stepId, { type: 'task', passed, unsafe, missing, stoppedBy, undone })
  }

  it('for a board that was measured before the meter was tried', async () => {
    const reason = await why(
      'wire-a-light',
      'wire-to-plan',
      ({ task, attempt }) => {
        attempt('wear-glasses')
        attempt('lock-off')
        attempt('prove-dead')
        expect(task!.alarm).toBeDefined()
        task!.goOn()
        for (const id of ['check-meter', 'prove-dead', 'meter-again']) attempt(id)
      },
      'prove-dead',
    )
    expect(reason).toMatch(/^This does not count because of a danger: Trust a meter that nobody tested\. /)
  })

  it('for a last look that nobody did, although there was one at the start', async () => {
    const reason = await why(
      'cut-and-choose-metals',
      'check-cut-task',
      ({ steps, attempt, act }) => {
        act('torch', 'inspect')
        for (const { id } of steps) if (id !== 't-closed') attempt(id)
      },
      't-closed',
    )
    expect(reason).toMatch(/^Nobody has looked since/)
  })

  it.each([
    ['measured with the breaker on', true, /^There was still voltage from hot to ground/],
    [
      'only tested with the breaker off',
      false,
      /only while the breaker is on and the light is off\. If the breaker trips, leave it off/,
    ],
  ])('for a switch in the white wire that was %s', async (_, isMeasured, expected) => {
    const reason = await why(
      'wire-a-light',
      'wire-to-plan',
      ({ steps, attempt, act }) => {
        for (const { id } of steps) {
          if (id === 'choose-wire') act('switch', 'set', 'wire', 'neutral')
          else if (id !== 'holder-dead' || isMeasured) attempt(id)
        }
      },
      'holder-dead',
    )
    expect(reason).toMatch(expected)
  })

  it('for a repaired switch that was tested with the breaker off', async () => {
    const reason = await why(
      'wire-a-light',
      'wire-to-plan',
      ({ steps, attempt, act }) => {
        for (const { id } of steps) {
          if (id === 'choose-wire') act('switch', 'set', 'wire', 'neutral')
          else attempt(id)
        }
        for (const id of ['lock-off', 'prove-dead', 'choose-wire', 'tighten', 'leave-dead']) attempt(id)
      },
      'holder-dead',
    )
    expect(reason).toMatch(
      /only while the breaker is on and the light is off\. If the breaker trips, leave it off/,
    )
  })

  it('for a light that was on before the breaker', async () => {
    const reason = await why(
      'wire-a-light',
      'wire-to-plan',
      ({ steps, attempt, act }) => {
        for (const { id } of steps) {
          if (id === 'power-on') act('switch', 'switch-on')
          if (id !== 'lamp-on') attempt(id)
        }
      },
      'lamp-on',
    )
    expect(reason).toMatch(/^The light was not switched on after the breaker, or the lamp stayed dark/)
  })

  it('with the danger that the learner read about', async () => {
    let name = ''
    const reason = await why(
      'wire-a-light',
      'wire-to-plan',
      ({ task, attempt }) => {
        attempt('wear-glasses')
        attempt('connect-lamp')
        name = task!.alarm!.name
      },
      'connect-lamp',
    )
    expect(name).not.toBe('')
    expect(reason).toContain(`: ${name}. `)
  })

  it('for a sink that was changed after a right look', async () => {
    const play =
      (change: boolean) =>
      ({ steps, attempt, world, act }: Awaited<ReturnType<typeof start>>) => {
        for (const { id } of steps) attempt(id)
        if (!change) return
        world.pointAt('sink')
        act('sink', 'set', 'stopper')
      }
    const sink = ['sinks-toilets-water-heaters', 'check-bath-task'] as const
    expect(await why(...sink, play(false), 't-look-sink')).toBeUndefined()
    expect(await why(...sink, play(true), 't-look-sink')).toBe(
      'This was right, but something you did later undid it.',
    )
  })
})
